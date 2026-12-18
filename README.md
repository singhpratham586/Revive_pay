<div align="center">

# ⚡ RevivePay
### Autonomous AI-Powered Revenue Recovery & Deterministic Compliance Engine

<p align="center">
  <strong>Stop involuntary subscription churn. Recover failed recurring payments autonomously without human intervention or regulatory risk.</strong>
</p>

<!-- Animated / Dynamic Badges Bar -->
<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Plus+Jakarta+Sans&weight=700&size=20&duration=3000&pause=1000&color=2563EB&center=true&vCenter=true&width=620&lines=Autonomous+Failed+Payment+Recovery;Deterministic+RBI+Compliance+Guardrails;Zero+Double-Debit+Idempotent+Execution;SHA-256+Cryptographic+Hash-Chained+Audit+Ledger;Google+Gemini+2.0+Intelligent+Retry+Strategy" alt="Typing SVG" />
</p>

<p align="center">
  <a href="#-system-architecture"><img src="https://img.shields.io/badge/Architecture-Modular_Monolith-0052CC?style=for-the-badge&logo=blueprint&logoColor=white" alt="Architecture" /></a>
  <a href="#-8-stage-recovery-pipeline--direction-of-flow"><img src="https://img.shields.io/badge/Pipeline-8--Stage_State_Machine-10B981?style=for-the-badge&logo=git&logoColor=white" alt="Pipeline" /></a>
  <a href="#-deterministic-statutory-policy-guard"><img src="https://img.shields.io/badge/Compliance-RBI_e--Mandate_Enforced-F59E0B?style=for-the-badge&logo=shield&logoColor=white" alt="Compliance" /></a>
  <a href="#-cryptographic-immutability--audit-ledger"><img src="https://img.shields.io/badge/Audit-SHA--256_Hash--Chained-6366F1?style=for-the-badge&logo=blockchain&logoColor=white" alt="Audit" /></a>
</p>

<p align="center">
  <!-- Core Tech Badges -->
  <img src="https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React_18-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Prisma_ORM-2D3748?style=flat-square&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white" alt="Redis" />
  <img src="https://img.shields.io/badge/BullMQ-FF4088?style=flat-square&logo=buffer&logoColor=white" alt="BullMQ" />
  <img src="https://img.shields.io/badge/Google_Gemini-4285F4?style=flat-square&logo=google&logoColor=white" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" />
</p>

---

[Key Highlights](#-key-highlights) • [System Architecture](#-system-architecture) • [Recovery Pipeline](#-8-stage-recovery-pipeline--direction-of-flow) • [Policy Guard (RBI)](#-deterministic-statutory-policy-guard) • [Cryptographic Audit Ledger](#-cryptographic-immutability--audit-ledger) • [Dual-Mode Dashboard](#-dual-mode-dashboard--simulator) • [Getting Started](#-getting-started) • [API Specification](#-api-specification)

</div>

---

## 🌟 Executive Overview

**RevivePay** is an enterprise-grade autonomous payment recovery and revenue assurance platform designed specifically for high-velocity recurring billing (SaaS, OTT, Subscriptions, Utilities).

When recurring payments fail due to soft errors (insufficient funds, temporary gateway downtime, network drops, rate limits), naive retry loops cause customer frustration, bank penalties, high churn, and regulatory violations.

RevivePay introduces a **non-negotiable architectural invariant**:

```
           ┌────────────────────────────────────────────────────────┐
           │          THE REVIVEPAY ARCHITECTURAL INVARIANT         │
           ├────────────────────────────────────────────────────────┤
           │  1. The AI Engine PROPOSES the optimal strategy.       │
           │  2. The Statutory Policy Guard MUST APPROVE IT.        │
           │  3. Only the Idempotent Executor CAN EXECUTE.          │
           │  4. Every state change is IMMUTABLY AUDIT-CHAINED.     │
           └────────────────────────────────────────────────────────┘
```

> **Zero Double-Debits.** **100% Statutory Compliance.** **Autonomous Intelligence with Fallback Safeguards.**

---

## ⚡ Key Highlights

| Feature | Description | Guarantee / Standard |
| :--- | :--- | :--- |
| **🤖 Hybrid AI Decision Engine** | Real-time recovery synthesis using Google Gemini 2.0 with a fallback deterministic heuristics matrix | Continuous sub-50ms synthesis even under API downtime |
| **🛡️ Deterministic Policy Guard** | Hardcoded, non-overridable validation of 5 statutory RBI e-Mandate circular requirements | Zero regulatory breach risk; AI cannot bypass rules |
| **🔒 Idempotent Recovery Executor** | PostgreSQL reserves a unique key for each attempt | Duplicate keys cannot create a second attempt |
| **🔗 Hash-Chained Audit Ledger** | Cryptographic blockchain-like sequential block hashing (`prevHash` + `currentHash`) | Mathematically tamper-evident audit trail |
| **⏳ Asynchronous Retry Queue** | Redis and BullMQ workers with exponential backoff | Resilient handling of peak webhook spikes |
| **🎛️ Dual-Mode UI Dashboard** | One-click toggle between **Live Backend Mode** (NestJS REST API) and **In-Browser Simulator** | Seamless demoing, QA testing, and live operations |

---

## 🏛️ System Architecture

RevivePay is architected as a high-performance **Modular Monolith** in NestJS with strict module boundaries, decoupled asynchronous message queues via Redis & BullMQ, and a reactive React 18 TypeScript frontend.

```mermaid
flowchart TD
    %% Styling and Definitions
    classDef client fill:#EFF6FF,stroke:#3B82F6,stroke-width:2px,color:#1E3A8A;
    classDef gateway fill:#F5F3FF,stroke:#8B5CF6,stroke-width:2px,color:#4C1D95;
    classDef core fill:#F0FDF4,stroke:#10B981,stroke-width:2px,color:#064E3B;
    classDef ai fill:#FEF3C7,stroke:#F59E0B,stroke-width:2px,color:#78350F;
    classDef guard fill:#FEE2E2,stroke:#EF4444,stroke-width:2px,color:#7F1D1D;
    classDef queue fill:#FFF7ED,stroke:#F97316,stroke-width:2px,color:#7C2D12;
    classDef exec fill:#ECFEFF,stroke:#06B6D4,stroke-width:2px,color:#164E63;
    classDef data fill:#F8FAFC,stroke:#64748B,stroke-width:2px,color:#0F172A;

    subgraph CLIENT_TIER [" 💻 Client & Edge Ingestion Layer "]
        WebDashboard["React 18 Dashboard<br/>(Tailwind + Lucide + Plus Jakarta)"]:::client
        WebhookGateway["Payment Gateways<br/>(Razorpay / Stripe / NACH / UPI)"]:::client
        SimTrigger["Interactive In-Browser<br/>Scenario Simulator"]:::client
    end

    subgraph API_TIER [" 🛡️ Security, Routing & Ingestion Layer "]
        API["NestJS API Gateway<br/>/api/v1 (REST + Swagger)"]:::gateway
        AuthModule["Auth & RBAC Guard<br/>(JWT Access + Refresh Session)"]:::gateway
        WebhookIngest["Webhook Ingestor<br/>(Provider and event ID)"]:::gateway
    end

    subgraph CORE_TIER [" ⚙️ Autonomous Recovery Orchestration Engine "]
        StateMachine["8-Stage Recovery State Machine<br/>(Strict Permissible Transitions)"]:::core
        CaseService["Recovery Case Lifecycle Service"]:::core
    end

    subgraph INTELLIGENCE_TIER [" 🧠 Decision & Compliance Gates "]
        AIDecision["Gemini 2.0 AI Synthesis<br/>(Optimal Channel, Timing & Method)"]:::ai
        DeterministicFallback["Deterministic Strategy Matrix<br/>(Fallback Heuristics)"]:::ai
        PolicyGuard["Deterministic Statutory Policy Guard<br/>(5 Invariant RBI Regulations)"]:::guard
    end

    subgraph QUEUE_TIER [" ⚡ Distributed Job Queues & Workers "]
        RedisQueue["Redis + BullMQ Queue Cluster"]:::queue
        EvalWorker["Evaluation Worker"]:::queue
        RetryWorker["Scheduled Retry Worker<br/>(Policy revalidation)"]:::queue
        CooldownWorker["Cooldown Timer Worker"]:::queue
        BatchWorker["Batch Worker"]:::queue
    end

    subgraph EXECUTION_TIER [" 🚀 Idempotent Execution Layer "]
        IdempotentExec["Idempotent Recovery Executor<br/>(Unique attempt key)"]:::exec
        ProviderAdapter["Payment Provider Abstraction<br/>(UPI Autopay / e-NACH / Card)"]:::exec
    end

    subgraph PERSISTENCE_TIER [" 💾 Persistence & Immutability Layer "]
        PostgreSQL[("PostgreSQL Database<br/>Prisma Client ORM")]:::data
        AuditLedger[("Cryptographic Audit Ledger<br/>SHA-256 Chained Hash Blocks")]:::data
        RedisCache[("Redis job storage")]:::data
    end

    %% Direction of Flow Connections
    WebDashboard -->|Bearer JWT| API
    WebhookGateway -->|HTTP POST Webhooks| WebhookIngest
    SimTrigger -->|Mock Telemetry| API

    API --> AuthModule
    WebhookIngest --> RedisQueue
    EvalWorker --> StateMachine
    AuthModule --> CaseService
    CaseService --> StateMachine

    StateMachine --> AIDecision
    AIDecision -.->|On Timeout / Failure| DeterministicFallback
    AIDecision --> PolicyGuard
    DeterministicFallback --> PolicyGuard

    PolicyGuard -->|APPROVED| RedisQueue
    PolicyGuard -->|BLOCKED / ESCALATE| StateMachine

    RedisQueue --> EvalWorker
    RedisQueue --> RetryWorker
    RedisQueue --> CooldownWorker
    RedisQueue --> BatchWorker
    RetryWorker -->|Approved sandbox retry| IdempotentExec
    RetryWorker -->|Approved outside sandbox| Ready[Awaiting explicit execution]
    Ready -->|Authorized request| IdempotentExec
    IdempotentExec --> ProviderAdapter
    ProviderAdapter --> Sandbox[Sandbox payment provider]

    ProviderAdapter -->|Success / Failure| StateMachine

    IdempotentExec --> AuditLedger
    StateMachine --> PostgreSQL
    RedisQueue --> RedisCache
    IdempotentExec --> PostgreSQL
    AuditLedger --> PostgreSQL
```

---

## 🔄 8-Stage Recovery Pipeline & Direction of Flow

Every failed transaction enters a deterministic, verifiable state machine. Transactions cannot skip stages, and backward transitions are strictly forbidden.

### 📊 Visual Pipeline Flowchart

```mermaid
flowchart LR
    %% Stage Nodes
    S1(["1. DETECT<br/><b>Payment Failed</b>"]):::detect
    S2(["2. DIAGNOSE<br/><b>Error Classification</b>"]):::diag
    S3(["3. DECIDE<br/><b>AI Strategy Synthesis</b>"]):::decide
    S4{"4. COMPLIANCE<br/><b>5 RBI Guards</b>"}:::guard
    S5(["5. SCHEDULED<br/><b>Queue Dispatch</b>"]):::queue
    S6(["6. EXECUTING<br/><b>Idempotent Retry</b>"]):::exec
    S7{"7. VERIFY<br/><b>Gateway Callback</b>"}:::verify
    
    %% Terminal Nodes
    T_REC(["✅ RECOVERED<br/>Revenue Preserved"]):::success
    T_ESC(["⚠️ ESCALATED<br/>Manual Intervention"]):::escalate
    T_STP(["🛑 STOPPED<br/>Mandate Invalid"]):::stopped

    %% Flow Lines
    S1 -->|Telemetry Ingested| S2
    S2 -->|Categorized Context| S3
    S3 -->|Proposed Action| S4

    S4 -->|Verdict: APPROVED| S5
    S4 -->|Verdict: REJECTED / Max Retries| T_STP
    S4 -->|Verdict: High Value Threshold| T_ESC

    S5 -->|Policy approval and sandbox or operator authorization| S6
    S6 -->|Webhook / API Status| S7

    S7 -->|Charge Confirmed| T_REC
    S7 -->|Charge Failed & Attempts < 3| S2
    S7 -->|Exhausted All Retries| T_ESC

    %% Class Styles
    classDef detect fill:#FEF2F2,stroke:#EF4444,stroke-width:2px,color:#991B1B;
    classDef diag fill:#FFFBEB,stroke:#F59E0B,stroke-width:2px,color:#92400E;
    classDef decide fill:#EFF6FF,stroke:#3B82F6,stroke-width:2px,color:#1E40AF;
    classDef guard fill:#FEE2E2,stroke:#DC2626,stroke-width:3px,color:#7F1D1D;
    classDef queue fill:#FFF7ED,stroke:#EA580C,stroke-width:2px,color:#9A3412;
    classDef exec fill:#F0FDF4,stroke:#16A34A,stroke-width:2px,color:#166534;
    classDef verify fill:#FAF5FF,stroke:#9333EA,stroke-width:2px,color:#581C87;
    classDef success fill:#ECFDF5,stroke:#059669,stroke-width:3px,color:#065F46;
    classDef escalate fill:#FFFBEB,stroke:#D97706,stroke-width:2px,color:#78350F;
    classDef stopped fill:#F1F5F9,stroke:#64748B,stroke-width:2px,color:#334155;
```

---

### ⏱️ Sequence of Execution: End-to-End Recovery Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Customer as 👤 Customer
    participant Gateway as 🏦 Payment Gateway
    participant Ingest as 📥 Ingestion & Webhooks
    participant SM as ⚙️ State Machine
    participant AI as 🧠 Gemini AI Engine
    participant Guard as 🛡️ RBI Policy Guard
    participant Queue as ⚡ BullMQ / Redis
    participant Exec as 🚀 Idempotent Executor
    participant Audit as 🔗 Audit Ledger (SHA-256)

    Customer->>Gateway: Monthly Subscription Charge (₹2,499)
    Gateway-->>Customer: ❌ Charge Failed (Insufficient Balance)
    Gateway->>Ingest: Webhook (event: payment.failed, err: INSUFFICIENT_FUNDS)
    Ingest->>Ingest: Verify Signature & SHA-256 Deduplicate
    Ingest->>SM: Initialize Recovery Case [Stage: DETECTED]

    SM->>SM: Categorize Error [Stage: DIAGNOSING]
    SM->>AI: Request Optimal Recovery Strategy
    Note over AI: Analyzes error pattern, salary cycles & customer timezone
    AI-->>SM: Propose Retry at 09:30 AM via UPI Autopay [Stage: DECIDING]

    SM->>Guard: Evaluate 5 Statutory RBI Rules [Stage: COMPLIANCE_CHECK]
    Note over Guard: Check Retry Count (<3), Cooldown (24h), Mandate Active, Opt-Out False
    Guard-->>SM: Verdict: APPROVED (No statutory violations)

    SM->>Queue: Schedule the retry for the recommended window
    Note over Queue: Timer expires
    Queue->>Guard: Recheck policy
    Guard-->>Queue: APPROVED with a fresh authorization
    alt Organization and provider both use the sandbox
        Queue->>Exec: Execute the authorized retry automatically
        Exec->>Exec: Reserve the attempt key in PostgreSQL
        Exec->>Gateway: Simulate the sandbox retry
        Gateway-->>Exec: SUCCESS
        Exec->>SM: Verify payment and mark the case RECOVERED
        Exec->>Audit: Append RECOVERY_SUCCEEDED
    else Automatic execution disabled
        Note over Queue: READY_FOR_EXECUTION requires an authorized operator
    end
```

---

### 📋 Detailed Stage Invariant Matrix

| # | Stage Name | Trigger / Input | Invariant Enforcement | Next Permissible Stage |
|:---|:---|:---|:---|:---|
| **1** | `DETECTED` | Inbound `payment.failed` webhook or simulation event | Validates gateway cryptographic signature and deduplicates webhook ID. | `DIAGNOSING`, `ESCALATED`, `STOPPED` |
| **2** | `DIAGNOSING` | Raw gateway error payload & telemetry | Categorizes failure into: `SOFT_INSUFFICIENT_FUNDS`, `SOFT_GATEWAY_TIMEOUT`, `HARD_REVOKED`, or `HARD_EXPIRED`. | `DECIDING`, `ESCALATED`, `STOPPED` |
| **3** | `DECIDING` | Customer payment history & failure taxonomy | Invokes **Gemini 2.0 AI Engine** with strict JSON schema. If AI latency > 800ms, engages **Deterministic Fallback Matrix**. | `COMPLIANCE_CHECK`, `ESCALATED`, `STOPPED` |
| **4** | `COMPLIANCE_CHECK`| Proposed AI strategy + Case Context | Deterministic evaluation of all 5 statutory rules. **Zero AI override allowed**. | `ACTION_SCHEDULED`, `ESCALATED`, `STOPPED` |
| **5** | `ACTION_SCHEDULED`| Policy Verdict: `APPROVED` | Schedules a BullMQ retry and checks policy again when the timer fires. | `ACTION_EXECUTING`, `ESCALATED`, `STOPPED` |
| **6** | `ACTION_EXECUTING`| Automatic sandbox retry or authorized operator request | Reserves the idempotency key in PostgreSQL and calls the configured provider. | `VERIFYING`, `ESCALATED` |
| **7** | `VERIFYING` | Direct provider callback or synchronous response | Polls or verifies authoritative payment confirmation from banking rails. | `RECOVERED`, `ESCALATED`, `DIAGNOSING` |
| **8** | `RECOVERED` | Gateway verified `SUCCESS` | Emits recovery analytics, releases locks, sends customer receipt, and logs cryptographic audit record. | *Terminal State* |

---

## 🛡️ Deterministic Statutory Policy Guard

The **Policy Guard** acts as an impassable firewall between AI strategy recommendations and actual financial execution. It programmatically implements the **Reserve Bank of India (RBI) circular on Recurring Transactions via e-Mandate (RBI/2019-20/88 & updates)**:

```
                          ┌────────────────────────┐
                          │   PROPOSED STRATEGY    │
                          └───────────┬────────────┘
                                      │
              ┌───────────────────────▼────────────────────────┐
              │           5 NON-NEGOTIABLE RBI GUARDS          │
              ├────────────────────────────────────────────────┤
              │ [Rule 1] MAX_RETRY_LIMIT        (≤ 3 Attempts) │
              │ [Rule 2] RETRY_COOLDOWN         (≥ 24h Buffer) │
              │ [Rule 3] MANDATE_ACTIVE_CHECK   (Valid Status) │
              │ [Rule 4] CUSTOMER_OPT_OUT_CHECK (Not Revoked)  │
              │ [Rule 5] HIGH_VALUE_DUAL_AUTH   (≤ ₹15,000)    │
              └───────────────────────┬────────────────────────┘
                                      │
                         ┌────────────┴────────────┐
                         ▼                         ▼
                  [ APPROVED ]              [ REJECTED ]
               Proceed to Queue           Halt & Escalate
```

### 📜 The 5 Statutory Rules Defined

1. **`MAX_RETRY_LIMIT` (RBI-REC-001)**:
   - Prohibits more than **3 automated recovery attempts** for a single billing cycle failure. Prevents harassment and bank penalty fees.
2. **`RETRY_COOLDOWN` (RBI-REC-002)**:
   - Enforces a mandatory **24-hour spacing** between attempts to comply with pre-debit customer notification mandates.
3. **`MANDATE_ACTIVE_CHECK` (RBI-REC-003)**:
   - Validates that the underlying e-Mandate registered with NPCI / Card Network is in an `ACTIVE` state and has not expired or failed.
4. **`CUSTOMER_OPT_OUT_CHECK` (RBI-REC-004)**:
   - Immediate cancellation if the user has revoked the mandate or opted out through their banking app.
5. **`HIGH_VALUE_DUAL_AUTH` (RBI-REC-005)**:
   - For recurring amounts above **₹15,000 INR**, automated headless recovery without Additional Factor of Authentication (AFA) is blocked and immediately flagged for stepped-up authentication.

---

## 🔗 Cryptographic Immutability & Audit Ledger

Financial and compliance audits demand tamper-evident proof of every action. RevivePay maintains a **sequential SHA-256 hash-chained audit ledger** in PostgreSQL:

$$\text{Hash}_n = \text{SHA-256}(\text{Hash}_{n-1} + \text{CaseId} + \text{Timestamp} + \text{Stage} + \text{Metadata})$$

```
┌────────────────────────────────┐       ┌────────────────────────────────┐
│         AUDIT BLOCK 0          │       │         AUDIT BLOCK 1          │
├────────────────────────────────┤       ├────────────────────────────────┤
│ Event: CASE_DETECTED           │       │ Event: STRATEGY_DECIDED        │
│ PrevHash: 00000000000000000000 │ ───►  │ PrevHash: e3b0c44298fc1c149afb │
│ CurrentHash: e3b0c44298fc1c14  │       │ CurrentHash: 7f83b1657ff1fc53b │
└────────────────────────────────┘       └────────────────┬───────────────┘
                                                          │
                                         ┌────────────────▼───────────────┐
                                         │         AUDIT BLOCK 2          │
                                         ├────────────────────────────────┤
                                         │ Event: POLICY_APPROVED         │
                                         │ PrevHash: 7f83b1657ff1fc53b67b │
                                         │ CurrentHash: 4a2d81f28b49e102d │
                                         └────────────────────────────────┘
```

- **Independent Ledger Verifier**: Any auditor or regulator can call `GET /api/v1/audit-trail/verify` to re-traverse the cryptographic chain from the genesis block. If any record in PostgreSQL was manually modified, the hash mismatch is instantly pinpointed.

---

## 🎛️ Dual-Mode Dashboard & Simulator

RevivePay ships with an enterprise-grade React 18 UI configured to run in **Dual Modes**:

<div align="center">
  <img src="https://img.shields.io/badge/Mode_1-Live_Backend_API-2563EB?style=for-the-badge&logo=fastapi&logoColor=white" alt="Live Mode" />
  <img src="https://img.shields.io/badge/Mode_2-In--Browser_Simulator-10B981?style=for-the-badge&logo=speedtest&logoColor=white" alt="Simulator Mode" />
</div>

<br/>

```
                ┌───────────────────────────────────────────┐
                │        REVIVEPAY DUAL-MODE SWITCHER       │
                ├───────────────────────────────────────────┤
                │  [●] LIVE BACKEND API                     │
                │      Connects to NestJS + PostgreSQL   │
                │                                           │
                │  [○] IN-BROWSER SIMULATOR                 │
                │      Zero-backend, instant deterministic  │
                │      state machine test bench             │
                └───────────────────────────────────────────┘
```

### Dashboard views

The root app starts with 500 simulated cases. Use the data selector at the bottom of the sidebar to sign in to the API. If the API is unavailable, the app shows an error. Signing out returns to the simulator.

- **Overview** shows revenue, active cases, escalations, a recovery rate gauge and failure reasons. The chart groups cases by detection date. Its date range changes the chart only.
- **Recovery cases** supports search, status filters, sorting, pagination and case details. Press `/` to search. The live API returns case identifiers instead of customer names.
- **Analytics**, **Compliance** and **Audit trail** use API metrics, policy rules and audit records when connected. Audit verification runs on the backend.
- **Simulator** steps through a failure scenario or processes a separate batch of 500 sample cases. It does not issue real charges.
- **AI decisions**, **Subscriptions**, **Mandates** and **Settings** are demo previews in both modes.

---

## 📂 Project Structure

```
revivepay/
│
├── 📂 backend/                                # NestJS Modular Monolith API
│   ├── 📂 prisma/
│   │   ├── schema.prisma                     # PostgreSQL schema and relationships
│   │   └── seed.ts                           # Deterministic seed script (42 mock records)
│   ├── 📂 src/
│   │   ├── 📂 common/                         # Global guards, interceptors, Prisma service
│   │   ├── 📂 queues/                         # BullMQ / Redis queues & workers
│   │   │   ├── 📂 processors/                 # Evaluation, retry, cooldown processors
│   │   │   └── queue.factory.ts              # Redis resilient queue factory
│   │   ├── 📂 modules/
│   │   │   ├── 📂 auth/                       # Multi-tenant JWT auth, refresh sessions & RBAC
│   │   │   ├── 📂 users/                      # User management & tenant isolation
│   │   │   ├── 📂 payments/                   # Payment gateway abstractions & sandbox
│   │   │   ├── 📂 recovery/                   # 8-Stage Recovery State Machine engine
│   │   │   ├── 📂 ai-decision/                # Google Gemini 2.0 AI + Heuristics fallback
│   │   │   ├── 📂 policy-guard/               # Deterministic 5 RBI statutory rules engine
│   │   │   ├── 📂 executor/                   # Idempotent executor with distributed locks
│   │   │   ├── 📂 webhooks/                   # Deduplicated signature-verified ingestor
│   │   │   ├── 📂 audit/                      # SHA-256 hash-chained cryptographic ledger
│   │   │   └── 📂 analytics/                  # Aggregate financial metrics & funnel analytics
│   │   ├── app.module.ts                     # Root NestJS application module
│   │   └── main.ts                           # Bootstrap, CORS, validation pipe & Swagger
│   ├── package.json
│   └── tsconfig.json
│
├── 📂 src/                                    # React 18 + Vite Production Frontend
│   ├── 📂 components/                         # Modular FinTech component library
│   │   ├── 📂 layout/                         # Sidebar, TopNav, Header, Theme toggles
│   │   ├── 📂 dashboard/                      # Metric cards, funnel visualizer, mini charts
│   │   ├── 📂 cases/                          # Case drawers, stage pills, timeline
│   │   ├── 📂 compliance/                     # Rule status pills, policy override modal
│   │   └── 📂 simulation/                     # Interactive failure injector & step visualizer
│   ├── 📂 pages/                              # 10 core operational pages
│   ├── 📂 services/                           # Dual-mode API services & HTTP client
│   ├── 📂 hooks/                              # Custom simulation, theme, and data hooks
│   └── 📂 types/                              # Strict TypeScript interfaces & Enums
│
├── 📂 frontend2.0/                            # Standalone frontend distribution
├── docker-compose.yml                         # Local Docker services (Redis + PostgreSQL)
├── tailwind.config.js                         # Design system colors, fonts, animations
├── vite.config.ts                             # Vite configuration & proxy routing
└── README.md                                  # You are here!
```

---

## 🚀 Getting Started

### Start the dashboard

Use Node.js 22 and npm. Run these commands at the repository root. The separate `frontend2.0` directory is a previous copy.

```sh
git clone https://github.com/singhpratham586/Revive_pay.git
cd Revive_pay
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). The simulator needs no database or API keys. Use `npm run build` to check TypeScript and create a production bundle.

### Run the optional local API

The API uses PostgreSQL and Redis. With Docker running, start the bundled services from the root. Alternatively point `DATABASE_URL` and `REDIS_URL` in `backend/.env` to local PostgreSQL 16 and Redis 7 instances.

```sh
docker compose up -d --wait postgres redis
cd backend
npm ci
cp .env.example .env
```

In `backend/.env`, set unique local values for `JWT_SECRET` and `JWT_REFRESH_SECRET`. To use the three demo accounts, set `SEED_DEMO_PASSWORD` to a local test password. Keep these values out of version control. Use a disposable development database because the seed and database tests write sample records.

```sh
npm run prisma:generate
npx prisma migrate deploy
node --env-file=.env -r ts-node/register prisma/seed.ts
npm run start:dev
```

The [health endpoint](http://localhost:4000/api/v1/health) checks connectivity. [Swagger](http://localhost:4000/api/docs) lists the API routes. For a compiled server, run `npm run build` then `npm run start:prod` in `backend`.

The default frontend API base is `http://localhost:4000/api/v1`. To override it or start in live mode, copy the root `.env.example` to `.env`, set `VITE_API_URL` or `VITE_DATA_SOURCE_MODE=LIVE_BACKEND` and restart Vite.

### Verify Redis and the payment queues

The API starts all four BullMQ workers. The local Compose service uses Redis 7 with append-only persistence and the `noeviction` policy. Use the same `REDIS_URL` and `QUEUE_PREFIX` (default `bull`) across instances that share jobs. Both `redis://` and `rediss://` URLs can include credentials and a database number.

- Check `GET /api/v1/health` for database and Redis connectivity. With a bearer token, `GET /api/v1/queues/health` also checks worker readiness and paused queues and reports job counts.
- If Redis is down when a failed payment arrives, the webhook returns HTTP 503. Redeliver the signed event with the same provider and event ID after recovery. A processed duplicate returns HTTP 200 without triggering another evaluation.
- When the retry timer expires, the worker rechecks policy and the payment amount. It automatically executes an approved retry only when `Organization.sandboxMode` is true and the configured provider is `SandboxPaymentProvider`. The worker uses a fresh authorization token in memory. It never sends that token to Redis.
- A successful simulation settles the payment, marks the case `RECOVERED`, and records the attempt and audit entry together. A transient error rolls back the transaction. BullMQ retries with the same key for that organization, case and attempt number.
- Outside the sandbox, approved jobs return `READY_FOR_EXECUTION` with no automatic payment. An operator can obtain a fresh policy authorization and submit `POST /api/v1/executor/execute` with an idempotency key. Blocked retries escalate for review.

To run the integration test, use a disposable, migrated PostgreSQL database and Redis instance. Run this PowerShell example in the backend directory with the local Compose defaults.

```powershell
$env:TEST_DATABASE_URL = "postgresql://revivepay_user:revivepay_dev_password@127.0.0.1:5432/revivepay_db?schema=public"
$env:TEST_REDIS_URL = "redis://127.0.0.1:6379/1"
npm run test:queues
```

The test signs in as a temporary operator and creates a failed sandbox payment through the API. It delivers the signed failure webhook twice, verifies the four-hour retry window, then shortens only the test timer to 1.5 seconds. BullMQ runs the retry automatically. The test verifies the settled payment, recovery case, dashboard totals and audit chain through the API. It also covers a transient provider error, duplicate jobs, a sandbox mode change, an opt-out, batches and cooldowns. Each run cleans up its own organization and queue prefix.

---

## 🔐 Pre-Seeded Test Credentials

| Role | Email |
| --- | --- |
| Admin | `admin@acmesaas.in` |
| Operator | `aarav@acmesaas.in` |
| Auditor | `priya@acmesaas.in` |

All three use the local password set before seeding. Without it, new accounts receive a random password and existing passwords stay unchanged. To set a password later, set the variable and rerun the seed on your local demo database.

---

## 📡 API Specification

| Method | Endpoint | Description | Access Level |
|:---|:---|:---|:---|
| `GET` | `/api/v1/health` | Service health & PostgreSQL / Redis ping | Public |
| `POST` | `/api/v1/auth/login` | Authenticate tenant user & obtain JWT pair | Public |
| `POST` | `/api/v1/webhooks/:provider` | Ingest gateway webhook (`payment.failed`) | Gateway Signature |
| `GET` | `/api/v1/recovery/cases` | List paginated recovery cases with filters | Authenticated |
| `GET` | `/api/v1/recovery/cases/:id` | Fetch complete 8-stage case detail & timeline | Authenticated |
| `POST` | `/api/v1/recovery/cases/:id/transition` | Manually transition case state | OPERATOR / ADMIN |
| `POST` | `/api/v1/policy-guard/evaluate` | Evaluate 5 statutory RBI rules on a case | Authenticated |
| `GET` | `/api/v1/policy-guard/rules` | Fetch active compliance policies & limits | Authenticated |
| `POST` | `/api/v1/ai-decisions/analyze` | Request Gemini 2.0 AI recovery strategy | Authenticated |
| `GET` | `/api/v1/queues/health` | Check worker readiness and job counts | Authenticated |
| `POST` | `/api/v1/executor/execute` | Dispatch idempotent sandbox recovery attempt | OPERATOR / ADMIN |
| `GET` | `/api/v1/audit-trail` | Paginated immutable audit blocks | AUDITOR / ADMIN |
| `GET` | `/api/v1/audit-trail/verify` | Cryptographically verify SHA-256 hash chain | AUDITOR / ADMIN |
| `GET` | `/api/v1/analytics/overview` | Real-time recovery rates & saved ARR | Authenticated |

---

## 🧪 Verification & Testing

RevivePay includes full unit and integration test suites:

```bash
# Run backend test suite
cd backend
npm run test

# Run end-to-end tests
npm run test:e2e

# Run frontend production build test
cd ..
npm run build
```

---

## 📜 License & Compliance Disclaimers

This project is licensed under the **MIT License**.

> **Regulatory Compliance Note**: RevivePay's statutory rule engine is designed around the Reserve Bank of India (RBI) circulars on *Processing of e-Mandates for recurring transactions* (RBI/2019-20/88 DPSS.CO.PD.No.447/02.14.003/2019-20 and subsequent amendments). Organizations must ensure their registered merchant agreements with payment aggregators uphold compliant pre-debit notifications and mandate lifecycles.

<div align="center">
  <br/>
  <sub>Built with ❤️ for resilient subscription commerce and zero involuntary churn.</sub>
</div>
