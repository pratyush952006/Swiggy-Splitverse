// Core business logic & server-side rules for Swiggy SplitVerse (Demo Prototype)
// Enforces: compatibility, ownership, timer lock-in, and transparent fee allocation.

export const DELIVERY_FEE_BASE = 40; // Demo base delivery fee in INR
export const PLATFORM_FEE_PER_USER = 5; // Demo platform fee per participant in INR
export const TAX_RATE = 0.05; // Demo 5% GST estimate on personal item subtotal

export const GROUP_STATUSES = [
  'Matching',
  'Locked',
  'Checkout',
  'Confirmed',
  'Preparing',
  'Out for delivery',
  'Delivered',
];

export const TERMINAL_STATUSES = ['Delivered', 'Expired', 'Cancelled'];

/**
 * Masks a display name for privacy (e.g., "Aarav Sharma" -> "Aarav S.")
 * Never exposes full surnames, room numbers, or contact info.
 */
export function maskDisplayName(rawName) {
  const clean = String(rawName || 'Student').trim().replace(/\s+/g, ' ');
  const parts = clean.split(' ');
  if (parts.length === 1) return parts[0].slice(0, 18);
  const first = parts[0].slice(0, 16);
  const lastInitial = parts[parts.length - 1][0]?.toUpperCase() || '';
  return `${first} ${lastInitial}.`;
}

export function getInitials(rawName) {
  const parts = String(rawName || 'ST').trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

/**
 * MVP compatibility rule:
 * Same restaurant AND same delivery zone required.
 * Restaurant mismatch must ALWAYS prevent joining the group.
 */
export function checkCompatibility(group, restaurantId, zoneId) {
  if (restaurantId && group.restaurant_id !== restaurantId) {
    return {
      ok: false,
      code: 'RESTAURANT_MISMATCH',
      message: 'Restaurant mismatch: you can only join a group ordering from the same restaurant.',
    };
  }
  if (zoneId && group.zone_id !== zoneId) {
    return {
      ok: false,
      code: 'ZONE_MISMATCH',
      message: 'Delivery zone mismatch: this group delivers to a different campus zone.',
    };
  }
  return { ok: true };
}

/**
 * Calculates per-participant price breakdown transparently.
 * IMPORTANT: Never splits food costs equally!
 * Personal amount = personal item subtotal + personal GST (5% est.) + platform fee (₹5)
 *                 + allocated shared delivery fee (demo equal split among active participants).
 */
export function calculateSplitBreakdown({ participants, orderLines, paymentsByParticipant, deliveryFeeBase = DELIVERY_FEE_BASE }) {
  // Count active participants (those who haven't left/cancelled)
  const activeParticipants = participants.filter((p) => p.status !== 'left');
  const activeCount = Math.max(activeParticipants.length, 1);

  // Equal delivery-fee share estimate among active participants (rounded cleanly to INR)
  const baseShare = Math.floor(deliveryFeeBase / activeCount);
  const remainder = deliveryFeeBase - baseShare * activeCount;

  let groupFoodSubtotal = 0;
  let groupTaxTotal = 0;
  let groupPlatformFeeTotal = 0;
  let groupDeliveryAllocated = 0;
  let groupGrandTotal = 0;

  const participantBreakdowns = activeParticipants.map((p, idx) => {
    const lines = orderLines.filter((l) => l.participant_id === p.id);
    const itemSubtotal = lines.reduce((sum, l) => sum + Number(l.unit_price) * Number(l.quantity), 0);
    const itemCount = lines.reduce((sum, l) => sum + Number(l.quantity), 0);

    const tax = Math.round(itemSubtotal * TAX_RATE);
    const platformFee = lines.length > 0 ? PLATFORM_FEE_PER_USER : 0;
    const allocatedDeliveryFee = baseShare + (idx < remainder ? 1 : 0);
    const soloDeliveryFee = deliveryFeeBase;
    const estimatedSavings = Math.max(0, soloDeliveryFee - allocatedDeliveryFee);
    const finalTotal = itemSubtotal + tax + platformFee + allocatedDeliveryFee;

    groupFoodSubtotal += itemSubtotal;
    groupTaxTotal += tax;
    groupPlatformFeeTotal += platformFee;
    groupDeliveryAllocated += allocatedDeliveryFee;
    groupGrandTotal += finalTotal;

    const latestPayment = paymentsByParticipant.get(p.id) || null;

    return {
      participant_id: p.id,
      user_id: p.user_id,
      display_name: p.display_name,
      avatar_initials: p.avatar_initials,
      avatar_color: p.avatar_color,
      role: p.role,
      status: p.status,
      payment_status: p.payment_status,
      payment: latestPayment,
      item_count: itemCount,
      items: lines,
      item_subtotal: itemSubtotal,
      tax,
      platform_fee: platformFee,
      allocated_delivery_fee: allocatedDeliveryFee,
      solo_delivery_fee: soloDeliveryFee,
      estimated_savings: estimatedSavings,
      final_total: finalTotal,
    };
  });

  const soloGroupDeliveryCost = activeCount * deliveryFeeBase;
  const totalEstimatedSavings = Math.max(0, soloGroupDeliveryCost - deliveryFeeBase);

  return {
    allocation_rule: `Demo estimate: each participant pays their OWN items + 5% est. GST + ₹${PLATFORM_FEE_PER_USER} platform fee + equal share of ₹${deliveryFeeBase} delivery fee split across ${activeCount} participant${activeCount === 1 ? '' : 's'}. Food costs are never split equally.`,
    is_estimate: true,
    delivery_fee_base: deliveryFeeBase,
    tax_rate: TAX_RATE,
    platform_fee_per_user: PLATFORM_FEE_PER_USER,
    active_participant_count: activeCount,
    group_food_subtotal: groupFoodSubtotal,
    group_tax_total: groupTaxTotal,
    group_platform_fee_total: groupPlatformFeeTotal,
    group_delivery_allocated: groupDeliveryAllocated,
    group_grand_total: groupGrandTotal,
    solo_delivery_equivalent: soloGroupDeliveryCost,
    total_estimated_savings: totalEstimatedSavings,
    participants: participantBreakdowns,
  };
}
