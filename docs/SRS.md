# Software Requirements Specification (SRS)
## Wolkite MESOB One-Stop Service Portal and Integrated Service Management System

### 1. Introduction
#### 1.1 Purpose
This document specifies the software requirements for the web-based government service portal developed for the **Wolkite MESOB One-Stop Service Center, Gurage Zone, Central Ethiopia Regional State**.

#### 1.2 Scope
The system integrates:
- Public informative portal in Amharic & English
- Citizen identity & self-service profile management
- Digital application lifecycle engine (Draft → Submitted → Under Review → Approved/Rejected → Completed)
- Physical walk-in reception, queue ticketing, and full-screen waiting hall display
- Counter officer service session handling
- Centralized confidential complaint & satisfaction feedback management
- Management performance dashboards and consolidated statistical reports
- Standardized adapters for national integrations (Fayda, SMS, Telebirr, CBE)

---

### 2. Functional Requirements
- **FR-01 (Authentication & RBAC):** Database-driven roles (Super Admin, MESOB Admin, MESOB Manager, Institution Admin, Service Officer, Reception Officer, Queue Officer, Citizen, Content Editor, Auditor).
- **FR-02 (Service Catalogue):** Multilingual service metadata, SLA processing times, fee structures in ETB, legal basis, required documents.
- **FR-03 (Walk-in & Queue):** Automatic ticket generation (`T{YYYYMMDD}-{SEQ}`), priority tiers (*Normal*, *Priority for elderly/disabled*, *VIP*), full-screen waiting hall screen with voice/chime alerts.
- **FR-04 (Counter Operations):** Session recording (call-next, start timestamp, end timestamp, no-show, transfer, wait time, service duration).
- **FR-05 (Citizen Applications):** Multi-step dynamic form submissions, file attachment verification, milestone tracking.
- **FR-06 (Complaints & Grievances):** Reference number tracking (`CMP-...`), confidential investigation trail, 7-day SLA resolution rules.
- **FR-07 (CMS):** Publishing workflows for banners, announcements, news, and FAQs.
- **FR-08 (Reporting):** Automated KPI generation (completion rate, average wait time, request volume) with CSV/PDF export.

---

### 3. Non-Functional Requirements
- **NFR-01 (Security):** Password hashing using bcrypt (cost factor 12), JWT token rotation, rate-limiting (100 req/min), CORS & Helmet headers.
- **NFR-02 (Performance):** Average page load time under 1.5 seconds on standard broadband; low-bandwidth optimization.
- **NFR-03 (Availability):** 99.9% uptime target with Docker containerization, health checks, and Redis queue buffering.
- **NFR-04 (Accessibility):** WCAG 2.2 AA target, high-contrast display board, responsive layouts across mobile, tablet, and desktop.
- **NFR-05 (Localization):** Unicode UTF-8 compliance, Noto Sans Ethiopic font integration, Amharic-first government portal layout.
