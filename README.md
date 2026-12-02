<div align="center">

# 🎫 HelpDesk
### **Full-Stack Ticket Raising & Issue Tracking Platform**

*Separate User & Admin portals powered by a zero-dependency Node.js REST API, built-in `node:sqlite`, salted `scrypt` password hashing, and HMAC-SHA256 JWT authentication.*

<p>
  <img src="https://img.shields.io/badge/Node.js-22.5%2B_Zero--Dependency-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Database-node%3Asqlite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
  <img src="https://img.shields.io/badge/Security-scrypt_%2B_JWT_Auth-0F172A?style=for-the-badge&logo=jsonwebtokens&logoColor=38BDF8" alt="Security" />
  <img src="https://img.shields.io/badge/UI-Tailwind_CSS_%2B_Chart.js-38B2AC?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Frontend" />
</p>

[✨ Portal Features](#-portal-capabilities) • [🏗️ Architecture](#%EF%B8%8F-system-architecture) • [🚀 Quick Start](#-quick-start) • [🔑 Demo Credentials](#-demo-accounts) • [🔌 API Reference](#-rest-api-reference)

</div>

---

### ✨ Portal Capabilities

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>👤 User Portal</h3>
      <ul>
        <li><b>Ticket Creation:</b> Submit issues with custom categories, priority levels, and descriptions.</li>
        <li><b>Real File Attachments:</b> Upload screenshots or logs encoded in base64 and stored server-side.</li>
        <li><b>Smart Tracking:</b> Live search, status filtering, date/priority sorting, and pagination.</li>
        <li><b>Interactive Threads:</b> Real-time comment threads and status lifecycle progress indicators.</li>
        <li><b>Alerts & Profile:</b> Unread notification badges, inline profile editing, and password updates.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🛡️ Admin Portal</h3>
      <ul>
        <li><b>Visual Analytics:</b> Interactive <b>Chart.js</b> doughnut, bar, and 6-month trend reports.</li>
        <li><b>Triage & Assignment:</b> Assign tickets to team members and update statuses or priorities inline.</li>
        <li><b>System Broadcasts:</b> Publish announcements that notify every registered user automatically.</li>
        <li><b>Dynamic Configuration:</b> Add or remove ticket categories and priority levels on the fly.</li>
        <li><b>Strict RBAC:</b> Server-enforced <code>401</code>/<code>403</code> authorization across all admin endpoints.</li>
      </ul>
    </td>
  </tr>
</table>

---

### 🏗️ System Architecture

> **Why Zero-Dependency?**  
> The backend runs purely on Node.js native modules—`http`, `node:sqlite`, and `crypto`—meaning **zero `npm install` bloat**, instant startup, and full control over cryptography and SQL queries.

<pre>
helpdesk/
├── backend/                     # Zero-dependency Node.js 22.5+ REST API
│   ├── server.js                # HTTP router, CORS, JWT verification & RBAC middleware
│   ├── src/db.js                # node:sqlite schema initialization & demo data seeder
│   ├── data/helpdesk.db         # Auto-created relational SQLite database
│   └── uploads/                 # Server-persisted ticket file attachments
│
└── frontend/                    # Responsive multi-page web client (Dark / Light mode)
    ├── index.html               # Role-based portal launcher (User / Admin)
    ├── assets/js/api.js         # Centralized fetch wrapper with Bearer token injection
    ├── assets/js/ui.js          # Shared sidebar, toasts, modals, badges & pagination
    ├── user/                    # Dashboard, raise-ticket, my-tickets, details, notifications
    └── admin/                   # Analytics, ticket table, Chart.js reports, broadcasts, settings
</pre>

---

### 🚀 Quick Start

**Prerequisite:** **Node.js 22.5+** (required for built-in `node:sqlite`). Verify with `node -v`.

#### 1️⃣ Launch the Backend API (`http://localhost:4000`)
<pre>
cd backend
node server.js
</pre>
*Automatically creates `backend/data/helpdesk.db` and seeds demo users plus ~10 sample tickets. To wipe and reseed, delete `helpdesk.db` or run `npm run reset-db`.*

#### 2️⃣ Launch the Frontend (`http://localhost:8080`)
<pre>
cd frontend
python3 -m http.server 8080
</pre>
Open **`http://localhost:8080`** in your browser and sign in with either demo account below.

---

### 🔑 Demo Accounts

| Portal | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **👤 User Portal** | `user@demo.com` | `user123` | Raise tickets, attach files, comment on own tickets, manage profile |
| **🛡️ Admin Portal** | `admin@demo.com` | `admin123` | View all tickets, assign/resolve issues, view Chart.js reports, broadcast alerts |

---

### 🔌 REST API Reference

All routes are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`.

<details>
<summary><b>Click to expand all 21 API endpoints</b></summary>
<br/>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/signup` | Public | Register a new user account (`scrypt` password hashing) |
| `POST` | `/auth/login` | Public | Authenticate user and issue signed 7-day JWT |
| `POST` | `/auth/admin/login` | Public | Authenticate admin and issue signed 7-day JWT |
| `POST` | `/auth/forgot-password` | Public | Trigger password reset flow |
| `GET` | `/auth/me` | User / Admin | Retrieve current authenticated user profile |
| `PUT` | `/users/me` | User | Update display name and profile details |
| `PUT` | `/users/me/password` | User | Change account password |
| `GET` | `/tickets` | User / Admin | List tickets (own tickets for users; all tickets for admins) |
| `POST` | `/tickets` | User | Create a new support ticket |
| `GET` | `/tickets/:id` | User / Admin | Fetch full ticket details and comment thread |
| `PUT` | `/tickets/:id` | Admin | Update ticket status, priority, or assigned team member |
| `DELETE` | `/tickets/:id` | Admin | Delete a ticket |
| `POST` | `/tickets/:id/comments` | User / Admin | Post a comment on a ticket |
| `GET` | `/notifications` | User / Admin | Fetch unread and historical notifications |
| `PUT` | `/notifications/:id/read` | User / Admin | Mark a single notification as read |
| `PUT` | `/notifications/read-all` | User / Admin | Mark all notifications as read |
| `GET / POST / DELETE` | `/categories` | Public / Admin | List or manage ticket categories |
| `GET / POST / DELETE` | `/priorities` | Public / Admin | List or manage ticket priorities |
| `GET` | `/team` | Public | Fetch assignable support team members |
| `GET / POST` | `/announcements` | User / Admin | View or broadcast system-wide announcements |
| `POST` | `/upload` | User / Admin | Upload base64 attachment; returns `{ filename, url }` |

</details>

---

<div align="center">

### 👩‍💻 Built by **Bhoomika Modagi**
*Final-Year Computer Science & Engineering Student (2027) • Akshaya Institute of Technology*

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/bhoomika-modagi)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/bhoomika-modagi)
[![Email](https://img.shields.io/badge/Email-EA4335?style=flat-square&logo=gmail&logoColor=white)](mailto:bhoomikamodagi26@gmail.com)

</div>
