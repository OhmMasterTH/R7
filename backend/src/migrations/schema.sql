-- Museum Management Platform schema (SQLite)

CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE,
  password_hash TEXT,
  full_name TEXT NOT NULL,
  phone TEXT,
  avatar TEXT,
  role_id INTEGER NOT NULL REFERENCES roles(id),
  provider TEXT DEFAULT 'email',
  provider_id TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS member_tiers (
  id INTEGER PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  min_points INTEGER DEFAULT 0,
  discount_percent INTEGER DEFAULT 0,
  color TEXT DEFAULT '#9CA3AF'
);

CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER UNIQUE REFERENCES users(id),
  member_no TEXT UNIQUE NOT NULL,
  first_name TEXT,
  last_name TEXT,
  phone TEXT,
  address TEXT,
  birth_date TEXT,
  tier_id INTEGER REFERENCES member_tiers(id),
  total_points INTEGER DEFAULT 0,
  qr_token TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS member_points (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members(id),
  amount INTEGER NOT NULL,
  source TEXT,
  reference_type TEXT,
  reference_id INTEGER,
  note TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK(type IN ('exhibition','workshop','event')),
  exhibition_kind TEXT CHECK(exhibition_kind IN ('permanent','special')),
  round_template TEXT,
  title TEXT NOT NULL,
  slug TEXT UNIQUE,
  subtitle TEXT,
  description TEXT,
  category TEXT,
  image TEXT,
  banner TEXT,
  status TEXT DEFAULT 'published',
  start_date TEXT,
  end_date TEXT,
  instructor TEXT,
  price REAL DEFAULT 0,
  capacity INTEGER DEFAULT 0,
  venue TEXT,
  is_featured INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS event_rounds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id),
  date TEXT NOT NULL,
  start_time TEXT,
  end_time TEXT,
  label TEXT,
  price REAL DEFAULT 0,
  capacity INTEGER DEFAULT 0,
  booked INTEGER DEFAULT 0,
  status TEXT DEFAULT 'open',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_no TEXT UNIQUE NOT NULL,
  member_id INTEGER REFERENCES members(id),
  user_id INTEGER REFERENCES users(id),
  booking_type TEXT CHECK(booking_type IN ('individual','family','group')),
  group_type TEXT,
  group_name TEXT,
  title TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  total_amount REAL DEFAULT 0,
  discount REAL DEFAULT 0,
  coupon_code TEXT,
  payment_status TEXT DEFAULT 'unpaid',
  visitor_count INTEGER DEFAULT 0,
  contact_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  special_request TEXT,
  admin_note TEXT,
  expires_at TEXT,
  paid_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS booking_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  event_id INTEGER NOT NULL REFERENCES events(id),
  event_round_id INTEGER NOT NULL REFERENCES event_rounds(id),
  quantity INTEGER DEFAULT 1,
  unit_price REAL DEFAULT 0,
  line_total REAL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS booking_visitors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  name TEXT,
  email TEXT,
  phone TEXT,
  ticket_id INTEGER REFERENCES tickets(id)
);

CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_no TEXT UNIQUE NOT NULL,
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  event_id INTEGER,
  event_round_id INTEGER,
  visitor_name TEXT,
  visitor_email TEXT,
  status TEXT DEFAULT 'unused',
  qr_uuid TEXT UNIQUE,
  issued_at TEXT DEFAULT (datetime('now')),
  used_at TEXT
);

CREATE TABLE IF NOT EXISTS ticket_qr (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id),
  payload TEXT,
  image TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  payment_no TEXT UNIQUE NOT NULL,
  booking_id INTEGER REFERENCES bookings(id),
  order_id INTEGER REFERENCES orders(id),
  amount REAL NOT NULL,
  method TEXT,
  status TEXT DEFAULT 'pending',
  ref TEXT,
  paid_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id),
  booking_id INTEGER,
  member_id INTEGER,
  checkin_by INTEGER REFERENCES users(id),
  status TEXT,
  location TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS waiting_lists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER NOT NULL REFERENCES events(id),
  event_round_id INTEGER REFERENCES event_rounds(id),
  member_id INTEGER REFERENCES members(id),
  name TEXT,
  email TEXT,
  phone TEXT,
  quantity INTEGER DEFAULT 1,
  status TEXT DEFAULT 'waiting',
  position INTEGER,
  reserved_until TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS product_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  description TEXT,
  category_id INTEGER REFERENCES product_categories(id),
  price REAL DEFAULT 0,
  compare_price REAL,
  image TEXT,
  stock INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active',
  is_featured INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS coupons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  type TEXT CHECK(type IN ('percent','fixed')),
  value REAL,
  min_order REAL DEFAULT 0,
  max_use INTEGER DEFAULT 0,
  used_count INTEGER DEFAULT 0,
  starts_at TEXT,
  expires_at TEXT,
  scope TEXT DEFAULT 'shop',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT UNIQUE NOT NULL,
  member_id INTEGER REFERENCES members(id),
  user_id INTEGER REFERENCES users(id),
  status TEXT DEFAULT 'pending',
  subtotal REAL DEFAULT 0,
  discount REAL DEFAULT 0,
  shipping REAL DEFAULT 0,
  total REAL DEFAULT 0,
  coupon_code TEXT,
  payment_status TEXT DEFAULT 'unpaid',
  recipient TEXT,
  phone TEXT,
  address TEXT,
  tracking_no TEXT,
  carrier TEXT,
  paid_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER,
  product_name TEXT,
  unit_price REAL,
  quantity INTEGER,
  line_total REAL
);

CREATE TABLE IF NOT EXISTS news (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  slug TEXT UNIQUE,
  summary TEXT,
  content TEXT,
  image TEXT,
  published_at TEXT,
  status TEXT DEFAULT 'published',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  member_id INTEGER,
  channel TEXT,
  type TEXT,
  title TEXT,
  body TEXT,
  status TEXT DEFAULT 'pending',
  sent_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  group_name TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  action TEXT,
  entity TEXT,
  entity_id INTEGER,
  meta TEXT,
  ip TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_id TEXT,
  user_id INTEGER,
  event TEXT,
  category TEXT,
  label TEXT,
  page TEXT,
  properties TEXT,
  session_id TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_analytics_event ON analytics_events(event);
CREATE INDEX IF NOT EXISTS idx_analytics_visitor ON analytics_events(visitor_id);
CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events(created_at);

CREATE INDEX IF NOT EXISTS idx_events_type ON events(type);
CREATE INDEX IF NOT EXISTS idx_rounds_event ON event_rounds(event_id);
CREATE INDEX IF NOT EXISTS idx_rounds_date ON event_rounds(date);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_member ON bookings(member_id);
CREATE INDEX IF NOT EXISTS idx_tickets_booking ON tickets(booking_id);
CREATE INDEX IF NOT EXISTS idx_tickets_qr ON tickets(qr_uuid);
CREATE INDEX IF NOT EXISTS idx_waiting_round ON waiting_lists(event_round_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_orders_member ON orders(member_id);
CREATE INDEX IF NOT EXISTS idx_points_member ON member_points(member_id);
