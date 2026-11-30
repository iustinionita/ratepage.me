// Ratepage server: serves ./public and exposes POST /api/join (SQLite + Resend welcome email).
// Run: npm start   (Node >= 22.13, no dependencies)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { loadEnv, ROOT } from './env.js';
import { openDb } from './db.js';
import { sendWelcome } from './email.js';

const cfg = loadEnv();
const db = openDb(cfg.dbPath);
const PUBLIC = path.join(ROOT, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8',
};
const PLATFORMS = new Set(['Instagram', 'TikTok', 'YouTube', 'Other']);
const AUDIENCES = new Set(['under 1,000', '1,000 – 5,000', '5,000 – 20,000', '20,000 – 100,000', 'over 100,000']);
const REQUESTS = new Set(['often', 'sometimes', 'not_yet']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ---------- tiny in-memory rate limit: 8 signups / 10 min / IP ---------- */
const hits = new Map();
const WINDOW = 10 * 60 * 1000, MAX_HITS = 8;
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW);
  list.push(now); hits.set(ip, list);
  return list.length > MAX_HITS;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.every(t => now - t >= WINDOW)) hits.delete(k); }, WINDOW).unref();

// With TRUST_PROXY=1 the visitor IP comes from Cloudflare's CF-Connecting-IP (Cloudflare overwrites it, so
// visitors can't fake it), or else from X-Forwarded-For. Only enable this when ALL traffic reaches the server
// through Cloudflare / your proxy, otherwise anyone could spoof these headers to dodge the rate limit.
const clientIp = req =>
  (cfg.trustProxy
    ? String(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim()
    : '') || req.socket.remoteAddress || 'unknown';

/* ---------- helpers ---------- */
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const code = v => clean(v, 40).replace(/[^a-z0-9]/gi, '').slice(0, 12).toLowerCase();
const newRef = () => Array.from(randomBytes(6), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');

const SEC = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
};
function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SEC, ...headers });
  res.end(body);
}
const json = (res, status, obj) => send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });

async function readJson(req, limit = 8192) {
  let size = 0; const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw Object.assign(new Error('Payload too large'), { status: 413 });
    chunks.push(c);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('Bad JSON'), { status: 400 }); }
}

/* ---------- POST /api/join ---------- */
const insert = db.prepare(`
  insert into creator_waitlist (email, handle, platform, audience, requests, ref_code, referred_by, utm_source, utm_medium, utm_campaign, consent)
  values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`);
const byEmail = db.prepare('select * from creator_waitlist where lower(email) = lower(?)');
const byId = db.prepare('select * from creator_waitlist where id = ?');

async function join(req, res) {
  const ip = clientIp(req);
  if (limited(ip)) return json(res, 429, { ok: false, error: 'Too many attempts, try again later.' });

  const d = await readJson(req);
  if (clean(d.website, 100)) return json(res, 200, { ok: true });          // honeypot: pretend success

  const email = clean(d.email, 254).toLowerCase();
  const handle = clean(d.handle, 60).replace(/^@/, '');
  const platform = clean(d.platform, 20), audience = clean(d.audience, 40), requests = clean(d.requests, 20);
  if (!EMAIL_RE.test(email) || !handle || !PLATFORMS.has(platform) || !AUDIENCES.has(audience) || !REQUESTS.has(requests) || d.consent !== true) {
    return json(res, 400, { ok: false, error: 'Invalid data.' });
  }
  const referredBy = code(d.referred_by) || null;
  const utm = k => clean(d[k], 80) || null;

  for (let attempt = 0; attempt < 5; attempt++) {
    const ref = newRef();
    try {
      const r = insert.run(email, handle, platform, audience, requests, ref, referredBy, utm('utm_source'), utm('utm_medium'), utm('utm_campaign'));
      const row = byId.get(r.lastInsertRowid);
      setImmediate(() => sendWelcome(db, cfg, row).catch(e => console.error('[email] unexpected', e)));
      return json(res, 200, { ok: true, ref_code: ref });
    } catch (e) {
      const msg = String(e.message || e);
      if (/uq_waitlist_email|\.email/.test(msg)) {                         // already on the list: same answer, no new email
        return json(res, 200, { ok: true, ref_code: byEmail.get(email)?.ref_code ?? ref });
      }
      if (/uq_waitlist_ref|ref_code/.test(msg)) continue;                  // code collision: try another
      throw e;
    }
  }
  return json(res, 500, { ok: false, error: 'Try again.' });
}

/* ---------- Umami analytics snippet (injected where the HTML has <!--analytics-->) ---------- */
const attr = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function analyticsSnippet() {
  const okUrl = /^https?:\/\/[^\s"'<>]+$/i.test(cfg.umamiScript);
  const okId = /^[0-9a-f-]{20,40}$/i.test(cfg.umamiId);
  if (!cfg.umamiScript && !cfg.umamiId) return '';
  if (!okUrl || !okId) { console.warn('[umami] UMAMI_SCRIPT_URL and UMAMI_WEBSITE_ID must both be valid, analytics disabled.'); return ''; }
  const domains = cfg.umamiDomains || new URL(cfg.siteUrl).hostname;
  return `<script defer src="${attr(cfg.umamiScript)}" data-website-id="${attr(cfg.umamiId)}" data-domains="${attr(domains)}"></script>`;
}
const ANALYTICS = analyticsSnippet();

/* ---------- static files from ./public ---------- */
async function serveStatic(req, res) {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { return send(res, 400, 'Bad request'); }
  if (p === '/') p = '/index.html';
  if (p === '/demo') p = '/demo.html';
  if (p.split('/').some(s => s.startsWith('.'))) return send(res, 404, 'Not found');
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, 'Forbidden');
  try {
    let buf = await readFile(file);
    const ext = path.extname(file).toLowerCase();
    if (ext === '.html') buf = Buffer.from(buf.toString('utf8').replace('<!--analytics-->', ANALYTICS));
    send(res, 200, buf, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400',
    });
  } catch {
    send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
  }
}

/* ---------- server ---------- */
const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/api/join') {
      if (req.method !== 'POST') return json(res, 405, { ok: false });
      return await join(req, res);
    }
    if (pathname === '/api/health') return json(res, 200, { ok: true });
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
    return await serveStatic(req, res);
  } catch (e) {
    if (e.status) return json(res, e.status, { ok: false, error: e.message });
    console.error(e);
    return json(res, 500, { ok: false, error: 'Server error' });
  }
});

server.listen(cfg.port, process.env.HOST || '0.0.0.0', () => {
  console.log(`Ratepage running on http://localhost:${cfg.port}`);
  console.log(`DB: ${cfg.dbPath}`);
  console.log(ANALYTICS ? `Analytics: Umami (${cfg.umamiScript})` : 'Analytics: off (set UMAMI_SCRIPT_URL and UMAMI_WEBSITE_ID in .env)');
  console.log(cfg.resendKey && cfg.from ?`Email: Resend, from ${cfg.from}` : 'Email: DISABLED (set RESEND_API_KEY and FROM_EMAIL in .env)');
});

const stop = () => { server.close(() => { db.close(); process.exit(0); }); setTimeout(() => process.exit(0), 3000).unref(); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
