# FinPulse — Personal Finance Planner

![CI](https://github.com/naga-forge/finpulse-finance-planner/actions/workflows/ci.yml/badge.svg)
![Java](https://img.shields.io/badge/Java-21-orange?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.3-brightgreen?logo=springboot)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-38B2AC?logo=tailwindcss)
![MySQL](https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql)
![Docker](https://img.shields.io/badge/Docker-Compose%20Ready-2496ED?logo=docker)
![License: MIT](https://img.shields.io/badge/License-MIT-purple)

**FinPulse** is a full-stack Personal Finance Planner built with **Spring Boot 3**, **Spring Security (JWT + RBAC)**, **Spring Data JPA**, **MySQL**, and **React + Tailwind CSS + Recharts**. It helps users automate expense tracking from UPI/Bank statements, enforce category budgets with real-time alerts, monitor savings goals, and evaluate their financial health.

---

## Architecture

```mermaid
flowchart LR
    U[React SPA on Vercel] -->|HTTPS / JSON + JWT| API[Spring Boot 3 API on Render]
    API --> F[JwtAuthenticationFilter & RBAC]
    F --> C[REST Controllers]
    C --> S[Business Services & Statement Parser]
    S --> R[Spring Data JPA Repositories]
    R --> DB[(MySQL 8 / H2 MySQL Mode)]
```

---

## Engineering & Security Highlights

- **Stateless JWT Auth & BCrypt:** Passwords hashed via `BCryptPasswordEncoder`; endpoints protected with `HS256` JWT tokens (`JwtAuthenticationFilter`).
- **Role-Based Admin & Developer Console (`/developer` → `/admin`):** Protected by `@PreAuthorize("hasRole('ADMIN')")` and `SecurityConfig` (`hasRole("ADMIN")`), providing live JVM health metrics, user role management, system-wide broadcast notifications, and a transaction audit feed.
- **Strict Per-User Data Isolation:** Every user query scopes records strictly by the authenticated user's ID from `SecurityContextHolder` (`findByIdAndUserId`), verified by automated JUnit integration tests.
- **UPI & Net Banking Auto-Analyzer (`/auto-import`):** Parses pasted UPI/Bank SMS alerts and standard bank statement CSV exports, auto-detects debit/credit type and payment method (`UPI`, `NET_BANKING`, `CARD`, `CASH`), and maps Indian merchants to categories in one click.
- **Event-Driven Budget & Daily Limit Alerts:** Adding or importing expenses automatically evaluates monthly category thresholds (80% warning, 100% exceeded) and daily spending limits.
- **Containerized & CI-Verified:** Multi-stage Dockerfiles for backend & frontend, `docker-compose.yml` with MySQL 8, and GitHub Actions CI running JUnit integration tests and Vite production builds.

---

## Core Modules

| Module | Capabilities |
| :--- | :--- |
| **Landing & Onboarding** | Interactive 50/30/20 allocator, user registration, first-time income & daily limit setup |
| **Dashboard** | Financial Health Score (0–100), dynamic KPIs, 6-month cashflow trends, expense breakdown, No-Spend Streak |
| **UPI / Bank Auto-Sync** | Bulk SMS & CSV statement parser with merchant auto-categorization and editable preview |
| **Expense & Income Trackers** | Full CRUD, custom categories, recurring bills/income, search & multi-filter, CSV export |
| **Smart Budget Planner** | Category budgets, live progress bars, 80% warning & 100% exceeded alerts, Planned vs Actual chart |
| **Savings Goals** | Target & current amounts, `+ Contribute Funds`, required monthly contribution, estimated completion date |
| **Financial Analytics** | Weekly, monthly & annual reports, cumulative savings growth, MoM comparison, PDF print & CSV export |
| **AI Financial Assistant** | Rule-based, live-data financial advisor analyzing real user transactions, budgets, and goals |
| **8 Financial Calculators (₹)** | SIP, Compound Interest, Simple Interest, Loan EMI, 50/30/20 Budget, Savings Goal, Emergency Fund, Inflation |
| **Developer & Admin Console** | Hidden `/developer` sign-in, JVM health, user management, broadcast notifications, audit log |

---

## Deployment & Running

### Docker Compose (Full Stack + MySQL 8)
```bash
cp .env.example .env
docker compose up --build
```

### Automated Tests & CI
```bash
cd backend && mvn test
cd ../frontend && npm install && npm run build
```

Includes JUnit 5 + `MockMvc` integration tests (`FinPulseIntegrationTest`) covering JWT auth enforcement, `ADMIN` RBAC isolation, cross-user data protection, and 80% budget alert generation.

---

## Core API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` / `login` | User registration & JWT issuance |
| `GET` | `/api/dashboard/summary` | Dynamic KPIs, trends, health score |
| `GET` | `/api/analytics` | Weekly, monthly, annual & MoM analytics |
| `POST` | `/api/import/parse-sms` / `parse-csv` / `confirm` | UPI/Bank statement parsing & bulk import |
| `GET/POST/PUT/DELETE` | `/api/transactions` | Full CRUD + filters + CSV export |
| `GET/POST/DELETE` | `/api/budgets` | Category budgets & threshold alerts |
| `GET/POST/PUT/DELETE` | `/api/goals` & `/{id}/contribute` | Savings goals & contributions |
| `POST/GET` | `/api/assistant/ask` & `/summary` | Rule-based live-data financial assistant |
| `GET/PATCH/POST/DELETE` | `/api/notifications` | Notification center |
| `GET/POST/PATCH/DELETE` | `/api/admin/**` | `ADMIN`-only overview, JVM health, users, broadcast & audit |
