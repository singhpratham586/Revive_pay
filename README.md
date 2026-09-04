# Revive_pay

> **Recover failed payments. Revive lost revenue.**  
> Autonomous AI revenue recovery engine with deterministic compliance guardrails and idempotent execution for recurring payments.

---

## Architecture Overview

RevivePay operates on a non-negotiable architectural invariant:

```
Payment Failure Telemetry
          ↓
   Recovery Engine
          ↓
  AI Recommendation (Gemini / Deterministic Fallback)
          ↓
Deterministic Policy Guard (5 RBI Statutory Rules)
          ↓
Idempotent Recovery Executor (Zero Double-Debits)
          ↓
Cryptographic Hash-Chain Audit Ledger & Analytics
```

**Core Invariant**: The AI layer can propose recovery strategies, but the Deterministic Policy Guard must approve them, and only the authorized Idempotent Executor can execute financial transactions.

---

## Project Structure

```
revivepay/
├── backend/                      # NestJS + TypeScript Modular Monolith
│   ├── prisma/                   # PostgreSQL schema, migrations, seed script
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/             # Multi-tenant RBAC with JWT
│   │   │   ├── payments/         # Payment provider abstraction & sandbox
│   │   │   ├── recovery/         # 8-stage state machine engine
│   │   │   ├── policy-guard/     # Deterministic statutory rule engine
│   │   │   ├── ai-decision/      # Gemini AI decision engine & fallback matrix
│   │   │   ├── executor/         # Idempotent recovery executor
│   │   │   ├── webhooks/         # Deduplicated webhook ingestion pipeline
│   │   │   ├── audit/            # Cryptographic hash-chained audit ledger
│   │   │   └── analytics/        # Real-time analytics engine
│   │   └── queues/               # Redis + BullMQ scheduled retry queues & workers
│   └── test/                     # Unit, integration, and E2E test suites
│
├── src/                          # React + Vite Frontend (Active Dashboard)
│   ├── components/               # FinTech layout, dashboard, cases, compliance, simulation
│   ├── pages/                    # 10 core operational pages
│   ├── services/                 # Typed API services & dual-mode data source layer
│   ├── hooks/                    # Custom simulation, data source, and theme hooks
│   └── types/                    # Shared TypeScript interfaces and domain models
│
└── frontend2.0/                  # Redesigned standalone frontend workspace
```

---

## Features

- **8-Stage Autonomous Recovery Pipeline**: `DETECT` → `DIAGNOSE` → `DECIDE` → `COMPLIANCE` → `ACT` → `VERIFY` → `RECOVER` → `AUDIT`
- **Dual-Mode Frontend**: Seamlessly toggle between **Live Backend Mode** (NestJS API) and **In-Browser Simulator Mode** (deterministic state machine).
- **Deterministic Policy Guard**: Enforces RBI recurring payment rules (Max 3 retries, Active mandate requirement, 24h pre-debit notification, Customer opt-out check, High-value threshold).
- **Idempotent Recovery Executor**: Cryptographically unique idempotency keys guarantee zero double debits.
- **Cryptographic Audit Ledger**: SHA-256 hash-chained block structure ensures immutable traceability of every recovery attempt.
- **FinTech UI Design System**: Premium light mode and blue+black dark mode with Plus Jakarta Sans & Inter typography, responsive tables, and interactive simulators.

---

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL
- Redis

### Backend Setup
```bash
cd backend
npm install
npx prisma migrate dev
npx ts-node prisma/seed.ts
npm run start:dev
```

### Frontend Setup
```bash
npm install
npm run dev
```

The frontend dashboard will be available at `http://localhost:5173`.
The backend API documentation (Swagger) will be available at `http://localhost:4000/api/docs`.
