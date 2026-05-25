# VocalSync — ระบบจัดการ Transcript การประชุม

> **Meeting Transcript Management System**  
> ค้นหาทุกบรรทัดจากทุกการประชุม — ในไม่กี่วินาที

---

## ภาพรวมระบบ

VocalSync เป็นระบบสำหรับใช้ภายในองค์กร ช่วยให้ทีมสามารถ **บันทึก จัดเก็บ และค้นหา** เนื้อหาการประชุมได้อย่างรวดเร็ว รองรับทั้งภาษา **ไทย และ English**

```
ผู้ใช้เปิด Browser
        │
        ▼
  Nginx :80 (Reverse Proxy)
        │
        ├──▶ Next.js :3000   (Frontend — หน้าจอ)
        │
        └──▶ FastAPI :8000   (Backend — API)
                    │
                    ▼
              MySQL :3306     (Database)
```

---

## หน้าจอหลัก (Features)

### 🔐 Login
- รองรับ Username / Email
- จำสถานะล็อกอิน (Remember me)
- ลืมรหัสผ่าน → แจ้ง Admin ผ่านอีเมล
- สลับภาษา **EN / TH** ได้ทันที

### 📋 Dashboard — ค้นหาการประชุม
- ค้นหาทุกอย่าง: หัวข้อ, ผู้เข้าร่วม, เนื้อหา Transcript
- กรองตามช่วงเวลา: สัปดาห์นี้ / เดือนนี้ / ไตรมาสนี้
- กรองขอบเขต: ทุกการประชุม / สร้างโดยฉัน / ฉันเข้าร่วม
- เรียงลำดับ: ล่าสุด / ตรงที่สุด
- แสดง **Snippet** ตรงจุดที่ค้นพบใน Transcript

### 📝 Meeting Detail
- ดูรายละเอียดการประชุมครบถ้วน
- อ่าน Transcript ทุกบรรทัด (ผู้พูด + เวลา + เนื้อหา)
- ลิงก์ Google Docs
- แก้ไข / ลบ (เจ้าของหรือ Admin เท่านั้น)

### ➕ New Meeting
- สร้างการประชุมใหม่
- กรอก Topic (EN / TH), วันที่, เวลา, ลิงก์ Google Docs
- เลือกผู้เข้าร่วมประชุม
- วาง Transcript ได้เลย

### 👥 Team Management _(Admin only)_
- ดูรายชื่อสมาชิกทั้งหมด
- เพิ่ม / แก้ไข / เปิด-ปิดใช้งาน สมาชิก
- เปลี่ยน Role (Admin / Member)
- เปลี่ยนรหัสผ่าน

### ⚙️ Settings _(Admin only)_
- ตั้งค่า Notification Admin (รับอีเมลแจ้งเตือน)

---

## Tech Stack

| ส่วน | เทคโนโลยี | เวอร์ชัน |
|---|---|---|
| **Frontend** | Next.js + TypeScript | 16.2.4 |
| **Frontend** | React | 19.2.4 |
| **Frontend** | Axios, SWR, js-cookie | Latest |
| **Backend** | Python + FastAPI | 0.115.5 |
| **Backend** | SQLAlchemy (Async) | 2.0.36 |
| **Backend** | Alembic (Migration) | 1.14.0 |
| **Backend** | JWT (python-jose) | 3.3.0 |
| **Backend** | bcrypt | 4.2.1 |
| **Database** | MySQL | 8.0 |
| **Proxy** | Nginx | System |
| **Container** | Docker + Docker Compose | Latest |

---

## โครงสร้างโปรเจค

```
vocalsync/
├── api/                        ← FastAPI Backend
│   ├── app/
│   │   ├── main.py             ← Entry point + CORS
│   │   ├── config.py           ← Settings (อ่านจาก .env)
│   │   ├── database.py         ← SQLAlchemy Async Engine
│   │   ├── dependencies.py     ← Auth Guard (get_current_user)
│   │   ├── models/             ← Database Tables (ORM)
│   │   │   ├── user.py
│   │   │   ├── meeting.py
│   │   │   ├── meeting_attendee.py
│   │   │   ├── transcript_line.py
│   │   │   ├── department.py
│   │   │   └── system_setting.py
│   │   ├── routers/            ← API Endpoints
│   │   │   ├── auth.py         ← /auth/*
│   │   │   ├── meetings.py     ← /meetings/*
│   │   │   ├── search.py       ← /search
│   │   │   ├── users.py        ← /users/*
│   │   │   ├── departments.py  ← /departments/*
│   │   │   └── settings.py     ← /settings
│   │   ├── schemas/            ← Pydantic Models
│   │   └── services/           ← Business Logic
│   │       ├── auth_service.py     ← JWT + bcrypt
│   │       ├── meeting_service.py  ← Transcript parser
│   │       └── email_service.py    ← SMTP Email
│   ├── alembic/                ← DB Migrations
│   │   └── versions/
│   │       ├── 0001_initial_schema.py
│   │       ├── 0002_departments.py
│   │       └── 0003_system_settings.py
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── seed.py                 ← ข้อมูลตัวอย่าง
│   └── .env.example            ← Template config
│
├── web/                        ← Next.js Frontend
│   ├── app/
│   │   ├── (auth)/login/       ← หน้า Login
│   │   └── (app)/
│   │       ├── dashboard/      ← หน้าค้นหา
│   │       ├── meetings/new/   ← สร้างการประชุม
│   │       ├── meetings/[id]/  ← รายละเอียด
│   │       ├── team/           ← จัดการสมาชิก
│   │       └── settings/       ← ตั้งค่าระบบ
│   ├── components/layout/
│   │   ├── Sidebar.tsx         ← เมนูด้านซ้าย
│   │   └── Topbar.tsx          ← แถบด้านบน
│   ├── hooks/useAuth.tsx        ← Auth Context
│   ├── lib/
│   │   ├── api.ts              ← Axios + Auto-refresh
│   │   ├── auth.ts             ← Login/Logout/fetchMe
│   │   └── i18n.ts             ← EN/TH strings
│   ├── styles/vs-styles.css    ← Design Tokens
│   ├── types/index.ts          ← TypeScript Interfaces
│   └── Dockerfile
│
├── docker-compose.yml          ← Production (PROEN Cloud)
└── nginx.conf                  ← Nginx config (backup)
```

---

## Database Schema

```
users
  id, name, name_th, username, email, password_hash
  department, role (admin|member), status (active|inactive)

meetings
  id, topic, topic_th, meeting_date, meeting_time
  doc_url, created_by → users.id, status (draft|published)

meeting_attendees
  meeting_id → meetings.id, user_id → users.id

transcript_lines
  id, meeting_id → meetings.id, line_order
  speaker, timestamp_label, content
  [FULLTEXT INDEX on content]

departments
  id, name, name_th

system_settings
  key, value  (e.g. notification_admin_id)
```

---

## API Endpoints

| Method | Path | รายละเอียด | Auth |
|---|---|---|---|
| POST | `/api/v1/auth/login` | เข้าสู่ระบบ → JWT Token | ❌ |
| POST | `/api/v1/auth/logout` | ออกจากระบบ | ✅ |
| POST | `/api/v1/auth/refresh` | ต่ออายุ Access Token | ✅ cookie |
| GET  | `/api/v1/auth/me` | ดูข้อมูลตัวเอง | ✅ |
| POST | `/api/v1/auth/forgot-password` | แจ้ง Admin รีเซ็ตรหัสผ่าน | ❌ |
| GET  | `/api/v1/meetings` | ดูรายการ + ค้นหา | ✅ |
| POST | `/api/v1/meetings` | สร้างการประชุมใหม่ | ✅ |
| GET  | `/api/v1/meetings/{id}` | ดูรายละเอียด | ✅ |
| PATCH | `/api/v1/meetings/{id}` | แก้ไข | ✅ owner/admin |
| DELETE | `/api/v1/meetings/{id}` | ลบ | ✅ owner/admin |
| GET  | `/api/v1/users` | ดูสมาชิกทั้งหมด | ✅ admin |
| POST | `/api/v1/users` | เพิ่มสมาชิก | ✅ admin |
| PATCH | `/api/v1/users/{id}/role` | เปลี่ยน Role | ✅ admin |
| PATCH | `/api/v1/users/{id}/status` | เปิด/ปิดใช้งาน | ✅ admin |
| PATCH | `/api/v1/users/{id}/password` | เปลี่ยนรหัสผ่าน | ✅ admin |
| GET  | `/api/v1/departments` | ดูแผนก | ✅ |
| POST | `/api/v1/departments` | เพิ่มแผนก | ✅ admin |
| DELETE | `/api/v1/departments/{id}` | ลบแผนก | ✅ admin |
| GET  | `/api/v1/settings` | ดูการตั้งค่า | ✅ admin |
| PATCH | `/api/v1/settings` | แก้การตั้งค่า | ✅ admin |
| GET  | `/api/health` | Health check | ❌ |

> **API Docs (Swagger):** `http://your-server:8000/api/docs`

---

## JWT Authentication Flow

```
1. POST /auth/login
   ← Access Token  (15 นาที)  เก็บใน JS memory
   ← Refresh Token (30 วัน)   เก็บใน HttpOnly Cookie

2. ทุก Request:
   Authorization: Bearer <access_token>

3. เมื่อ Access Token หมดอายุ (401):
   → Auto-refresh ผ่าน POST /auth/refresh
   → ได้ Access Token ใหม่ → Retry อัตโนมัติ
```

---

## การติดตั้ง (Local Development)

### ต้องติดตั้งก่อน

| โปรแกรม | เวอร์ชัน | ดาวน์โหลด |
|---|---|---|
| Docker Desktop | Latest | https://docker.com |
| Python | 3.11+ | https://python.org |
| Node.js | 20+ | https://nodejs.org |
| Git | Latest | https://git-scm.com |

### ขั้นตอน Setup

```bash
# 1. Clone โปรเจค
git clone https://github.com/Tharanut/App_VocalSyncWeb.git
cd App_VocalSyncWeb

# 2. ตั้งค่า Backend
copy api\.env.example api\.env
# แก้ api\.env ตามข้อมูลจริง

# 3. ตั้งค่า Frontend
echo NEXT_PUBLIC_API_URL=/api/v1 > web\.env.local

# 4. เปิด MySQL (Docker)
docker compose up mysql -d

# 5. ติดตั้ง Backend
cd api
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt
alembic upgrade head            # สร้าง Tables
python seed.py                  # ใส่ข้อมูลตัวอย่าง

# 6. ติดตั้ง Frontend
cd ..\web
npm install
```

### เปิดระบบ (2 Terminal)

```bash
# Terminal 1 — Backend
cd api && venv\Scripts\activate
uvicorn app.main:app --reload --port 8001

# Terminal 2 — Frontend
cd web
npm run dev
```

เปิด Browser: **http://localhost:3000**

---

## การ Deploy บน PROEN Cloud

```bash
# SSH เข้า Server
ssh root@210.246.202.123

# Deploy / Update
cd /opt/vocalsync
git pull origin main
docker compose build
docker compose up -d --force-recreate
systemctl reload nginx

# ตรวจสอบ
curl http://localhost:8000/api/health
```

**URL Production:** http://210.246.202.123

---

## Environment Variables

### `api/.env`

```env
DATABASE_URL=mysql+aiomysql://user:password@host:3306/vocalsync
JWT_SECRET=random-secret-key-32-chars
JWT_ACCESS_EXPIRE_MINUTES=15
JWT_REFRESH_EXPIRE_DAYS=30
CORS_ORIGINS=http://localhost:3000
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your@email.com
SMTP_PASSWORD=your-app-password
ADMIN_EMAIL=admin@company.com
```

### `web/.env.local`

```env
NEXT_PUBLIC_API_URL=/api/v1
```

---

## Demo Credentials

| Username | Password | Role |
|---|---|---|
| `admin` | `admin` | Admin — เข้าได้ทุกเมนู |
| `a.suriya` | `vocal2026` | Member |
| `m.thompson` | `vocal2026` | Member |

> ⚠️ เปลี่ยนรหัสผ่านก่อนใช้งานจริง

---

## Branch Strategy

```
main      ← Production (PROEN Cloud ใช้ branch นี้)
  │
  └── develop  ← รวม feature ก่อน merge
        │
        ├── feature/xxx   ← งานแต่ละฟีเจอร์
        └── bugfix/xxx    ← แก้ bug
```

---

## สิ่งที่ควรทำต่อ

```
□ เปลี่ยน JWT_SECRET เป็น random string จริง
  → openssl rand -hex 32

□ เปลี่ยนรหัสผ่าน users ทั้งหมดก่อน Production

□ ตั้งค่า SMTP สำหรับ Forgot Password

□ ซื้อ Domain + ตั้ง SSL (HTTPS)
  → certbot --nginx -d yourdomain.com

□ ตั้ง Backup MySQL อัตโนมัติ (Cron)
  → mysqldump vocalsync > backup_$(date +%Y%m%d).sql

□ ตั้ง Auto-restart เมื่อ VPS Reboot
  → systemctl enable nginx
```

---

## ไฟล์ Documentation

| ไฟล์ | รายละเอียด |
|---|---|
| `docs/ProVocalSync_v01.MD` | Project Summary |
| `Transfer/HostProen.md` | โครงสร้างบน PROEN Cloud |
| `Transfer/LocationServer.md` | Path ไฟล์บน Server |
| `Transfer/StartStopCloud.md` | วิธีเปิด/ปิด Services |
| `Transfer/MoveLog13056901.md` | Log การ Deploy ครั้งแรก |

---

*จัดทำโดย: VocalSync Team*  
*วันที่: 25 พฤษภาคม 2569*  
*Deploy: PROEN Cloud — Ubuntu 22.04*
