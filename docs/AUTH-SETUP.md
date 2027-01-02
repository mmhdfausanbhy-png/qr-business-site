# QR BUSINESS — Merchant Authentication Setup

สถานะ: **เชื่อมกับ Supabase Cloud Development Project แล้ว** โค้ดฝั่งหน้าเว็บและฐานข้อมูลพร้อมสำหรับการทดสอบ แต่ยังไม่ถือว่าผ่านการทดสอบสมัคร/ยืนยันอีเมลจริงจนกว่าจะตรวจ inbox และทดสอบในเบราว์เซอร์

## 1. ความสามารถของระบบ

- สมัครด้วยอีเมลและรหัสผ่าน
- ส่งและยืนยันอีเมลผ่าน Supabase Auth เมื่อเปิด Email Confirmations
- ส่งอีเมลยืนยันซ้ำ โดยข้อความตอบกลับไม่เปิดเผยว่ามีบัญชีหรือไม่
- เข้าสู่ระบบและออกจากระบบ
- ขอรีเซ็ตรหัสผ่านและบันทึกรหัสผ่านใหม่
- ตรวจ session และยืนยันผู้ใช้กับ Auth ก่อนเปิด Merchant Dashboard
- แสดงร้านตาม membership ของผู้ใช้
- Owner/Manager จัดการสินค้าแบบ CRUD; Staff ดูรายการได้อย่างเดียว
- สร้างร้านผ่าน RPC โดยฐานข้อมูลกำหนด Owner จาก `auth.uid()`
- ไม่ใช้ user metadata เป็นแหล่งตัดสินสิทธิ์ และไม่แทรกข้อมูลร้านจากผู้ใช้เป็น HTML

## 2. ไฟล์สำคัญ

| ไฟล์ | หน้าที่ |
|---|---|
| `merchant-auth.html` / `merchant-auth.js` | สมัคร เข้าสู่ระบบ ลืมรหัสผ่าน และ callback |
| `merchant-dashboard.html` / `merchant-dashboard.js` | ตรวจบัญชี แสดงร้าน สร้างร้าน และ CRUD สินค้า |
| `supabase-client.js` | สร้าง client และตรวจรูปแบบ config |
| `supabase-config.public.js` | Project URL และ Publishable key สำหรับ Development project |
| `supabase-config.js` | local override ที่ถูก ignore โดย Git; ไม่จำเป็นสำหรับการเชื่อมต่อปกติ |
| `supabase/migrations/` | โครงสร้างฐานข้อมูลและ security hardening |
| `supabase/tests/merchant_foundation.test.sql` | pgTAP tests สำหรับตารางและ RLS |

## 3. การเชื่อมต่อ Cloud Development

เว็บใช้ Project URL และ **Modern Publishable key** จาก `supabase-config.public.js` โดยค่าเหล่านี้เป็นข้อมูลที่ออกแบบมาให้ฝังใน client ได้ ความปลอดภัยของฐานข้อมูลยังต้องพึ่ง RLS และ grants ทุกตาราง

- Project ref: `mgotsnnmpuiznrmwsqwv`
- Region: `eu-west-1`
- Project URL: `https://mgotsnnmpuiznrmwsqwv.supabase.co`
- Dashboard: https://supabase.com/dashboard/project/mgotsnnmpuiznrmwsqwv

ห้ามนำ Secret key หรือ legacy service_role key ไปไว้ใน HTML, JavaScript, Browser, repository, chat หรือภาพหน้าจอ ไฟล์ `supabase-config.js` ที่ถูก ignore ใช้เป็น local override เท่านั้นและไม่ควรใส่ Secret key เช่นกัน

## 4. การตั้งค่า Auth ที่ต้องตรวจใน Supabase Dashboard

เครื่องมือเชื่อมต่อปัจจุบันสามารถจัดการฐานข้อมูลและ migration ได้ แต่ไม่ได้เปิดหน้า Authentication URL Configuration หรือ SMTP settings เพื่อยืนยัน/แก้การตั้งค่าผู้ให้บริการอีเมลบน Cloud ให้ตรวจสิ่งต่อไปนี้ใน Dashboard ก่อนทดสอบอีเมลจริง:

1. Authentication → Providers → Email: เปิด Email provider และ **Email Confirmations** ควรเปิดอยู่ เพื่อไม่ให้ผู้ใช้เข้าสู่ระบบก่อนยืนยันอีเมล
2. Authentication → URL Configuration: ระหว่างทดสอบบนเครื่อง เพิ่ม Redirect URLs แบบเจาะจง:
   - `http://127.0.0.1:5500/merchant-auth.html`
   - `http://localhost:5500/merchant-auth.html`
   ตั้ง Site URL ให้ตรงกับ origin ที่ใช้ทดสอบ เช่น `http://127.0.0.1:5500`
3. เมื่อนำขึ้นโฮสต์ภายหลัง ให้เพิ่ม URL แบบ HTTPS เฉพาะโดเมนจริงและเส้นทาง callback เช่น `https://YOUR-DOMAIN/merchant-auth.html` และเปลี่ยน Site URL เป็นโดเมนนั้น ห้ามใช้ wildcard ที่กว้างเกินไป
4. Authentication → Settings / Password: ตั้งความยาวรหัสผ่านขั้นต่ำอย่างน้อย 10 ตัวอักษรให้ตรงกับแบบฟอร์ม
5. ตรวจอีเมลส่งออกก่อนใช้กับผู้ใช้จริง: ผู้ส่งเริ่มต้นของ Supabase มีข้อจำกัด ควรตั้ง SMTP ของผู้ให้บริการที่เชื่อถือได้และยืนยัน sender/domain ก่อนเปิดสมัครสาธารณะ
6. ยังไม่มีโดเมนเว็บไซต์ที่เผยแพร่ ดังนั้นยังไม่ควรตั้ง URL callback ของ Production หรือเปิด public signup

## 5. Security hardening ของฐานข้อมูล

- ตาราง `businesses`, `business_memberships`, `product_categories`, `products`, และ `product_costs` เปิด RLS ครบทั้ง 5 ตาราง
- `product_costs` จำกัดการอ่าน/แก้ไขไว้กับ Owner/Manager เท่านั้น
- ผู้ใช้ไม่สามารถเขียน membership หรือกำหนด role ให้ตัวเองโดยตรง
- ฟังก์ชันสิทธิ์สูง `private.create_business` อยู่ใน schema `private` ซึ่งไม่ใช่ schema ที่เปิดผ่าน Data API; จำกัด EXECUTE ให้ authenticated และตรวจ `auth.uid()` ในตัวฟังก์ชัน
- `public.create_business` เป็น `SECURITY INVOKER` wrapper สำหรับเรียกจากเว็บ และไม่ให้สิทธิ์ anon
- หลังย้ายฟังก์ชัน Supabase Security Advisor ไม่แสดง Security Warning เดิม (ผลตรวจล่าสุด: ไม่มี finding ระดับ info ขึ้นไปในหมวด Security)
- ลด SELECT policies ที่ซ้อนกัน และเพิ่มดัชนีรองรับ foreign key ของ `products(business_id, category_id)`
- Performance Advisor เหลือเพียง informational notice ว่า `product_categories_sort_idx` ยังไม่ถูกใช้งาน เพราะ workload จัดการหมวดหมู่ยังไม่มี อย่าลบดัชนีนี้จนกว่าจะมีข้อมูล workload จริงและวัดผลแล้ว
- ห้ามฝัง Secret key หรือ service_role key ใน client; ใช้เฉพาะ Publishable key

## 6. สิ่งที่ตรวจสอบแล้วและสิ่งที่ยังค้าง

ตรวจสอบแล้ว:
- Development project มีสถานะ `ACTIVE_HEALTHY`
- Migration merchant foundation และ migration ย้าย `create_business` เข้า private ถูกบันทึกใน Cloud
- ตาราง merchant ทั้ง 5 ตารางมี RLS เปิดใช้งาน
- GitHub Actions workflow `53078108344` ผ่านขั้นตอน migration และ database/RLS tests บน Local Supabase
- Supabase Security Advisor ไม่แสดง Warning เดิมหลังแก้

ยังต้องทดสอบ:
- สมัครสมาชิกด้วยที่อยู่อีเมลทดสอบที่เข้าถึงได้จริง และรับอีเมลยืนยัน
- ยืนยันว่า login ก่อนกดยืนยันอีเมลถูกปฏิเสธ และ login หลังยืนยันสำเร็จ
- ทดสอบ sign out และเข้าหน้า Dashboard โดยตรงหลังออกจากระบบ
- ทดสอบ Owner A ไม่สามารถอ่าน/เพิ่ม/แก้ไข/ลบข้อมูลของ B ผ่าน Cloud API
- ทดสอบเพิ่ม แก้ไข และลบสินค้าในร้าน A ผ่านหน้าเว็บจริง
- ทดสอบ password recovery, rate limits และเส้นทาง callback ในเบราว์เซอร์

การทดสอบอีเมลจริงต้องมี inbox สำหรับบัญชีทดสอบที่ผู้ใช้ควบคุมเอง ไม่ควรส่งข้อมูลรับรองหรือรหัสผ่านให้ผู้ช่วย

## 7. ขอบเขตก่อน Production

ยังไม่เปิดเว็บไซต์เป็นระบบร้านค้าจริง ไม่รับออเดอร์หรือชำระเงินจริง และไม่ควรใช้เก็บข้อมูลลูกค้าจริง ต้องผ่าน Auth/Email end-to-end, multi-tenant authorization, CRUD browser tests, abuse protection/CAPTCHA ตามความเหมาะสม, logging/monitoring, backup/restore, privacy review และแยก Production project ออกจาก Development ก่อน
