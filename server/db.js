// SQLite storage (built-in node:sqlite, no native dependencies). Needs Node >= 22.13.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

export function openDb(file) {
  mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  db.exec(`
    create table if not exists creator_waitlist (
      id            integer primary key autoincrement,
      created_at    text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      email         text not null check (length(email) <= 254),
      handle        text not null check (length(handle) between 1 and 60),
      platform      text not null check (platform in ('Instagram','TikTok','YouTube','Other')),
      audience      text not null check (length(audience) <= 40),
      requests      text not null check (requests in ('often','sometimes','not_yet')),
      ref_code      text not null check (length(ref_code) <= 12),
      referred_by   text check (length(referred_by) <= 12),
      utm_source    text check (length(utm_source) <= 80),
      utm_medium    text check (length(utm_medium) <= 80),
      utm_campaign  text check (length(utm_campaign) <= 80),
      consent       integer not null check (consent = 1),
      email_status  text not null default 'pending' check (email_status in ('pending','sent','failed','skipped')),
      email_id      text,
      email_error   text,
      email_sent_at text
    );
    create unique index if not exists uq_waitlist_email on creator_waitlist (lower(email));
    create unique index if not exists uq_waitlist_ref   on creator_waitlist (ref_code);
  `);
  return db;
}
