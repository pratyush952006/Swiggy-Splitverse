import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
const dbPath = path.join(dataDir, 'splitverse.sqlite');

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS zones (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      campus_id TEXT NOT NULL,
      campus_name TEXT NOT NULL,
      landmark TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      campus_id TEXT NOT NULL,
      zone_id TEXT NOT NULL,
      college_name TEXT DEFAULT 'Delhi University (North Campus)',
      id_verified INTEGER DEFAULT 0,
      avatar_initials TEXT NOT NULL,
      avatar_color TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS restaurants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      cuisine TEXT NOT NULL,
      rating REAL NOT NULL,
      eta_mins INTEGER NOT NULL,
      distance_km REAL NOT NULL,
      price_for_two INTEGER NOT NULL,
      logo_emoji TEXT NOT NULL,
      image_url TEXT NOT NULL,
      offer_text TEXT NOT NULL,
      delivery_fee INTEGER NOT NULL DEFAULT 40,
      supported_zones TEXT NOT NULL,
      is_available INTEGER NOT NULL DEFAULT 1,
      is_featured INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price INTEGER NOT NULL,
      category TEXT NOT NULL,
      is_veg INTEGER NOT NULL DEFAULT 1,
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      rating REAL NOT NULL DEFAULT 4.4,
      image_url TEXT NOT NULL,
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS group_orders (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      restaurant_id TEXT NOT NULL,
      host_id TEXT NOT NULL,
      zone_id TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      duration_mins INTEGER NOT NULL DEFAULT 10,
      capacity INTEGER NOT NULL DEFAULT 5,
      locked_at INTEGER,
      confirmed_at INTEGER,
      note TEXT DEFAULT '',
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id),
      FOREIGN KEY (host_id) REFERENCES users(id),
      FOREIGN KEY (zone_id) REFERENCES zones(id)
    );

    CREATE TABLE IF NOT EXISTS participants (
      id TEXT PRIMARY KEY,
      group_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      joined_at INTEGER NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      status TEXT NOT NULL DEFAULT 'active',
      payment_status TEXT NOT NULL DEFAULT 'Pending',
      UNIQUE(group_id, user_id),
      FOREIGN KEY (group_id) REFERENCES group_orders(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_lines (
      id TEXT PRIMARY KEY,
      group_id TEXT NOT NULL,
      participant_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      menu_item_id TEXT NOT NULL,
      item_name TEXT NOT NULL,
      item_image TEXT NOT NULL,
      is_veg INTEGER NOT NULL DEFAULT 1,
      quantity INTEGER NOT NULL,
      unit_price INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (group_id) REFERENCES group_orders(id) ON DELETE CASCADE,
      FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      group_id TEXT NOT NULL,
      participant_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      status TEXT NOT NULL,
      method TEXT NOT NULL,
      provider_reference TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (group_id) REFERENCES group_orders(id) ON DELETE CASCADE,
      FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE
    );
  `);
}

export function clearAllData() {
  db.exec(`
    DELETE FROM payments;
    DELETE FROM order_lines;
    DELETE FROM participants;
    DELETE FROM group_orders;
    DELETE FROM menu_items;
    DELETE FROM restaurants;
    DELETE FROM users;
    DELETE FROM zones;
  `);
}

export function seedDatabase({ force = false } = {}) {
  // Ensure newer columns exist on existing DB files
  const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!cols.includes('college_name')) {
    db.exec("ALTER TABLE users ADD COLUMN college_name TEXT DEFAULT 'Delhi University (North Campus)'");
  }
  if (!cols.includes('id_verified')) {
    db.exec('ALTER TABLE users ADD COLUMN id_verified INTEGER DEFAULT 0');
  }

  const existing = db.prepare('SELECT COUNT(*) as c FROM restaurants').get();
  if (existing.c > 0 && !force) return;

  if (force) {
    clearAllData();
  }

  const now = Date.now();
  const min = 60 * 1000;

  // 1. Campus Zones (no exact room numbers — privacy by design!)
  const insertZone = db.prepare(
    'INSERT INTO zones (id, name, campus_id, campus_name, landmark) VALUES (?, ?, ?, ?, ?)'
  );
  const zones = [
    ['zone-north-hostel-a', 'Hostel Block A', 'du-north', 'North Campus', 'Main Gate Drop Point'],
    ['zone-north-hostel-b', 'Hostel Block B', 'du-north', 'North Campus', 'Reading Hall Plaza'],
    ['zone-north-lib', 'Central Library Lawn', 'du-north', 'North Campus', 'Fountain Gate'],
    ['zone-south-quad', 'South Quad Commons', 'du-north', 'North Campus', 'Sports Complex Gate'],
  ];
  for (const z of zones) insertZone.run(...z);

  // 2. Demo Users (masked display names for safety & privacy)
  const insertUser = db.prepare(
    'INSERT INTO users (id, display_name, campus_id, zone_id, avatar_initials, avatar_color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const users = [
    ['user-aarav', 'Aarav S.', 'du-north', 'zone-north-hostel-a', 'AS', '#FC8019', now - 120 * min],
    ['user-diya', 'Diya K.', 'du-north', 'zone-north-hostel-a', 'DK', '#1BA672', now - 110 * min],
    ['user-kabir', 'Kabir M.', 'du-north', 'zone-north-hostel-a', 'KM', '#3B82F6', now - 105 * min],
    ['user-meera', 'Meera R.', 'du-north', 'zone-north-hostel-a', 'MR', '#8B5CF6', now - 100 * min],
    ['user-rohan', 'Rohan V.', 'du-north', 'zone-north-hostel-b', 'RV', '#EC4899', now - 90 * min],
    ['user-ananya', 'Ananya P.', 'du-north', 'zone-north-lib', 'AP', '#0EA5E9', now - 85 * min],
  ];
  for (const u of users) insertUser.run(...u);

  // 3. Fictional / Demo Restaurants (clearly not official live Swiggy partners)
  const insertRest = db.prepare(`
    INSERT INTO restaurants (
      id, name, cuisine, rating, eta_mins, distance_km, price_for_two, logo_emoji,
      image_url, offer_text, delivery_fee, supported_zones, is_available, is_featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const allZones = JSON.stringify(zones.map((z) => z[0]));
  const northHostels = JSON.stringify(['zone-north-hostel-a', 'zone-north-hostel-b', 'zone-north-lib']);

  const restaurants = [
    [
      'rest-campus-crust',
      'Campus Crust',
      'Pizzas, Burgers, Shakes',
      4.5,
      24,
      1.2,
      350,
      '🍕',
      'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
      'SPLIT & SAVE ₹30',
      40,
      allZones,
      1,
      1,
    ],
    [
      'rest-grill-republic',
      'Grill Republic',
      'Burgers, Fries, Wraps',
      4.3,
      28,
      1.8,
      300,
      '🍔',
      'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
      '₹40 OFF IN GROUPS',
      40,
      allZones,
      1,
      1,
    ],
    [
      'rest-wok-and-roll',
      'Wok & Roll Express',
      'Chinese, Momos, Noodles',
      4.4,
      26,
      1.5,
      320,
      '🍜',
      'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=900&q=80',
      'FREE DIP ON 3+',
      40,
      northHostels,
      1,
      1,
    ],
    [
      'rest-dosa-corner',
      'South Spice Kitchen',
      'South Indian, Filter Coffee',
      4.6,
      22,
      0.9,
      260,
      '🥘',
      'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=900&q=80',
      'SHARED FEE ₹10',
      40,
      allZones,
      1,
      1,
    ],
    [
      'rest-biryani-atelier',
      'Hostel Biryani Co.',
      'Biryani, North Indian, Kebabs',
      4.5,
      32,
      2.1,
      420,
      '🍛',
      'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80',
      'GROUP COMBO DEALS',
      40,
      allZones,
      1,
      1,
    ],
    [
      'rest-bean-and-crumble',
      'Bean & Crumble Café',
      'Cold Coffee, Desserts, Waffles',
      4.7,
      19,
      0.7,
      280,
      '☕',
      'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80',
      'LATE NIGHT OPEN',
      40,
      allZones,
      1,
      0,
    ],
  ];
  for (const r of restaurants) insertRest.run(...r);

  // 4. Menu Items (including the exact blueprint demo scenario prices!)
  const insertItem = db.prepare(`
    INSERT INTO menu_items (
      id, restaurant_id, name, description, price, category, is_veg, is_bestseller, rating, image_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const menuItems = [
    // Campus Crust (exact PDF Page 6 scenario: Burger ₹149, Fries ₹89, Pizza ₹229, Cold Coffee ₹99)
    ['cc-burger', 'rest-campus-crust', 'Classic Smash Burger', 'Crispy patty, melted cheddar, smoky house sauce in a toasted brioche bun.', 149, 'Burgers', 1, 1, 4.6, 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80'],
    ['cc-fries', 'rest-campus-crust', 'Peri-Peri Loaded Fries', 'Golden crinkle-cut fries dusted with campus-favorite peri-peri spice.', 89, 'Sides', 1, 1, 4.5, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80'],
    ['cc-pizza', 'rest-campus-crust', 'Margherita Overload Pizza', 'Hand-tossed 8-inch crust with blistered mozzarella, basil & tangy tomato.', 229, 'Pizzas', 1, 1, 4.7, 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80'],
    ['cc-coffee', 'rest-campus-crust', 'Iced Cold Coffee', 'Chilled espresso blended thick with milk, chocolate drizzle & foam.', 99, 'Beverages', 1, 1, 4.6, 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80'],
    ['cc-garlic', 'rest-campus-crust', 'Cheesy Garlic Bread', 'Toasted sourdough sticks loaded with herb butter and mozzarella.', 119, 'Sides', 1, 0, 4.4, 'https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?auto=format&fit=crop&w=600&q=80'],
    ['cc-farmhouse', 'rest-campus-crust', 'Farmhouse Feast Pizza', 'Bell peppers, sweet corn, olives, jalapenos & double cheese pull.', 279, 'Pizzas', 1, 1, 4.6, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80'],

    // Grill Republic
    ['gr-whop', 'rest-grill-republic', 'Double Crunch Burger', 'Stacked flame-grilled patties, crisp lettuce, pickles & garlic mayo.', 169, 'Burgers', 0, 1, 4.5, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80'],
    ['gr-paneer', 'rest-grill-republic', 'Crispy Paneer Wrap', 'Spiced paneer strips, mint slaw & chipotle cream rolled in tortilla.', 149, 'Rolls', 1, 1, 4.4, 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80'],
    ['gr-fries', 'rest-grill-republic', 'Cheese Jalapeno Fries', 'Crispy fries smothered with warm cheddar sauce and pickled jalapenos.', 119, 'Sides', 1, 0, 4.3, 'https://images.unsplash.com/photo-1585109649139-366815a0d713?auto=format&fit=crop&w=600&q=80'],
    ['gr-shake', 'rest-grill-republic', 'Belgian Choco Shake', 'Thick dark chocolate milkshake topped with crunchy brownie crumbs.', 129, 'Beverages', 1, 1, 4.7, 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80'],

    // Wok & Roll Express
    ['wr-momos', 'rest-wok-and-roll', 'Crispy Chilli Momos', '8 pieces tossed in fiery Sichuan garlic glaze with spring onions.', 139, 'Chinese', 1, 1, 4.6, 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80'],
    ['wr-noodles', 'rest-wok-and-roll', 'Street Hakka Noodles', 'Wok-tossed noodles with crunchy veggies, soy & toasted sesame.', 159, 'Chinese', 1, 1, 4.5, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80'],
    ['wr-manchurian', 'rest-wok-and-roll', 'Veg Manchurian Bowl', 'Steamed fried rice topped with saucy ginger-garlic veg dumplings.', 189, 'Combos', 1, 0, 4.4, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=600&q=80'],
    ['wr-tea', 'rest-wok-and-roll', 'Peach Iced Tea', 'Refreshing brewed black tea infused with ripe peach & mint.', 79, 'Beverages', 1, 0, 4.5, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80'],

    // South Spice Kitchen
    ['ss-dosa', 'rest-dosa-corner', 'Mysore Masala Dosa', 'Paper-thin crisp dosa with red garlic chutney & spiced potato filling.', 129, 'South Indian', 1, 1, 4.8, 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=600&q=80'],
    ['ss-idli', 'rest-dosa-corner', 'Ghee Podi Idli (3 pcs)', 'Fluffy steamed idlis tossed in aromatic gunpowder spice & pure ghee.', 99, 'South Indian', 1, 1, 4.6, 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=600&q=80'],
    ['ss-coffee', 'rest-dosa-corner', 'Madras Filter Coffee', 'Strong brass-tumbler decoction coffee frothed to perfection.', 59, 'Beverages', 1, 1, 4.7, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80'],

    // Hostel Biryani Co.
    ['hb-veg', 'rest-biryani-atelier', 'Subz Dum Biryani', 'Fragrant saffron basmati layered with spiced veggies & mint raita.', 199, 'North Indian', 1, 1, 4.5, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80'],
    ['hb-chicken', 'rest-biryani-atelier', 'Hyderabadi Chicken Biryani', 'Slow-cooked aromatic dum biryani with tender marinated chicken.', 249, 'North Indian', 0, 1, 4.7, 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&q=80'],
    ['hb-paneer', 'rest-biryani-atelier', 'Paneer Tikka Roll', 'Chargrilled malai paneer tucked in flaky paratha with onion rings.', 159, 'Rolls', 1, 0, 4.4, 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=600&q=80'],
    ['hb-lassi', 'rest-biryani-atelier', 'Mango Sweet Lassi', 'Creamy churned yogurt blended with Alphonso mango pulp.', 89, 'Beverages', 1, 0, 4.6, 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?auto=format&fit=crop&w=600&q=80'],

    // Bean & Crumble Café
    ['bc-frappe', 'rest-bean-and-crumble', 'Hazelnut Cold Frappe', 'Velvety iced espresso with roasted hazelnut & whipped cream.', 129, 'Beverages', 1, 1, 4.8, 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=600&q=80'],
    ['bc-waffle', 'rest-bean-and-crumble', 'Nutella Crunch Waffle', 'Crisp Belgian waffle loaded with warm hazelnut spread & almonds.', 159, 'Desserts', 1, 1, 4.7, 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&w=600&q=80'],
    ['bc-brownie', 'rest-bean-and-crumble', 'Walnut Fudge Brownie', 'Gooey dark chocolate square baked fresh with toasted walnuts.', 109, 'Desserts', 1, 0, 4.6, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80'],
  ];
  for (const item of menuItems) insertItem.run(...item);

  // 5. Group Orders
  const insertGroup = db.prepare(`
    INSERT INTO group_orders (
      id, title, restaurant_id, host_id, zone_id, status, created_at, expires_at,
      duration_mins, capacity, locked_at, confirmed_at, note
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertPart = db.prepare(`
    INSERT INTO participants (id, group_id, user_id, joined_at, role, status, payment_status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertLine = db.prepare(`
    INSERT INTO order_lines (
      id, group_id, participant_id, user_id, menu_item_id, item_name, item_image,
      is_veg, quantity, unit_price, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertPayment = db.prepare(`
    INSERT INTO payments (
      id, group_id, participant_id, user_id, amount, status, method, provider_reference, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // GROUP 1: The star demo scenario from PDF Page 6!
  // Campus Crust · Hostel Block A · 4 users (Aarav ₹149, Diya ₹89, Kabir ₹229, Meera ₹99)
  insertGroup.run(
    'grp-campus-crust',
    'Late Night Campus Crust Run',
    'rest-campus-crust',
    'user-aarav',
    'zone-north-hostel-a',
    'Matching',
    now - 1.5 * min,
    now + 8.5 * min,
    10,
    6,
    null,
    null,
    'Meet at Main Gate drop table when rider arrives!'
  );
  insertPart.run('part-cc-aarav', 'grp-campus-crust', 'user-aarav', now - 1.5 * min, 'host', 'active', 'Pending');
  insertPart.run('part-cc-diya', 'grp-campus-crust', 'user-diya', now - 1.2 * min, 'member', 'active', 'Pending');
  insertPart.run('part-cc-kabir', 'grp-campus-crust', 'user-kabir', now - 0.9 * min, 'member', 'active', 'Pending');
  insertPart.run('part-cc-meera', 'grp-campus-crust', 'user-meera', now - 0.5 * min, 'member', 'active', 'Pending');

  insertLine.run('ln-cc-1', 'grp-campus-crust', 'part-cc-aarav', 'user-aarav', 'cc-burger', 'Classic Smash Burger', 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80', 1, 1, 149, now - 1.4 * min, now - 1.4 * min);
  insertLine.run('ln-cc-2', 'grp-campus-crust', 'part-cc-diya', 'user-diya', 'cc-fries', 'Peri-Peri Loaded Fries', 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=600&q=80', 1, 1, 89, now - 1.1 * min, now - 1.1 * min);
  insertLine.run('ln-cc-3', 'grp-campus-crust', 'part-cc-kabir', 'user-kabir', 'cc-pizza', 'Margherita Overload Pizza', 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=600&q=80', 1, 1, 229, now - 0.8 * min, now - 0.8 * min);
  insertLine.run('ln-cc-4', 'grp-campus-crust', 'part-cc-meera', 'user-meera', 'cc-coffee', 'Iced Cold Coffee', 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80', 1, 1, 99, now - 0.4 * min, now - 0.4 * min);

  // GROUP 2: Ending soon! Grill Republic · Hostel Block A
  insertGroup.run(
    'grp-grill-fast',
    'Burgers & Shakes Study Break',
    'rest-grill-republic',
    'user-diya',
    'zone-north-hostel-a',
    'Matching',
    now - 7.5 * min,
    now + 2.5 * min,
    10,
    5,
    null,
    null,
    'Quick 10-min drop near Hostel A security desk.'
  );
  insertPart.run('part-gr-diya', 'grp-grill-fast', 'user-diya', now - 7.5 * min, 'host', 'active', 'Pending');
  insertPart.run('part-gr-kabir', 'grp-grill-fast', 'user-kabir', now - 6 * min, 'member', 'active', 'Pending');
  insertLine.run('ln-gr-1', 'grp-grill-fast', 'part-gr-diya', 'user-diya', 'gr-paneer', 'Crispy Paneer Wrap', 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80', 1, 1, 149, now - 7 * min, now - 7 * min);
  insertLine.run('ln-gr-2', 'grp-grill-fast', 'part-gr-kabir', 'user-kabir', 'gr-shake', 'Belgian Choco Shake', 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=600&q=80', 1, 1, 129, now - 5.5 * min, now - 5.5 * min);

  // GROUP 3: Wok & Roll Express · Hostel Block B (different zone to demonstrate zone compatibility check!)
  insertGroup.run(
    'grp-wok-b',
    'Momos & Noodles Midnight Squad',
    'rest-wok-and-roll',
    'user-rohan',
    'zone-north-hostel-b',
    'Matching',
    now - 3 * min,
    now + 7 * min,
    10,
    4,
    null,
    null,
    'Hostel B Reading Hall plaza drop.'
  );
  insertPart.run('part-wr-rohan', 'grp-wok-b', 'user-rohan', now - 3 * min, 'host', 'active', 'Pending');
  insertLine.run('ln-wr-1', 'grp-wok-b', 'part-wr-rohan', 'user-rohan', 'wr-momos', 'Crispy Chilli Momos', 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80', 1, 1, 139, now - 2.8 * min, now - 2.8 * min);

  // GROUP 4: South Spice Kitchen · Central Library Lawn
  insertGroup.run(
    'grp-dosa-lib',
    'Filter Coffee & Dosa Sprint',
    'rest-dosa-corner',
    'user-ananya',
    'zone-north-lib',
    'Matching',
    now - 4 * min,
    now + 6 * min,
    10,
    4,
    null,
    null,
    'Central Library lawn benches.'
  );
  insertPart.run('part-ss-ananya', 'grp-dosa-lib', 'user-ananya', now - 4 * min, 'host', 'active', 'Pending');
  insertLine.run('ln-ss-1', 'grp-dosa-lib', 'part-ss-ananya', 'user-ananya', 'ss-dosa', 'Mysore Masala Dosa', 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=600&q=80', 1, 1, 129, now - 3.9 * min, now - 3.9 * min);

  // GROUP 5: Active tracking order (Preparing!)
  insertGroup.run(
    'grp-biryani-live',
    'Sunday Biryani Club',
    'rest-biryani-atelier',
    'user-aarav',
    'zone-north-hostel-a',
    'Preparing',
    now - 24 * min,
    now - 14 * min,
    10,
    4,
    now - 14 * min,
    now - 10 * min,
    'Kitchen is packing individual labeled boxes!'
  );
  insertPart.run('part-hb-aarav', 'grp-biryani-live', 'user-aarav', now - 24 * min, 'host', 'active', 'Paid');
  insertPart.run('part-hb-diya', 'grp-biryani-live', 'user-diya', now - 22 * min, 'member', 'active', 'Paid');
  insertLine.run('ln-hb-1', 'grp-biryani-live', 'part-hb-aarav', 'user-aarav', 'hb-chicken', 'Hyderabadi Chicken Biryani', 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=600&q=80', 0, 1, 249, now - 23 * min, now - 23 * min);
  insertLine.run('ln-hb-2', 'grp-biryani-live', 'part-hb-diya', 'user-diya', 'hb-veg', 'Subz Dum Biryani', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80', 1, 1, 199, now - 21 * min, now - 21 * min);
  insertPayment.run('pay-hb-1', 'grp-biryani-live', 'part-hb-aarav', 'user-aarav', 286, 'Paid', 'Demo UPI', 'DEMO-UPI-849201', now - 11 * min);
  insertPayment.run('pay-hb-2', 'grp-biryani-live', 'part-hb-diya', 'user-diya', 234, 'Paid', 'Demo Card', 'DEMO-CRD-391044', now - 10.5 * min);

  // GROUP 6: Completed / Delivered past demo order
  insertGroup.run(
    'grp-cafe-past',
    'Exam Eve Caffeine Drop',
    'rest-bean-and-crumble',
    'user-meera',
    'zone-north-hostel-a',
    'Delivered',
    now - 180 * min,
    now - 170 * min,
    10,
    4,
    now - 170 * min,
    now - 166 * min,
    'Delivered smoothly to Hostel A desk.'
  );
  insertPart.run('part-bc-meera', 'grp-cafe-past', 'user-meera', now - 180 * min, 'host', 'active', 'Paid');
  insertPart.run('part-bc-aarav', 'grp-cafe-past', 'user-aarav', now - 178 * min, 'member', 'active', 'Paid');
  insertLine.run('ln-bc-1', 'grp-cafe-past', 'part-bc-meera', 'user-meera', 'bc-waffle', 'Nutella Crunch Waffle', 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&w=600&q=80', 1, 1, 159, now - 179 * min, now - 179 * min);
  insertLine.run('ln-bc-2', 'grp-cafe-past', 'part-bc-aarav', 'user-aarav', 'bc-frappe', 'Hazelnut Cold Frappe', 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=600&q=80', 1, 1, 129, now - 177 * min, now - 177 * min);
  insertPayment.run('pay-bc-1', 'grp-cafe-past', 'part-bc-meera', 'user-meera', 192, 'Paid', 'Demo UPI', 'DEMO-UPI-112233', now - 168 * min);
  insertPayment.run('pay-bc-2', 'grp-cafe-past', 'part-bc-aarav', 'user-aarav', 160, 'Paid', 'Demo UPI', 'DEMO-UPI-445566', now - 167 * min);
}
