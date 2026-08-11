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
- [สถานะตาม Project Compliance Checklist](#สถานะตาม-project-compliance-checklist)
- [จุดที่ยังไม่ได้ทำ (Gap)](#จุดที่ยังไม่ได้ท---gap)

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
- **Exhibitions / Workshops / Events**: รายการ + รายละเอียด + เลือกรอบ + ดูที่นั่งเหลือ — นิทรรศการแยกแท็บ **ถาวร / พิเศษ** (ถาวร = รอบอัตโนมัติทุกวันทำการ, พิเศษ = แสดงช่วงวันจัดแสดง)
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
- การจัดการ Events + Rounds (CRUD, price, capacity, status) — ลบแบบ cascade; เลือกประเภท ถาวร/พิเศษ, ถาวรแก้ template รอบเช้า/บ่าย (ระบบสร้างรอบอัตโนมัติ), พิเศษกำหนดวันเริ่ม–วันปิด (ห้ามเพิ่มรอบนอกช่วง)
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
- `events` (`exhibition_kind`, `round_template`), `event_rounds`
- `bookings`, `booking_items`, `booking_visitors`
- `tickets`, `ticket_qr`, `payments`, `checkins`, `waiting_lists`
- `product_categories`, `products`, `coupons`, `orders`, `order_items`
- `news`, `notifications`, `settings`, `activity_logs`

FK ลำดับสำคัญ: `ticket_qr → tickets → booking_items/checkins → bookings → payments`, `booking_visitors ↔ booking/ticket`, `waiting_lists ↔ event/round`

## API Endpoints

ใช้ prefix `/api` รูปแบบ `{ success, data }` / `{ success, error }`

### สาธารณะ
`GET /health` · `GET /settings/profile` · `GET /news`, `/news/:slug` · `GET /tiers` · `GET /events` (params: `type`, `exhibition_kind=permanent|special`, `search`, `category`, `page`, `limit`, `featured`), `GET /event-categories`, `GET /events/:slug` · `GET /shop/categories|products|products/:id` · `POST /shop/cart/summary`

**Auth**: `POST /auth/register|login|social|google` · `GET /auth/social-links` · `GET /auth/me`

**Member (ต้อง login)**: `GET/PUT /member/profile` · `PUT /member/change-password` · `GET /member/points|bookings|orders|qr-card|notifications`

**การจอง (ต้อง login)**: `POST /booking/preview` · `POST /booking` · `GET /booking/group/template` · `POST /booking/group/upload` · `GET /booking/my` · `GET /booking/:bookingNo` · `POST /booking/:bookingNo/cancel|pay` · `GET /booking/:bookingNo/ticket/:ticketId/pdf` · `POST /waiting` · `GET /waiting/my`

**Shop (ต้อง login)**: `POST /shop/checkout` · `GET /shop/orders` · `GET /shop/orders/:orderNo` · `POST /shop/orders/:orderNo/pay` · `POST /upload/image|file`

**Admin (role gated)**: `/admin/dashboard` · `/admin/bookings` (list/detail/approve/reject/cancel/refund) · `/admin/tickets/:id` (detail/regenerate) · `/admin/checkin/scan|logs` · `/admin/waiting` · `/admin/members` · `/admin/users|roles` · `/admin/events` (+ rounds) · `/admin/products|categories|coupons|orders` · `/admin/news` · `/admin/reports/*` (bookings/checkins/sales/waiting/points/export) · `/admin/settings` · `/admin/notification/test` · `/admin/group/upload` · `/admin/activity`

Role ที่ตั้งอ้างอิงใน `backend/src/routes/index.ts` : STAFF = super_admin/admin/staff/cashier/checker, MANAGER = super_admin/admin

---

## งานที่ปรับล่าสุด (Recent Work — ใช้กับโค้ดปัจจุบัน)

- **ลงชื่อสำรอง (Waiting List) + แจ้งให้จองเองบนเว็บไซต์**: เมื่อรอบ (พิเศษหรือถาวร) เต็ม ระบบแสดงปุ่ม "ลงชื่อสำรอง" ให้ล็อกอินผู้ใช้กรอก **อีเมล + เบอร์โทร** (บังคับ) พร้อมจำนวน แล้วเข้าคิว `waiting_lists` พร้อมตำแหน่ง; ฝั่ง server บังคับว่ารอบต้องเต็มจริง + รอบต้องเป็นของกิจกรรมนั้น + validate รูปแบบอีเมล; ดูคิวตัวเองได้ที่ `/waiting/my`, เจ้าหน้าที่จัดการใน `/admin/waiting` (จองที่นั่ง/ข้าม/expire) — **เมื่อมีผู้ยกเลิกการจอง ระบบส่ง email/SMS อัตโนมัติให้คนถัดไปในคิวว่า "มีรอบว่างแล้ว" พร้อมจำนวนที่นั่งว่าง (ตามความจุที่ต้องการ) + ลิงก์ `/book?event=&round=` ให้มาจองรอบของตัวเองบนเว็บไซต์ได้ทันที** (ตามจำนวนที่นั่งที่ว่าง, คิว → `notified`, ไม่สร้างการจองให้อัตโนมัติ, บันทึก notification + activity log `waiting.autonotify`); ปุ่ม "แจ้งเตือน" ใน `/admin/waiting` ก็แจ้งแบบเดียวกัน
- **บัตรการจอง (Booking Card) — ทางเลือกสำหรับเคาน์เตอร์**: สำหรับรายการที่เจ้าหน้าที่จองที่นั่งด้วยมือ (`reserved`) หรือคนคิวที่พาเดินทางมาที่หน้าเคาน์เตอร์ เจ้าหน้าที่สามารถออก **"บัตรการจอง"** — QR + รหัส `WL-xxxx` (จาก `/admin/waiting` → ปุ่ม "บัตรการจอง"/"สร้างการจอง") ให้ผู้เข้าชมสแกนที่ `/admin/checkin` (หรือกรอกรหัส `WL-`) **สร้างการจองเป็นชื่อคนนั้นทันที** (ชำระที่เคาน์เตอร์ `counter`, สร้างตั๋ว + QR) อัปเดตคิวเป็น `redeemed`; ไม่แลกซ้ำได้ + กันที่นั่งเกินความจุ
- **สร้างการจองจากคิว → เลือกรอบถัดไปได้**: ปุ่ม "สร้างการจอง" ใน `/admin/waiting` เปิดหน้าต่างเลือก **รอบที่ว่าง** ของนิทรรศการนั้น (เปิดรับ, วันที่ยังไม่ผ่าน, มีที่นั่งพอสำหรับจำนวนคนในคิว) แสดงวัน/เวลา/ราคา/ที่นั่งเหลือ เรียงวันที่ใกล้สุดก่อน เลือกแล้วสร้างการจอง + ตั๋ว QR เข้ารอบนั้นได้ทันที (แก้บั๊กเดิมที่ 409 "CAPACITY_FULL" เพราะรอบเดิมเต็ม — `GET /admin/waiting/:id/rounds` + `POST /admin/waiting/:id/redeem { round_id }`)
- **การตั้งค่าระบบครบวงจรบนหน้าเว็บ (Admin → ตั้งค่า)**: ข้อมูลพิพิธภัณฑ์ + เวลาเปิดทำการ, Google Map embed, ช่องทางโซเชียล (แสดงใน footer), ชำระเงิน (PromptPay/ธนาคาร), SMS, Social Login (Google/Facebook/LINE), อีเมลเซิร์ฟเวอร์ SMTP — ทุกค่าบันทึกใน DB (ค่า `.env` เป็นแค่ fallback), ค่าลับ (รหัสผ่าน/secret/API key) ซ่อนเป็น `********` และเว้นไว้ = คงเดิม; มีปุ่ม "ส่งทดสอบ" สำหรับอีเมล/SMS; `email/docker-compose.yml` (docker-mailserver Postfix+Dovecot + Roundcube) + คู่มือ `email/ROUNDCUBE_SETUP.md` สำหรับกรณีโฮสต์เมลเอง
- **นิทรรศการถาวร / นิทรรศการพิเศษ**: แยกประเภทด้วยคอลัมน์ `exhibition_kind` (permanent/special) — นิทรรศการถาวร ตั้ง template รอบเช้า/บ่ายครั้งเดียว ระบบสร้างรอบอัตโนมัติล่วงหน้า 90 วันทุกวันทำการ (อังคาร–อาทิตย์, ปิดจันทร์) ตอน boot และตอนแก้ template ผ่าน admin; นิทรรศการพิเศษ กำหนดวันเริ่ม–วันปิด รอบต้องอยู่ในช่วงนั้น; `/events` รองรับ filter `exhibition_kind`, หน้า `/exhibitions` มีแท็บ ถาวร/พิเศษ, หน้าแรกมี section นิทรรศการพิเศษ, EventDetail แสดง badge + ช่วงวันที่
- **ระบบคุกกี้ PDPA + วิเคราะห์พฤติกรรม (opt-in)**: Cookie banner (จำเป็น/วิเคราะห์), ตาราง `analytics_events`, track `page_view / view_event / view_product / add_to_cart`, หน้า Admin `/admin/analytics` (สรุป + เหตุการณ์ล่าสุด), ลิงก์ "การตั้งค่าคุกกี้" ใน Footer
- **อัปโหลดรูปกิจกรรม**: ฟอร์ม `/admin/events` เลือกรูป 1 ภาพ (upload → `/uploads/...`) พร้อม preview ก่อนบันทึก
- **หน้าแรก redesign (museum editorial style)**: Hero ใหม่ (ชื่อพิพิธภัณฑ์ h1 + `hero-bg.webp`), placard label, hall index 01/02/03, editorial news list
- **BookingFlow ปรับใหม่**: 2 ขั้นจริง (activity → payment → done), ดีไซน์การ์ดสรุปตั๋วแบบ ticket-stub (แถบสีแดงทอง + เส้นประ), section หมายเลข 1-4, sticky aside ตลอดการเลื่อน (`lg:sticky lg:top-24`)
- **การเลือกกิจกรรมเพิ่ม**: เลือกนิทรรศการ (event) ก่อน → แล้วเลือกรอบ (grouped)
- **กฎผู้ร่วม 4 ข้อ** (ดูด้านบน) + Excel import ตรวจ `canAdd`
- **ส่วนข้อมูลติดต่อ**: อีเมลเดียวต่อการจอง ("อีเมลรับตั๋ว / QR Code") ส่งไปยังอีเมลผู้จอง
- **ชื่อคณะ/หน่วยงาน** สำหรับ group "อื่นๆ" → บันทึกในคอลัมน์ `bookings.group_name`
- **การชำระเงิน 3 การ์ด** (PromptPay / บัตรเครดิต / Mobile Banking) พร้อมไอคอน
- **การแสดงเวลา** ในรายการรอบ (แบบ `9 ส.ค. · รอบเช้า 1 · 09:00–12:00 น.`)
- **บั๊กที่แก้**: ราคาไม่สด (preview ถูกปิดหลังสร้างการจอง), การจองไม่โผล่ใน "การจองของฉัน" สำหรับผู้ใช้ที่ไม่ได้เป็นสมาชิก (fallback ตาม user_id)

---

## สถานะตาม Project Compliance Checklist

ตรวจสถานะจากโค้ดจริงตาม `Digital_Museum_Platform_Compliance_Checklist.md`:

> สถานะ: ✅ ทำแล้ว · 🟡 บางส่วน/ต้องปรับ · ❌ ยังไม่ได้ทำ · ⬜ ยังไม่ตรวจสอบ

### สรุปโดยรวม (Overall)

| ข้อ | หมวด (อ้างอิง checklist) | สถานะ | หมายเหตุ |
| --- | --- | --- | --- |
| TOR 6.4.1.1 | Unified Booking System / Multi-Event | 🟡 | จองได้หลายรอบ/หลายกิจกรรมในครั้งเดียว แต่ยังไม่ validate เวลาทับซ้อน |
| TOR 6.4.1.1(2) | Waiting List | 🟡 | ลงคิว + position + notify/reserve ด้วยมือ + **auto-notify อัตโนมัติเมื่อมีผู้ยกเลิก** (ส่ง email/SMS "มีรอบว่าง" + ลิงก์ให้จองเองบนเว็บไซต์) + **ทางเลือกแลกบัตรการจองเป็นตั๋วที่เคาน์เตอร์** (สแกน QR) แต่ยังไม่มี auto-reserve กันที่นั่งให้ก่อนใครโดยอัตโนมัติ |
| TOR 6.4.1.1(3) | E-Ticket / QR Code | ✅ | QR ผูก booking, เช็คอินกันซ้ำ, expired/cancelled ใช้ไม่ได้, PDF ตั๋ว, regenerate |
| TOR 6.4.1.1(4) | Staff Dashboard | 🟡 | stats + charts ครบหลัก แต่ยังไม่มีวิทยากร/staff assignment/metric บางตัว |
| TOR 6.4.1.2(2) | Full Capacity | ✅ | reserve แบบ atomic ใน transaction ไม่เกิด overbooking, คืนที่นั่งเมื่อยกเลิก |
| TOR 6.4.1.2(3) | Booking Confirmation | 🟡 | Email+SMS+notification + timestamp แต่ยังไม่มี reminder อัตโนมัติก่อนวันเข้าชม |
| TOR 6.4.1.2(4) | Group Booking | 🟡 | กลุ่ม + อนุมัติ + Excel upload แต่ยังไม่มี assign guide/วิทยากร |
| TOR 6.4.1.3(1) | Single Sign-on | 🟡 | Google ต่อจริงแล้ว, Facebook/LINE เป็น config รอตั้งค่า env |
| TOR 6.4.1.3(2) | Point Accumulation | ✅ | Check-in/เข้าชม/ซื้อ/กิจกรรม, ปรับคะแนน admin, history, audit |
| TOR 6.4.1.3(3) | Membership Tier | ✅ | Tier CRUD, เกณฑ์คำนวณ, upgrade อัตโนมัติ, ส่วนลดตาม tier |
| TOR 6.4.1.4(1) | Product Catalog | ✅ | CRUD + หมวด + ค้นหา + สถานะ + ภาพสินค้า |
| TOR 6.4.1.4(2) | Cart / Checkout | ✅ | ตะกร้า, ลดราคา, คูปอง, คะแนน, shipping, ตรวจสต็อก |
| TOR 6.4.1.4(3) | Payment Gateway | 🟡 | QR PromptPay/บัตร/Mobile Banking (mock ยืนยันเอง) ยังไม่ต่อ gateway จริง/ไม่มี webhook |
| TOR 6.4.1.4(4) | Order Tracking | 🟡 | มีสถานะออเดอร์ + tracking_no + admin อัปเดต |
| TOR 6.4.1.5(1) | Responsive | ✅ | Tailwind responsive ทั้งหน้า public + admin |
| TOR 6.4.1.5(2) | Browser Compatibility | ⬜ | ยังไม่ได้ทดสอบจริง (Edge/Chrome/Firefox/Safari) |
| TOR 6.4.1.5(3) | Thai / English | ❌ | ไทยอย่างเดียว ยังไม่มี i18n / language switcher |
| TOR 6.4.1.5(4) | Accessibility (WCAG 2.0 AA) | 🟡 | Semantic + label มีพื้นฐาน แต่ยังไม่มี automated scan/รายงาน/ทดสอบ keyboard เต็ม |
| TOR 6.4.1.5(5) | 200 Concurrent Users | ❌ | ยังไม่ได้ load test / race condition test |
| TOR 6.4.1.5(6) | CMS / Website Mgmt | 🟡 | จัดการ News + Events + Settings ได้ แต่ยังไม่มีจัดการ Menu/Page/Banner |
| TOR 6.4.1.5(7) | User / Admin Manual | ❌ | ยังไม่มีเอกสาร manual / video tutorial |
| TOR 6.4.1.5(8) | Dashboard & Reporting | ✅ | bookings/checkins/sales/waiting/points + export |
| TOR 6.4.1.5(8) | Export CSV/PDF/Text | 🟡 | XLSX (server) + CSV (client) แต่ยังไม่มี PDF/Text report export |
| TOR 6.4.1.5(9) | Ticket / Round Mgmt | ✅ | สร้าง/แก้/ลบ/เปิด/ปิดรอบ, กำหนดวัน/เวลา/capacity/ราคา/สถานะ |
| TOR 6.4.1.5(10) | User Booking Mgmt | 🟡 | สร้าง/ดู/ยกเลิก/ประวัติ/ตั๋ว/QR ได้ แต่ยังไม่มีแก้ไข (update) การจอง |
| TOR 6.4.1.5(11) | Admin Booking Mgmt | 🟡 | ดู/ค้น/กรอง/อนุมัติ/ปฏิเสธ/ยกเลิก/คืนเงิน ยังไม่มีเปลี่ยนรอบ/assign staff |
| TOR 6.4.1.5(12) | Capacity / Open-Close | ✅ | กำหนด capacity, เปิด/ปิดรอบ, กันลดต่ำกว่า confirmed |
| TOR 6.4.1.5(13) | Admin Notification | 🟡 | test email/SMS + notification ในระบบ ยังไม่มี auto-alert ครบทุกรายการ |
| — | Authentication & Authorization | ✅ | RBAC 5 roles, API gated, กัน object ของผู้อื่น |
| — | PDPA & Privacy | 🟡 | Cookie consent (opt-in) + analytics tracking แล้ว แต่ยังไม่มีหน้า Privacy Policy |
| — | Security | 🟡 | security headers, JWT, password hashing, validation มีแล้ว ยังไม่มี rate limit/brute-force |
| — | Audit Log | 🟡 | activity log มี action/entity/ip แต่ยังไม่มี before/after diff |
| — | Backup & Recovery | ❌ | ยังไม่มี script / schedule / restore test |
| — | Public Website (หน้า) | 🟡 | Home/Events/News/Shop/Contact/Membership มี แต่ยังไม่มี Search + Privacy Policy + Calendar |

---

## จุดที่ยังไม่ได้ทำ (Gap)

จากตาราง Compliance ด้านบน รายการที่ยังต้องปิดก่อนตรวจรับ (เรียงตาม priority):

| # | Gap | หมวด | Priority | สถานะ |
| --- | --- | --- | --- | --- |
| 1 | ภาษาไทย/อังกฤษ (i18n + language switcher) | TOR 6.4.1.5(3) | P1 | ❌ |
| 2 | Load test 200 concurrent + race condition | TOR 6.4.1.5(5) | P0 | ❌ |
| 3 | Privacy Policy หน้าเว็บ (เก็บวันที่/เวอร์ชัน) | PDPA | P0 | ❌ |
| 4 | Payment gateway จริง (webhook/callback, idempotency) | TOR 6.4.1.4(3) | P0 | 🟡 mock |
| 5 | Auto-promote Waiting List + reminder ก่อนวันเข้าชม | TOR 6.4.1.1(2) | P0 | 🟡 auto-notify "มีรอบว่าง + ลิงก์จองเองบนเว็บไซต์" แล้ว (ส่งเมลจริงผ่าน SMTP ตาม `email/ROUNDCUBE_SETUP.md`), เหลือ auto-reserve + reminder |
| 6 | User / Admin Manual + video tutorial | TOR 6.4.1.5(7) | P3 | ❌ |
| 7 | Backup & recovery (script/schedule/restore test) | Sec 43 | P0 | ❌ |
| 8 | Rate limiting / brute-force protection | Sec 41 | P1 | ❌ |
| 9 | Search + Event Calendar หน้าสาธารณะ | Sec 4.1 | P1 | ❌ |
| 10 | CMS Menu/Page/Banner | TOR 6.4.1.5(6) | P1 | ❌ |
| 11 | PDF/Text report export (มีแค่ XLSX+CSV) | TOR 6.4.1.5(8) | P1 | 🟡 |
| 12 | Browser compatibility test evidence | TOR 6.4.1.5(2) | P1 | ⬜ |
| 13 | Accessibility scan/report (WCAG 2.0 AA) | TOR 6.4.1.5(4) | P1 | 🟡 |
| 14 | Time-conflict validation ตอนจองหลายรายการ | TOR 6.4.1.1 | P1 | ❌ |
| 15 | Swagger API docs / `.env.example` / Docker | DevOps | P3 | ❌ |

---

*เอกสารนี้รวบรวมจากโครงสร้างปัจจุบันของ repo (frontend/ backend/ + blueprint.txt + skill.txt)*