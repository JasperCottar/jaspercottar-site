// jaspercottar.com: static site (public/) plus a small API for piece statuses.
//
//   GET  /api/pieces   every piece with its current status (public)
//   POST /api/login    { password } -> session cookie
//   POST /api/logout
//   GET  /api/me       is this browser logged in?
//   PUT  /api/status   { slug, status }  (logged in only)
//
// The defaults live in public/pieces.json (built from index.html). The admin
// console only stores changes, in a Durable Object with SQLite storage, so no
// database has to be set up in Cloudflare by hand.
import { DurableObject } from 'cloudflare:workers';

// Admin password, stored as a PBKDF2-SHA256 hash (never the password itself).
const PASS = { salt: '52c642f1de73a39a5f4c23b7de2791a1', hash: 'a364e84bef8a7675eb3a2411bce057993f6ed157197eb44252b3bad3e0d1c59f', iterations: 100000 };
const STATUSES = ['available', 'digital', 'sold'];
const SESSION_DAYS = 30;

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));

async function passwordOk(pw) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(PASS.salt), iterations: PASS.iterations }, key, 256);
  const a = new Uint8Array(bits), b = unhex(PASS.hash);
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export class Store extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS status (slug TEXT PRIMARY KEY, status TEXT NOT NULL, at INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, exp INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS fails (at INTEGER NOT NULL)');
  }
  overrides() { return this.sql.exec('SELECT slug, status, at FROM status').toArray(); }
  setStatus(slug, status, isDefault) {
    if (isDefault) this.sql.exec('DELETE FROM status WHERE slug = ?', slug);
    else this.sql.exec('INSERT INTO status (slug, status, at) VALUES (?, ?, ?) ON CONFLICT(slug) DO UPDATE SET status = excluded.status, at = excluded.at', slug, status, Date.now());
  }
  async login(pw) {
    const now = Date.now();
    this.sql.exec('DELETE FROM fails WHERE at < ?', now - 15 * 60e3);
    const recent = this.sql.exec('SELECT COUNT(*) AS n FROM fails').one().n;
    if (recent >= 10) return { error: 'Too many tries. Wait 15 minutes and try again.' };
    if (typeof pw !== 'string' || !(await passwordOk(pw.trim()))) {
      this.sql.exec('INSERT INTO fails (at) VALUES (?)', now);
      return { error: 'That password is not right.' };
    }
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    this.sql.exec('DELETE FROM sessions WHERE exp < ?', now);
    this.sql.exec('INSERT INTO sessions (token, exp) VALUES (?, ?)', token, now + SESSION_DAYS * 864e5);
    return { token };
  }
  check(token) {
    if (!token) return false;
    return this.sql.exec('SELECT COUNT(*) AS n FROM sessions WHERE token = ? AND exp > ?', token, Date.now()).one().n > 0;
  }
  logout(token) { this.sql.exec('DELETE FROM sessions WHERE token = ?', token); }
}

const json = (data, init = {}) => new Response(JSON.stringify(data), {
  ...init, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...(init.headers || {}) } });
const cookie = (req) => (/(?:^|;\s*)jc_admin=([a-f0-9]{64})/.exec(req.headers.get('cookie') || '') || [])[1];
const sessionCookie = (token, maxAge) => `jc_admin=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

async function defaults(req, env) {
  const res = await env.ASSETS.fetch(new Request(new URL('/pieces.json', req.url)));
  return res.json();
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const store = env.STORE.get(env.STORE.idFromName('main'));
    const method = req.method;
    // only accept writes sent from this site's own pages
    if (method !== 'GET') {
      const origin = req.headers.get('origin');
      if (origin && origin !== url.origin) return json({ error: 'Wrong origin.' }, { status: 403 });
    }

    if (url.pathname === '/api/pieces' && method === 'GET') {
      const [pieces, over] = await Promise.all([defaults(req, env), store.overrides()]);
      const map = Object.fromEntries(over.map((o) => [o.slug, o]));
      for (const p of pieces) {
        const o = map[p.slug];
        if (o && o.status !== p.status) { p.default = p.status; p.status = o.status; p.changed = o.at; }
      }
      return json(pieces);
    }
    if (url.pathname === '/api/login' && method === 'POST') {
      const body = await req.json().catch(() => ({}));
      const r = await store.login(body.password);
      if (r.error) return json({ error: r.error }, { status: 401 });
      return json({ ok: true }, { headers: { 'set-cookie': sessionCookie(r.token, SESSION_DAYS * 86400) } });
    }
    if (url.pathname === '/api/logout' && method === 'POST') {
      const t = cookie(req); if (t) await store.logout(t);
      return json({ ok: true }, { headers: { 'set-cookie': sessionCookie('', 0) } });
    }
    if (url.pathname === '/api/me' && method === 'GET') {
      return json({ admin: await store.check(cookie(req)) });
    }
    if (url.pathname === '/api/status' && method === 'PUT') {
      if (!(await store.check(cookie(req)))) return json({ error: 'Please log in again.' }, { status: 401 });
      const body = await req.json().catch(() => ({}));
      const pieces = await defaults(req, env);
      const p = pieces.find((x) => x.slug === body.slug);
      if (!p) return json({ error: 'No piece called ' + body.slug + '.' }, { status: 404 });
      if (!STATUSES.includes(body.status)) return json({ error: 'Unknown status.' }, { status: 400 });
      await store.setStatus(p.slug, body.status, body.status === p.status);
      return json({ ok: true, slug: p.slug, status: body.status });
    }
    return json({ error: 'Not found.' }, { status: 404 });
  },
};
