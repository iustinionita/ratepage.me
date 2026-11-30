// Admin helpers:  npm run stats | npm run export > signups.csv | npm run retry-emails
import { loadEnv } from './env.js';
import { openDb } from './db.js';
import { sendWelcome } from './email.js';

const cfg = loadEnv();
const db = openDb(cfg.dbPath);
const cmd = process.argv[2];

const group = (col, label) => {
  const rows = db.prepare(`select coalesce(${col}, '(none)') as k, count(*) as n from creator_waitlist group by 1 order by n desc`).all();
  console.log(`\n${label}`);
  rows.forEach(r => console.log(`  ${String(r.n).padStart(4)}  ${r.k}`));
};

if (cmd === 'stats') {
  const total = db.prepare('select count(*) n from creator_waitlist').get().n;
  const week = db.prepare(`select count(*) n from creator_waitlist where created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-7 days')`).get().n;
  const referred = db.prepare('select count(*) n from creator_waitlist where referred_by is not null').get().n;
  console.log(`Signups: ${total}  (last 7 days: ${week}, via referral: ${referred})`);
  group('requests', 'Do brands reach out? (often = hottest leads)');
  group('platform', 'Platform');
  group('audience', 'Audience size');
  group('utm_source', 'Source (utm_source)');
  group('email_status', 'Welcome email status');
  console.log('\nPer day:');
  db.prepare(`select substr(created_at,1,10) d, count(*) n from creator_waitlist group by d order by d desc limit 14`)
    .all().forEach(r => console.log(`  ${r.d}  ${r.n}`));
} else if (cmd === 'export') {
  // CSV; cells starting with = + - @ are prefixed so spreadsheets never run them as formulas.
  const cell = v => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = db.prepare('select id, created_at, email, handle, platform, audience, requests, ref_code, referred_by, utm_source, utm_medium, utm_campaign, email_status from creator_waitlist order by id').all();
  const cols = rows.length ? Object.keys(rows[0]) : ['id'];
  console.log(cols.join(','));
  rows.forEach(r => console.log(cols.map(c => cell(r[c])).join(',')));
} else if (cmd === 'retry') {
  const rows = db.prepare(`select * from creator_waitlist where email_status in ('failed','pending','skipped') order by id`).all();
  console.log(`Retrying ${rows.length} email(s)...`);
  for (const row of rows) console.log(`#${row.id} ${row.email}: ${await sendWelcome(db, cfg, row)}`);
} else {
  console.log('Usage: node server/cli.js stats | export | retry');
}
db.close();
