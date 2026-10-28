# QR Stock App

[![CI](https://github.com/FriesX/QR-Stock-App/actions/workflows/ci.yml/badge.svg)](https://github.com/FriesX/QR-Stock-App/actions/workflows/ci.yml)
[![Deploy](https://github.com/FriesX/QR-Stock-App/actions/workflows/deploy.yml/badge.svg)](https://github.com/FriesX/QR-Stock-App/actions/workflows/deploy.yml)
[![Node.js](https://img.shields.io/badge/Node.js-v18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-v14%2B-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

An enterprise-grade, web-based IT asset tracking and physical stock opname system. Designed with a clean, high-contrast Slate & Emerald interface, QR Stock App enables organizations to track hardware lifecycles across workstations and office floors, print QR asset tags, manage maintenance tickets, and conduct fast physical audits using camera or hardware barcode scanners with instant Excel exports.

---

## ✨ Key Features & Modern UI/UX

- 🎯 **Modern Slate & Emerald Design System**: Built with WCAG 4.5:1 compliant contrast, crisp borders (`border-slate-200/90`), neutral backgrounds (`#F8FAFC`), and brand Emerald accents (`#059669`). Free of emojis—all structural UI icons are sharp, scalable vector SVGs.
- 📊 **Operations Hub Dashboard**: Real-time KPI metric cards (Total Assets, Workstations, Incomplete Desks, Open Tickets), segmented interactive status distribution bar, asset type progress bars, and recent audit activity logs.
- 📱 **Adaptive Navigation Layout**:
  - **Desktop**: Collapsible sidebar (expandable to 256px or collapsible to a 72px icon-rail with state saved in `localStorage`) paired with a top utility bar featuring quick scan access and breadcrumb trails.
  - **Mobile**: Thumb-friendly fixed bottom navigation bar with a prominent central scan action button, plus a slide-over drawer for secondary tools.
- 🗂️ **Hybrid Adaptive Master Data**:
  - **Desktop**: Data table with sticky headers, search debouncing, active filter chips, monospace asset codes, and inline row actions.
  - **Mobile**: Automatically transforms into a touch-friendly card list view.
- ⌖ **High-Tech Audit Scanner Cockpit**:
  - Camera mode with a target reticle overlay and animated laser line.
  - Auto-focused keyboard wedge barcode scanner mode for industrial physical scanners.
  - Real-time Heads-Up Display (HUD) feedback cards with instant status classification (`MATCHED`, `UNKNOWN`, `MISMATCH_LOC`, `DUPLICATE`, `MISSING`).
  - Live attached workstation device bundle verification (checks connected monitors, keyboards, mice, and headsets).
- 🏷️ **Precision QR Label Printing**: Generates printable label sheets formatted for physical asset tags (asset code, type, workstation, serial number).
- 🛠️ **Repair Tickets & Asset Lifecycle**: Issue notes, repair logs, image attachments (PNG/JPG, max 10 MB), resolution notes, status updates, and hardware replacement tracking.
- 🌐 **Trilingual Internationalization**: Instant language switching between **English (default)**, **Bahasa Indonesia**, and **中文 (Chinese)**.
- 🛡️ **Role-Based Access Control (RBAC)**: Enforced roles for `ADMIN` (full control), `TECHNICIAN` (audit, edit, ticket resolution), and `USER` (read-only guest).

---

## 🏗️ Tech Stack & Architecture

| Layer              | Technologies                                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------------------------------- |
| **Frontend**       | React 18, Vite 5, Tailwind CSS 3.4, React Router 6, Axios, `qrcode.react`, `html5-qrcode`                      |
| **Backend API**    | Node.js (ES Modules), Express.js 4, PostgreSQL `pg` driver, JSON Web Tokens (JWT), `bcryptjs`, ExcelJS, Multer |
| **Database**       | PostgreSQL 14+ with relational schema, foreign key cascades, and soft-delete support                           |
| **Testing**        | Vitest + React Testing Library (frontend), Jest + Supertest (backend API), Playwright (E2E browser tests)      |
| **DevOps & CI/CD** | GitHub Actions (CI & automated SSH/PM2 deployment), Docker & Docker Compose                                    |

---

## 📋 Asset ID Format

Assets follow a standardized alphanumeric tag encoded directly into the QR code:

- `COM-DL-0528` — Desktop CPU / Workstation Tower
- `COM-MD-0115` — Display Monitor
- `COM-KEY-0001` — Keyboard
- `COM-MO-0001` — Mouse
- `COM-HD-0001` — Headset / Audio Peripheral

---

## 🚀 Quick Start & Installation

### Prerequisites

- **Node.js** v18+ and **npm** v9+
- **PostgreSQL** v14+ running locally or accessible via network

### 1. Clone the Repository

```bash
git clone https://github.com/FriesX/QR-Stock-App.git
cd QR-Stock-App
```

### 2. Install Dependencies

```bash
npm run install:all
```

_(This installs root dev dependencies, backend server dependencies, and client frontend dependencies)._

### 3. Configure Environment Variables

Copy the template configuration files:

```bash
cp .env.example .env
cp server/.env.example server/.env
```

Edit `.env` (or `server/.env`) to configure your PostgreSQL credentials and JWT secret:

```env
PORT=4000
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/qr_stock
JWT_SECRET=your-random-secret-key-at-least-32-chars
TEST_DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/qr_stock_test
```

### 4. Initialize Database & Seed Demo Data

Ensure your PostgreSQL server is running, create the database, and execute the migration scripts:

```bash
# Create database (via psql or createdb CLI)
createdb qr_stock

# Run schema migration and seed initial demo data
npm run db:init
npm run db:seed
```

> **Note**: `db:seed` populates 3 floors/locations, 9 workstations, individual hardware components, and 3 demo user accounts. To wipe and re-seed, run `npm run db:seed -- --force`.

### 5. Start the Development Server

```bash
npm run dev
```

- **Frontend Web App**: [http://localhost:5173/](http://localhost:5173/)
- **Backend API**: [http://localhost:4000/api](http://localhost:4000/api)

---

## 👤 Development Seed Accounts (Local/Testing)

The default accounts below are created during `npm run db:seed` for local development and testing purposes only:

| Role              | Username     | Password   | Permissions                                                                 |
| ----------------- | ------------ | ---------- | --------------------------------------------------------------------------- |
| **Administrator** | `admin`      | `admin123` | Full access (manage users, locations, workstations, assets, audit, tickets) |
| **IT Technician** | `technician` | `tech123`  | Operational access (perform QR audits, update statuses, resolve tickets)    |
| **Staff User**    | `user`       | `user123`  | Read-only view of assets and inventory status                               |

> 🔒 **Security Notice**: Starting in **v1.0.1**, one-click demo login buttons have been permanently removed from the login screen. All credentials must be typed manually, and default passwords must be rotated in production environments.

---

## ⚙️ Environment Variables Reference

| Variable            | Required | Default | Description                                                                                    |
| ------------------- | -------- | ------- | ---------------------------------------------------------------------------------------------- |
| `PORT`              | No       | `4000`  | Port on which the Express server listens.                                                      |
| `DATABASE_URL`      | **Yes**  | —       | PostgreSQL connection string (`postgresql://user:pass@host:5432/dbname`).                      |
| `JWT_SECRET`        | **Yes**  | —       | Cryptographic secret used to sign and verify JSON Web Tokens.                                  |
| `TEST_DATABASE_URL` | No       | —       | Isolated database URL for automated API tests. Database is wiped and repopulated during tests. |

> 🔒 **Security Notice**: Never commit `.env` or files containing real database passwords to version control. Use `.env.example` as a template.

---

## 🧪 Testing & Code Quality

The repository includes a comprehensive 3-tier testing suite:

```bash
# Run unit & integration tests (Jest backend + Vitest frontend)
npm run test

# Run frontend tests with Vitest
npm test --prefix client

# Run backend tests with Jest
npm test --prefix server

# Run End-to-End browser tests with Playwright
npm run test:e2e

# Run code style & lint check (ESLint)
npm run lint

# Format codebase (Prettier)
npm run format
```

---

## 🐳 Docker Deployment

You can build and deploy the application stack using Docker Compose:

```bash
# Set your production JWT secret
export JWT_SECRET="your-production-jwt-secret-here"

# Build and start PostgreSQL + QR Stock App container
docker compose up -d --build
```

The application will be accessible at `http://localhost:4000/`.

---

## 📁 Repository Structure

```
QR-Stock-App/
├── .github/workflows/       # GitHub Actions CI & Deployment pipelines
├── client/                  # React 18 + Vite frontend
│   ├── src/
│   │   ├── components/      # Badges, Icons (SVG), Layout, Toast, UI Modals
│   │   ├── i18n/            # English, Indonesian, and Chinese localization files
│   │   ├── pages/           # Dashboard, MasterData, AssetDetail, Labels, Scan, Tickets, Users, Login
│   │   ├── api.js           # Axios interceptors & error handlers
│   │   ├── AuthContext.jsx  # Authentication state & RBAC permission gates
│   │   └── index.css        # Tailwind CSS directives & master design tokens
│   ├── tailwind.config.js   # Brand colors, typography, animations, shadow depths
│   └── vite.config.js       # Vite build & proxy settings
├── server/                  # Node.js + Express backend API
│   ├── src/
│   │   ├── db/              # schema.sql, init.js, seed.js
│   │   ├── routes/          # API endpoints (assets, audits, dashboard, master, tickets, users)
│   │   ├── auditLogic.js    # Scan classification algorithm
│   │   └── auth.js          # JWT middleware & role authorization
│   └── uploads/             # Ticket photo attachments directory
├── e2e/                     # Playwright End-to-End browser test suite
├── docker-compose.yml       # Production container orchestration
├── Dockerfile               # Multi-stage container build
├── ecosystem.config.js      # PM2 process manager configuration
├── eslint.config.js         # ESLint configuration
├── .env.example             # Safe template for environment variables
└── README.md                # Project documentation
```

---

## 🔒 Security Best Practices

1. **Parameterization**: All PostgreSQL queries use parameterized SQL (`$1, $2, ...`) via `pg` to prevent SQL Injection.
2. **Authentication**: Passwords are hashed using `bcryptjs` with salt rounds. Session tokens are signed via JWT with expiration.
3. **Upload Security**: File uploads for repair tickets are restricted to `image/png`, `image/jpeg`, and `image/jpg` with a strict 10 MB payload limit.
4. **Credential Isolation**: Production credentials and secrets are managed via environment variables and GitHub Secrets (`DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`).
5. **Explicit Authentication**: Quick-login demo buttons have been removed from the client interface to eliminate one-click unauthenticated access.

---

## 📝 Changelog

### v1.0.2 (Patch Update)

- **Label Printing**: Fixed blank print preview bug where `#print-area` was wrapped in an outer `.no-print` container.
- **Print Layout & Media Queries**: Refactored print CSS to support multi-page sticker layouts (`@page`, `print-color-adjust: exact`, `break-inside: avoid`), ensuring labels print with high contrast and natural page breaks across sticker sheets.
- **Maintenance**: Bumped workspace, client, and server package versions to `1.0.2` with expanded unit test coverage for printable labels.

### v1.0.1 (Patch Update)

- **Security & Auth**: Removed one-click demo account buttons (`admin`, `technician`, `user`) from the login interface to prevent unauthorized direct access.
- **Documentation**: Updated `README.md` to classify seed credentials strictly for local development and testing, requiring explicit manual authentication.
- **Maintenance**: Bumped workspace, client, and server package versions to `1.0.1`.

### v1.0.0

- Initial release of QR Stock App with Slate & Emerald design system, real-time audit cockpit, QR label generation, and RBAC support.

---

## 📄 License

This project is proprietary and maintained for internal IT asset management.
