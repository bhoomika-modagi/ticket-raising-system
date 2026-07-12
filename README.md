
# HelpDesk — Full-Stack Ticket Raising System

A complete ticket raising / helpdesk application with a **User** portal, an **Admin** portal, and a real REST **backend**. The frontend now talks to a real API over HTTP instead of `localStorage`.

```
helpdesk/
├── backend/     Zero-dependency Node.js REST API (http + node:sqlite + crypto — no npm install needed)
└── frontend/    Static HTML/CSS/JS site (Tailwind CDN + Chart.js), talks to the backend via fetch
```

## Why "zero dependency"?

The backend is built entirely on Node's **built-in** modules — `http`, the new built-in `node:sqlite`, and `crypto` for password hashing and hand-rolled JWTs. There's no `npm install` step and nothing to go wrong with dependency versions. The only requirement is **Node.js 22.5+** (for `node:sqlite`). Check your version with `node -v`; upgrade with `nvm install 22` if needed.

## 1. Run the backend

```bash
cd backend
node server.js
```

You should see:
```
HelpDesk API listening on http://localhost:4000
```

The SQLite database is created automatically at `backend/data/helpdesk.db` and seeded with a demo user, a demo admin, and ~10 sample tickets on first run. To wipe and reseed: `npm run reset-db` (or just delete `backend/data/helpdesk.db`).

Optional environment variables (see `.env.example`):
```bash
PORT=4000 JWT_SECRET=some-long-random-string node server.js
```

## 2. Run the frontend

The frontend is static files, so any static file server works:

```bash
cd frontend
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

By default the frontend calls the API at `http://localhost:4000/api`. If you run the backend somewhere else, set this before the API script loads on every page (or just edit the default in `frontend/assets/js/api.js`):

```html
<script>window.HD_API_BASE = 'https://your-api-host/api';</script>
<script src="assets/js/api.js"></script>
```
=======
# HelpDesk — Ticket Raising System

A complete, real-world-style ticket raising / helpdesk web app with separate **User** and **Admin** portals. Pure front-end build — HTML, Tailwind CSS (CDN), vanilla JavaScript, and Chart.js — with all data persisted in the browser's `localStorage`. No build step, no server, no dependencies to install.

## Getting started

Because the app uses ES modules of nothing fancy (just plain scripts), you can open it two ways:

**Option A — just open it**
Double-click `index.html`. Everything works, including localStorage persistence.

**Option B — run a local server (recommended)**
Some browsers restrict file:// access to certain features. From this folder run:
```
python3 -m http.server 8080
```
Then visit `http://localhost:8080`.
>>>>>>> 2d9ba6be440f57e2922bf0b5bfc4a758cbb02d3d

## Demo accounts

| Portal | Email | Password |
|---|---|---|
| User  | user@demo.com  | user123  |
| Admin | admin@demo.com | admin123 |


## What changed from the localStorage version

- **`assets/js/db.js` is gone.** All data (users, tickets, comments, notifications, categories, priorities, team members, announcements) now lives in SQLite on the server.
- **New `assets/js/api.js`** replaces it — a small fetch-based client. Every page now `await`s API calls instead of reading `localStorage` synchronously.
- **Auth is real.** Passwords are hashed with `scrypt` (salted), sessions are signed JWTs (HMAC-SHA256, 7-day expiry) sent as `Authorization: Bearer <token>`. Only the token + a small display-name snapshot are kept in `localStorage` now — not the actual data.
- **Attachments are real files.** The client reads the selected file as base64 and `POST /api/upload`s it; the server stores it under `backend/uploads/` and returns a URL that's saved on the ticket.
- **Authorization is enforced server-side**, not just hidden in the UI: users can only see/comment on their own tickets; only admins can change ticket status/priority/assignment, delete tickets, manage categories/priorities, or send announcements. The API returns 401/403 regardless of what the frontend does.
- Theme (light/dark) is still a purely local UI preference — it's the one thing intentionally left in `localStorage`, since it's not shared data.

## API overview

All endpoints are prefixed with `/api`. Send `Authorization: Bearer <token>` for anything other than signup/login/forgot-password/GET categories/priorities/team.

| Method | Path | Who | Description |
|---|---|---|---|
| POST | /auth/signup | public | Create a user account |
| POST | /auth/login | public | User login |
| POST | /auth/admin/login | public | Admin login |
| POST | /auth/forgot-password | public | Stub reset-link flow |
| GET | /auth/me | user/admin | Current account |
| PUT | /users/me | user | Update profile |
| PUT | /users/me/password | user | Change password |
| GET | /tickets | user/admin | List tickets (own for users, all for admins) |
| POST | /tickets | user | Raise a ticket |
| GET | /tickets/:id | user/admin | Ticket detail + comments |
| PUT | /tickets/:id | admin | Update status/priority/assignee |
| DELETE | /tickets/:id | admin | Delete a ticket |
| POST | /tickets/:id/comments | user/admin | Add a comment |
| GET | /notifications | user/admin | List notifications for the caller |
| PUT | /notifications/:id/read | user/admin | Mark one as read |
| PUT | /notifications/read-all | user/admin | Mark all as read |
| GET/POST/DELETE | /categories | public read / admin write | Manage categories |
| GET/POST/DELETE | /priorities | public read / admin write | Manage priorities |
| GET | /team | public | Team member names (assignment dropdown) |
| GET | /announcements | user/admin | List announcements |
| POST | /announcements | admin | Broadcast an announcement (notifies every user) |
| POST | /upload | user/admin | Upload a base64-encoded file, returns `{filename, url}` |

## Taking it further

- Swap `node:sqlite` for Postgres/MySQL by replacing `backend/src/db.js` — every route file only talks to `db.prepare(...)`, so the surface area to change is small.
- Put the JWT in an httpOnly cookie instead of `localStorage` if you want CSRF-safer auth for a production deployment.
- Add rate limiting / request logging in `server.js` if you expose this publicly.
=======
You can also sign up a brand-new user account from the User Portal.

## Folder structure

```
ticket-system/
├── index.html                 Portal chooser (user / admin)
├── assets/
│   ├── css/style.css           Fonts, animations, base styles
│   └── js/
│       ├── db.js               localStorage data layer + seed data
│       └── ui.js                Shared UI: sidebar, topbar, toasts, badges, modals, pagination
├── user/
│   ├── login.html / signup.html / forgot-password.html
│   ├── dashboard.html          Welcome banner, stat cards, ticket progress
│   ├── raise-ticket.html       Title, category, priority, description, attachment (UI)
│   ├── my-tickets.html         Search, filter by status, sort by date/priority, pagination
│   ├── ticket-details.html     Full ticket view + comment thread
│   ├── profile.html            View/edit profile, change password (UI only)
│   └── notifications.html      Status, comment & assignment notifications
└── admin/
    ├── login.html
    ├── dashboard.html          Totals, status cards, charts, recent activity
    ├── tickets.html            Full ticket table: search, filter, sort, inline actions, delete
    ├── ticket-details.html     Assign, update status/priority, close, delete, reply
    ├── reports.html            Status / priority / category / monthly charts
    ├── notifications.html      Send announcements + notification history
    └── settings.html           Manage categories, priorities, light/dark theme
```

## Features

- **Authentication** — sign up, login, forgot password (UI flow), logout, session persisted in localStorage
- **User dashboard** — welcome message, ticket counters, per-ticket lifecycle progress
- **Raise ticket** — category & priority selectors, description, attachment picker (UI)
- **My tickets** — live search, status filter, sort by date or priority, pagination
- **Ticket details** — comment thread for both user and admin, real-time status pill
- **Profile** — inline edit mode, change-password modal (UI only, no real auth backend)
- **Notifications** — status updates, new comments, assignment alerts, unread badges in sidebar
- **Admin dashboard** — totals + status cards, doughnut/bar charts, recent activity feed
- **Ticket management** — search/filter/sort table, inline priority/status/assignee editing, delete with confirmation
- **Reports & analytics** — status, priority, category and 6-month trend charts (Chart.js)
- **Announcements** — broadcast a message to every user, with history
- **Settings** — add/remove categories & priorities, light/dark theme toggle
- **Common UI** — responsive sidebar + topbar, dark/light mode, toast notifications, confirmation modals, status/priority badges, pagination, loading states

## Notes on data

All data (users, tickets, notifications, categories, etc.) lives in `localStorage` under keys prefixed `hd_`. The app seeds a demo user, demo admin, and ~10 sample tickets on first load. To reset everything, clear your browser's localStorage for this page (or open DevTools → Application → Local Storage → clear).

Since this is a front-end-only demo, passwords are stored in plain text in localStorage and "change password" / "attach file" are UI flows without a real backend — exactly as scoped. Wire this up to a real API (Node/Express, Django, etc.) to take it to production.
>>>>>>> 2d9ba6be440f57e2922bf0b5bfc4a758cbb02d3d
