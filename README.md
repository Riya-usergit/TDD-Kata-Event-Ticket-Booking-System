<<<<<<< HEAD
# EventHub — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **FastAPI**, **SQLAlchemy (SQLite)**, **React**, and **Tailwind CSS**, developed using strict **Test-Driven Development (TDD)** Red-Green-Refactor cycles.

---

## Key Features

### Authentication & Role-Based Access Control
- **User Registration & Login**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`.
- **JWT Bearer Security**: Stateless HS256 JWT tokens with bcrypt password hashing.
- **Role Isolation**: Public registration always creates standard `"user"` accounts (role escalation payloads are ignored). Admin-only operations are enforced via `require_admin` (`403 Forbidden` for standard users).

### Event Management & Search (Protected)
- **Upcoming Events Listing** (`GET /api/events`): Returns chronological upcoming events (`date_time > now`) with optional `?include_past=true` for admin views.
- **Multi-Criteria Search** (`GET /api/events/search`): Filter by `name`, `venue`, `category`, `start_date`/`end_date`, `min_price`/`max_price`, or keyword `q`.
- **Admin Event CRUD**:
  - `POST /api/events` — Create event with **unique `event_code`** validation (`409 Conflict` on duplicates, case-insensitive). If `event_code` is omitted, the backend auto-generates a unique code (e.g., `EVT-CON-4A2F`).
  - `GET /api/events/generate-code` — Generate a guaranteed-unique event code suggestion by category (Admin only).
  - `PUT /api/events/{id}` — Update event details while enforcing unique `event_code` across other events.
  - `DELETE /api/events/{id}` — Delete event and cascade associated records.
  - `POST /api/events/{id}/add-seats` — Add capacity (`{ "seats": 50 }`) to an existing event.

### Ticket Booking & Cancellation Business Rules (Protected)
- **Book Tickets** (`POST /api/events/{id}/book`):
  - Validates whole-integer `tickets >= 1` (`StrictInt`).
  - Rejects bookings for events that have already started or passed.
  - Rejects requests exceeding `seats_available` without modifying inventory.
  - Atomically decrements `seats_available` via conditional SQL `UPDATE` to prevent overselling.
  - Captures `total_price = ticket_price * tickets` at the time of booking so subsequent event price edits never alter historical bookings.
- **My Bookings** (`GET /api/bookings/me`): Lists only the authenticated user's bookings with event metadata, timestamps, total price, and status (`confirmed` / `cancelled`).
- **Cancel Booking** (`POST /api/bookings/{id}/cancel`):
  - Only the user who created the booking can cancel it (`403` for any other user, including admins).
  - Allowed only before the event starts.
  - Marks status as `cancelled`, records `cancelled_at`, and restores booked tickets back to `seats_available`.
  - Rejects duplicate cancellation attempts.

### React + Tailwind CSS Frontend SPA
- **Auth View**: Sign In / Create Account tabs with validation and quick demo credential buttons (`Demo User` and `Demo Admin`).
- **Events Dashboard**: Responsive card grid with category pills, event codes, low-seat alerts, multi-criteria filter bar, **Event Details** modal (`GET /api/events/{id}`), and booking modal with live total price calculation.
- **Disabled Book Guards**: The **Book** button automatically disables when an event is **Sold Out** (`seats_available === 0`) or has **already started**.
- **My Bookings Page**: Booking counters, status badges, **Booking Receipt & Details** modal (with unit price, total price, booked/cancelled timestamps), and one-click cancellation for eligible upcoming confirmed bookings.
- **Admin Studio**: Inventory KPI summary and full table/modal workflows to create, edit, delete, add seats, manage preset or custom categories, and auto-generate unique event codes.

---

## API Documentation

Interactive OpenAPI / Swagger documentation is served at `http://127.0.0.1:8000/docs` (and ReDoc at `http://127.0.0.1:8000/redoc`).

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Service health check |
| `POST` | `/api/auth/register` | Public | Register a standard user and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `GET` | `/api/events` | Authenticated | List upcoming events (`?include_past=true` optional) |
| `GET` | `/api/events/search` | Authenticated | Filter by `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price`, `q` |
| `GET` | `/api/events/generate-code` | Admin | Generate a unique event code (`?category=...`) |
| `GET` | `/api/events/{id}` | Authenticated | Retrieve full details for a single event |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/{id}` | Admin | Update an existing event |
| `DELETE` | `/api/events/{id}` | Admin | Delete an event |
| `POST` | `/api/events/{id}/add-seats` | Admin | Add seats (`{"seats": 50}`) |
| `POST` | `/api/events/{id}/book` | Authenticated | Book tickets (`{"tickets": 2}`) |
| `GET` | `/api/bookings/me` | Authenticated | List current user's bookings |
| `POST` | `/api/bookings/{id}/cancel` | Owner | Cancel booking before event start & restore seats |

---

## Tech Stack

- **Backend**: Python 3.13, FastAPI, SQLAlchemy 2.x, Pydantic v2, PyJWT, bcrypt, SQLite (`event_booking.db`)
- **Frontend**: React 18, Vite 6, Tailwind CSS 3, Lucide React
- **Testing**: Pytest + `pytest-cov` + FastAPI `TestClient` (backend); Vitest + React Testing Library + JSDOM (frontend)

---

## Local Setup & Run Instructions

### Prerequisites
- **Python 3.11+** (tested with Python 3.13.3)
- **Node.js 18+** & **npm** (tested with Node v22.17.0 / npm 10.9.2)

### 1. Backend Setup (FastAPI + SQLite)

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment and install dependencies:

- **Windows (PowerShell)**:
  ```powershell
  .\.venv\Scripts\Activate.ps1
  pip install -r requirements.txt
  ```
- **macOS / Linux**:
  ```bash
  source .venv/bin/activate
  pip install -r requirements.txt
  ```

*(Optional)* Copy `backend/.env.example` to `backend/.env` to customize `DATABASE_URL` or `JWT_SECRET_KEY`.

Start the API server:
```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The backend automatically initializes the SQLite database (`backend/event_booking.db`) and seeds starter accounts and 6 sample events on first startup:
- **Demo Admin**: `admin@eventhub.com` / `Admin@123`
- **Demo User**: `demo@eventhub.com` / `User@123`

API documentation is available at `http://127.0.0.1:8000/docs`.

### 2. Frontend Setup (React + Tailwind CSS)

Open a new terminal:
```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173/` (Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`).

---

## Deploying to Render

This repository includes a production multi-stage [`Dockerfile`](Dockerfile) and Render Blueprint [`render.yaml`](render.yaml) that bundle the React + Tailwind frontend and FastAPI backend into a single web service connected to Render Managed PostgreSQL (`psycopg` v3).

### Option 1: 1-Click Blueprint Deploy (`render.yaml`) — Recommended
1. Push this repository to GitHub (`https://github.com/Riya-usergit/TDD-Kata-Event-Ticket-Booking-System`).
2. Sign in to [Render](https://dashboard.render.com/), click **New + -> Blueprint**.
3. Select your repository `Riya-usergit/TDD-Kata-Event-Ticket-Booking-System`.
4. Render automatically detects [`render.yaml`](render.yaml), provisions a free PostgreSQL database (`eventhub-db`), generates a secure `JWT_SECRET_KEY`, builds the `Dockerfile`, and launches the app with `/api/health` checks.

### Option 2: Manual Web Service on Render
1. Click **New + -> Web Service** and connect your GitHub repository.
2. Choose **Language: Docker** (uses the root [`Dockerfile`](Dockerfile) automatically, listening on `$PORT`).
3. Set environment variables (optional if using SQLite, or attach a Render PostgreSQL `DATABASE_URL` and set `JWT_SECRET_KEY`).
4. Once deployed, your live SPA, REST API (`/api/*`), and Swagger docs (`/docs`) are served from the same Render HTTPS URL.

---

## Screenshots

### 1. Sign In & Registration
![Login Screen](docs/screenshots/01-login.png)

### 2. Upcoming Events Dashboard & Search Filters
![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Ticket Booking Modal
![Booking Modal](docs/screenshots/03-booking-modal.png)

### 4. My Bookings & Cancellation
![My Bookings](docs/screenshots/04-my-bookings.png)

### 5. Admin Studio (Event & Seat Management)
![Admin Studio](docs/screenshots/05-admin-studio.png)

---

## Test Report

### Backend Suite (`pytest --cov=app --cov-report=term-missing`)
- **Result**: **32 passed, 0 failed** (in 17.15s)
- **Statement Coverage**: **96%** (589 statements, 23 missed)
- **Database Isolation**: Each test runs against an isolated file-backed SQLite database (`tmp_path / "test_events.db"`), never an in-memory database.

```text
Name                              Stmts   Miss  Cover
-----------------------------------------------------
app/__init__.py                       0      0   100%
app/config.py                        16      0   100%
app/database.py                      24      5    79%
app/dependencies.py                  27      3    89%
app/main.py                          61      7    89%
app/models.py                        45      1    98%
app/routers/__init__.py               0      0   100%
app/routers/auth.py                  17      0   100%
app/routers/bookings.py              17      0   100%
app/routers/events.py                33      0   100%
app/schemas.py                      130      1    99%
app/security.py                      20      0   100%
app/seed.py                          19      0   100%
app/services/__init__.py              0      0   100%
app/services/auth_service.py         23      0   100%
app/services/booking_service.py      46      2    96%
app/services/event_service.py       111      4    96%
-----------------------------------------------------
TOTAL                               589     23    96%
```

### Frontend Suite (`npm test` via Vitest + React Testing Library)
- **Result**: **9 passed, 0 failed** (1 test file, 9.93s)
- **Production Build (`npm run build`)**: Passed cleanly (`dist/index.html`, CSS `26.56 kB`, JS `215.75 kB`).

Run all tests yourself:
```bash
# Backend
cd backend && .\.venv\Scripts\python.exe -m pytest --cov=app --cov-report=term-missing

# Frontend
cd frontend && npm test
```

---

## My AI Usage

### AI Tools Used
- **Antigravity (powered by Google Gemini)**: Used as an agentic pair-programming assistant across backend TDD cycles, frontend UI implementation, automated browser verification, and documentation.

### How AI Was Used
1. **Architecture & TDD Test Authoring**: Designed the layered FastAPI structure (`routers/`, `services/`, `models.py`, `schemas.py`) and authored Red-phase Pytest suites before implementing each feature slice (Auth, Events CRUD & Search, Bookings & Cancellations).
2. **Backend Implementation & Edge-Case Hardening**: Generated boilerplate for SQLAlchemy 2.0 ORM models, Pydantic v2 validators (including `StrictInt` for whole-ticket enforcement and UTC datetime normalization for SQLite), and atomic conditional SQL updates to prevent race-condition overselling.
3. **Frontend Scaffolding & Component Polish**: Built the React + Tailwind CSS SPA components (`AuthView`, `EventFilters`, `EventCard`, `BookingModal`, `BookingsView`, `AdminDashboard`, and admin modals) along with Vitest + React Testing Library tests.
4. **Debugging & Browser Verification**: Used the integrated browser subagent to test the live full-stack flow on `localhost:5173`. This surfaced a real React `useEffect` double-fetch issue during login (caught by Vitest), a Vite CLI argument issue on Windows, and 4 layout polish items (scroll position reset on tab/login transitions, toast placement, navbar wrapping, and Admin Studio table spacing).

### Reflection on Workflow Impact
Using an AI coding assistant within a strict TDD Red-Green-Refactor workflow accelerated boilerplate setup while keeping correctness anchored to tests written upfront. Having failing tests before implementation prevented regressions when refactoring schemas and services, and pairing unit/component tests with live browser checks caught subtle integration bugs (such as double `getMe` fetching on login and scroll offset persistence across SPA tabs) that static code review alone can easily miss. Full raw session transcripts are preserved in the [`prompts/`](prompts/) directory.
=======
# TDD-Kata-Event-Ticket-Booking-System
A full-stack Event Ticket Booking System built with FastAPI, React, and Tailwind CSS. Features include JWT authentication, role-based access, event management, ticket booking, seat availability tracking, booking cancellation, and event search, following Test-Driven Development (TDD).
>>>>>>> d645bef3358e96ff2743613263050bd32272558f
