# Tenant-aware Notification System Challenge

A small full-stack notification system for an AI-native CRM. The goal is to prove the full pipeline:

**event happens → notification is created → correct tenant/user sees it → user can mark it read**

## Stack

- Backend: **FastAPI** + file-backed JSON store
- Frontend: React + Vite
- Tests: Pytest + FastAPI TestClient

## Why this approach

The challenge asks for a complete end-to-end feature in a limited time budget. This implementation keeps the architecture simple but production-minded:

- `tenantId` is enforced in every read/count/update path.
- `userId: null` means tenant-wide notification.
- `userId: "u1"` means only that user can see/mark it.
- Notification creation is centralized in `NotificationService`, so demo triggers reuse the same logic instead of hardcoding database inserts.
- The frontend proves the pipeline using two real-world trigger buttons.
- FastAPI gives automatic OpenAPI docs at `/docs`, which helps reviewers inspect and test the API quickly.

## Important assumption

The challenge requires trusted headers:

- `X-Tenant-Id`
- `X-User-Id`

In a real product, these would come from validated JWT/session claims, not directly from browser-controlled headers.

The local demo uses a tiny file-backed JSON store so the reviewer can run it quickly without Docker or database setup. In production, I would replace it with Postgres/MySQL behind the same service/repository boundary.

Also, this challenge's notification shape has one `read` boolean on the notification row. That means tenant-wide notifications have shared read state. In production, I would redesign this with a separate `notification_recipients` table for per-user read state.

## Prerequisites

- Python 3.11+
- Node.js 20+

## Setup

From the repository root:

```bash
python -m venv .venv
```

### macOS/Linux

```bash
source .venv/bin/activate
pip install -r backend/requirements.txt
npm install
```

### Windows PowerShell

```powershell
.\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
npm install
```

## Run locally

Keep the virtual environment activated, then run:

```bash
npm run dev
```

Services:

- Backend: `http://localhost:4000`
- FastAPI docs: `http://localhost:4000/docs`
- Frontend: `http://localhost:5173`

Open the frontend and click the bell icon. You can switch between:

- `t1/u1`
- `t1/u2`
- `t2/u1`

This helps verify tenant/user isolation visually.

## Seed data

On startup, the backend seeds:

- `n1`: tenant `t1`, tenant-wide, unread
- `n2`: tenant `t1`, user `u1`, unread
- `n3`: tenant `t1`, user `u1`, read
- `n4`: tenant `t2`, tenant-wide, unread

Expected behavior:

- `t1/u1` sees `n1`, `n2`, `n3`
- `t1/u2` sees `n1`
- `t2/u1` sees `n4`
- nobody from `t1` can read or mark `n4`

## API examples

### List visible notifications

```bash
curl -H "X-Tenant-Id: t1" -H "X-User-Id: u1" \
  "http://localhost:4000/notifications"
```

### Get unread count

```bash
curl -H "X-Tenant-Id: t1" -H "X-User-Id: u1" \
  "http://localhost:4000/notifications/unread-count"
```

### Mark one notification as read

```bash
curl -X PATCH -H "X-Tenant-Id: t1" -H "X-User-Id: u1" \
  "http://localhost:4000/notifications/n2/read"
```

### Mark all visible notifications as read

```bash
curl -X PATCH -H "X-Tenant-Id: t1" -H "X-User-Id: u1" \
  "http://localhost:4000/notifications/read-all"
```

### Try tenant isolation by guessing another tenant's id

This must return `404` and must not modify tenant `t2`'s notification:

```bash
curl -i -X PATCH -H "X-Tenant-Id: t1" -H "X-User-Id: u1" \
  "http://localhost:4000/notifications/n4/read"
```

### Create a notification directly

```bash
curl -X POST "http://localhost:4000/notifications" \
  -H "Content-Type: application/json" \
  -H "X-Tenant-Id: t1" \
  -H "X-User-Id: u1" \
  -d '{
    "userId": "u1",
    "type": "report_ready",
    "title": "Report ready",
    "body": "Your new campaign report is ready"
  }'
```

## Demo triggers

These endpoints simulate real product events and reuse the same notification service.

### Trigger 1: team member invited

Creates a tenant-wide notification.

```bash
curl -X POST "http://localhost:4000/demo/member-invited" \
  -H "Content-Type: application/json" \
  -H "X-Tenant-Id: t1" \
  -H "X-User-Id: u1" \
  -d '{
    "memberName": "Ananya Mehta",
    "agencyName": "Nova Talent"
  }'
```

### Trigger 2: creator replied

Creates a user-specific notification.

```bash
curl -X POST "http://localhost:4000/demo/creator-replied" \
  -H "Content-Type: application/json" \
  -H "X-Tenant-Id: t1" \
  -H "X-User-Id: u1" \
  -d '{
    "creatorName": "Kabir Singh",
    "ownerUserId": "u1",
    "campaignName": "July Brand Outreach"
  }'
```

## Run tests

```bash
npm test
```

The tests prove:

- tenant `t1` cannot see tenant `t2` notifications
- unread counts are tenant/user scoped
- tenant `t1` cannot mark `n4` from tenant `t2` as read
- another user in the same tenant cannot read a user-specific notification
- read-all only updates visible notifications
- demo triggers create reusable notifications through the same service

## Project structure

```text
notification-system-challenge/
  backend/
    app/
      auth.py
      main.py
      models.py
      seed.py
      service.py
      store.py
    tests/
      test_tenant_isolation.py
    requirements.txt
  frontend/
    src/
      App.jsx
      NotificationBell.jsx
      api.js
      main.jsx
      styles.css
  INTEGRATION_WRITEUP.md
  README.md
```

## Suggested commit plan

Do not submit everything as one commit. A clean commit history could be:

```bash
git add README.md package.json .gitignore
git commit -m "chore: initialize notification challenge project"

git add backend
git commit -m "feat: add FastAPI tenant-aware notification API"

git add backend/tests
git commit -m "test: cover notification tenant isolation"

git add frontend
git commit -m "feat: add notification bell UI and demo triggers"

git add INTEGRATION_WRITEUP.md README.md
git commit -m "docs: add setup and integration notes"
```

## What I would do differently with more time

- Add a real relational database with migrations.
- Split read state into a `notification_recipients` table.
- Add SSE/WebSocket delivery for real-time badge updates.
- Add notification preferences and delivery channels.
- Add Docker Compose and CI checks.
