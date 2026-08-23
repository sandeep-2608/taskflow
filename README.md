# TaskFlow Backend

Node.js + Express + Prisma + PostgreSQL + Redis + BullMQ implementation of **TaskFlow**, a lightweight multi-tenant project management backend.

TaskFlow models organizations, projects, tasks, assignments, and comments with strong tenant isolation, role-based access control, and background email notifications for task assignments.

---

## Features

- **Multi-tenant organizations**
  - Users belong to one or more organizations via `org_members`.
  - Tenant boundary enforced on all project/task queries with `org_id` scoping.
  - Cross-tenant access attempts are rejected (403 or 404 without leaking resource existence).

- **Role-based access control (RBAC)**
  - Roles: `org_admin`, `member`.
  - `org_admin` can manage members and delete projects.
  - `member` can work on projects and tasks but cannot perform admin operations.

- **Projects & tasks**
  - Full CRUD for **projects** and **tasks**.
  - Soft delete for projects and tasks via `deleted_at`.
  - Task fields: title, description, status, priority, due date.
  - Filters on tasks: status, priority, assignee, due-date range.
  - Offset pagination for tasks: `{ data, total, page, limit }`.
  - Project dashboard: per-status task counts for a given project.

- **Task assignments & comments**
  - `task_assignments` join table between tasks and users.
  - Assignee must belong to the same organization as the task.
  - Endpoints to assign/unassign users to tasks.
  - `comments` table for per-task discussion, linked to both task and author.

- **Background email notifications**
  - Redis + BullMQ queue for email notifications.
  - When a task is assigned, an email job is enqueued asynchronously.
  - Dedicated worker container processes email jobs (mocked sending).
  - Retries: 3 attempts per job with exponential backoff (1s → 2s → 4s).
  - Dead-letter queue for jobs that exhaust all retries.
  - `GET /jobs/:id` returns job status: `pending`, `active`, `completed`, `failed`.

- **Testing & documentation**
  - Jest-based unit & integration tests with isolated test DB.
  - Tests cover authentication logic, task assignment validation, pagination helper, login flow, task CRUD, cross-tenant isolation, and validation errors.
  - Bonus test verifies that task assignment creates a queue job.
  - OpenAPI/Swagger documentation served via Swagger UI.
  - Postman/Bruno collection for quick API exploration.

- **Production-ready touches**
  - Clean Route → Controller → Service → Data architecture.
  - Docker Compose setup for API, worker, and Redis.
  - Environment-based configuration with `.env` and `.env.test`.
  - Rate limiting on authentication endpoints.

---

## Tech Stack

- **Language**: Node.js (ES modules, no TypeScript)
- **Framework**: Express
- **Database**: PostgreSQL (Neon-compatible) via Prisma ORM
- **Job Queue**: Redis + BullMQ
- **Auth**: JWT (access + refresh tokens), bcrypt
- **Testing**: Jest, Supertest
- **Containers**: Docker, Docker Compose

---

## Architecture Overview

### Data model

Key tables:

- `users` – individual accounts with email, password hash, and profile info.
- `organizations` – tenants; own projects and members.
- `org_members` – join table between users and organizations with role (`org_admin` or `member`).
- `projects` – belong to a single organization.
- `tasks` – belong to a single project with status/priority enums and optional due date.
- `task_assignments` – join between tasks and users (who is assigned to what).
- `comments` – per-task comments authored by users.
- `refresh_tokens` – persisted refresh tokens with revocation and expiry.

### Layers

- **Routes** (`src/routes`) – define HTTP endpoints and compose middleware.
- **Controllers** (`src/controllers`) – translate HTTP requests to service calls and shape responses.
- **Services** (`src/services`) – business logic and data access via Prisma.
- **Config** (`src/config`) – env, Prisma client, Redis connection, BullMQ helpers.
- **Queue** (`src/queue`) – BullMQ queue definitions and worker logic.
- **Middleware** (`src/middleware`) – auth, org scoping, rate limiting, error handling.
- **Tests** (`tests`) – unit and integration tests.

### Background jobs & consistency

- Task assignment endpoint:
  1. Validates that task belongs to the current organization.
  2. Validates that the assignee belongs to the same organization.
  3. Persists the `task_assignment` row in the database.
  4. **Then** enqueues an email job.

- Consistency strategy:
  - The database is the source of truth.
  - If job enqueue fails, the assignment remains valid; the enqueue error is logged and can be retried manually.

---

## Folder Structure

```bash
.
├── Dockerfile
├── docker-compose.yml
├── package.json
├── prisma
│   ├── schema.prisma
│   └── seed.js
├── src
│   ├── app.js
│   ├── server.js
│   ├── config
│   │   ├── env.js
│   │   ├── db.js
│   │   ├── redis.js
│   │   └── bullmq.js
│   ├── controllers
│   │   ├── auth.controller.js
│   │   ├── projects.controller.js
│   │   ├── tasks.controller.js
│   │   ├── jobs.controller.js
│   │   └── org.controller.js
│   ├── middleware
│   │   ├── auth.js
│   │   ├── orgScope.js
│   │   ├── rateLimit.js
│   │   └── errorHandler.js
│   ├── queue
│   │   ├── emailQueue.js
│   │   └── worker.js
│   ├── routes
│   │   ├── index.js
│   │   ├── auth.routes.js
│   │   ├── projects.routes.js
│   │   ├── tasks.routes.js
│   │   ├── jobs.routes.js
│   │   └── org.routes.js
│   └── docs
│       └── openapi.json
└── tests
    ├── setup.js
    ├── auth.test.js
    ├── pagination.test.js
    ├── tasks.integration.test.js
    ├── tenant.integration.test.js
    ├── task-assignment.unit.test.js
    └── assignment.queue.test.js
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- Docker & Docker Compose (for local containers)
- A PostgreSQL database (Neon or local) for **development** and a separate one for **tests**
- Redis for queues (Docker or local)

### Clone & install

```bash
git clone https://github.com/sandeep-2608/taskflow
cd taskflow-backend
npm install
```

---

## Configuration

### Environment variables

Create a `.env` file in the project root for development/production:

```env
# Postgres (development / production)
DATABASE_URL=postgresql://<user>:<password>@<host>/<db>?sslmode=require

# JWT
JWT_ACCESS_SECRET=supersecretaccess
JWT_REFRESH_SECRET=supersecretrefresh
JWT_ACCESS_TTL_MINUTES=15
JWT_REFRESH_TTL_DAYS=7

# Redis
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_DB=0

# BullMQ
BULLMQ_PREFIX=taskflow

# App
PORT=4000
NODE_ENV=development
```

For tests, create a separate `.env.test` pointing to a **test database** with the same schema:

```env
# .env.test (test DB)
DATABASE_URL=postgresql://<user>:<password>@<host>/<test-db>?sslmode=require

JWT_ACCESS_SECRET=test_access_secret
JWT_REFRESH_SECRET=test_refresh_secret
JWT_ACCESS_TTL_MINUTES=15
JWT_REFRESH_TTL_DAYS=7

REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=1

BULLMQ_PREFIX=taskflow-test
PORT=3001
NODE_ENV=test
```

The config loader (`src/config/env.js`) automatically uses `.env.test` when `NODE_ENV=test`.

---

## Database & Migrations

Prisma manages the PostgreSQL schema:

- Generate client:

```bash
npx prisma generate
```

- Run migrations for **development**:

```bash
npm run migrate:dev
```

- Seed development DB:

```bash
npm run seed:dev
```

- Run migrations for **test** DB:

```bash
npm run migrate:test
```

- Seed test DB:

```bash
npm run seed:test
```

Example scripts in `package.json`:

```jsonc
{
  "scripts": {
    "migrate:dev": "prisma migrate dev",
    "seed:dev": "node prisma/seed.js",
    "migrate:test": "dotenv -e .env.test -- npx prisma migrate deploy",
    "seed:test": "dotenv -e .env.test -- node prisma/seed.js",
  },
}
```

---

## Running the App

### Local (Node only)

```bash
npm run dev   # or: NODE_ENV=development node src/server.js
```

By default, the API listens on `http://localhost:4000`.

### Docker Compose (API + worker + Redis)

`docker-compose.yml` starts the API, the background worker, and Redis. The API connects to your Neon/Postgres instance using the `DATABASE_URL` from `.env`.

```bash
docker compose up --build
```

- API: `http://localhost:4000`
- Worker: separate container running `node src/queue/worker.js`
- Redis: `redis://localhost:6379`

> If you use Neon, ensure your Neon database allows network access from your Docker host and `sslmode=require` is configured.

---

## API Documentation

OpenAPI spec lives at `src/docs/openapi.json` and is served via Swagger UI:

- **Swagger UI**: `http://localhost:4000/api/v1/docs`

You can explore endpoints, send requests, and export updated docs from there.

- **Postman Collection**: `https://lunar-module-geologist-42269854-s-team.postman.co/workspace/979e83d3-dd8c-44fa-8c47-37736177b622/collection/27138398-fd3714bb-598c-4427-a0ab-607a1fb5c6e3?action=share&source=copy-link&creator=27138398`

---

## Key Endpoints

All non-auth endpoints expect:

- `Authorization: Bearer <accessToken>` header
- `x-org-id: <organizationId>` header for org-scoped resources

### Auth

- `POST /api/v1/auth/register`
  - Create a user and either:
    - a new organization (with `organizationName`) → user becomes `org_admin`, or
    - join an existing organization (with `organizationId`) → user becomes `member`.
- `POST /api/v1/auth/login`
  - Returns access + refresh tokens.
- `POST /api/v1/auth/refresh`
  - Refreshes tokens using a stored refresh token.
- `POST /api/v1/auth/logout`
  - Revokes the given refresh token.

### Organizations & members

- `GET /api/v1/org/members` – list members of the current org (org_admin only).
- `POST /api/v1/org/members` – add a member to the current org (org_admin only).
- `DELETE /api/v1/org/members/:memberId` – remove a member from the current org (org_admin only).

### Projects

- `GET /api/v1/projects` – list projects for current org.
- `POST /api/v1/projects` – create project in current org.
- `GET /api/v1/projects/:id` – get project (org scoped).
- `PUT /api/v1/projects/:id` – update project.
- `DELETE /api/v1/projects/:id` – soft-delete project (org_admin only).
- `GET /api/v1/projects/:id/dashboard` – task counts grouped by status.

### Tasks

- `GET /api/v1/tasks` – list tasks with:
  - Filters: `status`, `priority`, `assigneeId`, `dueFrom`, `dueTo`.
  - Offset pagination: `page`, `limit`.
- `POST /api/v1/tasks` – create task in a project belonging to current org.
- `GET /api/v1/tasks/:id` – get task.
- `PUT /api/v1/tasks/:id` – update task.
- `DELETE /api/v1/tasks/:id` – soft-delete task.
- `POST /api/v1/tasks/:id/assign` – assign user to task (must be member of same org), enqueues email job.
- `POST /api/v1/tasks/:id/unassign` – unassign user from task.

### Jobs

- `GET /api/v1/jobs/:id` – get job status and metadata for email notifications.

---

## RBAC

- **org_admin**
  - Can manage members: list/add/remove via `/api/v1/org/members`.
  - Can delete projects via `DELETE /api/v1/projects/:id`.
  - Otherwise same capabilities as `member`.

- **member**
  - Can create/update tasks and projects (depending on your UI/use-case).
  - Can assign/unassign tasks if your frontend allows it.
  - Cannot manage members or delete projects.

Role checks are enforced by the `requireRole('org_admin')` middleware.

---

## Testing

Tests are written with Jest + Supertest and run against a separate **test database** using `.env.test`.

Example script in `package.json`:

```jsonc
{
  "scripts": {
    "test": "dotenv -e .env.test -- cross-env NODE_ENV=test node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testTimeout=60000",
  },
}
```

### Running tests

1. Apply migrations to the test DB:

```bash
npm run migrate:test
```

2. (Optional) Seed test DB:

```bash
npm run seed:test
```

3. Run the test suite:

```bash
npm test
```

Tests include:

- **Unit tests**
  - Authentication behavior (org_admin vs member registration, login, token issuance).
  - Task assignment validation (assignee must belong to same org).
  - Pagination helper (offset pagination semantics).

- **Integration tests**
  - Login flow + project/task CRUD.
  - Cross-tenant isolation (403/404 as appropriate).
  - Validation and error scenarios (e.g., missing required fields).
  - Bonus: verifying that task assignment enqueues an email job in BullMQ.

---
