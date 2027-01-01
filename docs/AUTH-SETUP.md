# QR BUSINESS — Merchant Authentication Setup

สถานะ: **มีโค้ดสมัครสมาชิก/เข้าสู่ระบบและหน้า Merchant Workspace แล้ว แต่ยังไม่ได้เชื่อมกับ Supabase Project ออนไลน์**

## 1. ฟังก์ชันที่มีในโค้ด

- สมัครด้วยอีเมลและรหัสผ่าน
- ส่งอีเมลยืนยันก่อนเข้าสู่ระบบ (เมื่อเปิด Email Confirmations)
- ขอส่งอีเมลยืนยันซ้ำได้ โดยไม่เปิดเผยว่าที่อยู่อีเมลมีบัญชีอยู่หรือไม่
- เข้าสู่ระบบและออกจากระบบผ่าน Supabase Auth
- ขออีเมลตั้งรหัสผ่านใหม่ และบันทึกรหัสผ่านใหม่จากลิงก์ยืนยัน
- ตรวจ session และตรวจผู้ใช้กับ Auth ก่อนเปิดหน้า Merchant Dashboard
- แสดงร้านที่ผู้ใช้มี membership เท่านั้น
- จัดการสินค้าแบบ CRUD (เพิ่ม แก้ไข ลบ และดูรายการ) สำหรับ Owner/Manager; Staff ดูได้อย่างเดียว
- ค้นหารายการสินค้าตามร้านที่เลือก และตรวจสิทธิ์ซ้ำด้วย RLS ทุกคำขอ
- สร้างร้านผ่าน RPC `create_business`; ฐานข้อมูลกำหนดบทบาท Owner ให้ผู้สร้าง
- ไม่รับ role จาก user metadata หรือค่าที่ผู้ใช้ส่งจากหน้าเว็บ
- แสดงข้อมูลที่มาจากผู้ใช้ด้วย DOM text nodes ไม่แทรก HTML จากข้อมูลร้าน

## 2. ไฟล์สำคัญ

| ไฟล์ | หน้าที่ |
|---|---|
| `merchant-auth.html` / `merchant-auth.js` | สมัคร เข้าสู่ระบบ ลืมรหัสผ่าน และตั้งรหัสผ่านใหม่ |
| `merchant-dashboard.html` / `merchant-dashboard.js` | ตรวจบัญชี แสดงร้าน และสร้างร้าน |
| `supabase-client.js` | สร้าง Supabase client และตรวจ configuration |
| `supabase-config.example.js` | ตัวอย่างค่าการเชื่อมต่อ |
| `supabase-config.js` | ไฟล์เฉพาะเครื่อง ห้าม commit |
| `merchant.css` | รูปแบบ responsive ของหน้าบัญชีและ Dashboard |
| `supabase/config.toml` | เปิด local Auth และตั้งค่า redirect/email confirmation |

## 3. เชื่อมกับ Supabase ในเครื่อง

ต้องติดตั้ง Supabase CLI และ Docker ก่อน จากนั้นเปิด Terminal ที่โฟลเดอร์ Repository:

```bash
supabase start
supabase status
```

1. อ่าน Project URL และ Publishable key ของ **local stack** จากผล `supabase status`.
2. คัดลอก `supabase-config.example.js` เป็นไฟล์ชื่อ `supabase-config.js` ที่ root ของ Repository.
3. ใส่ URL และ Publishable key จาก local stack ลงในไฟล์นั้น
4. เปิดอีก Terminal แล้วรัน:

```bash
python -m http.server 5500
```

5. เปิด `http://127.0.0.1:5500/merchant-auth.html` ในเบราว์เซอร์
6. เปิดกล่องอีเมลทดสอบใน local Mailpit: `http://127.0.0.1:54324` เพื่อกดยืนยันบัญชีหรือรีเซ็ตรหัสผ่าน

Local configuration อนุญาต redirect สำหรับ localhost และ 127.0.0.1 ที่พอร์ต 5500 และ 3000 เท่านั้น หากใช้พอร์ตอื่นต้องเพิ่ม URL อย่างชัดเจนใน `supabase/config.toml` แล้ว restart local stack

หากไม่มี Docker/CLI ในอุปกรณ์ที่ใช้ สามารถเปิด Repository จากคอมพิวเตอร์ที่มีเครื่องมือดังกล่าว แต่ห้ามนำ local secret หรือ service key ไปวางใน browser config

## 4. เชื่อมกับ Supabase Project ออนไลน์ (ยังไม่ได้ทำ)

เมื่อพร้อมเชื่อมระบบออนไลน์ ให้สร้าง **Development Project** แยกจาก Production ก่อน แล้ว:

1. ใช้ Project URL และ Publishable key จาก Connect dialog ของ Supabase
2. ใส่ค่าเหล่านี้ใน `supabase-config.js` ในเครื่องเท่านั้น
3. ใน Supabase Dashboard เปิด Authentication → Providers → Email และเปิด Email Confirmations
4. ใน Authentication → URL Configuration ตั้ง Site URL เป็นโดเมนจริง และเพิ่ม Redirect URL แบบตรงกับหน้าที่ใช้ยืนยันบัญชี เช่น `https://YOUR-DOMAIN/merchant-auth.html`
5. กำหนด minimum password length อย่างน้อย 10 ตัวอักษรใน Auth security settings ให้ตรงกับแบบฟอร์ม
6. ตั้งค่า SMTP ที่เชื่อถือได้ก่อนส่งอีเมลให้ผู้ใช้จริง และตรวจ sender/domain
7. ตรวจ migration ใน branch และ backup ก่อนใช้คำสั่งเชื่อม/อัปเดตฐานข้อมูลระยะไกล

ห้ามใช้ wildcard redirect กว้างเกินจำเป็นใน Production ให้เพิ่มเฉพาะโดเมนและเส้นทางที่ควบคุมได้

ตัวอย่างคำสั่งที่ต้องใช้เมื่อผ่านการตรวจและเลือก Development Project แล้วเท่านั้น:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

**คำสั่งเหล่านี้ยังไม่ได้ถูกรันในงานนี้** ไม่มี Project ออนไลน์ถูกสร้าง เชื่อม หรือแก้ไขจากรอบนี้

## 5. กติกาความปลอดภัย

- ใช้เฉพาะ Publishable key ใน Browser; key นี้ระบุตัวโครงการ ไม่ใช่ตัวอนุญาตอ่านทุกแถว ความปลอดภัยยังขึ้นกับ RLS และสิทธิ์ฐานข้อมูล
- ห้ามใส่ Secret key หรือ service_role key ใน `supabase-config.js`, HTML, JavaScript, GitHub หรือภาพหน้าจอ เพราะ key เหล่านี้สามารถข้าม RLS ได้
- `supabase-config.js` ถูกเพิ่มใน `.gitignore`; ตรวจ git status ก่อน commit ทุกครั้ง
- ไม่บันทึกรหัสผ่านด้วย localStorage, sessionStorage หรือฐานข้อมูลของแอป; จัดการโดย Supabase Auth เท่านั้น
- ห้ามสร้าง membership หรือกำหนด role ผ่าน user metadata; การสร้างร้านใช้ RPC ที่กำหนด Owner จาก auth.uid()
- หน้า Dashboard โหลด user ที่ตรวจสอบจาก Auth และอ่าน membership ของ user คนนั้น แล้ว RLS ตรวจสิทธิ์ซ้ำที่ฐานข้อมูล
- ไม่เก็บข้อมูลลูกค้า/การชำระเงิน/คำสั่งซื้อจริงในระบบนี้ ณ เวลานี้
- ก่อนเปิดสมัครสาธารณะ ให้ตั้ง rate limits, ตรวจ email delivery, เพิ่ม abuse protection/CAPTCHA เมื่อเหมาะสม และทดสอบ recovery/redirect บนโดเมนจริง

## 6. Checklist ทดสอบก่อนเปิดใช้งาน

- [ ] สมัครด้วยอีเมลทดสอบ
- [ ] ไม่สามารถเข้าสู่ระบบก่อนยืนยันอีเมล (เมื่อเปิด confirmation)
- [ ] ขอส่งอีเมลยืนยันซ้ำได้ และ redirect กลับมาที่หน้าบัญชีถูกต้อง
- [ ] ยืนยันอีเมลแล้วเข้าสู่ระบบได้
- [ ] เข้าสู่ระบบผิด แสดงข้อความทั่วไปโดยไม่เปิดเผยว่ามีอีเมลนั้นในระบบหรือไม่
- [ ] ขอ reset password และตั้งรหัสใหม่ได้
- [ ] Dashboard ไม่เปิดให้ผู้ที่ไม่มี session
- [ ] สร้างร้านสำเร็จและได้ Owner membership
- [ ] บัญชีทดสอบที่สองไม่เห็นร้านส่วนตัวหรือสินค้าของบัญชีแรก
- [ ] เจ้าของร้าน A ไม่สามารถเพิ่ม แก้ไข หรือลบสินค้าของร้าน B
- [ ] Owner/Manager จัดการสินค้าในร้านของตนได้; Staff อ่านได้อย่างเดียว
- [ ] Sign out แล้วกลับมาเข้าหน้า Dashboard โดยตรงไม่ได้
- [ ] ตรวจ Git status ว่าไม่มี `supabase-config.js` หรือ secrets ถูก commit

## 7. ขอบเขตที่ยังไม่รวม

ยังไม่มีระบบเชิญพนักงาน/เปลี่ยนบทบาท, MFA, การจัดการโปรไฟล์เต็มรูปแบบ, การลบบัญชี, การเชื่อม Google login, หน้าจัดการสินค้า, หน้าร้านสาธารณะ และระบบคำสั่งซื้อจริง ส่วนการทดสอบ CI ในปัจจุบันตรวจ syntax ของ JavaScript และ migration/RLS ใน Local Supabase แต่ยังไม่ใช่ browser end-to-end test กับอีเมลจริง
