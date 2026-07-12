/* =========================================================
   HelpDesk — API Client
   Talks to the backend (server.js) over fetch. Only the JWT
   and a small session snapshot are kept in localStorage —
   all real data lives on the server now.

   If the frontend is served from a different origin/port than
   the backend, set window.HD_API_BASE before this script loads:
     <script>window.HD_API_BASE = 'http://localhost:4000/api'</script>
   Default assumes the backend runs on http://localhost:4000.

   Contract notes:
   - login / adminLogin / signup all resolve to { token, role, user }
     (role is 'user' or 'admin'; `user` holds the account object
     either way — callers don't need to branch on role).
   - me() normalizes the same way: always { role, user }.
   - setSession(token, role, user) is public — pages call it
     themselves after login/signup so the toast/redirect timing
     stays in their control.
   ========================================================= */

const API = (() => {
  const BASE = window.HD_API_BASE || 'http://localhost:4000/api';
  const ORIGIN = BASE.replace(/\/api\/?$/, '');
  const KEYS = { token: 'hd_token', session: 'hd_session' };

  function getToken() { return localStorage.getItem(KEYS.token); }
  function getSession() {
    try { return JSON.parse(localStorage.getItem(KEYS.session)); } catch { return null; }
  }
  function setSession(token, role, user) {
    localStorage.setItem(KEYS.token, token);
    // Spread `user` first: the admin account object has its own `role` field
    // (job title, e.g. "Super Admin") which must not clobber the auth role.
    localStorage.setItem(KEYS.session, JSON.stringify({ ...user, role }));
  }
  function clearSession() {
    localStorage.removeItem(KEYS.token);
    localStorage.removeItem(KEYS.session);
  }
  /** Synchronous check so pages can guard before any network round-trip resolves. */
  function hasSession(role) {
    const s = getSession();
    return !!getToken() && !!s && s.role === role;
  }

  async function request(path, { method = 'GET', body, auth = true } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth) {
      const token = getToken();
      if (token) headers['Authorization'] = `Bearer ${token}`;
    }
    let res;
    try {
      res = await fetch(BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    } catch (e) {
      throw new Error('Could not reach the server. Is the backend running on ' + BASE + '?');
    }
    let data = null;
    try { data = await res.json(); } catch { /* empty body */ }
    if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status})`);
    return data;
  }

  return {
    getSession, hasSession, clearSession, setSession,
    logout() { clearSession(); },
    resolveUrl(path) { return path ? (path.startsWith('http') ? path : ORIGIN + path) : ''; },

    /* ---------------- Auth — all resolve to {token, role, user} ---------------- */
    async signup({ name, email, password }) {
      const d = await request('/auth/signup', { method: 'POST', auth: false, body: { name, email, password } });
      return { token: d.token, role: 'user', user: d.user };
    },
    async login(email, password) {
      const d = await request('/auth/login', { method: 'POST', auth: false, body: { email, password } });
      return { token: d.token, role: 'user', user: d.user };
    },
    async adminLogin(email, password) {
      const d = await request('/auth/admin/login', { method: 'POST', auth: false, body: { email, password } });
      return { token: d.token, role: 'admin', user: d.admin };
    },
    async forgotPassword(email) {
      return request('/auth/forgot-password', { method: 'POST', auth: false, body: { email } });
    },
    async me() {
      const d = await request('/auth/me');
      return { role: d.role, user: d.user };
    },

    /* ---------------- Users ---------------- */
    async updateProfile(patch) { return request('/users/me', { method: 'PUT', body: patch }); },
    async changePassword({ currentPassword, newPassword }) {
      return request('/users/me/password', { method: 'PUT', body: { currentPassword, newPassword } });
    },

    /* ---------------- Tickets ---------------- */
    async getTickets() { return request('/tickets'); },
    async getTicket(id) { return request(`/tickets/${id}`); },
    async createTicket(payload) { return request('/tickets', { method: 'POST', body: payload }); },
    async updateTicket(id, patch) { return request(`/tickets/${id}`, { method: 'PUT', body: patch }); },
    async deleteTicket(id) { return request(`/tickets/${id}`, { method: 'DELETE' }); },
    async addComment(id, text) { return request(`/tickets/${id}/comments`, { method: 'POST', body: { text } }); },

    /* ---------------- Notifications ---------------- */
    async getNotifications() { return request('/notifications'); },
    async markNotificationRead(id) { return request(`/notifications/${id}/read`, { method: 'PUT' }); },
    async markAllRead() { return request('/notifications/read-all', { method: 'PUT' }); },
    async markAllNotificationsRead() { return request('/notifications/read-all', { method: 'PUT' }); },

    /* ---------------- Meta ---------------- */
    async getCategories() { return request('/categories', { auth: false }); },
    async addCategory(name) { return request('/categories', { method: 'POST', body: { name } }); },
    async deleteCategory(name) { return request(`/categories/${encodeURIComponent(name)}`, { method: 'DELETE' }); },
    async getPriorities() { return request('/priorities', { auth: false }); },
    async addPriority(name) { return request('/priorities', { method: 'POST', body: { name } }); },
    async deletePriority(name) { return request(`/priorities/${encodeURIComponent(name)}`, { method: 'DELETE' }); },
    async getTeamMembers() { return request('/team', { auth: false }); },

    /* ---------------- Announcements ---------------- */
    async getAnnouncements() { return request('/announcements'); },
    async sendAnnouncement(title, message) { return request('/announcements', { method: 'POST', body: { title, message } }); },

    /* ---------------- Upload ---------------- */
    async uploadFile(filename, dataBase64) { return request('/upload', { method: 'POST', body: { filename, dataBase64 } }); }
  };
})();
