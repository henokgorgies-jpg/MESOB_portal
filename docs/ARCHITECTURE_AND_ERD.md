# System Architecture & Database ERD
## Wolkite MESOB One-Stop Service Portal

### 1. System Architecture Diagram

```mermaid
flowchart TD
    subgraph Clients["Citizen & Staff Clients"]
        Web[Citizen Public & Portal Browser]
        Display[Waiting Hall Queue Screen]
        Counter[Counter Officer Terminals]
        AdminUI[MESOB Management Console]
    end

    subgraph Gateway["Edge & Security Layer"]
        Nginx[Nginx Reverse Proxy & SSL Termination]
    end

    subgraph Application["Application Layer (NestJS API)"]
        AuthMod[Auth & RBAC Module]
        QueueMod[Queue & WebSocket Engine]
        AppEngine[Service Application Workflow Engine]
        CmsMod[CMS & Announcements Module]
        AnalyticsMod[KPI & Report Engine]
        Adapters[Integration Adapters: Fayda, SMS, Telebirr, CBE]
    end

    subgraph Data["Persistence & Cache Layer"]
        Postgres[(PostgreSQL 16 Database)]
        Redis[(Redis Cache & BullMQ)]
        Storage[(Document Object Storage)]
    end

    Web --> Nginx
    Display --> Nginx
    Counter --> Nginx
    AdminUI --> Nginx

    Nginx --> AuthMod
    Nginx --> QueueMod
    Nginx --> AppEngine
    Nginx --> CmsMod
    Nginx --> AnalyticsMod

    QueueMod <--> Redis
    AuthMod <--> Postgres
    AppEngine <--> Postgres
    CmsMod <--> Postgres
    AnalyticsMod <--> Postgres
    AppEngine --> Storage
    Adapters -.-> ExtNational["National MESOB / External Payment Systems"]
```

---

### 2. Database Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    User ||--o{ UserRole : has
    Role ||--o{ UserRole : assigned
    User ||--o| CitizenProfile : owns
    User ||--o{ InstitutionUser : belongs
    Institution ||--o{ InstitutionUser : employs
    Institution ||--o{ Service : provides
    Institution ||--o{ ServiceCounter : operates

    CitizenProfile ||--o{ Application : submits
    Service ||--o{ Application : "applied for"
    Application ||--o{ ApplicationFieldValue : contains
    Application ||--o{ ApplicationDocument : attaches
    Application ||--o{ ApplicationStatusHistory : tracks

    Service ||--o{ QueueTicket : issues
    ServiceCounter ||--o{ QueueTicket : serves
    QueueTicket ||--o{ QueueEvent : logs

    CitizenProfile ||--o{ Appointment : books
    Service ||--o{ Appointment : schedules

    CitizenProfile ||--o{ Complaint : files
    Institution ||--o{ Complaint : targeted
    Complaint ||--o{ ComplaintStatusHistory : tracks

    SatisfactionSurvey ||--o{ SurveyResponse : collects
```
