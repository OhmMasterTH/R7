# ตั้งค่าระบบส่งอีเมลพิพิธภัณฑ์ผ่าน SMTP + Roundcube Webmail

## หลักการ (สำคัญมาก — อ่านก่อน)

Roundcube **ไม่ใช่เมลเซิร์ฟเวอร์** แต่เป็น **webmail (โปรแกรมอ่าน/ส่งเมลบนเว็บ)**
ที่เชื่อมกับเมลเซิร์ฟเวอร์ผ่าน **IMAP (อ่าน)** และ **SMTP (ส่ง)** เช่นเดียวกับ Outlook/Gmail

สถาปัตยกรรมของเรา:

```
แอป (backend) ──SMTP 587──▶ mail.museum.local (Postfix + Dovecot)
ผู้จองในคิว        ◀──email──┤          ▲
                                │          │ IMAP 143
                                └────── Roundcube webmail (พนักงานอ่าน/ส่งเอง)
                                     http://localhost:8080
```

- แอปยังคงส่งอีเมล "มีที่ว่างแล้ว" อัตโนมัติเองผ่าน SMTP (เหมือนเดิม) — **เฉพาะ** เมลแจ้งเตือนคนคิว
- พนักงานใช้ **Roundcube** ล็อกอินดูกล่องจดหมาย/ส่งเมลติดต่อกลับผู้เข้าชมเอง
- ผู้เข้าชมที่ได้รับเมล "มีที่ว่างแล้ว" นำ **บัตรการจอง (QR + รหัส WL-xxxx)** มาที่เคาน์เตอร์ → เจ้าหน้าที่สแกนแลกเป็นตั๋ว
  (ถ้าต้องการให้ระบบ **จองตั๋วให้อัตโนมัติ** บอกได้ แต่น้องปิดไปตามคำขอ — ตอนนี้แค่แจ้ง email ว่ามีที่ว่าง)

---

## 1. สิ่งที่แก้ในโค้ดแล้ว

1. **ยกเลิกการจองตั๋วอัตโนมัติ** (`bookingService.ts`) — เมื่อมีผู้ยกเลิก ระบบ **ไม่** สร้างการจองให้คนคิว
   แต่แจ้งทาง email/SMS ว่ามีที่ว่าง + ออก "บัตรการจอง" QR (status คิว → `notified`) เพื่อมาแลกที่เคาน์เตอร์
2. **`settingsService.notifyWaiting`** — ปุ่ม "แจ้งเตือน" ใน `/admin/waiting` กลับไปส่งบัตรการจองตามเดิม
3. **`frontend AdminWaiting`** — ปุ่ม "จองอัตโนมัติ" กลับเป็น "แจ้งเตือน"
4. **`config.ts` + `email.ts`** — เพิ่มตัวเลือก `SMTP_INSECURE=true` (รับ cert แบบ self-signed ตอนทดสอบ)
5. **`backend/.env.example`** — ตัวอย่าง config SMTP ทั้งหมด

---

## 2. ติดตั้ง Docker (ครั้งเดียว)

ต้องมี **Docker** ก่อน (ถ้ายังไม่มี):

- **Windows 11 Pro/Home**: ติดตั้ง [Docker Desktop](https://www.docker.com/products/docker-desktop/)
  (จะติดตั้ง WSL2 ให้อัตโนมัติ) → เปิดโปรแกรมให้ขึ้น "Docker Desktop is running"
- **Linux (Ubuntu/Debian)**:
  ```bash
  curl -fsSL https://get.docker.com | sh
  sudo systemctl enable --now docker
  # docker compose v2 มาพร้อม Docker ใหม่แล้ว
  ```

---

## 3. รันเมลเซิร์ฟเวอร์ + Roundcube

ไปที่โฟลเดอร์ `email/` (มี `docker-compose.yml` + `mailserver.env` อยู่แล้ว):

```bash
cd email
docker compose up -d mailserver
# รอครั้งแรก ~2–5 นาที (ดาวน์โหลด image + สร้าง config)
docker logs -f mailserver
# ให้รอจนเห็นบรรทัด "Postfix started" แล้วกด Ctrl+C ออก
```

### สร้างบัญชีเมล

สร้างบัญชีที่แอปจะใช้ส่งเมล (เช่น `noreply`) และบัญชีพนักงาน (เพื่อล็อกอิน Roundcube):

```bash
# บัญชีที่แอปใช้ส่งเมล (ชื่อ + รหัสผ่าน):
docker exec mailserver setup email add noreply@museum.local "ตั้งรหัสผ่านที่แข็งแรง"
# บัญชีพนักงานสำหรับ Roundcube:
docker exec mailserver setup email add staff1@museum.local "รหัสผ่านของพนักงาน"
# (เพิ่มพนักงานกี่คนก็ได้; ลบบัญชี: setup email del xxx@museum.local)
```

### รัน Roundcube

```bash
docker compose up -d roundcube
# เปิดเว็บ: http://localhost:8080
```

ล็อกอินด้วยอีเมลเต็ม + รหัสผ่าน (เช่น `staff1@museum.local`) → Roundcube จะพาเข้าถึงกล่องจดหมายบนเมลเซิร์ฟเวอร์ตัวเดียวกันกับที่แอปส่ง

---

## 4. ตั้งค่าแอป (backend) ให้ส่งเมลจริง

สร้างไฟล์ `D:\R7\backend\.env` (คัดจาก `.env.example`) แล้วแก้ค่า SMTP:

```dotenv
SMTP_HOST=127.0.0.1
SMTP_PORT=587
SMTP_USER=noreply@museum.local
SMTP_PASS=รหัสผ่านที่ตั้งไว้ตอนสร้างบัญชี noreply
SMTP_FROM="Museum <noreply@museum.local>"
SMTP_INSECURE=true
```

> `SMTP_INSECURE=true` ใช้ตอนทดสอบ (cert self-signed); เมื่อใช้ cert จริง/SSL แล้วให้เปลี่ยนเป็น `false`
> ถ้า `SMTP_USER` ว่าง แอปจะไม่ส่งจริง (log ขึ้น console) — ตั้งค่านี้แล้วจึงจะส่งจริง

**รีสตาร์ท backend** เพื่อให้โหลดค่าใหม่:
```bash
cd D:\R7\backend
npm run dev
```

---

## 5. ทดสอบ

### 5.1 ส่งเมลทดสอบ (ยืนยัน SMTP ทำงาน)
ล็อกอินหน้าแอดมิน → ตั้งค่า → ปุ่ม "ทดสอบอีเมล" ส่งไป `staff1@museum.local`
หรือผ่าน API:
```bash
curl -X POST http://localhost:5000/api/admin/notification/test \
  -H "Authorization: Bearer <token_admin>" \
  -H "Content-Type: application/json" \
  -d '{"channel":"email","to":"staff1@museum.local"}'
```
แล้วเปิด Roundcube (`http://localhost:8080` ล็อกอิน `staff1@museum.local`) → ควรเห็นอีเมลทดสอบ

### 5.2 ทดสอบ flow จริง: "มีที่ว่างแล้ว" → บัตรการจอง
1. จองที่นั่งจนรอบเต็ม แล้วผู้เข้าชมลงชื่อสำรอง (ระบุอีเมล)
2. ยกเลิกการจองที่นั่ง → ระบบส่งอีเมล "มีที่ว่างแล้ว" + บัตรการจอง QR ไปยังอีเมลคนคิว
   (ตรวจสอบได้จาก Roundcube ถ้าอีเมลคนคิวเป็นบัญชีบนเซิร์ฟเวอร์นี้)
3. คนคิวเอา QR/รหัส `WL-xxxx` มาที่เคาน์เตอร์ → เจ้าหน้าที่สแกนที่ `/admin/checkin` → ได้ตั๋วจริง

---

## 6. หมายเหตุสำหรับใช้งานจริง (production)

- **โดเมนจริง + DNS**: แทน `museum.local` ใช้โดเมนจริง (เช่น `museum.ac.th`), ตั้งค่า
  - `A`/`AAAA` ของ `mail.museum.ac.th` ชี้ไปยังเซิร์ฟเวอร์
  - `MX` ของโดเมนชี้ไปที่ `mail.museum.ac.th`
  - `SPF` (TXT): `v=spf1 mx ~all` และถ้าโดเมนอื่นๆ ก็ต้อง setup SPF ฝั่งผู้รับ
- **SSL**: เปลี่ยน `SSL_TYPE=snakeoil` → `letsencrypt` และวาง cert ที่ `./certs/`; เปิดพอร์ต 465/993 ให้ Roundcube ใช้ `ssl://`
- **พอร์ต 25**: ผู้ให้บริการคลาวด์หลายเจ้า (AWS/Azure) บล็อกพอร์ต 25 — ต้องขอเปิด หรือใช้ SMTP relay
- **ส่งไป Gmail ฯลฯ** (ผู้เข้าชมภายนอก): ต้องมี DNS + SPF/DKIM/DMARC ให้ครบ มิฉะนั้นเมลเข้าสแปม; ทดสอบกับ
  [Google Postmaster](https://postmaster.google.com) หลังส่งจริงสัก 2-3 วัน
- **ตั้งค่าแอปให้ใช้โดเมนจริง**: `SMTP_HOST=mail.museum.ac.th`, `SMTP_FROM="Museum <noreply@museum.ac.th>"`, `SMTP_INSECURE=false`
- **สำรองข้อมูล**: volume `./mail-data` และ `./roundcube` ควร backup ทุกวัน
