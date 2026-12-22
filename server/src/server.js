import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, initSchema, seedDatabase } from './db.js';
import {
  GROUP_STATUSES,
  maskDisplayName,
  getInitials,
  checkCompatibility,
  calculateSplitBreakdown,
} from './rules.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

initSchema();
seedDatabase();

const app = express();
app.use(cors());
app.use(express.json());

// ----- Server-Sent Events (Real-time multi-tab sync!) -----
const sseClients = new Set();
function broadcastEvent(type, payload = {}) {
  const data = `event: ${type}\ndata: ${JSON.stringify({ ...payload, ts: Date.now() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(data);
    } catch {
      sseClients.delete(res);
    }
  }
}

app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\ndata: ${JSON.stringify({ serverTime: Date.now() })}\n\n`);
  sseClients.add(res);
  req.on('close', () => sseClients.delete(res));
});

// ----- Helpers -----
const AVATAR_COLORS = ['#FC8019', '#1BA672', '#3B82F6', '#8B5CF6', '#EC4899', '#0EA5E9', '#F59E0B'];

function randomId(prefix) {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

function getGroupFull(groupId) {
  const group = db.prepare(`
    SELECT
      g.*,
      r.name as restaurant_name,
      r.cuisine as restaurant_cuisine,
      r.rating as restaurant_rating,
      r.eta_mins as restaurant_eta_mins,
      r.distance_km as restaurant_distance_km,
      r.image_url as restaurant_image,
      r.logo_emoji as restaurant_emoji,
      r.offer_text as restaurant_offer,
      r.delivery_fee as restaurant_delivery_fee,
      z.name as zone_name,
      z.campus_name as campus_name,
      z.landmark as zone_landmark,
      u.display_name as host_name,
      u.avatar_initials as host_initials
    FROM group_orders g
    JOIN restaurants r ON g.restaurant_id = r.id
    JOIN zones z ON g.zone_id = z.id
    JOIN users u ON g.host_id = u.id
    WHERE g.id = ?
  `).get(groupId);

  if (!group) return null;

  const participants = db.prepare(`
    SELECT p.*, u.display_name, u.avatar_initials, u.avatar_color, u.zone_id as user_zone_id
    FROM participants p
    JOIN users u ON p.user_id = u.id
    WHERE p.group_id = ?
    ORDER BY p.joined_at ASC
  `).all(groupId);

  const orderLines = db.prepare(`
    SELECT * FROM order_lines
    WHERE group_id = ?
    ORDER BY created_at ASC
  `).all(groupId);

  const payments = db.prepare(`
    SELECT * FROM payments
    WHERE group_id = ?
    ORDER BY created_at DESC
  `).all(groupId);

  const paymentsByParticipant = new Map();
  for (const pay of payments) {
    if (!paymentsByParticipant.has(pay.participant_id)) {
      paymentsByParticipant.set(pay.participant_id, pay);
    }
  }

  const split = calculateSplitBreakdown({
    participants,
    orderLines,
    paymentsByParticipant,
    deliveryFeeBase: group.restaurant_delivery_fee || 40,
  });

  const activeParticipants = participants.filter((p) => p.status !== 'left');
  const itemPreview = orderLines.slice(0, 4).map((l) => l.item_name);

  return {
    ...group,
    server_time: Date.now(),
    is_locked: group.status !== 'Matching',
    joined_count: activeParticipants.length,
    is_full: activeParticipants.length >= group.capacity,
    item_preview: itemPreview,
    participants: activeParticipants,
    order_lines: orderLines,
    payments,
    split,
  };
}

// Auto-lock expired Matching groups every 1 second!
function enforceExpiredTimers() {
  const now = Date.now();
  const expired = db.prepare(`
    SELECT id FROM group_orders
    WHERE status = 'Matching' AND expires_at <= ?
  `).all(now);

  for (const row of expired) {
    const activeCount = db.prepare(`
      SELECT COUNT(*) as c FROM participants WHERE group_id = ? AND status != 'left'
    `).get(row.id).c;
    const itemCount = db.prepare(`
      SELECT COUNT(*) as c FROM order_lines WHERE group_id = ?
    `).get(row.id).c;

    const nextStatus = activeCount === 0 || itemCount === 0 ? 'Expired' : 'Locked';
    db.prepare(`
      UPDATE group_orders SET status = ?, locked_at = ? WHERE id = ?
    `).run(nextStatus, now, row.id);

    broadcastEvent('group_updated', { groupId: row.id, status: nextStatus, reason: 'TIMER_EXPIRED' });
  }
}

setInterval(enforceExpiredTimers, 1000);

// ----- Routes -----

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'swiggy-splitverse-demo-api',
    demo_only: true,
    server_time: Date.now(),
  });
});

// Bootstrap data (zones, demo users, metrics)
app.get('/api/bootstrap', (req, res) => {
  enforceExpiredTimers();
  const zones = db.prepare('SELECT * FROM zones').all();
  const users = db.prepare('SELECT * FROM users ORDER BY created_at ASC').all();
  const totalGroups = db.prepare('SELECT COUNT(*) as c FROM group_orders').get().c;
  const completedGroups = db.prepare("SELECT COUNT(*) as c FROM group_orders WHERE status IN ('Confirmed','Preparing','Out for delivery','Delivered')").get().c;
  const activeGroups = db.prepare("SELECT COUNT(*) as c FROM group_orders WHERE status = 'Matching'").get().c;
  const avgPartRow = db.prepare(`
    SELECT AVG(cnt) as avg_cnt FROM (
      SELECT COUNT(*) as cnt FROM participants WHERE status != 'left' GROUP BY group_id
    )
  `).get();

  res.json({
    server_time: Date.now(),
    demo_notice: 'Prototype using fictional restaurants, seeded menus, and simulated payments. Not an official Swiggy product.',
    zones,
    users,
    metrics: {
      total_groups: totalGroups,
      active_groups: activeGroups,
      conversion_rate: totalGroups > 0 ? Math.round((completedGroups / totalGroups) * 100) : 0,
      avg_participants: Number((avgPartRow?.avg_cnt || 0).toFixed(1)),
      avg_match_mins: 6.4,
      est_fee_saved_per_user: 30,
    },
  });
});

// Demo sign-in / create or update user
app.post('/api/users/demo', (req, res) => {
  const { name, zone_id, college_name, id_verified } = req.body || {};
  const zone = db.prepare('SELECT * FROM zones WHERE id = ?').get(zone_id);
  if (!zone) {
    return res.status(400).json({ error: 'Please select a valid campus delivery zone.' });
  }
  const masked = maskDisplayName(name || 'Student');
  const initials = getInitials(name || 'Student');
  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const id = randomId('user');
  const now = Date.now();
  const safeCollege = String(college_name || zone.campus_name || 'Campus Demo').trim().slice(0, 80);
  const verifiedFlag = id_verified ? 1 : 0;

  db.prepare(`
    INSERT INTO users (id, display_name, campus_id, zone_id, college_name, id_verified, avatar_initials, avatar_color, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, masked, zone.campus_id, zone.id, safeCollege, verifiedFlag, initials, color, now);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  broadcastEvent('user_created', { userId: id });
  res.status(201).json({ user });
});

app.patch('/api/users/:id/zone', (req, res) => {
  const { zone_id } = req.body || {};
  const zone = db.prepare('SELECT * FROM zones WHERE id = ?').get(zone_id);
  if (!zone) return res.status(400).json({ error: 'Invalid delivery zone.' });

  const info = db.prepare('UPDATE users SET zone_id = ?, campus_id = ? WHERE id = ?')
    .run(zone.id, zone.campus_id, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'User not found.' });

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  res.json({ user });
});

// Restaurants & Menus
app.get('/api/restaurants', (req, res) => {
  const { search, zone_id } = req.query;
  const rows = db.prepare('SELECT * FROM restaurants ORDER BY is_featured DESC, rating DESC').all();
  const activeGroupCounts = db.prepare(`
    SELECT restaurant_id, COUNT(*) as cnt
    FROM group_orders WHERE status = 'Matching'
    GROUP BY restaurant_id
  `).all();
  const countMap = new Map(activeGroupCounts.map((r) => [r.restaurant_id, r.cnt]));

  let results = rows.map((r) => ({
    ...r,
    supported_zones: JSON.parse(r.supported_zones),
    active_group_count: countMap.get(r.id) || 0,
  }));

  if (search) {
    const q = String(search).toLowerCase();
    results = results.filter(
      (r) => r.name.toLowerCase().includes(q) || r.cuisine.toLowerCase().includes(q)
    );
  }
  if (zone_id) {
    results = results.filter((r) => r.supported_zones.includes(String(zone_id)));
  }

  res.json({ restaurants: results });
});

app.get('/api/restaurants/:id/menu', (req, res) => {
  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(req.params.id);
  if (!restaurant) return res.status(404).json({ error: 'Restaurant not found.' });

  const items = db.prepare(`
    SELECT * FROM menu_items WHERE restaurant_id = ? ORDER BY is_bestseller DESC, category ASC, name ASC
  `).all(req.params.id);

  res.json({
    restaurant: { ...restaurant, supported_zones: JSON.parse(restaurant.supported_zones) },
    menu_items: items,
  });
});

// Groups list with filters (nearby zone, restaurant, ending soon, status)
app.get('/api/groups', (req, res) => {
  enforceExpiredTimers();
  const { zone_id, restaurant_id, filter, user_id, include_past } = req.query;

  const whereClauses = [];
  const params = [];

  if (include_past === 'true') {
    // all statuses
  } else if (user_id) {
    // handled below
  } else {
    whereClauses.push("g.status IN ('Matching','Locked','Checkout','Confirmed','Preparing','Out for delivery')");
  }

  if (zone_id && filter === 'nearby') {
    whereClauses.push('g.zone_id = ?');
    params.push(String(zone_id));
  }
  if (restaurant_id && restaurant_id !== 'all') {
    whereClauses.push('g.restaurant_id = ?');
    params.push(String(restaurant_id));
  }

  const sql = `
    SELECT g.id FROM group_orders g
    ${whereClauses.length ? 'WHERE ' + whereClauses.join(' AND ') : ''}
    ORDER BY
      CASE WHEN g.status = 'Matching' THEN 0 ELSE 1 END,
      g.expires_at ASC
  `;

  let ids = db.prepare(sql).all(...params).map((r) => r.id);
  let groups = ids.map((id) => getGroupFull(id)).filter(Boolean);

  if (filter === 'ending_soon') {
    const now = Date.now();
    groups = groups
      .filter((g) => g.status === 'Matching' && g.expires_at - now <= 5 * 60 * 1000)
      .sort((a, b) => a.expires_at - b.expires_at);
  }

  if (user_id) {
    groups = groups.filter((g) => g.participants.some((p) => p.user_id === String(user_id)));
  }

  res.json({ groups, server_time: Date.now() });
});

// Single group full details
app.get('/api/groups/:id', (req, res) => {
  enforceExpiredTimers();
  const group = getGroupFull(req.params.id);
  if (!group) return res.status(404).json({ error: 'Group order not found.' });
  res.json({ group, server_time: Date.now() });
});

// Create a group
app.post('/api/groups', (req, res) => {
  const { title, restaurant_id, host_id, zone_id, duration_mins = 10, capacity = 5, note = '', initial_item_id } = req.body || {};

  const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(restaurant_id);
  if (!restaurant || !restaurant.is_available) {
    return res.status(400).json({ error: 'Selected restaurant is unavailable.' });
  }
  const zone = db.prepare('SELECT * FROM zones WHERE id = ?').get(zone_id);
  if (!zone) {
    return res.status(400).json({ error: 'Selected delivery zone is invalid.' });
  }
  const supported = JSON.parse(restaurant.supported_zones);
  if (!supported.includes(zone.id)) {
    return res.status(400).json({ error: `${restaurant.name} does not deliver to ${zone.name}.` });
  }
  const host = db.prepare('SELECT * FROM users WHERE id = ?').get(host_id);
  if (!host) {
    return res.status(400).json({ error: 'Invalid host user.' });
  }

  const safeDuration = Math.min(Math.max(Number(duration_mins) || 10, 2), 30);
  const safeCapacity = Math.min(Math.max(Number(capacity) || 5, 2), 10);
  const now = Date.now();
  const expiresAt = now + safeDuration * 60 * 1000;

  const groupId = randomId('grp');
  const participantId = randomId('part');
  const groupTitle = String(title || `${restaurant.name} Drop`).trim().slice(0, 60);

  db.prepare(`
    INSERT INTO group_orders (
      id, title, restaurant_id, host_id, zone_id, status, created_at, expires_at,
      duration_mins, capacity, note
    ) VALUES (?, ?, ?, ?, ?, 'Matching', ?, ?, ?, ?, ?)
  `).run(groupId, groupTitle, restaurant.id, host.id, zone.id, now, expiresAt, safeDuration, safeCapacity, String(note || '').slice(0, 140));

  db.prepare(`
    INSERT INTO participants (id, group_id, user_id, joined_at, role, status, payment_status)
    VALUES (?, ?, ?, ?, 'host', 'active', 'Pending')
  `).run(participantId, groupId, host.id, now);

  if (initial_item_id) {
    const item = db.prepare('SELECT * FROM menu_items WHERE id = ? AND restaurant_id = ?')
      .get(initial_item_id, restaurant.id);
    if (item) {
      db.prepare(`
        INSERT INTO order_lines (
          id, group_id, participant_id, user_id, menu_item_id, item_name, item_image,
          is_veg, quantity, unit_price, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
      `).run(randomId('ln'), groupId, participantId, host.id, item.id, item.name, item.image_url, item.is_veg, item.price, now, now);
    }
  }

  const group = getGroupFull(groupId);
  broadcastEvent('group_created', { groupId });
  res.status(201).json({ group });
});

// Join a group (strict server-side compatibility + timer + capacity checks!)
app.post('/api/groups/:id/join', (req, res) => {
  enforceExpiredTimers();
  const { user_id, restaurant_id, zone_id } = req.body || {};
  const group = db.prepare('SELECT * FROM group_orders WHERE id = ?').get(req.params.id);
  if (!group) return res.status(404).json({ error: 'Group order not found.' });

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(user_id);
  if (!user) return res.status(400).json({ error: 'Invalid user.' });

  if (group.status !== 'Matching') {
    return res.status(409).json({
      error: `This group is already ${group.status}. Joining is disabled after lock-in.`,
    });
  }

  // Compatibility rule: MUST match restaurant AND delivery zone!
  const compat = checkCompatibility(group, restaurant_id, zone_id || user.zone_id);
  if (!compat.ok) {
    return res.status(400).json({ error: compat.message, code: compat.code });
  }

  const existing = db.prepare('SELECT * FROM participants WHERE group_id = ? AND user_id = ?')
    .get(group.id, user.id);

  if (existing && existing.status === 'active') {
    return res.json({ group: getGroupFull(group.id), already_joined: true });
  }

  const activeCount = db.prepare("SELECT COUNT(*) as c FROM participants WHERE group_id = ? AND status != 'left'")
    .get(group.id).c;
  if (activeCount >= group.capacity) {
    return res.status(409).json({ error: 'This group has reached its maximum participant capacity.' });
  }

  const now = Date.now();
  if (existing && existing.status === 'left') {
    db.prepare("UPDATE participants SET status = 'active', joined_at = ?, payment_status = 'Pending' WHERE id = ?")
      .run(now, existing.id);
  } else {
    db.prepare(`
      INSERT INTO participants (id, group_id, user_id, joined_at, role, status, payment_status)
      VALUES (?, ?, ?, ?, 'member', 'active', 'Pending')
    `).run(randomId('part'), group.id, user.id, now);
  }

  const updated = getGroupFull(group.id);
  broadcastEvent('group_updated', { groupId: group.id, reason: 'PARTICIPANT_JOINED' });
  res.json({ group: updated });
});

// Leave a group (only allowed before lock-in! Removes ONLY participant's own lines)
app.post('/api/groups/:id/leave', (req, res) => {
  enforceExpiredTimers();
  const { user_id } = req.body || {};
  const group = db.prepare('SELECT * FROM group_orders WHERE id = ?').get(req.params.id);
  if (!group) return res.status(404).json({ error: 'Group order not found.' });

  if (group.status !== 'Matching') {
    return res.status(409).json({
      error: `Cannot leave after lock-in (${group.status}). In a real launch, cancellation/refund depends on partner policy.`,
    });
  }

  const part = db.prepare("SELECT * FROM participants WHERE group_id = ? AND user_id = ? AND status = 'active'")
    .get(group.id, user_id);
  if (!part) return res.status(404).json({ error: 'You are not an active participant in this group.' });

  // Delete ONLY this participant's own order lines
  db.prepare('DELETE FROM order_lines WHERE group_id = ? AND participant_id = ?').run(group.id, part.id);
  db.prepare("UPDATE participants SET status = 'left' WHERE id = ?").run(part.id);

  // If host leaves and no one left, cancel group
  const remaining = db.prepare("SELECT * FROM participants WHERE group_id = ? AND status = 'active' ORDER BY joined_at ASC")
    .all(group.id);
  if (remaining.length === 0) {
    db.prepare("UPDATE group_orders SET status = 'Cancelled', locked_at = ? WHERE id = ?").run(Date.now(), group.id);
  } else if (part.role === 'host') {
    db.prepare("UPDATE participants SET role = 'host' WHERE id = ?").run(remaining[0].id);
    db.prepare('UPDATE group_orders SET host_id = ? WHERE id = ?').run(remaining[0].user_id, group.id);
  }

  broadcastEvent('group_updated', { groupId: group.id, reason: 'PARTICIPANT_LEFT' });
  res.json({ group: getGroupFull(group.id) });
});

// Add item to participant's own basket (strict lock + ownership check)
app.post('/api/groups/:id/items', (req, res) => {
  enforceExpiredTimers();
  const { user_id, menu_item_id, quantity = 1 } = req.body || {};
  const group = db.prepare('SELECT * FROM group_orders WHERE id = ?').get(req.params.id);
  if (!group) return res.status(404).json({ error: 'Group order not found.' });

  if (group.status !== 'Matching') {
    return res.status(409).json({
      error: `Basket is locked (${group.status}). You cannot add or edit items after the matching window closes.`,
    });
  }

  const part = db.prepare("SELECT * FROM participants WHERE group_id = ? AND user_id = ? AND status = 'active'")
    .get(group.id, user_id);
  if (!part) {
    return res.status(403).json({ error: 'Please join the group before adding items to your basket.' });
  }

  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(menu_item_id);
  if (!item) return res.status(404).json({ error: 'Menu item not found.' });
  if (item.restaurant_id !== group.restaurant_id) {
    return res.status(400).json({ error: 'Restaurant mismatch: you can only add items from this group’s restaurant.' });
  }

  const qty = Math.max(1, Math.min(20, Number(quantity) || 1));
  const now = Date.now();
  const existingLine = db.prepare(`
    SELECT * FROM order_lines WHERE group_id = ? AND participant_id = ? AND menu_item_id = ?
  `).get(group.id, part.id, item.id);

  if (existingLine) {
    db.prepare('UPDATE order_lines SET quantity = ?, updated_at = ? WHERE id = ?')
      .run(Math.min(20, existingLine.quantity + qty), now, existingLine.id);
  } else {
    db.prepare(`
      INSERT INTO order_lines (
        id, group_id, participant_id, user_id, menu_item_id, item_name, item_image,
        is_veg, quantity, unit_price, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(randomId('ln'), group.id, part.id, user_id, item.id, item.name, item.image_url, item.is_veg, qty, item.price, now, now);
  }

  broadcastEvent('group_updated', { groupId: group.id, reason: 'ITEM_ADDED' });
  res.json({ group: getGroupFull(group.id) });
});

// Update item quantity (SERVER ENFORCES OWNERSHIP — even host CANNOT edit another person's line!)
app.patch('/api/groups/:id/items/:lineId', (req, res) => {
  enforceExpiredTimers();
  const { user_id, quantity } = req.body || {};
  const group = db.prepare('SELECT * FROM group_orders WHERE id = ?').get(req.params.id);
  if (!group) return res.status(404).json({ error: 'Group order not found.' });

  if (group.status !== 'Matching') {
    return res.status(409).json({
      error: `Basket is locked (${group.status}). Edits are disabled after lock-in.`,
    });
  }

  const line = db.prepare('SELECT * FROM order_lines WHERE id = ? AND group_id = ?')
    .get(req.params.lineId, group.id);
  if (!line) return res.status(404).json({ error: 'Order line not found.' });

  if (line.user_id !== user_id) {
    return res.status(403).json({
      error: 'Ownership rule: you can only edit your own items. Even the host cannot edit another participant’s basket.',
    });
  }

  const newQty = Number(quantity);
  if (!Number.isFinite(newQty) || newQty <= 0) {
    db.prepare('DELETE FROM order_lines WHERE id = ?').run(line.id);
  } else {
    db.prepare('UPDATE order_lines SET quantity = ?, updated_at = ? WHERE id = ?')
      .run(Math.min(20, Math.round(newQty)), Date.now(), line.id);
  }

  broadcastEvent('group_updated', { groupId: group.id, reason: 'ITEM_UPDATED' });
  res.json({ group: getGroupFull(group.id) });
});

// Delete item line (strict ownership check!)
app.delete('/api/groups/:id/items/:lineId', (req, res) => {
  enforceExpiredTimers();
  const user_id = req.query.user_id || req.body?.user_id;
  const group = db.prepare('SELECT * FROM group_orders WHERE id = ?').get(req.params.id);
  if (!group) return res.status(404).json({ error: 'Group order not found.' });

  if (group.status !== 'Matching') {
    return res.status(409).json({
      error: `Basket is locked (${group.status}). Items cannot be removed after lock-in.`,
    });
  }

  const line = db.prepare('SELECT * FROM order_lines WHERE id = ? AND group_id = ?')
    .get(req.params.lineId, group.id);
  if (!line) return res.status(404).json({ error: 'Order line not found.' });

  if (line.user_id !== user_id) {
    return res.status(403).json({
      error: 'Ownership rule: you can only remove your own items.',
    });
  }

  db.prepare('DELETE FROM order_lines WHERE id = ?').run(line.id);
  broadcastEvent('group_updated', { groupId: group.id, reason: 'ITEM_REMOVED' });
  res.json({ group: getGroupFull(group.id) });
});

// Lock group early (host or demo advance) -> Checkout
app.post('/api/groups/:id/lock', (req, res) => {
  enforceExpiredTimers();
  const { user_id } = req.body || {};
  const group = db.prepare('SELECT * FROM group_orders WHERE id = ?').get(req.params.id);
  if (!group) return res.status(404).json({ error: 'Group order not found.' });

  if (group.status !== 'Matching') {
    return res.json({ group: getGroupFull(group.id) });
  }

  if (user_id && user_id !== group.host_id) {
    return res.status(403).json({ error: 'Only the group host can close the matching window early.' });
  }

  const itemCount = db.prepare('SELECT COUNT(*) as c FROM order_lines WHERE group_id = ?').get(group.id).c;
  if (itemCount === 0) {
    return res.status(400).json({ error: 'Add at least one item before locking the group.' });
  }

  db.prepare("UPDATE group_orders SET status = 'Checkout', locked_at = ? WHERE id = ?")
    .run(Date.now(), group.id);

  broadcastEvent('group_updated', { groupId: group.id, status: 'Checkout', reason: 'HOST_LOCKED' });
  res.json({ group: getGroupFull(group.id) });
});

// Simulated independent payment per participant (DEMO ONLY — no real payment details!)
app.post('/api/groups/:id/pay', (req, res) => {
  enforceExpiredTimers();
  const { user_id, outcome = 'Paid', method = 'Demo UPI' } = req.body || {};
  const allowedOutcomes = ['Paid', 'Pending', 'Failed'];
  if (!allowedOutcomes.includes(outcome)) {
    return res.status(400).json({ error: 'Invalid simulated payment outcome.' });
  }

  const full = getGroupFull(req.params.id);
  if (!full) return res.status(404).json({ error: 'Group order not found.' });

  const partBreakdown = full.split.participants.find((p) => p.user_id === user_id);
  if (!partBreakdown) {
    return res.status(403).json({ error: 'Only active participants can submit their payment share.' });
  }

  const now = Date.now();
  // Move Locked/Matching -> Checkout when someone begins checkout
  if (full.status === 'Matching' || full.status === 'Locked') {
    db.prepare("UPDATE group_orders SET status = 'Checkout', locked_at = COALESCE(locked_at, ?) WHERE id = ?")
      .run(now, full.id);
  }

  const ref = `DEMO-${method.replace(/\s+/g, '').slice(0, 3).toUpperCase()}-${crypto.randomInt(100000, 999999)}`;
  db.prepare(`
    INSERT INTO payments (id, group_id, participant_id, user_id, amount, status, method, provider_reference, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(randomId('pay'), full.id, partBreakdown.participant_id, user_id, partBreakdown.final_total, outcome, method, ref, now);

  db.prepare('UPDATE participants SET payment_status = ? WHERE id = ?')
    .run(outcome, partBreakdown.participant_id);

  // If ALL active participants have Paid, auto-advance Checkout -> Confirmed!
  const refreshed = getGroupFull(full.id);
  const allPaid = refreshed.participants.length > 0 && refreshed.participants.every((p) => p.payment_status === 'Paid');
  if (allPaid && ['Matching', 'Locked', 'Checkout'].includes(refreshed.status)) {
    db.prepare("UPDATE group_orders SET status = 'Confirmed', confirmed_at = ? WHERE id = ?")
      .run(now, full.id);
  }

  broadcastEvent('group_updated', { groupId: full.id, reason: 'PAYMENT_UPDATED', userId: user_id, outcome });
  res.json({ group: getGroupFull(full.id), outcome, reference: ref });
});

// Demo tracking stage progression
app.post('/api/groups/:id/advance-status', (req, res) => {
  const { target_status } = req.body || {};
  const group = db.prepare('SELECT * FROM group_orders WHERE id = ?').get(req.params.id);
  if (!group) return res.status(404).json({ error: 'Group order not found.' });

  const idx = GROUP_STATUSES.indexOf(group.status);
  let nextStatus = target_status;
  if (!nextStatus) {
    if (idx === -1 || idx >= GROUP_STATUSES.length - 1) {
      return res.json({ group: getGroupFull(group.id) });
    }
    nextStatus = GROUP_STATUSES[idx + 1];
  }

  if (!GROUP_STATUSES.includes(nextStatus)) {
    return res.status(400).json({ error: 'Invalid target group status.' });
  }

  const now = Date.now();
  db.prepare(`
    UPDATE group_orders
    SET status = ?,
        locked_at = CASE WHEN ? != 'Matching' THEN COALESCE(locked_at, ?) ELSE locked_at END,
        confirmed_at = CASE WHEN ? IN ('Confirmed','Preparing','Out for delivery','Delivered') THEN COALESCE(confirmed_at, ?) ELSE confirmed_at END
    WHERE id = ?
  `).run(nextStatus, nextStatus, now, nextStatus, now, group.id);

  broadcastEvent('group_updated', { groupId: group.id, status: nextStatus, reason: 'DEMO_STATUS_ADVANCED' });
  res.json({ group: getGroupFull(group.id) });
});

// Reset demo data cleanly
app.post('/api/demo/reset', (req, res) => {
  seedDatabase({ force: true });
  broadcastEvent('demo_reset', {});
  res.json({ ok: true, message: 'Demo data reset to fresh Campus Crust scenario!' });
});

// Serve built frontend in production if present
const distDir = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`🚀 Swiggy SplitVerse Demo API running on http://localhost:${PORT}`);
  console.log(`   (Demo prototype only — fictional menus & simulated payments)`);
});
