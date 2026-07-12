/* =========================================================
   HelpDesk — UI Layer
   Shared visual helpers used across every page: theme toggle,
   toasts, badges, sidebar/topbar rendering, modals, pagination.
   ========================================================= */

const UI = (() => {

  /* ---------- THEME ---------- */
  function initTheme() {
    const t = localStorage.getItem('hd_theme') || 'light';
    document.documentElement.classList.toggle('dark', t === 'dark');
  }
  function toggleTheme() {
    const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', next === 'dark');
    localStorage.setItem('hd_theme', next);
    document.querySelectorAll('[data-theme-icon]').forEach(el => {
      el.innerHTML = next === 'dark' ? ICONS.sun : ICONS.moon;
    });
  }

  /* ---------- ICONS (inline SVG, no external icon font needed) ---------- */
  const ICONS = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>'
  };

  /* ---------- TOASTS ---------- */
  function ensureToastHost() {
    let host = document.getElementById('toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'toast-host';
      host.className = 'fixed top-4 right-4 z-[100] flex flex-col gap-2 w-[min(360px,90vw)]';
      document.body.appendChild(host);
    }
    return host;
  }
  function toast(message, type = 'info') {
    const host = ensureToastHost();
    const palette = {
      success: 'border-emerald-400 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200 dark:border-emerald-700',
      error: 'border-rose-400 bg-rose-50 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200 dark:border-rose-700',
      info: 'border-sky-400 bg-sky-50 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200 dark:border-sky-700',
      warning: 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200 dark:border-amber-700'
    };
    const el = document.createElement('div');
    el.className = `toast-in pointer-events-auto rounded-xl border shadow-lg px-4 py-3 text-sm font-medium flex items-start gap-2 ${palette[type] || palette.info}`;
    el.innerHTML = `<span class="mt-0.5">${
      type === 'success' ? '✓' : type === 'error' ? '✕' : type === 'warning' ? '!' : 'i'
    }</span><span class="flex-1">${message}</span>`;
    host.appendChild(el);
    setTimeout(() => {
      el.classList.add('toast-out');
      setTimeout(() => el.remove(), 250);
    }, 3200);
  }

  /* ---------- LOADING OVERLAY ---------- */
  function showLoader(target = document.body, text = 'Loading…') {
    const l = document.createElement('div');
    l.className = 'hd-loader fixed inset-0 z-[90] flex items-center justify-center bg-white/70 dark:bg-slate-950/70 backdrop-blur-sm';
    l.innerHTML = `<div class="flex flex-col items-center gap-3">
        <div class="h-9 w-9 rounded-full border-[3px] border-teal-600 border-t-transparent animate-spin"></div>
        <span class="text-sm font-medium text-slate-600 dark:text-slate-300">${text}</span>
      </div>`;
    target.appendChild(l);
    return () => l.remove();
  }

  /* ---------- CONFIRM MODAL ---------- */
  function confirmModal({ title = 'Are you sure?', message = '', confirmText = 'Confirm', danger = false } = {}) {
    return new Promise((resolve) => {
      const wrap = document.createElement('div');
      wrap.className = 'fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm px-4 modal-in';
      wrap.innerHTML = `
        <div class="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
          <h3 class="font-display text-lg font-semibold text-slate-900 dark:text-white">${title}</h3>
          <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">${message}</p>
          <div class="mt-6 flex justify-end gap-2">
            <button data-act="cancel" class="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">Cancel</button>
            <button data-act="ok" class="px-4 py-2 rounded-lg text-sm font-semibold text-white ${danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-600 hover:bg-teal-700'}">${confirmText}</button>
          </div>
        </div>`;
      document.body.appendChild(wrap);
      wrap.addEventListener('click', (e) => {
        if (e.target === wrap || e.target.dataset.act === 'cancel') { wrap.remove(); resolve(false); }
        if (e.target.dataset.act === 'ok') { wrap.remove(); resolve(true); }
      });
    });
  }

  /* ---------- BADGES ---------- */
  function statusBadge(status) {
    const map = {
      'Open': 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
      'In Progress': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
      'Resolved': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
      'Closed': 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
    };
    const dot = {
      'Open': 'bg-sky-500', 'In Progress': 'bg-amber-500', 'Resolved': 'bg-emerald-500', 'Closed': 'bg-slate-400'
    };
    return `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${map[status] || map['Open']}"><span class="h-1.5 w-1.5 rounded-full ${dot[status] || dot['Open']}"></span>${status}</span>`;
  }
  function priorityBadge(priority) {
    const map = {
      'Low': 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
      'Medium': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
      'High': 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
    };
    return `<span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${map[priority] || map['Low']}">${priority}</span>`;
  }

  /* ---------- LIFECYCLE TRACKER (signature element) ---------- */
  function lifecycleTrack(status) {
    const steps = ['Open', 'In Progress', 'Resolved', 'Closed'];
    const idx = steps.indexOf(status);
    return `<div class="flex items-center w-full">
      ${steps.map((s, i) => `
        <div class="flex items-center ${i < steps.length - 1 ? 'flex-1' : ''}">
          <div class="h-2.5 w-2.5 rounded-full ${i <= idx ? 'bg-teal-600' : 'bg-slate-200 dark:bg-slate-700'} shrink-0" title="${s}"></div>
          ${i < steps.length - 1 ? `<div class="flex-1 h-0.5 ${i < idx ? 'bg-teal-600' : 'bg-slate-200 dark:bg-slate-700'}"></div>` : ''}
        </div>`).join('')}
    </div>`;
  }

  /* ---------- HELPERS ---------- */
  function initials(name = '') {
    return name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('');
  }
  function timeAgo(iso) {
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    const units = [[60, 's'], [60, 'm'], [24, 'h'], [7, 'd'], [4.345, 'w'], [12, 'mo'], [Infinity, 'y']];
    let val = diff, label = 's';
    for (const [size, l] of units) {
      if (val < size) { label = l; break; }
      val /= size;
    }
    val = Math.floor(val);
    if (val <= 0 && label === 's') return 'just now';
    return `${val}${label} ago`;
  }
  function fmtDate(iso) {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }
  function fmtDateTime(iso) {
    return new Date(iso).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  /* ---------- PAGINATION ---------- */
  function paginate(items, page, perPage) {
    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / perPage));
    const cur = Math.min(Math.max(1, page), pages);
    const start = (cur - 1) * perPage;
    return { pageItems: items.slice(start, start + perPage), total, pages, current: cur };
  }
  function renderPagination(container, { current, pages }, onChange) {
    if (pages <= 1) { container.innerHTML = ''; return; }
    let html = `<div class="flex items-center justify-center gap-1.5 flex-wrap">`;
    html += `<button data-p="${current - 1}" ${current === 1 ? 'disabled' : ''} class="pg-btn px-3 py-1.5 rounded-lg text-sm border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800">‹</button>`;
    for (let i = 1; i <= pages; i++) {
      html += `<button data-p="${i}" class="pg-btn h-8 w-8 rounded-lg text-sm font-medium ${i === current ? 'bg-teal-600 text-white' : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}">${i}</button>`;
    }
    html += `<button data-p="${current + 1}" ${current === pages ? 'disabled' : ''} class="pg-btn px-3 py-1.5 rounded-lg text-sm border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800">›</button>`;
    html += `</div>`;
    container.innerHTML = html;
    container.querySelectorAll('.pg-btn').forEach(b => b.addEventListener('click', () => onChange(Number(b.dataset.p))));
  }

  /* ---------- AUTH GUARDS ----------
     Synchronous checks so a page can redirect before rendering anything.
     Each page still needs to `await API.me()` to load fresh profile data. */
  function guardUser() {
    if (!API.hasSession('user')) { window.location.href = 'login.html'; return false; }
    return true;
  }
  function guardAdmin() {
    if (!API.hasSession('admin')) { window.location.href = 'login.html'; return false; }
    return true;
  }

  /* ---------- NAV CONFIG ---------- */
  const USER_NAV = [
    { href: 'dashboard.html', key: 'dashboard', label: 'Dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
    { href: 'raise-ticket.html', key: 'raise', label: 'Raise Ticket', icon: 'M12 4v16m8-8H4' },
    { href: 'my-tickets.html', key: 'tickets', label: 'My Tickets', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' },
    { href: 'notifications.html', key: 'notifications', label: 'Notifications', icon: 'M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9' },
    { href: 'profile.html', key: 'profile', label: 'Profile', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' }
  ];
  const ADMIN_NAV = [
    { href: 'dashboard.html', key: 'dashboard', label: 'Dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
    { href: 'tickets.html', key: 'tickets', label: 'Manage Tickets', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4' },
    { href: 'reports.html', key: 'reports', label: 'Reports & Analytics', icon: 'M9 19V6l7 7m0-7v13M4 19h16' },
    { href: 'notifications.html', key: 'notifications', label: 'Notifications', icon: 'M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9' },
    { href: 'settings.html', key: 'settings', label: 'Settings', icon: 'M10.3 4.3a1 1 0 011.4 0l.9.9a1 1 0 00.9.3l1.2-.2a1 1 0 011.2.8l.2 1.2a1 1 0 00.6.7l1.1.5a1 1 0 01.5 1.3l-.5 1.1a1 1 0 000 .9l.5 1.1a1 1 0 01-.5 1.3l-1.1.5a1 1 0 00-.6.7l-.2 1.2a1 1 0 01-1.2.8l-1.2-.2a1 1 0 00-.9.3l-.9.9a1 1 0 01-1.4 0l-.9-.9a1 1 0 00-.9-.3l-1.2.2a1 1 0 01-1.2-.8l-.2-1.2a1 1 0 00-.6-.7l-1.1-.5a1 1 0 01-.5-1.3l.5-1.1a1 1 0 000-.9l-.5-1.1a1 1 0 01.5-1.3l1.1-.5a1 1 0 00.6-.7l.2-1.2a1 1 0 011.2-.8l1.2.2a1 1 0 00.9-.3l.9-.9zM12 15a3 3 0 100-6 3 3 0 000 6z' }
  ];

  /* ---------- SHELL: sidebar + topbar ---------- */
  function renderShell({ role, active, name, pageTitle, unreadCount = 0 }) {
    const nav = role === 'admin' ? ADMIN_NAV : USER_NAV;
    const brand = role === 'admin' ? 'HelpDesk Admin' : 'HelpDesk';

    document.getElementById('sidebar').outerHTML = `
      <aside id="sidebar" class="hd-sidebar fixed inset-y-0 left-0 z-40 w-64 -translate-x-full lg:translate-x-0 transition-transform bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col">
        <div class="h-16 flex items-center gap-2 px-5 border-b border-slate-200 dark:border-slate-800">
          <div class="h-8 w-8 rounded-lg bg-teal-600 flex items-center justify-center text-white font-display font-bold">H</div>
          <span class="font-display font-semibold text-slate-900 dark:text-white tracking-tight">${brand}</span>
        </div>
        <nav class="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          ${nav.map(n => `
            <a href="${n.href}" class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${n.key === active ? 'bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}">
              <svg class="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${n.icon}"/></svg>
              ${n.label}
              ${n.key === 'notifications' && unreadCount > 0 ? `<span class="ml-auto bg-rose-500 text-white text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center">${unreadCount}</span>` : ''}
            </a>`).join('')}
        </nav>
        <div class="p-3 border-t border-slate-200 dark:border-slate-800">
          <button id="logout-btn" class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20">
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 16l4-4m0 0l-4-4m4 4H7m0-8H5a2 2 0 00-2 2v12a2 2 0 002 2h2"/></svg>
            Log out
          </button>
        </div>
      </aside>
      <div id="sidebar-overlay" class="fixed inset-0 bg-slate-900/50 z-30 hidden lg:hidden"></div>`;

    document.getElementById('topbar').outerHTML = `
      <header id="topbar" class="sticky top-0 z-20 h-16 flex items-center gap-3 px-4 lg:px-6 bg-white/80 dark:bg-slate-900/80 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <button id="menu-btn" class="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>
        <h1 class="font-display text-lg font-semibold text-slate-900 dark:text-white">${pageTitle}</h1>
        <div class="ml-auto flex items-center gap-2">
          <button id="theme-toggle" class="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-300">
            <span data-theme-icon class="h-5 w-5 block">${document.documentElement.classList.contains('dark') ? ICONS.sun : ICONS.moon}</span>
          </button>
          <a href="${role === 'admin' ? 'settings.html' : 'profile.html'}" class="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
            <div class="h-8 w-8 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center">${initials(name)}</div>
            <span class="hidden sm:block text-sm font-medium text-slate-700 dark:text-slate-200">${name}</span>
          </a>
        </div>
      </header>`;

    document.getElementById('menu-btn')?.addEventListener('click', () => {
      document.getElementById('sidebar').classList.remove('-translate-x-full');
      document.getElementById('sidebar-overlay').classList.remove('hidden');
    });
    document.getElementById('sidebar-overlay')?.addEventListener('click', () => {
      document.getElementById('sidebar').classList.add('-translate-x-full');
      document.getElementById('sidebar-overlay').classList.add('hidden');
    });
    document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);
    document.getElementById('logout-btn')?.addEventListener('click', async () => {
      const ok = await confirmModal({ title: 'Log out?', message: 'You will need to sign in again to access your account.', confirmText: 'Log out', danger: true });
      if (ok) { API.clearSession(); window.location.href = 'login.html'; }
    });
  }

  return {
    initTheme, toggleTheme, toast, showLoader, confirmModal,
    statusBadge, priorityBadge, lifecycleTrack,
    initials, timeAgo, fmtDate, fmtDateTime,
    paginate, renderPagination,
    guardUser, guardAdmin,
    renderShell, ICONS
  };
})();
