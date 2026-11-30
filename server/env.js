// Tiny .env loader (no dependencies). Real environment variables win over the file.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function loadEnv(file = path.join(ROOT, '.env')) {
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
      if (!m || line.trim().startsWith('#')) continue;
      let v = m[2];
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      if (process.env[m[1]] === undefined) process.env[m[1]] = v;
    }
  }
  return {
    port: Number(process.env.PORT || 3000),
    siteUrl: (process.env.SITE_URL || 'https://ratepage.me').replace(/\/$/, ''),
    dbPath: path.resolve(ROOT, process.env.DB_PATH || './data/waitlist.sqlite'),
    resendKey: process.env.RESEND_API_KEY || '',
    from: process.env.FROM_EMAIL || '',
    replyTo: process.env.REPLY_TO || '',
    trustProxy: process.env.TRUST_PROXY === '1',
    // Umami analytics (optional). The script tag is injected into the HTML pages at serve time.
    umamiScript: process.env.UMAMI_SCRIPT_URL || '',            // e.g. https://cloud.umami.is/script.js or https://stats.example.com/script.js
    umamiId: process.env.UMAMI_WEBSITE_ID || '',                // the website ID (a UUID) from Umami
    umamiDomains: process.env.UMAMI_DOMAINS || '',              // comma list; defaults to the host of SITE_URL so localhost is not tracked
  };
}
