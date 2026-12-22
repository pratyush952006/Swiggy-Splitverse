export interface Zone {
  id: string;
  name: string;
  campus_id: string;
  campus_name: string;
  landmark: string;
}

export interface User {
  id: string;
  display_name: string;
  campus_id: string;
  zone_id: string;
  college_name?: string;
  id_verified?: number;
  avatar_initials: string;
  avatar_color: string;
  created_at: number;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  eta_mins: number;
  distance_km: number;
  price_for_two: number;
  logo_emoji: string;
  image_url: string;
  offer_text: string;
  delivery_fee: number;
  supported_zones: string[];
  is_available: number;
  is_featured: number;
  active_group_count?: number;
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  is_veg: number;
  is_bestseller: number;
  rating: number;
  image_url: string;
}

export interface OrderLine {
  id: string;
  group_id: string;
  participant_id: string;
  user_id: string;
  menu_item_id: string;
  item_name: string;
  item_image: string;
  is_veg: number;
  quantity: number;
  unit_price: number;
  created_at: number;
  updated_at: number;
}

export interface Payment {
  id: string;
  group_id: string;
  participant_id: string;
  user_id: string;
  amount: number;
  status: 'Paid' | 'Pending' | 'Failed';
  method: string;
  provider_reference: string;
  created_at: number;
}

export interface Participant {
  id: string;
  group_id: string;
  user_id: string;
  display_name: string;
  avatar_initials: string;
  avatar_color: string;
  user_zone_id?: string;
  joined_at: number;
  role: 'host' | 'member';
  status: 'active' | 'left';
  payment_status: 'Paid' | 'Pending' | 'Failed';
}

export interface ParticipantSplit {
  participant_id: string;
  user_id: string;
  display_name: string;
  avatar_initials: string;
  avatar_color: string;
  role: 'host' | 'member';
  status: string;
  payment_status: 'Paid' | 'Pending' | 'Failed';
  payment: Payment | null;
  item_count: number;
  items: OrderLine[];
  item_subtotal: number;
  tax: number;
  platform_fee: number;
  allocated_delivery_fee: number;
  solo_delivery_fee: number;
  estimated_savings: number;
  final_total: number;
}

export interface SplitBreakdown {
  allocation_rule: string;
  is_estimate: boolean;
  delivery_fee_base: number;
  tax_rate: number;
  platform_fee_per_user: number;
  active_participant_count: number;
  group_food_subtotal: number;
  group_tax_total: number;
  group_platform_fee_total: number;
  group_delivery_allocated: number;
  group_grand_total: number;
  solo_delivery_equivalent: number;
  total_estimated_savings: number;
  participants: ParticipantSplit[];
}

export type GroupStatus =
  | 'Matching'
  | 'Locked'
  | 'Checkout'
  | 'Confirmed'
  | 'Preparing'
  | 'Out for delivery'
  | 'Delivered'
  | 'Expired'
  | 'Cancelled';

export interface GroupOrder {
  id: string;
  title: string;
  restaurant_id: string;
  restaurant_name: string;
  restaurant_cuisine: string;
  restaurant_rating: number;
  restaurant_eta_mins: number;
  restaurant_distance_km: number;
  restaurant_image: string;
  restaurant_emoji: string;
  restaurant_offer: string;
  restaurant_delivery_fee: number;
  host_id: string;
  host_name: string;
  host_initials: string;
  zone_id: string;
  zone_name: string;
  campus_name: string;
  zone_landmark: string;
  status: GroupStatus;
  created_at: number;
  expires_at: number;
  duration_mins: number;
  capacity: number;
  locked_at: number | null;
  confirmed_at: number | null;
  note: string;
  server_time: number;
  is_locked: boolean;
  joined_count: number;
  is_full: boolean;
  item_preview: string[];
  participants: Participant[];
  order_lines: OrderLine[];
  payments: Payment[];
  split: SplitBreakdown;
}

export interface BootstrapMetrics {
  total_groups: number;
  active_groups: number;
  conversion_rate: number;
  avg_participants: number;
  avg_match_mins: number;
  est_fee_saved_per_user: number;
}

export type PageRoute =
  | { name: 'onboarding' }
  | { name: 'home' }
  | { name: 'create'; restaurantId?: string }
  | { name: 'group'; groupId: string }
  | { name: 'checkout'; groupId: string }
  | { name: 'payment'; groupId: string }
  | { name: 'tracking'; groupId: string }
  | { name: 'orders' };
