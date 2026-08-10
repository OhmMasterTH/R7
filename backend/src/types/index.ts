export type RoleCode = 'super_admin' | 'admin' | 'staff' | 'cashier' | 'checker' | 'member';

export interface Role {
  id: number;
  code: RoleCode;
  name: string;
}

export interface User {
  id: number;
  email: string | null;
  password_hash: string | null;
  full_name: string;
  phone: string | null;
  avatar: string | null;
  role_id: number;
  provider: string;
  provider_id: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface UserWithRole extends User {
  role_code: RoleCode;
  role_name: string;
}

export interface Member {
  id: number;
  user_id: number | null;
  member_no: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  address: string | null;
  birth_date: string | null;
  tier_id: number | null;
  total_points: number;
  qr_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface MemberTier {
  id: number;
  code: string;
  name: string;
  min_points: number;
  discount_percent: number;
  color: string;
}

export interface RoundTemplateSlot {
  label: string;
  start_time: string;
  end_time: string | null;
  price: number;
  capacity: number;
}

export interface Event {
  id: number;
  type: 'exhibition' | 'workshop' | 'event';
  exhibition_kind: 'permanent' | 'special' | null;
  round_template: string | null;
  title: string;
  slug: string | null;
  subtitle: string | null;
  description: string | null;
  category: string | null;
  image: string | null;
  banner: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
  instructor: string | null;
  price: number;
  capacity: number;
  venue: string | null;
  is_featured: number;
  created_at: string;
  updated_at: string;
}

export interface EventRound {
  id: number;
  event_id: number;
  date: string;
  start_time: string | null;
  end_time: string | null;
  label: string | null;
  price: number;
  capacity: number;
  booked: number;
  status: string;
}

export interface Booking {
  id: number;
  booking_no: string;
  member_id: number | null;
  user_id: number | null;
  booking_type: 'individual' | 'family' | 'group';
  group_type: string | null;
  group_name: string | null;
  title: string;
  status: string;
  total_amount: number;
  discount: number;
  coupon_code: string | null;
  payment_status: string;
  visitor_count: number;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  special_request: string | null;
  admin_note: string | null;
  expires_at: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Ticket {
  id: number;
  ticket_no: string;
  booking_id: number;
  event_id: number | null;
  event_round_id: number | null;
  visitor_name: string | null;
  visitor_email: string | null;
  status: 'unused' | 'used' | 'cancelled' | 'expired';
  qr_uuid: string | null;
  issued_at: string;
  used_at: string | null;
}

export interface Product {
  id: number;
  name: string;
  slug: string | null;
  description: string | null;
  category_id: number | null;
  price: number;
  compare_price: number | null;
  image: string | null;
  stock: number;
  status: string;
  is_featured: number;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: number;
  order_no: string;
  member_id: number | null;
  user_id: number | null;
  status: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon_code: string | null;
  payment_status: string;
  recipient: string | null;
  phone: string | null;
  address: string | null;
  tracking_no: string | null;
  carrier: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WaitingListEntry {
  id: number;
  event_id: number;
  event_round_id: number | null;
  member_id: number | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  quantity: number;
  status: string;
  position: number | null;
  reserved_until: string | null;
  created_at: string;
}
