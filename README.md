# QR Stock App

[![CI](https://github.com/FriesX/QR-Stock-App/actions/workflows/ci.yml/badge.svg)](https://github.com/FriesX/QR-Stock-App/actions/workflows/ci.yml)
[![Deploy](https://github.com/FriesX/QR-Stock-App/actions/workflows/deploy.yml/badge.svg)](https://github.com/FriesX/QR-Stock-App/actions/workflows/deploy.yml)

## Description

QR Stock App is an internal, web-based IT asset management system. It tracks the lifecycle of physical
assets per **workstation** and **location (floor)**, prints QR labels, handles repair tickets, and runs
stock-opname audits by scanning QR codes (keyboard-wedge scanner or camera), with Excel export.

Highlights: RBAC (Administrator / IT Support Technician / User), soft-delete with code suffixes,
audit results `MATCHED / UNKNOWN / MISMATCH_LOC / DUPLICATE / MISSING`, glassmorphism UI, skeleton loading,
and a UI available in **English (default), Bahasa Indonesia and 中文**.

Asset ID format: `COM-DL-0528` (CPU), `COM-MD-0115` (Monitor), `COM-KEY-0001` (Keyboard),
`COM-MO-0001` (Mouse), `COM-HD-0001` (Headset). The QR code contains the Asset ID.

## Tech Stack

PERN: **PostgreSQL**, Express.js, React (Vite), Node.js — TailwindCSS, React Router, Axios, `qrcode.react`,
`html5-qrcode`, JWT, `pg`, ExcelJS. Tests: Jest + Supertest (backend), Vitest + React Testing Library
(frontend, Jest-compatible API), Playwright (E2E). CI/CD: GitHub Actions.

## Prerequisites

- Node.js v18+
- PostgreSQL v14+

## Installation & Setup

```bash
git clone https://github.com/FriesX/QR-Stock-App.git
cd QR-Stock-App
npm run install:all          # root + server + client
createdb qr_stock            # or create the database with any PostgreSQL tool
cp server/.env.example server/.env   # then edit values
npm run db:init              # create tables
npm run db:seed              # demo data (3 floors x 3 workstations, 3 accounts)
```

Demo accounts: `admin / admin123`, `technician / tech123`, `user / user123`.

> `db:seed` refuses to run on a non-empty database. `npm run db:seed -- --force` **wipes all data** first.

## Environment Variables (`server/.env`)

| Variable            | Description                                                         |
| ------------------- | ------------------------------------------------------------------- |
| `PORT`              | API port (default `4000`)                                           |
| `DATABASE_URL`      | PostgreSQL connection string                                        |
| `JWT_SECRET`        | Secret used to sign JWTs (**required in production**)               |
| `TEST_DATABASE_URL` | Separate database for API tests (wiped on each run; skipped if unset) |

## Run Application & Testing

```bash
npm run dev          # API on :4000 + Vite on :5173 (proxying /api)
npm run build        # build the React app
npm start            # production: Express serves API + built client on :4000
npm run test         # backend (Jest) + frontend (Vitest)
npm run test:e2e     # Playwright (needs a seeded database and `npx playwright install`)
npm run lint         # ESLint
```

Production: `pm2 start ecosystem.config.js` or `docker compose up --build` (set `JWT_SECRET`).

## Project Structure

```
QR-Stock-App/
├── client/                 # React + Vite + Tailwind
│   └── src/
│       ├── components/     # Layout, Toast, Badges, ui (Modal, Skeleton)
│       ├── pages/          # Dashboard, MasterData, AssetDetail, Labels, Scan, AuditSession, Tickets, Users
│       ├── i18n/           # en / id / zh dictionaries
│       └── test/
├── server/                 # Express API
│   ├── src/
│   │   ├── db/             # schema.sql, init.js, seed.js
│   │   ├── routes/         # users, master, assets, tickets, audits, dashboard
│   │   └── auditLogic.js   # pure scan classification
│   ├── uploads/            # ticket attachments (PNG/JPG/JPEG, max 10 MB)
│   └── tests/
├── e2e/                    # Playwright specs
├── .github/workflows/      # ci.yml, deploy.yml
├── Dockerfile, docker-compose.yml, ecosystem.config.js
└── README.md
```

## Git Workflow

Branches `main` (production), `develop`, `feature/*`, `hotfix/*`. Commit prefixes: `feat:`, `fix:`, `ui:`,
`docs:`, `test:`. Merges into `main` go through reviewed Pull Requests.
