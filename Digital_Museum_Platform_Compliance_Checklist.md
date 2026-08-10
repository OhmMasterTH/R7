# Digital Museum Platform --- Project Compliance & Acceptance Checklist

> **เอกสาร:** Project Compliance Checklist / TOR Traceability / QA &
> UAT\
> **โครงการ:** Digital Museum Platform\
> **ขอบเขตเอกสาร:** ข้อกำหนดตามเอกสาร TOR หมวด 6.4, 6.4.1
> และข้อย่อยที่ปรากฏในเอกสารที่ได้รับ\
> **วัตถุประสงค์:** ใช้ตรวจสอบความครบถ้วนของระบบ, Functional Test,
> Integration Test, Security/PDPA, Performance, Accessibility, Browser
> Compatibility, Documentation และหลักฐานสำหรับการตรวจรับงาน
>
> **สถานะมาตรฐาน**
>
> -   `[ ]` Not Checked --- ยังไม่ได้ตรวจสอบ
> -   `[x]` PASS --- ผ่านตามข้อกำหนด
> -   `[~]` PARTIAL --- มีบางส่วน / ต้องแก้ไข
> -   `[!]` FAIL --- ไม่ผ่าน / พบข้อผิดพลาด
> -   `[-]` N/A --- ไม่เกี่ยวข้อง โดยต้องมีเหตุผลประกอบ
>
> **ระดับความสำคัญ**
>
> -   `P0` Critical --- กระทบการใช้งานหลัก/การตรวจรับ/ความปลอดภัย
> -   `P1` High --- ข้อกำหนดหลักที่ต้องพร้อมก่อน UAT
> -   `P2` Medium --- ข้อกำหนดสนับสนุน
> -   `P3` Documentation --- เอกสาร/หลักฐานส่งมอบ

------------------------------------------------------------------------

# 0. Project Information

  รายการ                  รายละเอียด
  ----------------------- ----------------------------
  Project Name            Digital Museum Platform
  Version                 `[ระบุ]`
  Environment             `[DEV / UAT / Production]`
  Frontend Version        `[ระบุ]`
  Backend Version         `[ระบุ]`
  Database                `[ระบุ]`
  Deployment              `[ระบุ]`
  Test Date               `[YYYY-MM-DD]`
  Tester                  `[ระบุ]`
  Developer               `[ระบุ]`
  Reviewer                `[ระบุ]`
  Client Representative   `[ระบุ]`

## 0.1 Overall Project Status

-   [ ] Requirements Review Complete
-   [ ] Functional Test Complete
-   [ ] Integration Test Complete
-   [ ] Security Review Complete
-   [ ] PDPA Review Complete
-   [ ] Performance Test Complete
-   [ ] Accessibility Test Complete
-   [ ] Browser Compatibility Test Complete
-   [ ] Responsive Test Complete
-   [ ] UAT Complete
-   [ ] Documentation Complete
-   [ ] Evidence Package Complete
-   [ ] Ready for Acceptance

### Overall Result

``` text
Overall Status: [ NOT READY / PARTIAL / READY FOR UAT / READY FOR ACCEPTANCE ]

P0 Open Issues: [จำนวน]
P1 Open Issues: [จำนวน]
P2 Open Issues: [จำนวน]
P3 Open Issues: [จำนวน]

Critical Blockers:
- [ระบุ]
```

------------------------------------------------------------------------

# 1. TOR Scope Summary

จากเอกสาร TOR ที่ได้รับ ระบบต้องครอบคลุมอย่างน้อย:

1.  Digital Museum Platform
2.  Website Platform
3.  Unified Booking System
4.  Crowd Management
5.  Multi-Event Booking
6.  Waiting List Management
7.  E-Ticket / QR Code
8.  Staff Dashboard
9.  Group Booking
10. Membership & Loyalty Program
11. Single Sign-on / Social Login
12. Point Accumulation
13. Membership Tier
14. Online Museum Shop
15. E-Commerce
16. Shopping Cart
17. Checkout
18. Integrated Payment Gateway
19. Order Tracking
20. Responsive Web Design
21. Browser Compatibility
22. Thai / English
23. Web Accessibility --- WCAG 2.0 Level AA หรือเทียบเท่าขึ้นไป
24. Concurrent Traffic ไม่น้อยกว่า 200 คนพร้อมกัน
25. Website / CMS Management
26. User Manual / Admin Manual
27. Dashboard & Reporting
28. CSV / PDF / Text Export
29. Ticket / Round Management
30. User Booking Management
31. Admin Booking Management
32. Notification
33. Security / PDPA / Privacy Policy

------------------------------------------------------------------------

# 2. System Architecture & Foundation

## 2.1 Architecture

-   [ ] มี Architecture Diagram
-   [ ] มี Frontend Architecture
-   [ ] มี Backend Architecture
-   [ ] มี Database Architecture
-   [ ] มี API Architecture
-   [ ] มี Authentication Architecture
-   [ ] มี Authorization / Role Architecture
-   [ ] มี File / Media Storage Architecture
-   [ ] มี Notification Architecture
-   [ ] มี Payment Architecture
-   [ ] มี Backup Architecture
-   [ ] มี Deployment Architecture
-   [ ] มี Environment แยก DEV / UAT / PROD หากกำหนดในโครงการ

### Evidence

-   [ ] Architecture Diagram
-   [ ] ER Diagram
-   [ ] API Documentation
-   [ ] Deployment Diagram
-   [ ] Environment Configuration Document

------------------------------------------------------------------------

# 3. Requirement Traceability Matrix

  -----------------------------------------------------------------------------------------------
  ID            TOR Requirement    Priority Module          Status   Evidence   Test     Owner
                                                                                Case     
  ------------- --------------- ----------- --------------- -------- ---------- -------- --------
  6.4           Digital Museum           P0 Platform        \[ \]                        
                Platform                                                                 

  6.4           Security / PDPA          P0 Security        \[ \]                        

  6.4           Privacy Policy           P0 Privacy         \[ \]                        

  6.4.1.1       Unified Booking          P0 Booking         \[ \]                        
                System                                                                   

  6.4.1.1(1)    Multi-Event              P0 Booking         \[ \]                        
                Booking                                                                  

  6.4.1.1(2)    Waiting List             P0 Waiting List    \[ \]                        
                Management                                                               

  6.4.1.1(3)    E-Ticket / QR            P0 Ticket          \[ \]                        
                Code                                                                     

  6.4.1.1(4)    Staff Dashboard          P0 Dashboard       \[ \]                        

  6.4.1.2(1)    Booking /                P1 Booking         \[ \]                        
                Registration                                                             
                Channel                                                                  

  6.4.1.2(2)    Full Capacity            P0 Booking         \[ \]                        
                Management                                                               

  6.4.1.2(3)    Booking                  P1 Notification    \[ \]                        
                Confirmation                                                             

  6.4.1.2(4)    Group                    P1 Group Booking   \[ \]                        
                Management                                                               

  6.4.1.3(1)    Single Sign-on           P1 Membership      \[ \]                        

  6.4.1.3(2)    Point                    P1 Loyalty         \[ \]                        
                Accumulation                                                             

  6.4.1.3(3)    Membership Tier          P1 Membership      \[ \]                        

  6.4.1.4(1)    Product Catalog          P1 Shop            \[ \]                        

  6.4.1.4(2)    Shopping Cart /          P1 Shop            \[ \]                        
                Checkout                                                                 

  6.4.1.4(3)    Payment Gateway          P0 Payment         \[ \]                        

  6.4.1.4(4)    Order Tracking           P1 Order           \[ \]                        

  6.4.1.5(1)    Responsive Web           P1 Frontend        \[ \]                        
                Design                                                                   

  6.4.1.5(2)    Browser                  P1 Frontend        \[ \]                        
                Compatibility                                                            

  6.4.1.5(3)    Thai / English           P1 i18n            \[ \]                        

  6.4.1.5(4)    Web                      P1 Accessibility   \[ \]                        
                Accessibility                                                            

  6.4.1.5(5)    200 Concurrent           P0 Performance     \[ \]                        
                Users                                                                    

  6.4.1.5(6)    Website Menu /           P1 CMS             \[ \]                        
                CMS                                                                      

  6.4.1.5(7)    User/Admin               P3 Documentation   \[ \]                        
                Manual                                                                   

  6.4.1.5(8)    Dashboard /              P1 Reporting       \[ \]                        
                Export                                                                   

  6.4.1.5(9)    Ticket / Round           P0 Booking         \[ \]                        
                Management                                                               

  6.4.1.5(10)   User Booking             P0 Booking         \[ \]                        
                CRUD                                                                     

  6.4.1.5(11)   Admin Booking            P0 Admin           \[ \]                        
                CRUD                                                                     

  6.4.1.5(12)   Capacity /               P0 Booking         \[ \]                        
                Open-Close                                                               
                Round                                                                    

  6.4.1.5(13)   Admin Booking            P1 Notification    \[ \]                        
                Notification                                                             
  -----------------------------------------------------------------------------------------------

------------------------------------------------------------------------

# 4. Digital Museum Platform & Website

## 4.1 Public Website

-   [ ] Homepage
-   [ ] Museum information
-   [ ] Exhibition information
-   [ ] Permanent exhibition information
-   [ ] Special exhibition information
-   [ ] Seminar information
-   [ ] Workshop information
-   [ ] Event calendar
-   [ ] Booking entry point
-   [ ] Membership entry point
-   [ ] Online Shop entry point
-   [ ] Contact information
-   [ ] News / Activities
-   [ ] Search
-   [ ] Language switcher
-   [ ] Privacy Policy
-   [ ] Terms / relevant policies
-   [ ] Accessible navigation
-   [ ] Responsive layout

## 4.2 Content Quality

-   [ ] ไม่มีข้อความ Placeholder
-   [ ] ไม่มี Lorem Ipsum
-   [ ] ไม่มี Broken Link
-   [ ] ไม่มี Broken Image
-   [ ] ไม่มี Console Error ที่กระทบการทำงาน
-   [ ] ภาษาไทยถูกต้อง
-   [ ] ภาษาอังกฤษถูกต้อง
-   [ ] วันที่ถูกต้อง
-   [ ] เวลาและ Time Zone ถูกต้อง
-   [ ] ราคาและหน่วยเงินถูกต้อง
-   [ ] ข้อมูล Event ตรงกับข้อมูลจริง

------------------------------------------------------------------------

# 5. Unified Booking System

## TOR 6.4.1.1

> ระบบบริหารจัดการรอบเข้าชมและกิจกรรมทั้งแบบบุคคลและหมู่คณะ และเป็นหัวใจของ Crowd
> Management

------------------------------------------------------------------------

## 5.1 Multi-Event Booking

### TOR 6.4.1.1(1)

ต้องรองรับ:

-   [ ] นิทรรศการถาวร
-   [ ] นิทรรศการพิเศษ
-   [ ] นิทรรศการที่จำกัดช่วงเวลา
-   [ ] งานสัมมนา
-   [ ] Workshop
-   [ ] Event หลายรายการในระบบเดียว
-   [ ] วันจัด Event
-   [ ] เวลาเริ่ม
-   [ ] เวลาสิ้นสุด
-   [ ] รอบเข้าชม
-   [ ] Capacity
-   [ ] สถานะ Event
-   [ ] เปิด/ปิดการจอง

### Event Fields

-   [ ] Event ID
-   [ ] Event Name TH
-   [ ] Event Name EN
-   [ ] Description TH
-   [ ] Description EN
-   [ ] Date
-   [ ] Start Time
-   [ ] End Time
-   [ ] Capacity
-   [ ] Available Seats
-   [ ] Booking Status
-   [ ] Event Type
-   [ ] Location
-   [ ] Image
-   [ ] Terms / Conditions
-   [ ] Created At
-   [ ] Updated At

------------------------------------------------------------------------

## 5.2 Booking Status

แนะนำให้ระบบมีสถานะอย่างน้อย:

``` text
DRAFT
OPEN
FULL
WAITING_LIST
PENDING_CONFIRMATION
CONFIRMED
CHECKED_IN
CANCELLED
EXPIRED
COMPLETED
```

ตรวจสอบ:

-   [ ] Status เปลี่ยนตาม Workflow
-   [ ] ไม่สามารถข้ามสถานะที่ไม่อนุญาต
-   [ ] มี Audit Log
-   [ ] User เห็นเฉพาะสถานะที่ควรเห็น
-   [ ] Admin สามารถตรวจสอบประวัติ Status

------------------------------------------------------------------------

## 5.3 Booking Capacity / Crowd Management

-   [ ] ระบบกำหนดจำนวนผู้เข้าชมสูงสุด
-   [ ] ระบบนับจำนวน Booking
-   [ ] ระบบนับจำนวนผู้เข้าชมจริง
-   [ ] ระบบแสดงจำนวนคงเหลือ
-   [ ] เมื่อเต็มเปลี่ยนเป็น FULL
-   [ ] ไม่สามารถจองเกิน Capacity
-   [ ] เมื่อมีการยกเลิก Seat ถูกคืน
-   [ ] Seat ที่คืนสามารถนำไปจัดสรรใหม่
-   [ ] Capacity ของแต่ละรอบแยกจากกัน
-   [ ] Event ต่างรายการไม่แย่ง Capacity กันโดยผิดพลาด

### Critical Concurrency Rule

``` text
Capacity = N

จำนวน Confirmed Booking ต้องไม่เกิน N

หากมีผู้ใช้หลายคนจองพร้อมกัน:
Available Seats ต้องถูกคำนวณแบบ Atomic
และต้องไม่เกิด Overbooking
```

------------------------------------------------------------------------

# 6. Waiting List Management

## TOR 6.4.1.1(2) และ 6.4.1.2

------------------------------------------------------------------------

## 6.1 Waiting List Entry

-   [ ] เมื่อรอบเต็มสามารถเข้าสู่ Waiting List
-   [ ] User ยืนยันความประสงค์เข้าคิว
-   [ ] บันทึก Event
-   [ ] บันทึกรอบ
-   [ ] บันทึก User
-   [ ] บันทึกจำนวนผู้เข้าชม
-   [ ] บันทึกเวลาสมัคร
-   [ ] สร้าง Queue Number
-   [ ] มีสถานะ Waiting List

## 6.2 Queue Status

``` text
WAITING
NOTIFIED
PENDING_CONFIRMATION
CONFIRMED
EXPIRED
CANCELLED
SKIPPED
```

## 6.3 เมื่อมีที่ว่าง

-   [ ] ระบบตรวจสอบ Waiting List
-   [ ] เลือกผู้มีสิทธิ์ตามลำดับ
-   [ ] แจ้งเตือน
-   [ ] กำหนดเวลายืนยัน
-   [ ] หากไม่ยืนยัน → Expire
-   [ ] เลื่อนผู้ถัดไป
-   [ ] บันทึกประวัติ
-   [ ] ป้องกันการจัดสรรซ้ำ

## 6.4 Notification

-   [ ] Email
-   [ ] SMS หากมีการเชื่อมต่อบริการ
-   [ ] แจ้งว่ามีที่ว่าง
-   [ ] แจ้ง Deadline
-   [ ] แจ้งการ Confirm
-   [ ] แจ้ง Expire
-   [ ] แจ้ง Cancel

------------------------------------------------------------------------

# 7. Booking Channel

## TOR 6.4.1.2(1)

-   [ ] บุคคลสามารถจอง
-   [ ] หน่วยงานสามารถจอง
-   [ ] มี Booking Form
-   [ ] กรอกข้อมูลล่วงหน้าได้
-   [ ] เลือก Event
-   [ ] เลือกวัน
-   [ ] เลือกรอบ
-   [ ] ระบุจำนวนคน
-   [ ] ระบุข้อมูลผู้ติดต่อ
-   [ ] ระบุช่องทางติดต่อ
-   [ ] Submit
-   [ ] Validation
-   [ ] Confirmation

------------------------------------------------------------------------

# 8. Full Round Management

## TOR 6.4.1.2(2)

-   [ ] ตรวจสอบ Capacity ก่อนสร้าง Booking
-   [ ] เมื่อเต็มเข้าสู่ Waiting List
-   [ ] รองรับการจัดสรรรอบใหม่
-   [ ] เสนอวันอื่น
-   [ ] เสนอเวลาอื่น
-   [ ] เจ้าหน้าที่สามารถเปลี่ยนรอบ
-   [ ] ระบบปรับ Capacity หลังเปลี่ยนรอบ
-   [ ] มี Audit Log
-   [ ] ไม่เกิด Duplicate Booking

------------------------------------------------------------------------

# 9. Booking Confirmation

## TOR 6.4.1.2(3)

-   [ ] มี Confirmation Workflow
-   [ ] ตรวจสอบ Booking
-   [ ] ติดต่อผู้จอง
-   [ ] Email Confirmation
-   [ ] SMS Confirmation หากมี
-   [ ] Reminder ก่อนวันเข้าชม
-   [ ] รองรับวันหยุดสุดสัปดาห์ที่มีผู้เข้าชมจำนวนมาก
-   [ ] เก็บ Timestamp ของการยืนยัน
-   [ ] เก็บช่องทางการยืนยัน

------------------------------------------------------------------------

# 10. Group Booking

## TOR 6.4.1.2(4)

-   [ ] Group Booking
-   [ ] หน่วยงาน
-   [ ] โรงเรียน/องค์กร หากโครงการกำหนด
-   [ ] ภาษาไทย
-   [ ] ภาษาอังกฤษ
-   [ ] จำนวนผู้เข้าชม
-   [ ] วัน
-   [ ] เวลา
-   [ ] ผู้ติดต่อ
-   [ ] วิทยากร
-   [ ] หมายเหตุ
-   [ ] สถานะ Group Booking
-   [ ] Assign Staff
-   [ ] Assign Guide / Speaker
-   [ ] ตรวจสอบ Capacity
-   [ ] Export รายการ Group

------------------------------------------------------------------------

# 11. E-Ticket & QR Code

## TOR 6.4.1.1(3)

-   [ ] Generate E-Ticket หลัง Booking สำเร็จ
-   [ ] มี Ticket ID
-   [ ] มี QR Code
-   [ ] QR Code ผูกกับ Booking
-   [ ] QR Code ผูกกับ User
-   [ ] QR Code ผูกกับ Event
-   [ ] QR Code ผูกกับรอบ
-   [ ] มีวัน/เวลา
-   [ ] มีสถานะ Ticket
-   [ ] QR Code ไม่สามารถใช้ซ้ำ
-   [ ] Expired Ticket ใช้ไม่ได้
-   [ ] Cancelled Ticket ใช้ไม่ได้
-   [ ] Checked-in Ticket ไม่สามารถ Check-in ซ้ำโดยไม่มีสิทธิ์
-   [ ] สามารถแสดง Ticket บนมือถือ
-   [ ] สามารถ Download / Print หากกำหนด
-   [ ] Staff สามารถ Scan QR
-   [ ] ระบบตอบผลการ Scan ทันที
-   [ ] บันทึก Check-in Time
-   [ ] บันทึก Staff / Device ที่ Check-in

------------------------------------------------------------------------

# 12. Check-in Workflow

``` text
Booking
   ↓
Confirmed
   ↓
E-Ticket
   ↓
QR Scan
   ↓
Validate Ticket
   ↓
Validate Date
   ↓
Validate Event
   ↓
Validate Round
   ↓
Validate Ticket Status
   ↓
CHECKED_IN
```

Test:

-   [ ] QR ถูกต้อง → ผ่าน
-   [ ] QR ผิด → ไม่ผ่าน
-   [ ] QR หมดอายุ → ไม่ผ่าน
-   [ ] QR ถูกยกเลิก → ไม่ผ่าน
-   [ ] QR ใช้ซ้ำ → แจ้งเตือน
-   [ ] QR คนละ Event → ไม่ผ่าน
-   [ ] QR คนละรอบ → ไม่ผ่าน
-   [ ] Check-in ถูกบันทึก
-   [ ] Dashboard อัปเดต

------------------------------------------------------------------------

# 13. Staff Dashboard

## TOR 6.4.1.1(4)

Dashboard ต้องแสดงข้อมูลเพื่อเตรียมความพร้อมของเจ้าหน้าที่และวิทยากร

-   [ ] จำนวน Booking วันนี้
-   [ ] จำนวน Confirmed
-   [ ] จำนวน Waiting List
-   [ ] จำนวน Check-in
-   [ ] จำนวนยังไม่มา
-   [ ] จำนวน Cancelled
-   [ ] จำนวนผู้เข้าชมต่อรอบ
-   [ ] Capacity ต่อรอบ
-   [ ] Available Seats
-   [ ] Group Booking
-   [ ] วิทยากร
-   [ ] Staff Assignment
-   [ ] Event Schedule
-   [ ] Alert / Notification

------------------------------------------------------------------------

# 14. Membership & Loyalty Program

## TOR 6.4.1.3

------------------------------------------------------------------------

## 14.1 Single Sign-on

### TOR 6.4.1.3(1)

รองรับ:

-   [ ] Facebook
-   [ ] LINE
-   [ ] Google Account

ตรวจสอบ:

-   [ ] Login สำเร็จ
-   [ ] Account Linking
-   [ ] Email/Identity Mapping
-   [ ] Logout
-   [ ] Session Management
-   [ ] Error Handling
-   [ ] ยกเลิก Login จาก Provider
-   [ ] Provider Token ไม่ถูกเปิดเผย

------------------------------------------------------------------------

# 15. Member Management

-   [ ] สมัครสมาชิก
-   [ ] Login
-   [ ] Logout
-   [ ] Profile
-   [ ] Edit Profile
-   [ ] Change Password หากมี Local Login
-   [ ] Forgot Password หากมี Local Login
-   [ ] Booking History
-   [ ] Ticket History
-   [ ] Point Balance
-   [ ] Point History
-   [ ] Membership Tier
-   [ ] Benefits
-   [ ] Order History

------------------------------------------------------------------------

# 16. Point Accumulation

## TOR 6.4.1.3(2)

คะแนนสามารถเกิดจาก:

-   [ ] Check-in
-   [ ] การเข้าชม
-   [ ] การซื้อสินค้า
-   [ ] การเข้าร่วมกิจกรรม
-   [ ] การสัมมนา
-   [ ] Workshop

ตรวจสอบ:

-   [ ] กำหนด Point Rule
-   [ ] คำนวณคะแนน
-   [ ] เพิ่มคะแนน
-   [ ] หักคะแนน
-   [ ] แก้ไขคะแนนโดย Admin
-   [ ] Point History
-   [ ] Transaction ID
-   [ ] ป้องกัน Point ซ้ำ
-   [ ] ป้องกัน Point Fraud
-   [ ] Balance ถูกต้อง
-   [ ] Audit Log

------------------------------------------------------------------------

# 17. Membership Tier

## TOR 6.4.1.3(3)

ตัวอย่าง:

``` text
Member
Silver
Gold
```

-   [ ] สร้าง Tier
-   [ ] แก้ไข Tier
-   [ ] ลบ/ปิด Tier
-   [ ] กำหนดเกณฑ์ Tier
-   [ ] คำนวณ Tier
-   [ ] Upgrade
-   [ ] Downgrade หากระบบกำหนด
-   [ ] Benefits ต่อ Tier
-   [ ] ส่วนลดร้านค้า
-   [ ] สิทธิ์นิทรรศการพิเศษ
-   [ ] สิทธิ์กิจกรรม
-   [ ] แสดง Tier ใน Profile

------------------------------------------------------------------------

# 18. Online Museum Shop & E-Commerce

## TOR 6.4.1.4

------------------------------------------------------------------------

# 19. Product Catalog

## TOR 6.4.1.4(1)

-   [ ] Product List
-   [ ] Product Detail
-   [ ] Product Image
-   [ ] Product Name TH
-   [ ] Product Name EN
-   [ ] Description
-   [ ] SKU
-   [ ] Price
-   [ ] Stock
-   [ ] Category
-   [ ] Product Status
-   [ ] Search
-   [ ] Filter
-   [ ] Sort
-   [ ] Pagination
-   [ ] Admin CRUD Product

------------------------------------------------------------------------

# 20. Inventory

-   [ ] Stock Quantity
-   [ ] Reserved Quantity
-   [ ] Available Quantity
-   [ ] Stock Deduction
-   [ ] Stock Return
-   [ ] Low Stock Alert
-   [ ] Out of Stock
-   [ ] Prevent Negative Stock
-   [ ] Inventory Audit

------------------------------------------------------------------------

# 21. Shopping Cart & Checkout

## TOR 6.4.1.4(2)

-   [ ] Add to Cart
-   [ ] Remove
-   [ ] Update Quantity
-   [ ] Calculate Subtotal
-   [ ] Calculate Shipping
-   [ ] Calculate Discount
-   [ ] Calculate Total
-   [ ] Validate Stock
-   [ ] Checkout
-   [ ] Customer Information
-   [ ] Shipping Address
-   [ ] Contact Information
-   [ ] Order Summary
-   [ ] Confirm Order

### Shipping

-   [ ] รองรับค่าส่งตามน้ำหนัก หากกำหนด
-   [ ] รองรับค่าส่งตามระยะทาง หากกำหนด
-   [ ] แสดงค่าส่งก่อนชำระเงิน
-   [ ] ไม่คำนวณผิดเมื่อเปลี่ยนจำนวนสินค้า

------------------------------------------------------------------------

# 22. Integrated Payment Gateway

## TOR 6.4.1.4(3)

รองรับตาม TOR:

-   [ ] QR PromptPay
-   [ ] Credit Card
-   [ ] Debit Card
-   [ ] Mobile Banking

### Payment Status

``` text
PENDING
PROCESSING
PAID
FAILED
CANCELLED
EXPIRED
REFUNDED
```

### Payment Controls

-   [ ] Payment ID
-   [ ] Order ID
-   [ ] Amount
-   [ ] Currency
-   [ ] Transaction Reference
-   [ ] Timestamp
-   [ ] Payment Status
-   [ ] Callback / Webhook Validation
-   [ ] ป้องกันการจ่ายซ้ำ
-   [ ] ป้องกัน Order ซ้ำ
-   [ ] ป้องกัน Amount Manipulation
-   [ ] ไม่เก็บข้อมูลบัตรที่ไม่ควรเก็บ
-   [ ] Payment Failure Handling
-   [ ] Timeout Handling
-   [ ] Refund Handling หากมีในขอบเขต

### Payment Test Cases

-   [ ] จ่ายสำเร็จ
-   [ ] จ่ายไม่สำเร็จ
-   [ ] ยกเลิก
-   [ ] Timeout
-   [ ] จ่ายซ้ำ
-   [ ] Refresh ระหว่างจ่าย
-   [ ] Callback ซ้ำ
-   [ ] Amount ไม่ตรง
-   [ ] Order ถูกยกเลิกระหว่าง Payment

------------------------------------------------------------------------

# 23. Order Tracking

## TOR 6.4.1.4(4)

-   [ ] Order Number
-   [ ] Order Date
-   [ ] Order Items
-   [ ] Payment Status
-   [ ] Fulfillment Status
-   [ ] Shipping Status
-   [ ] Tracking Number
-   [ ] Customer สามารถดูสถานะ
-   [ ] Admin สามารถเปลี่ยนสถานะ

ตัวอย่างสถานะ:

``` text
PENDING_PAYMENT
PAID
PROCESSING
PACKED
SHIPPED
DELIVERED
CANCELLED
REFUNDED
```

------------------------------------------------------------------------

# 24. Responsive Web Design

## TOR 6.4.1.5(1)

รองรับ:

-   [ ] Desktop PC
-   [ ] Notebook
-   [ ] Tablet
-   [ ] Smartphone
-   [ ] Portrait
-   [ ] Landscape

ตรวจทุกหน้าหลัก:

-   [ ] Homepage
-   [ ] Event
-   [ ] Booking
-   [ ] Waiting List
-   [ ] Ticket
-   [ ] Membership
-   [ ] Shop
-   [ ] Product Detail
-   [ ] Cart
-   [ ] Checkout
-   [ ] Payment
-   [ ] Order
-   [ ] Login
-   [ ] Admin
-   [ ] Dashboard

ตรวจ:

-   [ ] ไม่มี Horizontal Scroll โดยไม่จำเป็น
-   [ ] Menu ใช้งานได้
-   [ ] Button ไม่ชนกัน
-   [ ] Form ไม่ล้นจอ
-   [ ] QR Code แสดงถูกต้อง
-   [ ] ตารางมีวิธีแสดงบนมือถือ
-   [ ] Font อ่านง่าย
-   [ ] Image ไม่ล้น Container

------------------------------------------------------------------------

# 25. Browser Compatibility

## TOR 6.4.1.5(2)

### Microsoft Edge

-   [ ] Version 114+
-   [ ] Login
-   [ ] Booking
-   [ ] Ticket
-   [ ] Shop
-   [ ] Payment
-   [ ] Admin

### Google Chrome

-   [ ] Version 114+
-   [ ] Login
-   [ ] Booking
-   [ ] Ticket
-   [ ] Shop
-   [ ] Payment
-   [ ] Admin

### Mozilla Firefox

-   [ ] Version 114+
-   [ ] Login
-   [ ] Booking
-   [ ] Ticket
-   [ ] Shop
-   [ ] Payment
-   [ ] Admin

### Safari

-   [ ] Version 16+
-   [ ] Login
-   [ ] Booking
-   [ ] Ticket
-   [ ] Shop
-   [ ] Payment
-   [ ] Admin

------------------------------------------------------------------------

# 26. Multilingual

## TOR 6.4.1.5(3)

รองรับ:

``` text
TH = ภาษาไทย
EN = English
```

ตรวจสอบ:

-   [ ] Language Switch
-   [ ] Menu
-   [ ] Homepage
-   [ ] Event
-   [ ] Exhibition
-   [ ] Booking
-   [ ] Waiting List
-   [ ] Ticket
-   [ ] Membership
-   [ ] Shop
-   [ ] Checkout
-   [ ] Payment
-   [ ] Order
-   [ ] Notification
-   [ ] Error Message
-   [ ] Validation Message
-   [ ] Admin
-   [ ] Report

### Content Quality

-   [ ] ไม่มีข้อความแปลตกหล่น
-   [ ] ไม่มี Key เช่น `booking.title`
-   [ ] ไม่มีข้อความภาษาไทยในหน้า EN โดยไม่ตั้งใจ
-   [ ] ไม่มีข้อความภาษาอังกฤษในหน้า TH โดยไม่ตั้งใจ
-   [ ] Date Format ถูกต้อง
-   [ ] Number Format ถูกต้อง
-   [ ] Currency Format ถูกต้อง

------------------------------------------------------------------------

# 27. Web Accessibility

## TOR 6.4.1.5(4)

> **ข้อกำหนด:** WCAG 2.0 Level AA หรือเทียบเท่าขึ้นไป

## 27.1 Keyboard

-   [ ] ใช้งานได้ด้วย Keyboard
-   [ ] Tab Order ถูกต้อง
-   [ ] Shift+Tab ถูกต้อง
-   [ ] Focus เห็นชัด
-   [ ] Modal จัดการ Focus
-   [ ] Dropdown ใช้งานได้
-   [ ] Form ใช้งานได้
-   [ ] Button ใช้งานได้
-   [ ] ไม่มี Keyboard Trap

## 27.2 Screen Reader

-   [ ] Semantic HTML
-   [ ] Heading Structure
-   [ ] Label
-   [ ] Alt Text
-   [ ] ARIA เมื่อจำเป็น
-   [ ] Landmark
-   [ ] Error Announcement
-   [ ] Status Announcement

## 27.3 Visual

-   [ ] Contrast ผ่านเกณฑ์
-   [ ] ไม่ใช้สีเพียงอย่างเดียว
-   [ ] Font อ่านง่าย
-   [ ] Zoom ได้
-   [ ] Text ไม่ถูกตัด
-   [ ] Focus State ชัดเจน

## 27.4 Forms

-   [ ] Label ทุก Input
-   [ ] Required Field ชัดเจน
-   [ ] Validation ชัดเจน
-   [ ] Error Message เข้าใจง่าย
-   [ ] Error ไม่พึ่งพาสีเพียงอย่างเดียว

## 27.5 Accessibility Evidence

-   [ ] Automated Accessibility Scan
-   [ ] Manual Keyboard Test
-   [ ] Screen Reader Test
-   [ ] Accessibility Report
-   [ ] รายการ Issue
-   [ ] หลักฐานแก้ไข Issue

------------------------------------------------------------------------

# 28. Concurrent Traffic

## TOR 6.4.1.5(5)

> **ข้อกำหนด:** รองรับผู้ใช้งานไม่น้อยกว่า 200 คนในเวลาเดียวกัน

## 28.1 Load Test

ทดสอบอย่างน้อย:

-   [ ] 50 Concurrent
-   [ ] 100 Concurrent
-   [ ] 150 Concurrent
-   [ ] 200 Concurrent

## 28.2 Critical Operations

-   [ ] Homepage
-   [ ] Login
-   [ ] Event List
-   [ ] Event Detail
-   [ ] Booking
-   [ ] Waiting List
-   [ ] Ticket
-   [ ] Dashboard
-   [ ] Product
-   [ ] Cart
-   [ ] Checkout
-   [ ] API

## 28.3 Metrics

บันทึก:

-   [ ] Requests/sec
-   [ ] Average Response Time
-   [ ] P95 Response Time
-   [ ] P99 Response Time
-   [ ] Error Rate
-   [ ] CPU
-   [ ] RAM
-   [ ] Database CPU
-   [ ] Database Connections
-   [ ] Network
-   [ ] Disk
-   [ ] Queue
-   [ ] API Timeout

## 28.4 Critical Booking Race Condition Test

สถานการณ์:

``` text
Event Capacity = 100

ผู้ใช้ 200 คน
พยายามจองรอบเดียวกัน
ในช่วงเวลาใกล้เคียงกัน
```

ต้องตรวจ:

-   [ ] Confirmed Booking \<= 100
-   [ ] ไม่มี Booking ซ้ำ
-   [ ] ไม่มี Negative Capacity
-   [ ] ไม่มี Overselling
-   [ ] Waiting List ถูกสร้างถูกต้อง
-   [ ] Transaction ไม่สูญหาย
-   [ ] Database Consistency ถูกต้อง
-   [ ] Audit Log ถูกต้อง

### Evidence

-   [ ] Load Test Script
-   [ ] Load Test Report
-   [ ] Server Monitoring
-   [ ] Database Monitoring
-   [ ] Screenshot / Dashboard
-   [ ] Test Result

------------------------------------------------------------------------

# 29. CMS / Website Management

## TOR 6.4.1.5(6)

ผู้ดูแลระบบสามารถ:

-   [ ] เพิ่ม Menu
-   [ ] ลบ Menu
-   [ ] แก้ไข Menu
-   [ ] จัดลำดับ Menu
-   [ ] เพิ่ม Page
-   [ ] แก้ไข Page
-   [ ] ลบ Page
-   [ ] Publish / Unpublish
-   [ ] จัดการ News
-   [ ] จัดการ Activities
-   [ ] จัดการ Event Content
-   [ ] จัดการ Banner
-   [ ] จัดการ Image
-   [ ] External Link
-   [ ] Internal Link
-   [ ] SEO Metadata หากอยู่ในขอบเขต
-   [ ] Preview ก่อน Publish หากอยู่ในขอบเขต

------------------------------------------------------------------------

# 30. User Manual & Admin Manual

## TOR 6.4.1.5(7)

## 30.1 User Manual

-   [ ] สมัครสมาชิก
-   [ ] Login
-   [ ] จองเข้าชม
-   [ ] ยกเลิก Booking
-   [ ] Waiting List
-   [ ] ดู E-Ticket
-   [ ] ใช้ QR Code
-   [ ] Membership
-   [ ] Point
-   [ ] Shop
-   [ ] Cart
-   [ ] Checkout
-   [ ] Payment
-   [ ] Order Tracking

## 30.2 Admin Manual

-   [ ] Login Admin
-   [ ] User Management
-   [ ] Membership
-   [ ] Event Management
-   [ ] Round Management
-   [ ] Booking
-   [ ] Waiting List
-   [ ] Ticket
-   [ ] Check-in
-   [ ] Group Booking
-   [ ] Product
-   [ ] Inventory
-   [ ] Order
-   [ ] Payment
-   [ ] CMS
-   [ ] Dashboard
-   [ ] Report
-   [ ] Export
-   [ ] Notification
-   [ ] User Role
-   [ ] System Settings

## 30.3 Video Tutorial

-   [ ] User Tutorial
-   [ ] Admin Tutorial
-   [ ] Booking Tutorial
-   [ ] Check-in Tutorial
-   [ ] Shop Tutorial
-   [ ] Report Tutorial

------------------------------------------------------------------------

# 31. Dashboard & Reporting

## TOR 6.4.1.5(8)

## 31.1 Visitor Report

-   [ ] Daily
-   [ ] Weekly
-   [ ] Monthly
-   [ ] Yearly
-   [ ] By Event
-   [ ] By Round
-   [ ] By Date
-   [ ] Booking
-   [ ] Check-in
-   [ ] Cancellation
-   [ ] Waiting List

## 31.2 Membership Report

-   [ ] Total Members
-   [ ] New Members
-   [ ] Active Members
-   [ ] Tier
-   [ ] Points
-   [ ] Point Transactions

## 31.3 Event Report

-   [ ] Event
-   [ ] Capacity
-   [ ] Booking
-   [ ] Attendance
-   [ ] Cancellation
-   [ ] Waiting List
-   [ ] Attendance Rate

## 31.4 Shop Report

-   [ ] Orders
-   [ ] Sales
-   [ ] Products
-   [ ] Best Sellers
-   [ ] Stock
-   [ ] Payment
-   [ ] Order Status

------------------------------------------------------------------------

# 32. Export

## TOR 6.4.1.5(8)

ต้องรองรับ:

-   [ ] CSV
-   [ ] PDF
-   [ ] Text

ตรวจ:

-   [ ] Export Booking
-   [ ] Export Check-in
-   [ ] Export Visitor
-   [ ] Export Event
-   [ ] Export Waiting List
-   [ ] Export Membership
-   [ ] Export Points
-   [ ] Export Order
-   [ ] Export Sales
-   [ ] Export Inventory
-   [ ] Export Report

### Export Security

-   [ ] ตรวจสิทธิ์ก่อน Export
-   [ ] User ไม่สามารถ Export ข้อมูล Admin
-   [ ] จำกัดข้อมูลส่วนบุคคล
-   [ ] Audit Log
-   [ ] Export Filename ถูกต้อง
-   [ ] Encoding ภาษาไทยถูกต้อง
-   [ ] PDF ภาษาไทยไม่แตก
-   [ ] CSV เปิดใน Excel ได้ถูกต้อง

------------------------------------------------------------------------

# 33. Ticket & Round Management

## TOR 6.4.1.5(9)

-   [ ] สร้างรอบ
-   [ ] แก้ไขรอบ
-   [ ] ลบรอบ
-   [ ] เปิดรอบ
-   [ ] ปิดรอบ
-   [ ] กำหนดวัน
-   [ ] กำหนดเวลา
-   [ ] กำหนด Capacity
-   [ ] กำหนดประเภท Ticket
-   [ ] กำหนดราคา หากมี
-   [ ] กำหนดสถานะ
-   [ ] ตรวจจำนวนจอง
-   [ ] ตรวจจำนวนคงเหลือ
-   [ ] แจ้งเตือนเมื่อมีการเปลี่ยนแปลง
-   [ ] Audit Log

------------------------------------------------------------------------

# 34. User Booking Management

## TOR 6.4.1.5(10)

ผู้ใช้ทั่วไปสามารถ:

-   [ ] Create Booking
-   [ ] Read Booking
-   [ ] Update Booking
-   [ ] Cancel/Delete Booking ตามสิทธิ์
-   [ ] View Booking History
-   [ ] View Ticket
-   [ ] View QR
-   [ ] View Status
-   [ ] View Event
-   [ ] View Round

### Permission

-   [ ] User แก้ไขได้เฉพาะ Booking ของตนเอง
-   [ ] User ไม่สามารถแก้ไข Booking ของผู้อื่น
-   [ ] User ไม่สามารถเปลี่ยนสถานะเป็น Confirmed โดยตรง
-   [ ] User ไม่สามารถเพิ่ม Capacity
-   [ ] User ไม่สามารถแก้ไขข้อมูลระบบ

------------------------------------------------------------------------

# 35. Admin Booking Management

## TOR 6.4.1.5(11)

Admin สามารถ:

-   [ ] Create Booking
-   [ ] Read Booking
-   [ ] Update Booking
-   [ ] Cancel/Delete Booking
-   [ ] Search
-   [ ] Filter
-   [ ] Sort
-   [ ] Change Status
-   [ ] Change Round
-   [ ] Change Capacity ตามสิทธิ์
-   [ ] Assign Staff
-   [ ] Assign Guide
-   [ ] Manage Group
-   [ ] View Audit Log

------------------------------------------------------------------------

# 36. Capacity / Round Open-Close

## TOR 6.4.1.5(12)

Admin สามารถ:

-   [ ] กำหนด Capacity
-   [ ] กำหนดช่วงเวลา
-   [ ] เปิด Booking
-   [ ] ปิด Booking
-   [ ] เปิดเฉพาะบางวัน
-   [ ] ปิดบางรอบ
-   [ ] จำกัดจำนวนคน
-   [ ] เปลี่ยน Capacity
-   [ ] ตรวจผลกระทบเมื่อ Capacity ลดลง
-   [ ] ระบบป้องกันการลด Capacity ต่ำกว่าจำนวน Confirmed โดยไม่มี Warning
-   [ ] มี Audit Log

------------------------------------------------------------------------

# 37. Admin Notification

## TOR 6.4.1.5(13)

Admin ต้องได้รับแจ้งเมื่อ:

-   [ ] มี Booking ใหม่
-   [ ] Booking ถูกยกเลิก
-   [ ] Booking ถูกแก้ไข
-   [ ] มีการเปลี่ยนแปลงรอบ
-   [ ] มี Waiting List
-   [ ] รอบเต็ม
-   [ ] มี Payment ใหม่
-   [ ] Payment Failed
-   [ ] มี Order ใหม่
-   [ ] Event มีการเปลี่ยนแปลง

------------------------------------------------------------------------

# 38. Notification Architecture

## 38.1 Notification Event Matrix

  Event                    User    Admin   Email   SMS     In-App
  ------------------------ ------- ------- ------- ------- --------
  Booking Created          \[ \]   \[ \]   \[ \]   \[ \]   \[ \]
  Booking Confirmed        \[ \]   \[ \]   \[ \]   \[ \]   \[ \]
  Booking Cancelled        \[ \]   \[ \]   \[ \]   \[ \]   \[ \]
  Waiting List Joined      \[ \]   \[ \]   \[ \]   \[ \]   \[ \]
  Waiting List Available   \[ \]   \[ \]   \[ \]   \[ \]   \[ \]
  Event Changed            \[ \]   \[ \]   \[ \]   \[ \]   \[ \]
  Event Cancelled          \[ \]   \[ \]   \[ \]   \[ \]   \[ \]
  Payment Success          \[ \]   \[ \]   \[ \]   \[ \]   \[ \]
  Payment Failed           \[ \]   \[ \]   \[ \]   \[ \]   \[ \]
  New Order                \[ \]   \[ \]   \[ \]   \[ \]   \[ \]

------------------------------------------------------------------------

# 39. Authentication & Authorization

## 39.1 Roles

อย่างน้อยควรพิจารณา:

``` text
PUBLIC
MEMBER
STAFF
ADMIN
SUPER ADMIN
```

หากโครงการกำหนด Role อื่น ให้เพิ่มในตาราง

  ----------------------------------------------------------------------------------
  Role       Website   Booking   Check-in      Shop    Report         User    System
                                                                Management 
  -------- --------- --------- ---------- --------- --------- ------------ ---------
  Public           ✓      จำกัด         \-         ✓        \-           \-        \-

  Member           ✓         ✓         \-         ✓        \-      Profile        \-

  Staff            ✓         ✓          ✓    ตามสิทธิ์         ✓         จำกัด        \-

  Admin            ✓         ✓          ✓         ✓         ✓            ✓      จำกัด

  Super            ✓         ✓          ✓         ✓         ✓            ✓         ✓
  Admin                                                                    
  ----------------------------------------------------------------------------------

> ตารางนี้เป็นตัวอย่างสำหรับตรวจสอบสิทธิ์ ไม่ใช่การกำหนด Role แทน TOR

## 39.2 Authorization Test

-   [ ] User เข้าหน้า Admin ไม่ได้
-   [ ] Staff เข้าฟังก์ชันที่ไม่ได้รับสิทธิ์ไม่ได้
-   [ ] Admin ทำงานตามสิทธิ์
-   [ ] API ตรวจสิทธิ์ ไม่ใช่ตรวจเฉพาะ Frontend
-   [ ] Direct URL Access ถูกป้องกัน
-   [ ] Object ID Enumeration ถูกป้องกัน
-   [ ] User แก้ข้อมูลของผู้อื่นไม่ได้

------------------------------------------------------------------------

# 40. PDPA & Privacy

## TOR 6.4

> **ข้อกำหนดสำคัญ:** ระบบต้องมีมาตรการรักษาความปลอดภัยของข้อมูล และสอดคล้องกับ
> พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA) รวมถึงจัดทำ Privacy Policy อย่างเคร่งครัด

## 40.1 Personal Data Inventory

ระบุว่าระบบเก็บข้อมูลใดบ้าง:

-   [ ] ชื่อ
-   [ ] นามสกุล
-   [ ] Email
-   [ ] Phone
-   [ ] Address
-   [ ] Account ID
-   [ ] Social Login Identifier
-   [ ] Booking History
-   [ ] Check-in History
-   [ ] Membership
-   [ ] Point History
-   [ ] Order History
-   [ ] Payment Reference
-   [ ] IP Address หากมี
-   [ ] Device Information หากมี
-   [ ] Cookie / Analytics หากมี

## 40.2 Privacy Policy

-   [ ] มี Privacy Policy
-   [ ] แสดงก่อน/ขณะเก็บข้อมูลตามความเหมาะสม
-   [ ] ระบุวัตถุประสงค์
-   [ ] ระบุประเภทข้อมูล
-   [ ] ระบุการใช้ข้อมูล
-   [ ] ระบุการเปิดเผยข้อมูล
-   [ ] ระบุระยะเวลาเก็บรักษา
-   [ ] ระบุสิทธิของเจ้าของข้อมูล
-   [ ] ระบุช่องทางติดต่อ
-   [ ] Version ของ Privacy Policy
-   [ ] Effective Date

## 40.3 Data Protection

-   [ ] HTTPS
-   [ ] Password Hashing
-   [ ] Session Protection
-   [ ] Secure Cookie
-   [ ] Access Control
-   [ ] Database Access Control
-   [ ] Backup Protection
-   [ ] Secrets ไม่อยู่ใน Source Code
-   [ ] API Keys ไม่เปิดเผยใน Frontend
-   [ ] Logs ไม่บันทึกข้อมูลสำคัญเกินจำเป็น
-   [ ] Payment Data ไม่ถูกเก็บเกินความจำเป็น

## 40.4 Data Lifecycle

``` text
Collect
  ↓
Use
  ↓
Store
  ↓
Access
  ↓
Retain
  ↓
Archive / Delete
```

ตรวจ:

-   [ ] Data Collection
-   [ ] Data Usage
-   [ ] Data Retention
-   [ ] Data Deletion
-   [ ] Backup Retention
-   [ ] Access Review

------------------------------------------------------------------------

# 41. Security Checklist

## 41.1 Application Security

-   [ ] Input Validation
-   [ ] Output Encoding
-   [ ] XSS Protection
-   [ ] SQL Injection Protection
-   [ ] CSRF Protection
-   [ ] Authentication Protection
-   [ ] Authorization
-   [ ] Rate Limiting
-   [ ] Brute Force Protection
-   [ ] Secure Headers
-   [ ] Error Handling
-   [ ] No Sensitive Error Messages
-   [ ] File Upload Validation
-   [ ] File Type Validation
-   [ ] File Size Limit
-   [ ] Path Traversal Protection

## 41.2 API Security

-   [ ] Authentication
-   [ ] Authorization
-   [ ] Rate Limit
-   [ ] Input Validation
-   [ ] Pagination
-   [ ] Object-level Authorization
-   [ ] No Sensitive Data Leakage
-   [ ] Secure Error Response
-   [ ] API Versioning หากจำเป็น
-   [ ] API Documentation

## 41.3 Infrastructure

-   [ ] HTTPS
-   [ ] Firewall
-   [ ] Database Access Restriction
-   [ ] Server Access Control
-   [ ] Secret Management
-   [ ] Backup
-   [ ] Monitoring
-   [ ] Logging
-   [ ] Alerting
-   [ ] Patch Management

------------------------------------------------------------------------

# 42. Audit Log

ระบบควรบันทึกเหตุการณ์สำคัญ:

-   [ ] Login
-   [ ] Logout
-   [ ] Failed Login
-   [ ] Create Booking
-   [ ] Update Booking
-   [ ] Cancel Booking
-   [ ] Check-in
-   [ ] Change Capacity
-   [ ] Create Event
-   [ ] Update Event
-   [ ] Delete Event
-   [ ] Point Adjustment
-   [ ] Membership Tier Change
-   [ ] Product Change
-   [ ] Order Change
-   [ ] Payment Status Change
-   [ ] User Role Change
-   [ ] Export Data
-   [ ] Admin Action

Audit Log Fields:

-   [ ] Timestamp
-   [ ] User ID
-   [ ] Role
-   [ ] Action
-   [ ] Object Type
-   [ ] Object ID
-   [ ] Before
-   [ ] After
-   [ ] IP หากอยู่ในขอบเขต
-   [ ] Result

------------------------------------------------------------------------

# 43. Backup & Recovery

-   [ ] Database Backup
-   [ ] Application Backup
-   [ ] File / Media Backup
-   [ ] Backup Schedule
-   [ ] Backup Retention
-   [ ] Backup Encryption
-   [ ] Restore Test
-   [ ] Disaster Recovery Procedure
-   [ ] Recovery Documentation

------------------------------------------------------------------------

# 44. Functional Test Matrix

  ---------------------------------------------------------------------------------------------------------
  Module         Create     Read   Update   Delete/Cancel   Validation   Permission   Notification    Audit
  ------------ -------- -------- -------- --------------- ------------ ------------ -------------- --------
  Event           \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]

  Round           \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]

  Booking         \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]

  Waiting List    \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]

  Ticket          \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]

  Membership      \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]

  Points          \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]

  Product         \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]

  Inventory       \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]

  Order           \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]

  Payment         \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]

  CMS             \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]

  Report          \[ \]    \[ \]    \[ \]           \[ \]        \[ \]        \[ \]          \[ \]    \[ \]
  ---------------------------------------------------------------------------------------------------------

------------------------------------------------------------------------

# 45. End-to-End Test Scenarios

## E2E-001 --- Normal Individual Booking

``` text
Open Website
→ Select Event
→ Select Date
→ Select Round
→ Enter Visitor Information
→ Submit Booking
→ Confirm
→ Generate Ticket
→ Generate QR
→ Receive Notification
→ Scan QR
→ Check-in
→ Dashboard Updated
```

-   [ ] PASS
-   [ ] PARTIAL
-   [ ] FAIL

Evidence:

``` text
URL:
Screenshot:
Test Data:
Result:
```

------------------------------------------------------------------------

## E2E-002 --- Full Capacity

``` text
Capacity = 10

Booking #1-10 → Confirmed
Booking #11 → Full
Booking #11 → Waiting List
```

-   [ ] Capacity ถูกต้อง
-   [ ] Booking #11 ไม่สามารถ Confirm ได้
-   [ ] Waiting List ถูกสร้าง
-   [ ] Queue Number ถูกสร้าง
-   [ ] Notification ถูกส่ง

------------------------------------------------------------------------

## E2E-003 --- Cancellation → Waiting List

``` text
Capacity = 10
Confirmed = 10

User #5 Cancels
↓
Available = 1
↓
ระบบค้นหา Waiting List
↓
เลือก Queue #1
↓
แจ้งเตือน
↓
Confirm
↓
Ticket Generated
```

-   [ ] PASS
-   [ ] PARTIAL
-   [ ] FAIL

------------------------------------------------------------------------

## E2E-004 --- QR Check-in

-   [ ] QR Valid
-   [ ] Date Valid
-   [ ] Event Valid
-   [ ] Round Valid
-   [ ] Ticket Status Valid
-   [ ] Check-in Success
-   [ ] Duplicate Scan ถูกป้องกัน
-   [ ] Dashboard Update

------------------------------------------------------------------------

## E2E-005 --- Group Booking

-   [ ] Create Group
-   [ ] Specify Member Count
-   [ ] Select Date
-   [ ] Select Round
-   [ ] Assign Staff
-   [ ] Assign Guide
-   [ ] Confirm
-   [ ] Generate Ticket/Booking
-   [ ] Check-in

------------------------------------------------------------------------

## E2E-006 --- Membership

``` text
Register
→ Social Login
→ Member Profile
→ Booking
→ Check-in
→ Earn Points
→ Tier Calculation
→ Benefit
```

-   [ ] PASS
-   [ ] PARTIAL
-   [ ] FAIL

------------------------------------------------------------------------

## E2E-007 --- Online Shop

``` text
Product
→ Cart
→ Checkout
→ Shipping
→ Payment
→ Order
→ Processing
→ Shipping
→ Tracking
→ Delivered
```

-   [ ] PASS
-   [ ] PARTIAL
-   [ ] FAIL

------------------------------------------------------------------------

# 46. Negative Test Cases

ต้องทดสอบกรณีผิดพลาด ไม่ใช่เฉพาะกรณีปกติ

## Booking

-   [ ] จองโดยไม่ Login
-   [ ] กรอกข้อมูลไม่ครบ
-   [ ] จำนวนคน = 0
-   [ ] จำนวนคนติดลบ
-   [ ] จำนวนคนเกิน Capacity
-   [ ] รอบปิด
-   [ ] Event หมดอายุ
-   [ ] Booking ซ้ำ
-   [ ] Refresh ระหว่าง Submit
-   [ ] Double Click Submit
-   [ ] Request ซ้ำ

## Ticket

-   [ ] QR ปลอม
-   [ ] QR หมดอายุ
-   [ ] QR Cancelled
-   [ ] QR ใช้ซ้ำ
-   [ ] QR คนละ Event
-   [ ] QR คนละ Round

## Payment

-   [ ] Payment Fail
-   [ ] Payment Timeout
-   [ ] Payment Cancel
-   [ ] Callback ซ้ำ
-   [ ] Amount ไม่ตรง
-   [ ] Order ไม่พบ
-   [ ] Payment สำเร็จแต่ Callback ล่าช้า

## Admin

-   [ ] User เปิด Admin URL
-   [ ] Staff เข้าหน้าที่ไม่มีสิทธิ์
-   [ ] API ถูกเรียกโดยไม่มี Token
-   [ ] Token หมดอายุ
-   [ ] แก้ Object ID ของ User อื่น

------------------------------------------------------------------------

# 47. Data Integrity Tests

-   [ ] Booking Count ตรงกับ Database
-   [ ] Capacity ตรงกับ Booking
-   [ ] Available Seat ถูกต้อง
-   [ ] Waiting List ถูกต้อง
-   [ ] Ticket ตรงกับ Booking
-   [ ] Check-in ตรงกับ Ticket
-   [ ] Point Balance ตรงกับ Transaction
-   [ ] Order Total ตรงกับ Order Items
-   [ ] Payment Amount ตรงกับ Order
-   [ ] Stock ตรงกับ Order
-   [ ] Report ตรงกับ Database

------------------------------------------------------------------------

# 48. UI / UX Quality Checklist

-   [ ] Navigation เข้าใจง่าย
-   [ ] CTA ชัดเจน
-   [ ] Button มีสถานะ Hover
-   [ ] Button มีสถานะ Disabled
-   [ ] Loading State
-   [ ] Empty State
-   [ ] Error State
-   [ ] Success State
-   [ ] Confirmation Dialog
-   [ ] Form Validation
-   [ ] Toast / Notification
-   [ ] Mobile Navigation
-   [ ] Typography สม่ำเสมอ
-   [ ] Spacing สม่ำเสมอ
-   [ ] สีสอดคล้องกับ Brand
-   [ ] Icon มีความหมาย
-   [ ] ไม่มี Dead End
-   [ ] User รู้ว่าต้องทำอะไรต่อ

------------------------------------------------------------------------

# 49. Performance Checklist

-   [ ] Homepage Load
-   [ ] Event List Load
-   [ ] Booking Form Load
-   [ ] Dashboard Load
-   [ ] Product List Load
-   [ ] Product Detail Load
-   [ ] Checkout Load
-   [ ] API Response
-   [ ] Database Query
-   [ ] Image Optimization
-   [ ] Cache
-   [ ] Pagination
-   [ ] Lazy Loading
-   [ ] Compression
-   [ ] CDN หากมี

------------------------------------------------------------------------

# 50. SEO / Public Website Quality

หากอยู่ในขอบเขต Website Platform:

-   [ ] Page Title
-   [ ] Meta Description
-   [ ] Canonical
-   [ ] Open Graph
-   [ ] Sitemap
-   [ ] Robots
-   [ ] Clean URL
-   [ ] Heading Structure
-   [ ] Image Alt
-   [ ] 404 Page
-   [ ] Redirect
-   [ ] Social Sharing

------------------------------------------------------------------------

# 51. Logging & Monitoring

-   [ ] Application Log
-   [ ] API Log
-   [ ] Error Log
-   [ ] Authentication Log
-   [ ] Payment Log
-   [ ] Booking Log
-   [ ] Audit Log
-   [ ] Server Monitoring
-   [ ] Database Monitoring
-   [ ] Disk Monitoring
-   [ ] Alerting

------------------------------------------------------------------------

# 52. UAT Checklist

## UAT-001 Public Website

-   [ ] ผู้ใช้เปิด Website
-   [ ] Website ใช้งานได้
-   [ ] Navigation ถูกต้อง
-   [ ] Content ถูกต้อง
-   [ ] TH/EN ถูกต้อง

## UAT-002 Booking

-   [ ] ผู้ใช้จอง Event
-   [ ] ได้ Confirmation
-   [ ] ได้ Ticket
-   [ ] ได้ QR

## UAT-003 Check-in

-   [ ] เจ้าหน้าที่ Scan
-   [ ] Check-in สำเร็จ
-   [ ] Dashboard อัปเดต

## UAT-004 Waiting List

-   [ ] รอบเต็ม
-   [ ] ลงคิว
-   [ ] มีที่ว่าง
-   [ ] ได้รับ Notification
-   [ ] Confirm

## UAT-005 Membership

-   [ ] สมัคร
-   [ ] Login
-   [ ] Point
-   [ ] Tier

## UAT-006 Shop

-   [ ] ซื้อสินค้า
-   [ ] Payment
-   [ ] Order
-   [ ] Tracking

## UAT-007 Admin

-   [ ] Event
-   [ ] Round
-   [ ] Booking
-   [ ] Ticket
-   [ ] Membership
-   [ ] Product
-   [ ] Order
-   [ ] Report
-   [ ] CMS

------------------------------------------------------------------------

# 53. Evidence Checklist

ทุก Requirement ควรมีหลักฐานอย่างน้อยหนึ่งรายการ

## Screenshot

-   [ ] Homepage
-   [ ] Booking
-   [ ] Waiting List
-   [ ] Ticket
-   [ ] QR
-   [ ] Check-in
-   [ ] Dashboard
-   [ ] Membership
-   [ ] Points
-   [ ] Tier
-   [ ] Shop
-   [ ] Cart
-   [ ] Checkout
-   [ ] Payment
-   [ ] Order
-   [ ] CMS
-   [ ] Admin

## Test Evidence

-   [ ] Functional Test Report
-   [ ] UAT Report
-   [ ] Load Test Report
-   [ ] Accessibility Report
-   [ ] Browser Test Report
-   [ ] Security Test Report
-   [ ] PDPA Review
-   [ ] Backup / Restore Test

## Documents

-   [ ] Architecture
-   [ ] Database ERD
-   [ ] API Documentation
-   [ ] User Manual
-   [ ] Admin Manual
-   [ ] Deployment Manual
-   [ ] Backup Manual
-   [ ] Troubleshooting Manual

------------------------------------------------------------------------

# 54. Defect Management

## Severity

### Critical

ระบบหลักใช้งานไม่ได้ หรือมีความเสี่ยงด้านข้อมูล/ความปลอดภัย

-   [ ] ไม่มี Critical Defect

### High

Feature สำคัญทำงานผิด เช่น Booking / Payment / Ticket

-   [ ] ไม่มี High Defect ที่ยังไม่แก้

### Medium

ฟังก์ชันรองทำงานผิดแต่มี Workaround

-   [ ] ตรวจสอบทั้งหมด

### Low

UI / Text / Minor Issue

-   [ ] บันทึกไว้ใน Backlog

------------------------------------------------------------------------

# 55. Open Issues

  -------------------------------------------------------------------------------
  ID        Issue    Severity   Module   Description   Owner    Due Date Status
  --------- -------- ---------- -------- ------------- -------- -------- --------
  BUG-001            Critical                                            

  BUG-002            High                                                

  BUG-003            Medium                                              

  BUG-004            Low                                                 
  -------------------------------------------------------------------------------

------------------------------------------------------------------------

# 56. Change Request

  CR ID    Requirement   Change   Impact   Approved By   Date   Status
  -------- ------------- -------- -------- ------------- ------ --------
  CR-001                                                        
  CR-002                                                        

------------------------------------------------------------------------

# 57. Release Checklist

## Before UAT

-   [ ] Build สำเร็จ
-   [ ] Database Migration สำเร็จ
-   [ ] Seed Data ถูกต้อง
-   [ ] Environment ถูกต้อง
-   [ ] HTTPS
-   [ ] Authentication
-   [ ] Authorization
-   [ ] Booking
-   [ ] Ticket
-   [ ] QR
-   [ ] Waiting List
-   [ ] Shop
-   [ ] Payment
-   [ ] Dashboard
-   [ ] Report
-   [ ] Notification
-   [ ] Backup

## Before Production

-   [ ] No Critical Bugs
-   [ ] No High Bugs ที่ Block การใช้งาน
-   [ ] Load Test Passed
-   [ ] Security Test Passed
-   [ ] Accessibility Test Passed
-   [ ] Browser Test Passed
-   [ ] UAT Passed
-   [ ] Backup Tested
-   [ ] Restore Tested
-   [ ] Monitoring Ready
-   [ ] Documentation Ready
-   [ ] Rollback Plan Ready

------------------------------------------------------------------------

# 58. Final Acceptance Criteria

ระบบควรถือว่า **READY FOR ACCEPTANCE** เมื่อ:

-   [ ] ข้อกำหนด P0 ผ่านทั้งหมด
-   [ ] ข้อกำหนด P1 ผ่านทั้งหมด หรือได้รับการอนุมัติเป็นลายลักษณ์อักษร
-   [ ] ไม่มี Critical Defect
-   [ ] ไม่มี High Defect ที่กระทบการตรวจรับ
-   [ ] Booking ทำงานครบ
-   [ ] Capacity ถูกต้อง
-   [ ] ไม่เกิด Overbooking
-   [ ] Waiting List ทำงาน
-   [ ] E-Ticket ทำงาน
-   [ ] QR Check-in ทำงาน
-   [ ] Staff Dashboard ทำงาน
-   [ ] Membership ทำงาน
-   [ ] Point ทำงาน
-   [ ] Tier ทำงาน
-   [ ] Shop ทำงาน
-   [ ] Payment ทำงาน
-   [ ] Order Tracking ทำงาน
-   [ ] Responsive ผ่าน
-   [ ] Browser Compatibility ผ่าน
-   [ ] TH/EN ผ่าน
-   [ ] WCAG 2.0 AA หรือเทียบเท่าผ่าน
-   [ ] Concurrent Traffic \>= 200 ผ่าน
-   [ ] CMS ผ่าน
-   [ ] Dashboard / Reporting ผ่าน
-   [ ] CSV / PDF / Text Export ผ่าน
-   [ ] User Booking CRUD ผ่าน
-   [ ] Admin Booking CRUD ผ่าน
-   [ ] Notification ผ่าน
-   [ ] PDPA Review ผ่าน
-   [ ] Security Review ผ่าน
-   [ ] User Manual ครบ
-   [ ] Admin Manual ครบ
-   [ ] Evidence Package ครบ

------------------------------------------------------------------------

# 59. Final Project Sign-off

## Project Status

``` text
[ ] NOT READY

[ ] PARTIAL

[ ] READY FOR UAT

[ ] READY FOR ACCEPTANCE

[ ] ACCEPTED
```

## Summary

``` text
Total Requirements:
Passed:
Partial:
Failed:
Not Checked:
N/A:

Critical Issues:
High Issues:
Medium Issues:
Low Issues:
```

## Outstanding Items

``` text
1.
2.
3.
4.
5.
```

## Acceptance Notes

``` text
[บันทึกข้อสังเกตจากคณะกรรมการ/ผู้ตรวจรับ]
```

------------------------------------------------------------------------

# 60. Sign-off

  Role                    Name   Signature   Date
  ----------------------- ------ ----------- ------
  Developer                                  
  Project Manager                            
  QA / Tester                                
  System Administrator                       
  Client Representative                      
  Committee / Inspector                      

------------------------------------------------------------------------

# Appendix A --- Quick Daily Checklist

ใช้สำหรับตรวจสถานะโปรเจคทุกวัน

``` text
[ ] Website
[ ] Login
[ ] Booking
[ ] Capacity
[ ] Waiting List
[ ] E-Ticket
[ ] QR
[ ] Check-in
[ ] Dashboard
[ ] Membership
[ ] Points
[ ] Tier
[ ] Shop
[ ] Cart
[ ] Checkout
[ ] Payment
[ ] Order
[ ] CMS
[ ] Report
[ ] Export
[ ] Notification
[ ] TH/EN
[ ] Responsive
[ ] Browser
[ ] Accessibility
[ ] Security
[ ] PDPA
[ ] Backup
```

------------------------------------------------------------------------

# Appendix B --- Critical Test Cases

## CT-001 Prevent Overbooking

**Given**

``` text
Capacity = 1
```

**When**

``` text
User A and User B submit booking simultaneously
```

**Then**

``` text
Exactly one booking can become CONFIRMED.
The other must be rejected or moved to WAITING_LIST.
```

-   [ ] PASS
-   [ ] FAIL

------------------------------------------------------------------------

## CT-002 Prevent Duplicate Check-in

**Given**

``` text
Ticket = CONFIRMED
```

**When**

``` text
Scan the same QR twice
```

**Then**

``` text
First scan = CHECKED_IN
Second scan = Rejected / Duplicate
```

-   [ ] PASS
-   [ ] FAIL

------------------------------------------------------------------------

## CT-003 Waiting List Promotion

**Given**

``` text
Capacity = 1
Confirmed = 1
Waiting List #1 exists
```

**When**

``` text
Confirmed booking is cancelled
```

**Then**

``` text
Waiting List #1 receives notification
and can be promoted according to configured workflow.
```

-   [ ] PASS
-   [ ] FAIL

------------------------------------------------------------------------

## CT-004 Payment Idempotency

**Given**

``` text
One Order
One Payment
```

**When**

``` text
Payment callback is received more than once
```

**Then**

``` text
Order must remain one order.
Payment must not be counted twice.
Stock must not be deducted twice.
```

-   [ ] PASS
-   [ ] FAIL

------------------------------------------------------------------------

## CT-005 Authorization

**Given**

``` text
Normal Member Account
```

**When**

``` text
User attempts to access Admin API directly
```

**Then**

``` text
Request must be denied.
```

-   [ ] PASS
-   [ ] FAIL

------------------------------------------------------------------------

# Appendix C --- Evidence Naming Convention

แนะนำให้ตั้งชื่อหลักฐานแบบมาตรฐาน:

``` text
[MODULE]_[TEST-ID]_[DATE]_[STATUS]

ตัวอย่าง:

BOOKING_CT-001_2026-08-10_PASS.png
TICKET_CT-002_2026-08-10_PASS.png
PAYMENT_CT-004_2026-08-10_PASS.png
SECURITY_AUTH-001_2026-08-10_PASS.png
LOADTEST_200_USERS_2026-08-10_PASS.pdf
ACCESSIBILITY_WCAG_AA_2026-08-10.pdf
```

------------------------------------------------------------------------

# Appendix D --- Requirement Evidence Record

ใช้บันทึกหลักฐานแต่ละข้อ

``` markdown
## Requirement: [TOR ID]

### Requirement
[คัด/สรุปข้อกำหนด]

### Status
- [ ] PASS
- [ ] PARTIAL
- [ ] FAIL
- [ ] N/A

### Module
[ชื่อ Module]

### Test Case
[TEST-ID]

### Test Result
[ผลการทดสอบ]

### Evidence
- URL:
- Screenshot:
- Video:
- Log:
- Report:
- Document:

### Tested By
[ชื่อ]

### Test Date
[วันที่]

### Remark
[หมายเหตุ]
```

------------------------------------------------------------------------

# Appendix E --- Final Compliance Summary

  Category            Required   Passed   Partial   Failed   Not Checked
  ----------------- ---------- -------- --------- -------- -------------
  Platform                                                 
  Booking                                                  
  Waiting List                                             
  Ticket / QR                                              
  Check-in                                                 
  Staff Dashboard                                          
  Membership                                               
  Loyalty / Point                                          
  Shop                                                     
  Payment                                                  
  Order                                                    
  Responsive                                               
  Browser                                                  
  Multilingual                                             
  Accessibility                                            
  Performance                                              
  CMS                                                      
  Reporting                                                
  Notification                                             
  Security                                                 
  PDPA                                                     
  Documentation                                            

------------------------------------------------------------------------

# Final Decision

``` text
====================================================
DIGITAL MUSEUM PLATFORM
PROJECT COMPLIANCE RESULT
====================================================

P0 Requirements      : [ PASS / FAIL ]
P1 Requirements      : [ PASS / FAIL ]
Functional Test      : [ PASS / FAIL ]
Integration Test     : [ PASS / FAIL ]
Security Test        : [ PASS / FAIL ]
PDPA Review          : [ PASS / FAIL ]
Performance Test     : [ PASS / FAIL ]
Accessibility Test   : [ PASS / FAIL ]
Browser Test         : [ PASS / FAIL ]
Responsive Test      : [ PASS / FAIL ]
UAT                  : [ PASS / FAIL ]
Documentation        : [ PASS / FAIL ]

FINAL STATUS:
[ ] NOT READY
[ ] PARTIAL
[ ] READY FOR UAT
[ ] READY FOR ACCEPTANCE
[ ] ACCEPTED

====================================================
```

> **หมายเหตุสำคัญ:** Checklist นี้จัดโครงสร้างจากข้อกำหนดที่มองเห็นในเอกสาร TOR
> ที่ได้รับ และเพิ่มรายการ QA/Test ที่จำเป็นเพื่อใช้ตรวจสอบการทำงานจริง หากมี TOR
> หน้าอื่นหรือภาคผนวกเพิ่มเติม ควรนำมาเพิ่มใน Requirement Traceability Matrix
> เพื่อให้การตรวจรับครอบคลุมทุกข้อของสัญญา
