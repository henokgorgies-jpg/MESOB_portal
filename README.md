# Wolkite MESOB One-Stop Service Portal and Integrated Service Management System
> **Institution:** Wolkite MESOB One-Stop Service Center, Gurage Zone, Central Ethiopia Regional State, Ethiopia.

---

## 🌟 Executive Summary

The **Wolkite MESOB One-Stop Service Portal** is a modern, enterprise-grade, secure, multilingual, and integrated digital public service management platform. It reflects the citizen-centered service delivery approach of the Ethiopian National MESOB Center while providing custom digital capabilities for Gurage Zone's municipal and zonal operations.

---

## 🚀 Key Modules & Capabilities

1. **Multilingual Public Portal (English & Amharic)**
   - Homepage with search, service catalogue, quick links, institutional directory, and live statistics
   - Institutional Directory (`/institutions`) and details
   - Searchable Service Catalogue (`/services`) with eligibility, fees, required documents, and processing SLAs
   - News, Announcements, and CMS (`/news`)
   - About Us & Leadership (`/about`)
   - Contact & Direction Maps (`/contact`)

2. **Citizen Digital Services (`/citizen`)**
   - Phone/Email authentication with secure password hashing (bcrypt)
   - Real-time application submission wizard with document upload attachments
   - Application status history & visual timeline tracking (Draft → Submitted → Under Review → Approved → Completed)
   - Appointment booking calendar with counter time slots
   - Confidential complaint filing and feedback submission

3. **Public Complaint & Inquiry Tracking (`/complaints`)**
   - Public reference-number lookup (`CMP-...`) without mandatory authentication
   - Transparent investigation status milestones

4. **Reception & Walk-in Queue System (`/reception`)**
   - Walk-in citizen visitor registration
   - Queue ticket issuance with priority categorization (Normal, Elderly/Disabled, VIP)
   - Printable ticket receipts with timestamps and counter routing

5. **Full-Screen Waiting Hall Display (`/reception/display`)**
   - Real-time waiting hall monitor displaying **NOW SERVING** ticket and counter numbers
   - Counter matrix with current serving statuses
   - Audio chime and voice announcement indicators
   - Live date/time clock and bottom scrolling news ticker

6. **Queue Counter Officer Terminal (`/reception/counter`)**
   - Counter session management (Counter 01 to Counter 05)
   - One-click *Call Next*, *Start Service*, *Complete Service*, and *Mark No-Show*
   - Live waiting queue inspection

7. **Institutional Management & Admin Console (`/admin`)**
   - Real-time management KPI dashboard (today's visits, active queues, completion rate, avg wait time)
   - 30-day institutional performance table with completion percentages and complaints
   - Service catalog configuration
   - Citizen complaint resolution workflow with audit trail

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 14 (App Router), React, TypeScript, Tailwind CSS, Lucide Icons, SWR, Sonner |
| **Backend** | NestJS, TypeScript, RESTful APIs, Swagger/OpenAPI, Passport.js, JWT, Throttler |
| **Database** | PostgreSQL 16, Prisma ORM, automated seed migrations |
| **Realtime & Queue** | Socket.IO, Redis |
| **DevOps & Infra** | Docker, Docker Compose, Nginx Reverse Proxy with Gzip & SSL readiness |

---

## 🔑 Demo & Test Credentials

| Role | Email / Identifier | Password | Access Path |
|---|---|---|---|
| **Super Administrator** | `admin@mesob.et` | Set locally with `ADMIN_PASSWORD` | `/staff/login` → `/admin/dashboard` |
| **Test Citizen** | `citizen@test.et` | Set locally with `CITIZEN_PASSWORD` | `/citizen/login` → `/citizen/dashboard` |
| **Reception Officer** | `admin@mesob.et` | Set locally with `ADMIN_PASSWORD` | `/reception` |
| **Counter Officer** | `admin@mesob.et` | Set locally with `ADMIN_PASSWORD` | `/reception/counter` |

---

## 💻 Getting Started Locally

### 1. Prerequisites
- **Node.js** v20+
- A Supabase project
- **npm** or **pnpm**

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
In the Supabase Dashboard, open **Connect** and copy the direct PostgreSQL connection string into the ignored root `.env` as `DATABASE_URL`. Direct connections may require IPv6; if your network cannot resolve or reach the `db.<project-ref>.supabase.co` endpoint, use the Session Pooler URL shown by the dashboard instead. Set unique `ADMIN_PASSWORD` and `CITIZEN_PASSWORD` values of at least 24 characters there as well. Keep database and seed passwords out of frontend variables and source control. The publishable key is for Supabase client libraries and is not a PostgreSQL password.

To show videos on the homepage, set `NEXT_PUBLIC_YOUTUBE_CHANNEL_URL` to your public channel URL and `NEXT_PUBLIC_YOUTUBE_PLAYLIST_ID` to its uploads playlist ID in `.env` before building the web app. These are public identifiers, not secrets.

Authenticate and link the local CLI project:
```bash
npx supabase login
npx supabase link --project-ref jtwpjyxudtfejzcauvnt
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Database Setup & Seeding
Apply the checked-in Prisma migration and populate standard Ethiopian government service data:
```bash
npm run db:migrate
npm run db:seed
```

### 5. Start Development Servers
Run both NestJS API (port 4000) and Next.js Web App (port 3000):
```bash
npm run dev
```

- **Frontend Portal:** [http://localhost:3000](http://localhost:3000)
- **Backend API & Swagger:** [http://localhost:4000/api/docs](http://localhost:4000/api/docs)
- **Waiting Hall Queue Display:** [http://localhost:3000/reception/display](http://localhost:3000/reception/display)

---

## 🐳 Docker Deployment

To launch the complete containerized stack (PostgreSQL, Redis, NestJS API, Next.js Web, Nginx):

```bash
docker-compose up --build -d
```
All traffic is routed through Nginx on port `80` (or `443`).

---

## 🏛️ Participating Government Institutions Seeded

1. **Gurage Zone Trade & Industry Office** (Business registration & licensing)
2. **Gurage Zone Land Administration Office** (Land title deeds & property transfers)
3. **Wolkite City Administration** (Civil status, birth certificates, municipal permits)
4. **Gurage Zone Revenue Authority** (Tax Identification Number (TIN) & tax clearance)
5. **Gurage Zone Justice Office** (Notary authentications & legal verification)

---

## 🛡️ Security & Privacy Compliance

- **Role-Based Access Control (RBAC):** Backend guarded endpoints matching user roles.
- **Data Protection:** Minimum essential data collection for walk-in and online citizens.
- **Auditing:** State changes track operator ID and timestamp.
- **Confidentiality:** Anonymous submission mode for citizen complaints.
