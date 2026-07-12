'use strict';

class Router {
  constructor() {
    this.routes = []; // { method, regex, keys, handler }
  }

  _add(method, path, handler) {
    const keys = [];
    const pattern = path
      .replace(/\/+$/, '') // strip trailing slash
      .split('/')
      .map((seg) => {
        if (seg.startsWith(':')) {
          keys.push(seg.slice(1));
          return '([^/]+)';
        }
        return seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      })
      .join('/');
    const regex = new RegExp(`^${pattern || '/'}$`);
    this.routes.push({ method, regex, keys, handler });
  }

  get(path, handler) { this._add('GET', path, handler); }
  post(path, handler) { this._add('POST', path, handler); }
  put(path, handler) { this._add('PUT', path, handler); }
  delete(path, handler) { this._add('DELETE', path, handler); }

  match(method, pathname) {
    const clean = pathname.replace(/\/+$/, '') || '/';
    for (const r of this.routes) {
      if (r.method !== method) continue;
      const m = clean.match(r.regex);
      if (m) {
        const params = {};
        r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        return { handler: r.handler, params };
      }
    }
    return null;
  }
}

module.exports = { Router };
