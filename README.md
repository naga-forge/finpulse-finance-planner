# FinPulse — Personal Finance Planner

![CI](https://github.com/naga-forge/finpulse-finance-planner/actions/workflows/ci.yml/badge.svg)
![Java](https://img.shields.io/badge/Java-21-orange?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.3-brightgreen?logo=springboot)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-38B2AC?logo=tailwindcss)
![MySQL](https://img.shields.io/badge/MySQL-8.4-4479A1?logo=mysql)
![Docker](https://img.shields.io/badge/Docker-Compose%20Ready-2496ED?logo=docker)
![License: MIT](https://img.shields.io/badge/License-MIT-purple)

**FinPulse** is a full-stack Personal Finance Planner built with **Spring Boot 3**, **Spring Security (JWT)**, **Spring Data JPA**, **MySQL**, and **React + Tailwind CSS + Recharts**. It helps students and working professionals track expenses, manage multiple income streams, enforce category budgets with automated 80%/100% alerts, plan savings goals, and evaluate their financial health in real time.

---

## Architecture

```mermaid
flowchart LR
    U[Browser / React SPA] -->|HTTPS / JSON + JWT| N[Nginx / Vite Proxy]
    N -->|/api/*| F[JwtAuthenticationFilter]
    F --> C[REST Controllers]
    C --> S[Business Services & Rule-Based Assistant]
    S --> R[Spring Data JPA Repositories]
    R --> DB[(MySQL 8 / H2 MySQL Mode)]
```

---

## Engineering & Security Highlights

- **Stateless JWT Auth & BCrypt:** Passwords hashed via `BCryptPasswordEncoder`; endpoints protected with `HS256` JWT tokens (`JwtAuthenticationFilter`).
- **Strict Per-User Data Isolation:** Every query scopes records by the authenticated user's ID from `SecurityContextHolder` (`findByIdAndUserId`), verified by automated JUnit integration tests.
- **Dynamic Aggregation (Zero Hardcoded KPIs):** Dashboard balance, savings rate, budget utilization, No-Spend Streak, and Financial Health Score (0–100) are computed dynamically from live database transactions.
- **Event-Driven Budget & Daily Limit Alerts:** Adding or updating an expense automatically evaluates monthly category thresholds (80% warning, 100% exceeded) and daily spending limits, persisting alerts to `Notification`.
- **Transparent Rule-Based Financial Assistant:** Analyzes the user's real transactions, budgets, and goals locally without requiring paid external LLM APIs.
- **Containerized & CI-Verified:** Multi-stage Dockerfiles for backend & frontend, `docker-compose.yml` with MySQL 8 healthchecks, and GitHub Actions CI running JUnit integration tests and Vite production builds.

---

## Features & Pages (14/14)

| Module | Capabilities |
| :--- | :--- |
| **Landing, Register, Login** | FinTech hero, first-time onboarding wizard, one-click Demo Account (`demo@finpulse.in`), forgot/reset password |
| **Dashboard** | Personalized greeting, Financial Health Score, 6 KPIs, Income vs Expense trends, Expense Breakdown, Upcoming Bills, No-Spend Streak |
| **Expense & Income Trackers** | Full CRUD, custom categories, recurring bills/income, search & multi-filter, CSV export |
| **Smart Budget Planner** | Category budgets, live progress bars, 80% warning & 100% exceeded alerts, Planned vs Actual chart |
| **Savings Goals** | Target & current amounts, `+ Contribute Funds`, required monthly contribution, estimated completion date |
| **Financial Analytics** | Weekly, monthly & annual reports, cumulative savings growth, MoM comparison, Print/PDF & CSV export |
| **AI Financial Assistant** | Live-data spending analysis, 50/30/20 budget recommendations, goal pacing |
| **8 Financial Calculators (₹)** | SIP, Compound Interest, Simple Interest, Loan EMI, 50/30/20 Budget, Savings Goal, Emergency Fund, Inflation |
| **History & Calendar** | Unified ledger, bulk CSV import/export, Financial Calendar view, No-Spend Challenge tracker |
| **Notifications & Settings** | Unread alert center, daily spend limit config, dark/light mode, password change |

---

## Quick Start

### Option 1: Docker Compose (Full Stack + MySQL 8)
```bash
cp .env.example .env
docker compose up --build
```
- **Web App:** `http://localhost:3000`
- **Backend API:** `http://localhost:8080`
- **Swagger UI:** `http://localhost:8080/swagger-ui.html`

### Option 2: Local Development (Zero-Setup Embedded DB)
```bash
# Terminal 1 — Backend (runs with embedded H2 in MySQL mode)
cd backend
mvn spring-boot:run

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```
- **Web App:** `http://localhost:5173`
- **Demo Account:** `demo@finpulse.in` / `Demo@1234` (or click **Try Live Demo Account** on the UI)

To run locally against **MySQL 8**:
```bash
cd backend
MYSQL_USER=root MYSQL_PASSWORD=yourpassword mvn spring-boot:run -Dspring-boot.run.profiles=mysql
```

---

## Running Tests

```bash
cd backend
mvn test
```

Includes integration tests (`FinPulseIntegrationTest`) covering JWT auth enforcement, dynamic dashboard aggregation, cross-user data isolation, and 80% budget alert generation.

---

## Core API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` / `login` / `demo-login` | Authentication & JWT issuance |
| `GET` | `/api/dashboard/summary` | Dynamic KPIs, trends, health score |
| `GET` | `/api/analytics` | Weekly, monthly, annual & MoM analytics |
| `GET/POST/PUT/DELETE` | `/api/transactions` | Full CRUD + filters |
| `GET/POST` | `/api/transactions/export/csv` & `/import/csv` | CSV export and bulk import |
| `GET/POST/DELETE` | `/api/budgets` | Category budgets & threshold alerts |
| `GET/POST/PUT/DELETE` | `/api/goals` & `/{id}/contribute` | Savings goals & contributions |
| `POST/GET` | `/api/assistant/ask` & `/summary` | Rule-based live-data financial assistant |
| `GET/PATCH/POST/DELETE` | `/api/notifications` | Notification center |
| `GET/PUT/POST` | `/api/users/me` & `/change-password` | User profile & password management |
