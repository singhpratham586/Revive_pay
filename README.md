<h1 align="center">
  <img src="docs/images/revivepay.svg" width="100%" alt="RevivePay — Subscription payment recovery">
</h1>

<p align="center">
  <a href="https://revive-pay-beta.vercel.app/"><strong>Live demo</strong></a> &nbsp; · &nbsp;
  <a href="#quick-start">Quick start</a> &nbsp; · &nbsp;
  <a href="#recovery-pipeline">Recovery pipeline</a> &nbsp; · &nbsp;
  <a href="#dashboard">Dashboard</a> &nbsp; · &nbsp;
  <a href="#local-api">Local API</a> &nbsp; · &nbsp;
  <a href="#end-to-end-test">End-to-end test</a> &nbsp; · &nbsp;
  <a href="#architecture">Architecture</a>
</p>

**RevivePay** helps subscription teams trace a failed payment, decide when to retry it, and verify the outcome. Explore 500 sample cases in the browser or connect the dashboard to a NestJS API backed by PostgreSQL and Redis.

> [!IMPORTANT]
> **Automatic retries run only in the sandbox.** Both the organization and the payment provider must be in sandbox mode. The included provider simulates payments. No real money moves.

## Recovery pipeline

A ₹99 payment times out. The gateway sends a signed failure event, the recovery engine proposes a four-hour delay, and a worker checks the policy again when the timer expires.

<a href="docs/images/pipeline.svg">
  <picture>
    <source media="(max-width: 650px)" srcset="docs/images/pipeline-mobile.svg">
    <img src="docs/images/pipeline.svg" width="100%" alt="Eight stages of a sandbox retry, from a signed failure webhook through diagnosis, policy checks, scheduling, execution, verification and recovery">
  </picture>
</a>

**What changes the outcome?**

| When this happens | RevivePay responds |
| --- | --- |
| A gateway sends the same event twice | Acknowledges a processed duplicate without starting another recovery. |
| The customer opts out before the timer fires | Blocks execution and escalates the scheduled case for review. |
| The payment has already succeeded | Discards the stale job. |
| Sandbox mode is off or the provider differs | Returns `READY_FOR_EXECUTION` after approval and waits for an authorized operator. |
| A temporary error interrupts execution | Rolls back the database changes. BullMQ retries with the same key for the organization, case and attempt. |
| The sandbox confirms success | Marks the payment `SUCCESS` and the case `RECOVERED`. Saves the amount, attempt and audit entry in one transaction. |

## Dashboard

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img src="docs/images/dashboard.png" width="100%" alt="RevivePay dashboard showing recovered revenue, amounts at risk, recovery rate, recent cases and failure reasons for simulated subscriptions">
</picture>

<p align="center"><sub>Simulator data &nbsp; · &nbsp; <a href="docs/images/dashboard.png">Light theme</a> &nbsp; · &nbsp; <a href="docs/images/dashboard-dark.png">Dark theme</a></sub></p>

- **Overview** shows recovered revenue, payments at risk and common failure reasons. The date selector changes the trend chart.
- **Recovery cases** lets you filter by status, sort by amount and open a case timeline. Press <kbd>/</kbd> to search.
- **Analytics, Compliance and Audit trail** read metrics, policy rules and audit entries from the API when connected.
- **Simulator** walks through a single failure or runs a batch of 500 sample cases. Subscriptions, Mandates, AI decisions and Settings remain demo views in either mode.

## Quick start

Use **Node.js 22** and npm. The active dashboard runs from the repository root. The `frontend2.0` folder holds an earlier version.

```sh
git clone --branch codex/revive-dashboard https://github.com/singhpratham586/Revive_pay.git
cd Revive_pay
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173) and select **Run simulation**. The [public demo](https://revive-pay-beta.vercel.app/) opens with sample data. Authorized users can switch to the hosted sandbox from the sidebar. Set `VITE_DEMO_ONLY=true` to build a demo without sign-in. The browser simulator works without a database or API key. To exercise the Redis workers, continue with the local API.

## Hosting the sandbox

- Build the frontend at the repository root with `npm run build` and publish `dist/`. Point `VITE_API_URL` at the API including `/api/v1`. Set `VITE_DEMO_ONLY=false` to enable sign-in.
- Deploy `backend/` as an always-on service. The API and the four BullMQ workers share one process. Set `DATABASE_URL`, `REDIS_URL`, and `FRONTEND_URL` (the exact dashboard origin). Generate independent secrets for `JWT_SECRET`, `PAYMENT_WEBHOOK_SECRET` and `POLICY_GUARD_HMAC_SECRET`.
- Run `npm run db:deploy` before starting the service. This applies migrations. To initialize an empty sandbox once, supply a private, randomly generated `SANDBOX_ADMIN_PASSWORD` (24–72 bytes) on the first deploy. Remove it after signing in as `admin@acmesaas.in`. Existing organizations are skipped.
- Check `GET /api/v1/health` for both connections and `GET /api/v1/queues/health` with an admin token for the queues.

## Local API

Keep Vite running. In a second terminal at the repository root, start the services from [Docker Compose](docker-compose.yml) and install the backend dependencies.

```sh
docker compose up -d --wait postgres redis
cd backend
npm ci
npm run prisma:generate
```

Copy [`backend/.env.example`](backend/.env.example) to `backend/.env` if you don't already have one. Use a disposable development database for seeding and tests.

| Variable | Local setup |
| --- | --- |
| `DATABASE_URL`, `REDIS_URL` | The template matches the Compose services. You can also use your own PostgreSQL and Redis instances. |
| `JWT_SECRET` | Set a random secret for signing access tokens. Refresh tokens are generated separately. |
| `PAYMENT_WEBHOOK_SECRET`, `POLICY_GUARD_HMAC_SECRET` | Set distinct random values for webhook and policy signatures. Add the policy key if absent. |
| `SEED_DEMO_PASSWORD` | Choose a local password for the demo accounts before seeding. |
| `GEMINI_API_KEY` | Optional. Without a key, the decision service uses its built-in fallback rules. |

Run the following from `backend`. Keep secrets in your local environment and out of version control.

```sh
npx prisma migrate deploy
node --env-file=.env -r ts-node/register prisma/seed.ts
npm run start:dev
```

Check [API health](http://localhost:4000/api/v1/health) for database and Redis connectivity. Open [Swagger](http://localhost:4000/api/docs) to explore the routes. The API starts all four workers.

<details>
<summary><strong>Connect the dashboard and sign in</strong></summary>

Use the data selector at the bottom of the sidebar to switch from the simulator to the API. Sign in with the password you set in `SEED_DEMO_PASSWORD`.

| Role | Demo account |
| --- | --- |
| Admin | `admin@acmesaas.in` |
| Operator | `aarav@acmesaas.in` |
| Auditor | `priya@acmesaas.in` |

The frontend defaults to `http://localhost:4000/api/v1`. To change the API address or open in connected mode, copy the root [`.env.example`](.env.example) to `.env`, set `VITE_API_URL` or `VITE_DATA_SOURCE_MODE=LIVE_BACKEND`, and restart Vite. Signing out returns to the simulator.

</details>

## End-to-end test

The [queue integration test](backend/test/queues.integration.ts) starts its own NestJS app. It uses real BullMQ workers, Redis and a migrated PostgreSQL database. The payment provider stays in the sandbox.

From `backend`, use these PowerShell commands with a disposable instance of the Compose services.

```powershell
$env:TEST_DATABASE_URL = "postgresql://revivepay_user:revivepay_dev_password@127.0.0.1:5432/revivepay_db?schema=public"
$env:TEST_REDIS_URL = "redis://127.0.0.1:6379/1"
npm run test:queues
```

1. A temporary operator signs in and creates a ₹99 payment with a simulated network timeout.
2. The test submits the signed failure webhook twice and checks for one scheduled retry.
3. It verifies the four-hour delay, then shortens **only that test timer** to 1.5 seconds. The worker wakes up and executes the retry automatically.
4. The test reads the payment, recovery case, dashboard totals and audit verification through the API.
5. It checks replay protection, a temporary provider failure, a sandbox mode change, an opt-out, batch jobs and cooldowns. It removes the test organization and its isolated queues afterward.

<details>
<summary><strong>Build and run the remaining checks</strong></summary>

| Working directory | Command | Check |
| --- | --- | --- |
| Repository root | `npm run build` | Frontend type check and production bundle |
| `backend` | `npm run build` | NestJS build |
| `backend` | `npm test -- --runInBand` | Unit tests |
| `backend` | `npm run test:e2e -- --runInBand` | API end-to-end tests |

</details>

## Architecture

The [React dashboard](src/pages) uses TypeScript, Vite and Recharts. The [NestJS backend](backend/src) handles tenant access, recovery decisions and payment execution. [Prisma](backend/prisma/schema.prisma) stores payment and audit records in PostgreSQL.

```mermaid
flowchart LR
    UI[React dashboard] --> API[NestJS API]
    Hook[Signed webhook] --> API
    API --> DB[(PostgreSQL)]
    API --> Q[(Redis)]
    Q --> Worker[BullMQ workers]
    Worker --> Guard{Policy check}
    Guard -->|Blocked| Review[Stop or escalate]
    Guard -->|Approved| Mode{Sandbox?}
    Mode -->|Yes| Exec[Sandbox executor]
    Mode -->|No| Manual[Operator review]
    Exec --> DB
    classDef green fill:#244f3e,stroke:#244f3e,color:#ffffff
    classDef mint fill:#dceee3,stroke:#7cac94,color:#183c2c
    classDef amber fill:#fbefdb,stroke:#cbaa75,color:#674615
    class API,Worker,Exec green
    class UI,Hook,DB,Q,Guard,Mode mint
    class Manual,Review amber
```

| Queue | Responsibility |
| --- | --- |
| [`recovery-evaluation`](backend/src/queues/processors/recovery-evaluation.processor.ts) | Diagnoses the failure, evaluates policy and schedules eligible retries. |
| [`scheduled-retry`](backend/src/queues/processors/scheduled-retry.processor.ts) | Rechecks the payment and policy, then hands approved sandbox jobs to the [executor](backend/src/modules/executor/services/executor.service.ts). |
| [`cooldown-timer`](backend/src/queues/processors/cooldown-timer.processor.ts) | Sends an eligible case back for evaluation when its cooldown ends. |
| [`batch-processor`](backend/src/queues/processors/batch-processor.processor.ts) | Queues one evaluation per distinct case in a batch. |

The [policy evaluator](backend/src/modules/policy-guard/services/policy-evaluator.service.ts) checks retry limits, cooldowns, customer opt-outs, mandate status and high-value authorization. The [audit verifier](backend/src/modules/audit/services/audit-verifier.service.ts) recalculates each record’s hash and checks its link to the previous entry.

<details>
<summary><strong>API reference and troubleshooting</strong></summary>

All routes use the `/api/v1` prefix. Sign in with `POST /auth/login` and pass the access token as a bearer token. Health is public. Webhooks use an HMAC-SHA256 signature in `x-webhook-signature`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Check database and Redis connectivity |
| GET | `/queues/health` | Inspect worker readiness, paused queues and job counts |
| POST | `/payments` | Create a sandbox payment |
| POST | `/webhooks/:provider` | Deliver a signed payment event |
| GET | `/recovery/cases/:id` | Inspect the recovery timeline and attempts |
| POST | `/ai-decisions/analyze` | Request a diagnosis |
| POST | `/policy-guard/evaluate` | Evaluate a proposed recovery action |
| POST | `/executor/execute` | Request manual execution with authorization and an idempotency key |
| GET | `/analytics/overview` | Read recovery rates and amounts |
| GET | `/audit-trail/verify` | Verify the organization’s audit chain |

**Redis is connected but a job is waiting.** Check the delayed count and worker readiness in `/queues/health`. A scheduled job stays delayed until its retry window. Instances sharing jobs must use the same Redis database and `QUEUE_PREFIX` (default `bull`).

**A webhook returned HTTP 503.** Restore the unavailable service, then redeliver the signed event with its original provider and event ID. RevivePay can resume an unprocessed delivery.

</details>

---

[MIT License](LICENSE) · This project demonstrates recovery workflows with simulated payments. The included policy rules do not establish regulatory compliance.
