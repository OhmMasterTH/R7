# Museum Management Platform

ระบบจัดการพิพิธภัณฑ์ (แพลตฟอร์มจองนิทรรศการ) สำหรับพิพิธภัณฑ์พระราชปกครองของสถาบันพระปกเกล้า — **Monorepo** ที่มี Backend (Express + SQLite) และ Frontend (React + Vite) แยกกันอยู่คนละโฟลเดอร์

> เกณฑ์โครงการ อ้างอิง `blueprint.txt` และ `skill.txt` ในโฟลเดอร์ราก

---

## สารบัญ

- [ภาพรวมระบบ](#ภาพรวมระบบ)
- [เทคโนโลยี](#เทคโนโลยี)
- [โครงสร้างโปรเจกต์](#โครงสร้างโปรเจกต์)
- [วิธีรัน](#วิธีรัน)
- [บัญชีทดลอง](#บัญชีทดลอง)
- [ฟีเจอร์ฝั่งสาธารณะ (Public)](#ฟีเจอร์ฝั่งสาธารณะ-public)
- [ระบบสมาชิกและคะแนนสะสม](#ระบบสมาชิกและคะแนนสะสม)
- [ระบบหลังบ้าน (Admin)](#ระบบหลังบ้าน-admin)
- [กฎการจอง (Booking Rules)](#กฎการจอง-booking-rules)
- [Database Schema](#database-schema)
- [API Endpoints](#api-endpoints)
- [งานที่ปรับปรุงล่าสุด](#งานที่ปรับปรุงล่าสุด)
- [จุดที่ยังไม่ได้ทำ (Gap vs Blueprint)](#จุดที่ยังไม่ได้ทำ-gap-vs-blueprint)

---

## ภาพรวมระบบ

ระบบจัดการพิพิธภัณฑ์ประกอบด้วย:

- 🎫 ระบบจองนิทรรศการ / เวิร์กชอป (หลายรอบ, หลายกิจกรรมใน 1 การจอง)
- 👨‍👩‍👧 ประเภทการจอง: บุคคลธรรมดา (ล็อก 1 คน) / ครอบครัว / กลุ่ม (อนุมัติโดยเจ้าหน้าที่)
- 📋 Waiting List เมื่อที่นั่งเต็ม
- ♛ ระบบสมาชิก + สะสมคะแนน + ระดับสมาชิก (tier)
- 🔳 QR Ticket + ระบบเช็คอิน ณ จุดเข้าชม
- 🛍 ร้านค้าออนไลน์ (สินค้าที่ระลึก, คูปอง, ลัง, เช็คเอาท์, ประวัติออเดอร์)
- 🛠 ระบบหลังบ้าน (แดชบอร์ด, CRUD นิทรรศการ/รอบ/สินค้า/คูปอง/ข่าว, อนุมัติกลุ่ม, เช็คอิน, รายงาน)

---

## เทคโนโลยี

| ส่วน | อุปกรณ์ |
| --- | --- |
| **Frontend** | React 19, Vite, TypeScript, TailwindCSS, React Router v7, TanStack Query, Zustand, Framer Motion, Chart.js, html5-qrcode, FullCalendar, XLSX, jspdf |
| **Backend** | Node.js, Express, SQLite (`node:sqlite`), JWT, Multer, Nodemailer, QRCode, PDFKit (pdfkit), XLSX |
| **Database** | SQLite (WAL + foreign keys ON) |
| **อื่นๆ** | REST API, Repository + Service Layer, Role-Based Auth (JWT), Error handling, Logging |

---

## โครงสร้างโปรเจกต์

```
pok9/
├── backend/                 ← API (Express + SQLite)
│   └── src/
│       ├── server.ts        # express app, migrate(), listen
│       ├── config.ts        # env config (port, db, smtp, social…)
│       ├── routes/          # index.ts — ทุกเส้นทาง API
│       ├── controllers/     # จัดการ request/response
│       ├── services/        # ธุรกิจ (booking, shop, member, auth, report)
│       ├── repositories/    # ดึงข้อมูลจาก DB (repo pattern)
│       ├── database/        # db.ts (node:sqlite, migrate)
│       ├── migrations/      # schema.sql (DDL ทั้งหมด)
│       ├── middleware/      # auth (JWT), upload, error
│       ├── utils/           # qr, pdf, email, sms, excel, ids, jwt
│       ├── seed/            # ข้อมูลทดลอง (npm run seed)
│       ├── data/museam.db   # ไฟล์ SQLite
│       └── uploads/         # รูปที่อัปโหลด
└── frontend/                # React (Vite)
    └── src/
        ├── components/      # ui.tsx, Navbar, Footer, Toast, EventCard…
        ├── layouts/         # AdminLayout, PublicLayout
        ├── pages/           # หน้าสาธารณะ + admin/ (Dashboard, AdminEvents…)
        ├── stores/          # auth store (Zustand), cart store
        ├── api/             # axios client + memberApi/bookingApi/adminApi…
        ├── types/           # type ที่ใช้ร่วมกัน
        └── utils/           # format (THB, date, status), imageSrc
```

---

## วิธีรัน

Requires Node.js ≥ 22 (ใช้ `node:sqlite` experimental)

### รันพร้อมกัน (root monorepo)

```bash
npm install              # ติดตั้ง concurrently (root) พร้อม dependencies ของ backend + frontend
npm run seed             # ใส่ข้อมูลทดลองลง database
npm run dev              # รัน server + client พร้อมกัน
npm run typecheck        # typecheck ทั้ง backend + frontend
```

> ทางลัด: รัน `npm install --prefix backend && npm install --prefix frontend` แยกเองได้ถ้าไม่ต้องการ root script

### แยกส่วน

**Backend**

```bash
cd backend
npm install
npm run seed        # ใส่ข้อมูลทดลองลง database
npm run dev         # http://localhost:5000/api
```

**Frontend**

```bash
cd frontend
npm install
npm run dev         # http://localhost:5173
```

### ตรวจ typecheck

```bash
cd backend  && npm run typecheck
cd frontend && npm run typecheck
```

> ค่าจาก `backend/.env` (ทั้งหมดไม่บังคับ): `PORT`, `JWT_SECRET`, `DB_FILE`, `FRONTEND_URL`, `SMTP_*`, `SMS_*`, `PROMPTPAY_ID`, `BANK_*`, `GOOGLE_CLIENT_ID/SECRET`, `FACEBOOK_APP_ID/SECRET`, `LINE_CHANNEL_ID/SECRET`

---

## บัญชีทดลอง

| บทบาท | อีเมล | รหัส | สิทธิ์ |
| --- | --- | --- | --- |
| Super Admin | `admin@museam.local` | `Admin1234` | ทุกอย่าง |
| Admin | `admin@example.com` | `Admin1234` | จัดการระบบ |
| สมาชิก | `member@example.com` | `Member1234` | สมชาย ใจดี, มี 120 pts |

> สมาชิกทุกบัญชีที่ register จะถูกสร้าง member record + โบนัส 50 คะแนนทันที

---

## ฟีเจอร์สาธารณะ (Public)

- **Home**: Hero, นิทรรศการ Featured, เวิร์กชอป featured, สินค้า, ข่าว, สมาชิก
- **Exhibitions / Workshops / Events**: รายการ + รายละเอียด + เลือกรอบ + ดูที่นั่งเหลือ
- **Booking Flow** (`/booking?event=&round=`): เลือกกิจกรรม → เลือกรอบ → ประเภท → ผู้ร่วม → Contact → ยืนยัน → ชำระเงิน → ตั๋ว QR / PDF
- **Shop** (`/shop`): หมวด, ค้นหา, Cart, Checkout, MyOrders
- **News, Contact, Membership, Member Profile, My Booking, My Orders**

## ระบบสมาชิกและคะแนนสะสม

- Register/Login (email), Social login (Google พร้อมรองรับ Facebook/LINE)
- ระดับสมาชิก (Tier): Silver → Gold → Platinum → VIP ขึ้นอยู่กับจุด
- 100 คะแนน = 10 บาท หักตอนจอง/สั่งสินค้า
- สมาชิกรับส่วนลด (discount_percent ตาม Tier) ที่คำนวณใน `computePrice()`
- QR Card สมาชิก
- เข้า-ออก (Check-in) ให้คะแนน

## ระบบหลังบ้าน (Admin)

`/admin` (Role: super_admin/admin/staff/cashier/checker)

- Dashboard:  stats + Charts (Visitor/Booking/Revenue...)
- การจัดการ Events + Rounds (CRUD, price, capacity, status) — ลบแบบ cascade
- AdminBookings: ตาราง + **มุมมองปฏิทิน** (FullCalendar: เดือน/สัปดาห์/วัน, ระบายสีตามสถานะ booking, คลิกเปิดรายละเอียด, กรองตามสถานะ/ช่วงวันที่), อนุมัติ/ปฏิเสธกลุ่ม, ยกเลิก, คืนเงิน
- Checkin: สแกน QR, ต่อรายการ, บันทึก log
- Waiting List: คิว
- Members / Users / Roles
- Products / Categories / Coupons: CRUD + ตรวจสอบสต็อก
- Orders: ดู/อัพเดต
- News: CRUD
- Reports: bookings, checkins, sales, waiting, points (CSV export frontend)
- Settings: profile พิพิธภัณฑ์, SMTP, ช่องทางชำระเงิน, social login
- Activity Logs

## กฎการจอง (Booking Rules)

- **บุคคลทั่วไป** → ล็อก **1 คน** เสมอ (ไม่มีปุ่ม + / −)
- **ครอบครัว / กลุ่ม** → คนแรกของทุกรอบ = **ผู้จองเอง** (ไม่ต้องกรอกซ้ำ) จะสร้างรายชื่อผู้ร่วมเพิ่ม (คนที่ 2+) ซึ่งผูกอยู่กับรอบนั้นโดยตรง
- ยอดผู้ร่วมทั้งหมด = ผลรวมจำนวนคนของทุกรอบ (ราคาคำนวณตามจำนวนคนจริง)
- เพิ่มเกินที่ว่างของรอบไม่ได้ (stepper/Excel ตรวจ `remaining`)
- กลุ่ม (group) ต้องผ่านการ **อนุมัติจากเจ้าหน้าที่** ก่อนชำระเงิน; ประเภท "องค์กร/อื่นๆ" ต้องกรอก **ชื่อคณะ/หน่วยงาน** (`group_name`)
- จองได้หลายรอบ/หลายกิจกรรมในครั้งเดียว แต่ blueprint กำหนดให้ตรวจสอบเวลาทับซ้อน (validate time conflict) — **ยังไม่ได้ทำ**
- คูปอง / คะแนน / discount → แสดงสดทุกครั้ง (preview เปิดสดแม้หลังสร้างการจอง) ทั้งการ์ดสรุปและหน้าชำระเงิน

## Database Schema

SQLite, `PRAGMA foreign_keys = ON`, WAL. ตาราง 24 ตารางจาก `backend/src/migrations/schema.sql`:

- `roles`, `users`, `member_tiers`, `members`, `member_points`
- `events`, `event_rounds`
- `bookings`, `booking_items`, `booking_visitors`
- `tickets`, `ticket_qr`, `payments`, `checkins`, `waiting_lists`
- `product_categories`, `products`, `coupons`, `orders`, `order_items`
- `news`, `notifications`, `settings`, `activity_logs`

FK ลำดับสำคัญ: `ticket_qr → tickets → booking_items/checkins → bookings → payments`, `booking_visitors ↔ booking/ticket`, `waiting_lists ↔ event/round`

## API Endpoints

ใช้ prefix `/api` รูปแบบ `{ success, data }` / `{ success, error }`

### สาธารณะ
`GET /health` · `GET /settings/profile` · `GET /news`, `/news/:slug` · `GET /tiers` · `GET /events`, `GET /event-categories`, `GET /events/:slug` · `GET /shop/categories|products|products/:id` · `POST /shop/cart/summary`

**Auth**: `POST /auth/register|login|social|google` · `GET /auth/social-links` · `GET /auth/me`

**Member (ต้อง login)**: `GET/PUT /member/profile` · `PUT /member/change-password` · `GET /member/points|bookings|orders|qr-card|notifications`

**การจอง (ต้อง login)**: `POST /booking/preview` · `POST /booking` · `GET /booking/group/template` · `POST /booking/group/upload` · `GET /booking/my` · `GET /booking/:bookingNo` · `POST /booking/:bookingNo/cancel|pay` · `GET /booking/:bookingNo/ticket/:ticketId/pdf` · `POST /waiting` · `GET /waiting/my`

**Shop (ต้อง login)**: `POST /shop/checkout` · `GET /shop/orders` · `GET /shop/orders/:orderNo` · `POST /shop/orders/:orderNo/pay` · `POST /upload/image|file`

**Admin (role gated)**: `/admin/dashboard` · `/admin/bookings` (list/detail/approve/reject/cancel/refund) · `/admin/tickets/:id` (detail/regenerate) · `/admin/checkin/scan|logs` · `/admin/waiting` · `/admin/members` · `/admin/users|roles` · `/admin/events` (+ rounds) · `/admin/products|categories|coupons|orders` · `/admin/news` · `/admin/reports/*` (bookings/checkins/sales/waiting/points/export) · `/admin/settings` · `/admin/notification/test` · `/admin/group/upload` · `/admin/activity`

Role ที่ตั้งอ้างอิงใน `backend/src/routes/index.ts` : STAFF = super_admin/admin/staff/cashier/checker, MANAGER = super_admin/admin

---

## งานที่ปรับล่าสุด (Recent Work — ใช้กับโค้ดปัจจุบัน)

- **BookingFlow ปรับใหม่**: 2 ขั้นจริง (activity → payment → done), ดีไซน์การ์ดสรุปตั๋วแบบ ticket-stub (แถบสีแดงทอง + เส้นประ), section หมายเลข 1-4, sticky aside ตลอดการเลื่อน (`lg:sticky lg:top-24`)
- **การเลือกกิจกรรมเพิ่ม**: เลือกนิทรรศการ (event) ก่อน → แล้วเลือกรอบ (grouped)
- **กฎผู้ร่วม 4 ข้อ** (ดูด้านบน) + Excel import ตรวจ `canAdd`
- **ส่วนข้อมูลติดต่อ**: อีเมลเดียวต่อการจอง ("อีเมลรับตั๋ว / QR Code") ส่งไปยังอีเมลผู้จอง
- **ชื่อคณะ/หน่วยงาน** สำหรับ group "อื่นๆ" → บันทึกในคอลัมน์ `bookings.group_name`
- **การชำระเงิน 3 การ์ด** (PromptPay / บัตรเครดิต / Mobile Banking) พร้อมไอคอน
- **การแสดงเวลา** ในรายการรอบ (แบบ `9 ส.ค. · รอบเช้า 1 · 09:00–12:00 น.`)
- **บั๊กที่แก้**: ราคาไม่สด (preview ถูกปิดหลังสร้างการจอง), การจองไม่โผล่ใน "การจองของฉัน" สำหรับผู้ใช้ที่ไม่ได้เป็นสมาชิก (fallback ตาม user_id)

---

## จุดที่ยังไม่ได้ทำ (Gap vs Blueprint)

จากตรวจสอบ blueprint แล้วยังมีช่องว่างที่ยังไม่ได้เติม:

| Gap | สถานะ |
| --- | --- |
| Calendar View ใน AdminBookings | library ติดตั้งแล้ว (`@fullcalendar/*`) — ยังไม่ต่อใช้งาน |
| Reports บนฝั่ง server (Excel/PDF export, download) | ตอนนี้ export CSV ฝั่ง client เท่านั้น — หัวคอลัมน์เป็น key ภาษาอังกฤษ |
| Report ตาราง Coupon / Workshop / Visitor | ยังไม่มี tab เหล่านี้ |
| React Hook Form | มีใน dependency แต่โค้ดใช้ useState ตรง |
| Swagger API docs | ยังไม่มี |
| Docker / `Dockerfile` / `docker-compose` | ยังไม่มี |
| `.env.example` | ยังไม่มี (ค่า fallback ใน config.ts อยู่แล้ว) |
| ESLint / Prettier config | ยังไม่มี |
| Social login จริง (Google/Facebook/LINE) | ต้องตั้ง env จริงก่อนใช้งาน |

---
*เอกสารนี้รวบรวมจากโครงสร้างปัจจุบันของ repo (frontend/ backend/ + blueprint.txt + skill.txt)*