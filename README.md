# 💧 WASAC Water Billing Management System (WBMS)

> **Course:** Best Programming Practices and Design Patterns  
> **Institution:** Adventist University of Central Africa (AUCA)  
> **Case Study:** WASAC – Water and Sanitation Corporation of Rwanda  

---

## 📋 Table of Contents

1. [System Overview](#system-overview)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Quick Start (Docker)](#quick-start-docker) ← recommended
5. [Manual Setup](#manual-setup)
6. [Demo Credentials](#demo-credentials)
7. [API Reference](#api-reference)
8. [Design Pattern – Observer](#design-pattern--observer)
9. [Running Tests](#running-tests)
10. [Git Workflow](#git-workflow)
11. [Docker Commands Reference](#docker-commands-reference)

---

## System Overview

The WBMS automates end-to-end water billing for WASAC Rwanda:

| Module | Description |
|---|---|
| 🔐 Auth | JWT login with role-based access (Admin, Billing Officer, Meter Reader) |
| 👤 Customers | Register, search, manage domestic/commercial/industrial accounts |
| 🔢 Meters | Register meters, track status (active/faulty/replaced) |
| 📋 Readings | Record meter readings with consumption auto-calculation |
| 🧾 Bills | Billing engine: tariff lookup → VAT calc → bill generation → notifications |
| 💳 Payments | Record payments (cash, MoMo, bank), auto-update bill status |
| 📊 Reports | Revenue, Consumption by district, Outstanding balances, Customer analytics |
| 💲 Tariffs | Tiered pricing per customer type (admin only) |

---

## Tech Stack

| Layer | Technology | Reason |
|---|---|---|
| Frontend | React 18 + React Router | Component UI, SPA routing |
| Charts | Recharts | Revenue & consumption visualisation |
| Backend | Node.js 18 + Express | Non-blocking I/O, REST API |
| Database | MySQL 8 | ACID transactions, relational integrity |
| Cache | Redis 7 | Session management, rate limiting |
| Auth | JWT + bcrypt | Stateless auth, secure password hashing |
| Logging | Winston | Structured JSON logging |
| Testing | Jest + Supertest | Unit + integration tests (TC-01–TC-10) |
| Container | Docker + Docker Compose | Portable, reproducible environment |
| Web Server | nginx 1.25 | Static serving + API proxy |
| Design Pattern | Observer | Decoupled billing notifications |

---

## Project Structure

```
wbms/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js        # MySQL connection pool
│   │   │   ├── migrate.js         # Create all tables
│   │   │   └── seed.js            # Demo data (10 customers, bills, payments)
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── customerController.js
│   │   │   ├── meterController.js
│   │   │   ├── billController.js
│   │   │   ├── dashboardController.js  # + reports
│   │   │   └── userController.js       # + tariffs
│   │   ├── middleware/
│   │   │   └── auth.js            # JWT verify + role guard
│   │   ├── routes/
│   │   │   └── index.js           # All /api/v1/* routes
│   │   ├── services/
│   │   │   └── BillingObserver.js # Observer pattern implementation
│   │   ├── utils/
│   │   │   └── logger.js          # Winston logger
│   │   └── server.js              # Express app entry point
│   ├── tests/
│   │   └── wbms.test.js           # TC-01 to TC-10 test suite
│   ├── Dockerfile
│   ├── jest.config.json
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/Layout.js   # Sidebar + topbar shell
│   │   │   └── ui/index.js        # Badge, Modal, Alert, Pagination, StatCard
│   │   ├── hooks/
│   │   │   └── useAuth.js         # AuthContext + login/logout
│   │   ├── pages/
│   │   │   ├── auth/Login.js
│   │   │   ├── dashboard/Dashboard.js
│   │   │   ├── customers/Customers.js
│   │   │   ├── meters/Meters.js   # + Readings
│   │   │   ├── bills/Bills.js     # + BillDetail
│   │   │   ├── reports/Reports.js
│   │   │   └── users/Users.js     # + Tariffs
│   │   ├── services/api.js        # Fetch wrapper
│   │   ├── App.js                 # Router + auth guards
│   │   └── index.css              # Full design system (CSS variables)
│   ├── public/index.html
│   ├── nginx.conf                 # SPA routing + API proxy
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml             # 4 services: db, redis, backend, frontend
├── .gitignore
└── README.md
```

---

## Quick Start (Docker)

> **Requirements:** Docker Desktop 4.x+ (includes Docker Compose v2)

### 1 — Clone and configure

```bash
git clone https://github.com/your-org/wbms.git
cd wbms

# Copy env template
cp .env.example .env
# Edit .env if needed (change passwords, JWT secret for production)
```

### 2 — Build and start all services

```bash
docker compose up --build -d
```

This will:
- Pull MySQL 8, Redis 7, Node 18, nginx images
- Build the backend and frontend containers
- Run database migrations + seed demo data automatically
- Start all 4 services

### 3 — Verify everything is running

```bash
docker compose ps
```

Expected output:
```
NAME              STATUS          PORTS
wbms_db           healthy         0.0.0.0:3306->3306/tcp
wbms_redis        healthy         6379/tcp
wbms_backend      healthy         0.0.0.0:5000->5000/tcp
wbms_frontend     healthy         0.0.0.0:80->80/tcp
```

### 4 — Open the application

| Service | URL |
|---|---|
| 🌐 Web App | http://localhost |
| 🔌 API | http://localhost:5000/api/v1 |
| ❤️ Health | http://localhost:5000/health |

---

## Manual Setup

If you prefer to run without Docker:

### Prerequisites
- Node.js 18+
- MySQL 8.0
- Redis 7

### Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your DB credentials

npm install

# Create tables
node src/config/migrate.js

# Seed demo data
node src/config/seed.js

# Start dev server (with auto-reload)
npm run dev

# Start production server
npm start
```

### Frontend

```bash
cd frontend
npm install

# Start dev server (proxies /api to localhost:5000)
npm start

# Build for production
npm run build
```

---

## Demo Credentials

| Role | Email | Password | Access |
|---|---|---|---|
| 👑 Admin | admin@wasac.rw | admin123 | Full access — users, tariffs, all modules |
| 💼 Billing Officer | billing@wasac.rw | officer123 | Customers, meters, bills, payments, reports |
| 📋 Meter Reader | reader@wasac.rw | reader123 | Record readings only |

---

## API Reference

All endpoints are prefixed with `/api/v1`. Protected routes require `Authorization: Bearer <token>`.

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/login` | Login → returns JWT token |
| GET  | `/auth/me` | Get current user |

### Customers
| Method | Endpoint | Access |
|---|---|---|
| GET  | `/customers` | All roles |
| POST | `/customers` | Admin, Billing Officer |
| GET  | `/customers/:id` | All roles |
| PUT  | `/customers/:id` | Admin, Billing Officer |
| DELETE | `/customers/:id` | Admin only |

### Meters & Readings
| Method | Endpoint | Description |
|---|---|---|
| GET/POST | `/meters` | List / register meter |
| GET/PUT  | `/meters/:id` | Get / update meter |
| GET/POST | `/readings` | List / record reading |

### Bills & Payments
| Method | Endpoint | Description |
|---|---|---|
| GET  | `/bills` | List all bills |
| POST | `/bills/generate` | Generate bill from reading |
| POST | `/bills/mark-overdue` | Mark expired bills overdue |
| GET  | `/bills/:id` | Bill detail + payments |
| POST | `/bills/:id/payment` | Record payment |

### Reports
| Method | Endpoint | Description |
|---|---|---|
| GET | `/reports/revenue?year=2025` | Monthly revenue breakdown |
| GET | `/reports/consumption?month=2025-01` | Consumption by district |
| GET | `/reports/outstanding` | All outstanding balances |
| GET | `/reports/customers` | Customer analytics |

### Admin
| Method | Endpoint | Description |
|---|---|---|
| GET/POST | `/users` | List / create users |
| PUT/DELETE | `/users/:id` | Update / deactivate user |
| GET/POST | `/tariffs` | List / create tariff |
| PUT | `/tariffs/:id` | Update tariff rate |

---

## Design Pattern – Observer

The **Observer Pattern** is implemented in `backend/src/services/BillingObserver.js`.

```
BillingSubject (abstract)
    └── BillingEngine (concrete subject)
            │── EmailNotifier  (observer)
            │── SMSNotifier    (observer)
            └── AuditLogger    (observer)
```

When `engine.generateBill()` is called:
1. Bill is persisted to MySQL
2. `this.notify(bill)` fires — all observers receive the bill object
3. `EmailNotifier.update(bill)` → sends email (logs in dev, real SMTP in prod)
4. `SMSNotifier.update(bill)` → sends SMS via Africa's Talking (logs in dev)
5. `AuditLogger.update(bill)` → writes structured audit log entry

**Adding a new channel** (e.g. WhatsApp) requires zero changes to `BillingEngine`:
```js
class WhatsAppNotifier {
  update(bill) { sendWhatsApp(bill.customer.phone, bill); }
}
engine.subscribe(new WhatsAppNotifier());
```

---

## Running Tests

```bash
cd backend

# Run all tests (TC-01 to TC-10)
npm test

# With coverage report
npm test -- --coverage
```

### Test Coverage (Phase 4)

| Test ID | Case | Expected |
|---|---|---|
| TC-01 | Customer Registration | WASAC-YYYY-NNNNN number generated |
| TC-02 | Duplicate Meter Number | 409 Conflict |
| TC-03 | Valid Meter Reading | Consumption = current − previous |
| TC-04 | Negative Reading | 400 validation error |
| TC-05 | Bill Generation | Invoice with correct VAT amount |
| TC-06 | Full Payment | Bill status → 'paid', balance = 0 |
| TC-07 | Tariff Update | New unit price reflected |
| TC-08 | Report Endpoints | Correct response structure |
| TC-09 | Invalid Login | 401 Unauthorized |
| TC-10 | Role-Based Access | 403 for unauthorized roles |

---

## Git Workflow

```bash
# Initialize (already done if cloned)
git init
git remote add origin https://github.com/your-org/wbms.git

# Feature branch workflow
git checkout -b feature/meter-reading-portal
# ... develop feature ...
git add .
git commit -m "feat: add meter reading portal with validation"
git push origin feature/meter-reading-portal
# Open pull request → merge to develop → merge to main

# Release tag
git tag -a v1.0.0 -m "Phase 1 release: core billing system"
git push origin main --tags
```

### Commit Convention (Conventional Commits)
```
feat:     new feature
fix:      bug fix
docs:     documentation change
test:     add/update tests
chore:    build/config update
refactor: code refactoring
```

---

## Docker Commands Reference

```bash
# Start all services
docker compose up -d

# Start with fresh rebuild
docker compose up --build -d

# View live logs
docker compose logs -f

# View logs for one service
docker compose logs -f backend

# Stop all services
docker compose down

# Stop and remove volumes (wipes database!)
docker compose down -v

# Run migrations manually
docker compose run --rm migrate

# Open MySQL shell
docker compose exec db mysql -u wbms_user -pwbms_secure_pass water_billing

# Open backend shell
docker compose exec backend sh

# Scale backend (multiple instances)
docker compose up -d --scale backend=3
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | 5000 | API server port |
| `DB_HOST` | db | MySQL host |
| `DB_NAME` | water_billing | Database name |
| `DB_USER` | wbms_user | DB username |
| `DB_PASSWORD` | wbms_secure_pass | DB password |
| `REDIS_HOST` | redis | Redis host |
| `JWT_SECRET` | *(required)* | Secret key — change in production! |
| `JWT_EXPIRES_IN` | 24h | Token lifetime |
| `FRONTEND_URL` | http://localhost | CORS allowed origin |

---

*WASAC Water Billing Management System · AUCA Software Engineering · 2024–2025*
