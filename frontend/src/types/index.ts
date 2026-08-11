export type RoleCode = 'super_admin' | 'admin' | 'staff' | 'cashier' | 'checker' | 'member';

export interface User {
  id: number;
  email: string | null;
  full_name: string;
  phone: string | null;
  avatar: string | null;
  provider: string;
  role: RoleCode;
  role_name: string;
}

export interface MemberTier {
  id: number;
  code: string;
  name: string;
  min_points: number;
  discount_percent: number;
  color: string;
}

export interface Member {
  id: number;
  member_no: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  address: string | null;
  birth_date: string | null;
  tier_id: number | null;
  total_points: number;
  qr_token: string | null;
  created_at?: string;
  user?: { id: number; email: string | null; full_name: string; phone: string | null; avatar: string | null; provider: string } | null;
  tier?: MemberTier | null;
  next_tier?: MemberTier | null;
  tiers?: MemberTier[];
  points_history?: PointLog[];
}

export interface PointLog {
  id: number;
  member_id: number;
  amount: number;
  source: string;
  reference_type: string | null;
  note: string | null;
  created_at: string;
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

export interface RoundTemplateSlot {
  label: string;
  start_time: string;
  end_time: string | null;
  price: number;
  capacity: number;
}

export interface MuseumEvent {
  id: number;
  type: 'exhibition' | 'workshop' | 'event';
  exhibition_kind?: 'permanent' | 'special' | null;
  round_template?: RoundTemplateSlot[] | null;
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
  rounds?: EventRound[];
}

export interface BookingItemDetail {
  event_id: number;
  event_round_id: number;
  event_title: string;
  event_type: string;
  date: string | null;
  time: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  remaining: number;
}

export interface BookingCalendarEntry {
  item_id: number;
  booking_id: number;
  event_id: number;
  event_round_id: number | null;
  quantity: number;
  unit_price: number;
  line_total: number;
  date: string | null;
  start_time: string | null;
  end_time: string | null;
  round_label: string | null;
  event_title: string;
  event_type: string;
  booking_no: string;
  booking_title: string;
  booking_status: string;
  booking_type: string;
  visitor_count: number;
  total_amount: number;
  contact_name: string | null;
  contact_email: string | null;
}

export interface PriceBreakdown {
  subtotal: number;
  member_discount: number;
  coupon_discount: number;
  points_used: number;
  points_discount: number;
  total: number;
  details?: BookingItemDetail[];
  items_count?: number;
}

export interface Booking {
  id: number;
  booking_no: string;
  booking_type: 'individual' | 'family' | 'group';
  group_type: string | null;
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
  created_at: string;
  items?: unknown[];
  visitors?: unknown[];
  tickets?: Ticket[];
}

export interface Ticket {
  id: number;
  ticket_no: string;
  booking_id: number;
  visitor_name: string | null;
  status: string;
  qr_uuid: string | null;
  event_title?: string;
  date?: string | null;
  qr_image?: string;
  qr_payload?: string;
  booking_no?: string;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  category_id: number | null;
  category_name?: string | null;
  price: number;
  compare_price: number | null;
  image: string | null;
  stock: number;
  status: string;
  is_featured: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  product_count?: number;
}

export interface Order {
  id: number;
  order_no: string;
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
  created_at: string;
  items?: OrderItem[];
}

export interface OrderItem {
  id: number;
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface DashboardData {
  cards: {
    today_visitors: number;
    today_bookings: number;
    today_sales: number;
    pending_approval: number;
    waiting_list: number;
    total_members: number;
    total_revenue: number;
  };
  charts: {
    revenue_by_day: Array<{ date: string; value: number }>;
    bookings_by_day: Array<{ date: string; value: number }>;
    visitors_by_day: Array<{ date: string; value: number }>;
    monthly_revenue: Array<{ month: string; value: number }>;
    top_exhibitions: Array<{ title: string; value: number }>;
    top_workshops: Array<{ title: string; value: number }>;
    top_products: Array<{ title: string; value: number }>;
    sales_by_status: Array<{ status: string; value: number }>;
  };
}

export interface NewsItem {
  id: number;
  title: string;
  slug: string | null;
  summary: string | null;
  content: string | null;
  image: string | null;
  published_at: string | null;
  status: string;
}

export interface WaitingEntry {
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
  redeem_token?: string | null;
  created_at: string;
  event_title?: string;
}
