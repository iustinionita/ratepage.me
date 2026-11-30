// Welcome email via Resend. The API key is read from the environment, never sent to the browser.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { buildEmail } from './template.js';
import { ROOT } from './env.js';

const RESEND_URL = process.env.RESEND_API_URL || 'https://api.resend.com/emails';   // override only for local tests

// The logo travels INSIDE the email as an inline (CID) attachment, so it shows even before the website is
// online and without the recipient having to "load remote images". Email clients can't render SVG, hence PNG.
const LOGO_CID = 'ratepage-logo';
let logoB64 = '';
try { logoB64 = readFileSync(path.join(ROOT, 'public', 'logo-192.png')).toString('base64'); }
catch { console.warn('[email] public/logo-192.png missing, the email will go without the logo. Run: node scripts/make-icons.mjs'); }

/** Sends the welcome email for one row and records the result in the database. */
export async function sendWelcome(db, cfg, row) {
  const mark = (status, fields = {}) =>
    db.prepare(`update creator_waitlist set email_status = ?, email_id = ?, email_error = ?, email_sent_at = ? where id = ?`)
      .run(status, fields.id ?? null, fields.error ?? null, status === 'sent' ? new Date().toISOString() : null, row.id);

  if (!cfg.resendKey || !cfg.from) {
    mark('skipped', { error: 'RESEND_API_KEY or FROM_EMAIL not set' });
    console.warn(`[email] skipped for #${row.id} (no RESEND_API_KEY / FROM_EMAIL)`);
    return 'skipped';
  }

  const fromAddr = cfg.from.match(/<([^>]+)>/)?.[1] ?? cfg.from;
  const replyTo = cfg.replyTo || fromAddr;
  const { subject, html, text } = buildEmail(row, cfg.siteUrl, { logoSrc: logoB64 ? `cid:${LOGO_CID}` : '' });

  try {
    const res = await fetch(RESEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.resendKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `welcome-${row.id}-${row.ref_code}`,   // a retry never sends the same email twice (ref_code is random, so a reset database can't reuse an old key)
      },
      body: JSON.stringify({
        from: cfg.from,
        to: [row.email],
        subject, html, text,
        reply_to: replyTo,
        headers: { 'List-Unsubscribe': `<mailto:${replyTo}?subject=remove>` },
        ...(logoB64 && { attachments: [{ filename: 'ratepage-logo.png', content: logoB64, content_type: 'image/png', content_id: LOGO_CID }] }),
      }),
      signal: AbortSignal.timeout(15000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Resend ${res.status}: ${body.message || JSON.stringify(body)}`);
    mark('sent', { id: body.id });
    console.log(`[email] sent to #${row.id} (${body.id})`);
    return 'sent';
  } catch (e) {
    mark('failed', { error: String(e.message || e).slice(0, 300) });
    console.error(`[email] failed for #${row.id}:`, e.message || e);
    return 'failed';
  }
}
