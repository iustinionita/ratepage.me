# CLAUDE.md — Ratepage (ratepage.me)

Instructions for continuing this project in Claude Code from any host. Read this first.

## What this is
**Ratepage** is a "link in bio" for creators and micro-influencers to sell promo packages (story, reel, post, UGC, bundles) with prices, add-ons, availability, media-kit stats and a brief form. Brands open the creator's link, pick a package, send the brief and **pay the creator directly**.

Hard product rules:
- **Revenue only from creators**, via a small subscription. **Early access: $5/month, first month free. Regular price: $10/month.** Worldwide.
- **No intermediation, no escrow, no commission.** Creators get paid in their own account. Never add copy that implies Ratepage holds or moves money.
- Do not promise things that don't exist yet (verified stats, automatic payments). Do not promise a price lock for life; the user has not decided that.
- Right now the site is a **creator waitlist landing page** used to measure how many creators sign up in a week. There are zero creators and zero brands so far.

## Language and tone
- **The user writes in Romanian. Reply to the user in Romanian.**
- **All page copy is English** (site is worldwide). Never leave Romanian text in HTML.
- Short, concrete, no hype. Avoid ranges like "$5–10": the user wants clear single prices.
- Demo creator is **Maya Hart** (@mayahart.daily, London, beauty & lifestyle, 18.4K followers, 4.8% engagement). Link shown as `ratepage.me/mayahart`. Demo brand: Glow Labs.

## Repo layout (repo root = the `landing/` folder)
| Path | Purpose |
|---|---|
| `public/index.html` | Main landing page + waitlist form. Single file: HTML, CSS and JS inline. |
| `public/demo.html` | "What brands see" page for Maya Hart (packages, add-ons, brief, request modal). |
| `public/maya.png` | AI-generated avatar (200×200). Fictional person, demo only. |
| `public/cover.svg` | Vector cover used on the demo page and the hero phone card. |
| `public/logo.svg`, `public/favicon.svg` | Final logo mark (option A): violet rounded square, white lowercase "r", yellow price dot. |
| `server/server.js` | Node HTTP server: serves `public/` and exposes `POST /api/join` and `GET /api/health`. No dependencies. |
| `server/db.js` | SQLite schema (`creator_waitlist`) using built-in `node:sqlite`. |
| `server/email.js` | Sends the welcome email via Resend and records the result. |
| `server/template.js` | Welcome email HTML + plain text (table layout, inline styles, dark violet header, 3-step timeline, price card, share card). Edit this to change the email design. |
| `scripts/make-icons.mjs` | Dependency-free renderer: `node scripts/make-icons.mjs` regenerates `public/logo-512.png`, `logo-192.png` (used in the email) and `apple-touch-icon.png` from the same shapes as `logo.svg`. |
| `server/cli.js` | `npm run stats`, `npm run export > signups.csv`, `npm run retry-emails`. |
| `server/env.js` | Tiny `.env` loader. |
| `.env.example` | Config template. Real `.env` and `data/` are git-ignored. |

Not in the repo on purpose: the Romanian market analysis `analiza-collabstr.md` (lives one folder up, internal only).

## Stack and conventions
- Frontend: plain static HTML/CSS/JS, **no build step, no framework**. One file per page.
- Backend: **Node >= 22.13, zero npm dependencies**, SQLite via `node:sqlite`. The user **does not want a cloud database** (decided: local SQLite file, not Supabase). Do not reintroduce Supabase or other hosted DBs without asking.
- Fonts: Bricolage Grotesque (headings), Inter (body) from Google Fonts.
- Colors (CSS variables): bg `#FBF7F0`, ink `#17141F`, accent `#5B3DF5` / dark `#4527D6`, sun `#FFD84D`, ok `#12A150`, line `#E9E2D6`.
- **Mobile first.** Check 390 px width first, then desktop (≥760 px breakpoint).
- Respect `prefers-reduced-motion` for every animation (static fallback).
- Keep the visual language consistent between `index.html` and `demo.html` (timeline steps, pills, rounded cards, violet/yellow).

## Design decisions already made (do not undo without asking)
- **Navbar:** floating pill with the logo mark + wordmark `ratepage.me` (the "r" logo mark is fine; a hamburger-like or generic icon is not). **No hamburger menu on mobile or desktop.** *Current experiment (user may revert with `git checkout`):* on **mobile** the dark button is **"See live demo"**; on **desktop** the dark button is **"Join the waitlist"** and "Live demo" is a text link next to How it works / Pricing / FAQ. Logo text and button must be vertically aligned.
- **Hero:** left column is `position: sticky`, centred vertically in the viewport while the tall phone card on the right scrolls (hero uses `overflow: clip`, not `hidden`, otherwise sticky breaks). *Current experiment:* two CTAs, primary **"Join the waitlist →"** (full-width, centred on mobile) and secondary white **"See live demo"**. Phone card = Maya's page with cover, avatar, verified badge, interactive price calculator. Buttons have an extended hover hit-area (`.btn:before`) to prevent hover flicker.
- **Section order:** Hero → "From ten messages to one link" (two animated cards) → "How it works" (3-step timeline, centred, horizontal on desktop) → "What you get" (bento cards with mini previews) → Pricing → FAQ → Join form.
- **Comparison cards:** "Today" = fast animated Instagram-style DM thread plus a cost panel (time spent, message count, "deal lost" overlay). "With Ratepage" = dark card with an animated journey: brand opens Maya's Instagram, taps the bio link, picks package and add-ons, types the brief, taps Request, success screen. Animations only run while visible (IntersectionObserver).
- **Pricing:** one card only, "Early access price": ~~$10~~ **$5/month**, "First month free", Month 1 $0 / Month 2 onward $5, three bullets, waitlist note. **No "regular price" card and no button inside the card.** The $10 regular price is mentioned only in the FAQ.
- **FAQ:** custom accordion (buttons, not `<details>`), one open at a time, animated height/opacity, `+` rotates to `–`. First item open on load.
- **Demo page:** sticky top banner (logo, pulsing "LIVE DEMO", "Join waitlist" button). "Your script" textbox appears for "Follow our script" and "Mix of both" (placeholder and label differ), fixed height, scrolls without a visible scrollbar. Bottom bar shows package name + total + "Request this package" (button must never shrink or wrap). Footer card "Made with ratepage.me" with **"Create your own page →"**.
- **CTA wording:** buttons say **"Join the waitlist →"** (hero, sticky bottom bar, form submit, demo banner), never "Get early access", because next to a visible price it sounded like payment is due. Keep "Free to join, no card needed" visible near the CTA.
- Mobile sticky bottom CTA ("Join the waitlist →") appears after the hero.
- Consent checkbox text intentionally has no "I can unsubscribe at any time" line (user's choice). Unsubscribe is handled by the "reply remove" line in the welcome email.

## Waitlist backend and welcome email
Flow: form → `POST /api/join` (same origin) → validation + honeypot + rate limit (8 / 10 min / IP) → row in SQLite → **welcome email via Resend** (sent in the background; result stored in `email_status`: pending/sent/failed/skipped, plus `email_id`, `email_error`).
- The server generates the referral `ref_code` and returns it; the page shows `?ref=<code>` share link. Duplicate emails (case-insensitive) get the same `ok` answer and **no second email**. Resend gets an `Idempotency-Key` (`welcome-<id>`).
- The **Resend API key lives only in `.env` on the server.** Never in the browser, never in git.
- Opened from disk (`file:`) or a preview with no server, the form falls back to `localStorage` demo mode.
- Run: `cp .env.example .env`, fill `RESEND_API_KEY` and `FROM_EMAIL`, then `npm start` (default port 3000). `npm run dev` auto-reloads.
- Stats / export: `npm run stats`, `npm run export > signups.csv` (cells starting with `= + - @` are prefixed so spreadsheets don't run them), `npm run retry-emails` re-sends failed or skipped welcome emails.
- Domain DNS is on **Cloudflare**. Behind Cloudflare/nginx/Caddy set `TRUST_PROXY=1` so rate limiting sees the real IP (it reads `CF-Connecting-IP`, then `X-Forwarded-For`). Only do this if all traffic reaches the server through the proxy (best: Cloudflare Tunnel, server bound to localhost, or firewall the origin to Cloudflare IPs); otherwise the headers can be spoofed. Leave it `0` when running locally or exposed directly.
- Resend DNS records (SPF/DKIM/DMARC) added in Cloudflare must be **DNS only (grey cloud)**, never proxied. `_dmarc.ratepage.me` was still missing when last checked; add TXT `v=DMARC1; p=none;` (tighten later).
- The email header logo is sent **inside the email as an inline CID attachment** (`public/logo-192.png`, `content_id: ratepage-logo`, `src="cid:ratepage-logo"`), so it shows even before the site is online. (A hotlinked `https://ratepage.me/logo-192.png` showed as a broken image while the site wasn't deployed.) Email clients don't render SVG, hence PNG; regenerate with `node scripts/make-icons.mjs`. Some clients (Outlook) list inline images as attachments; if that bothers the user once the site is live, switch back to the hosted URL by calling `buildEmail(row, siteUrl)` without `logoSrc` and dropping the attachment.
- **Gmail sender avatar** (the circle next to "Ratepage"): Gmail does not take it from the email. Free way: create a Google Account that uses `hello@ratepage.me` as its email (receive the verification code via Cloudflare Email Routing → forward to the user's Gmail), set the logo (`logo-512.png`) as its profile picture, and keep the photo public. Paid, official way: BIMI (needs DMARC at `p=quarantine`/`reject` plus a VMC/CMC certificate, roughly $1k+/year). Neither is set up yet.
- Email preview without sending: build it with `buildEmail()` from `server/template.js`, save the HTML, serve it over http (the in-app browser can't load relative images from files) and screenshot at ~420 px width.
- **Back up `data/waitlist.sqlite`** (it is the only copy of the signups). It is git-ignored.
- **Resend prerequisites:** a Resend account, API key, and the domain **`ratepage.me` verified in Resend** (add the SPF/DKIM DNS records they show). The user says the domain is already bought. Until the domain is verified, Resend only delivers to the account owner's own address.
- Tested locally with a mock Resend server: join, duplicate, validation errors, honeypot, rate limit, path traversal, CSV escaping, one email per signup. **Not yet tested against the real Resend API** (no key yet).
- Hosting: it needs a machine that runs Node continuously with a persistent disk (a small VPS, or Railway/Render/Fly with a volume). Static-only hosts (Cloudflare Pages, Netlify, GitHub Pages) cannot run `/api/join`. Not set up yet.

## Analytics (Umami)
- Both pages have `<!--analytics-->` in `<head>`. `server/server.js` replaces it at serve time with the Umami `<script defer ... data-website-id ... data-domains>` tag, built from `.env`: `UMAMI_SCRIPT_URL` (e.g. `https://cloud.umami.is/script.js` or the self-hosted `https://HOST/script.js`), `UMAMI_WEBSITE_ID` (UUID), optional `UMAMI_DOMAINS`. Leave them empty and nothing is injected. No IDs are hardcoded in the HTML.
- `data-domains` defaults to the host of `SITE_URL` (`ratepage.me`), so localhost and LAN tests (`192.168.1.209:2500`) are **not** counted. Set `UMAMI_DOMAINS` if you want to track another host while testing.
- Click events via `data-umami-event`: `nav_join`, `nav_demo`, `nav_demo_link`, `hero_join`, `hero_demo`, `sticky_join` (index); `demo_banner_join`, `demo_footer_create`, `demo_modal_join` (demo). JS events: `waitlist_join` (platform, audience, brands_reach_out, source, referred) and `demo_request` (package, addons, total). **Never send email or handle in event data.**
- Umami is cookieless and collects no personal data, which is why no cookie banner is added. If a cookie/consent banner is ever required, revisit this.
- UTM parameters on links (`?utm_source=tiktok`) are picked up by Umami automatically, and also stored with each signup (`npm run stats`).
- After changing `.env` on the Docker host: `docker compose up -d` (recreates the container so it reads the new values).

## Docker
- Files: `Dockerfile` (node:24-alpine, no npm install, non-root `node` user, healthcheck on `/api/health`), `docker-compose.yml`, `.dockerignore` (keeps `.env`, `data/`, docs and scripts out of the image).
- Target: the app is exposed on **host port 2500** (container port 3000) on the Docker host **192.168.1.209**, i.e. `http://192.168.1.209:2500`. Compose publishes `"2500:3000"` (all interfaces of the host). To bind only that LAN IP use `"192.168.1.209:2500:3000"`, but that fails unless the machine running Docker really owns that IP.
- On the host: `git clone` the repo, `cp .env.example .env` and fill `RESEND_API_KEY` (never baked into the image), `mkdir -p data`, then `docker compose up -d --build`. Update with `git pull && docker compose up -d --build`.
- Data: `./data` is bind-mounted to `/app/data`, so `waitlist.sqlite` survives rebuilds. The container runs as uid 1000; create `data/` as that user (or `chown 1000:1000 data`) or SQLite can't write.
- Admin inside the container: `docker compose exec ratepage node server/cli.js stats` (also `export`, `retry`).
- `SITE_URL` (in `.env`) is what emails and referral links use; keep it `https://ratepage.me` even though the LAN address is different. Behind Cloudflare/a reverse proxy set `TRUST_PROXY=1`.
- Network: the service uses `network_mode: bridge` (Docker's default bridge) because the user's Cloudflare Tunnel (`cloudflared`) runs on that network. The default bridge has **no container-name DNS**, so the tunnel's Public Hostname must point at the published host port (`http://192.168.1.209:2500`, or `http://172.17.0.1:2500`), not at `http://ratepage:3000`. With the tunnel in front, set `TRUST_PROXY=1` in `.env` (otherwise every visitor shares the tunnel container's IP and the 8/10min rate limit trips for everyone).
- Plain HTTP on the LAN only. Public traffic should go through Cloudflare (Tunnel or proxy) for HTTPS.
- Status: compose file validated with `docker compose config`; the image was **not built or run yet** (Docker Desktop was not running on the dev machine).

## Preview / testing tips
- Easiest real test: `npm start`, open `http://localhost:3000`. (Use `PORT=3111 DB_PATH=<tmp>.sqlite` for throwaway tests.)
- Opening the HTML directly in the Claude Code in-app browser loads files as `data:` snapshots, so **relative images (`maya.png`, `cover.svg`) do not render there**; they render when served over http.
- Set `document.documentElement.style.scrollBehavior='auto'` before scripted `scrollIntoView` during tests (the page uses smooth scroll).
- Test widths: 390×844 (mobile) and ≥1100 (desktop). Check `document.documentElement.scrollWidth - innerWidth` is ≤ 0 (no horizontal overflow).
- Image generation (Canva) returns small thumbnails (~200 px). For crisp assets prefer vector/SVG or ask the user for a high-res export.
- On Windows bash, send non-ASCII JSON (the audience options contain an en dash) from a UTF-8 file with `--data-binary @file`, not inline in `curl -d`.

## Git
- Remote: `https://github.com/iustinionita/ratepage.me.git`, branch `main`. Repo root = the `landing/` folder.
- Commit identity: `iustinionita <iustinionita@users.noreply.github.com>` (keeps the real email private). Do not put the user's real email in commits.
- **Always include this `CLAUDE.md` in every commit and push** (the user asked for this so the project can be continued from another host). Update it whenever a decision above changes.
- Only commit/push when the user asks. Commit message trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Open items
- Get the user's **Resend API key into `.env`** (they should paste it themselves, never in chat or git), verify `ratepage.me` in Resend, send a real test email to the user's own address, and check spam placement.
- Pick hosting for the Node server (VPS / Railway / Render / Fly) and point the `ratepage.me` DNS to it; HTTPS via the host or a reverse proxy.
- Social sharing image: `public/og-image.png` (1200×630), referenced by `og:image` / `twitter:image` (absolute `https://ratepage.me/og-image.png`) in both pages. Source: `promo/og.html`. Promo images for influencers (story 1080×1920, post 1080×1350) are in `promo/` (`story.html`, `post.html`, rendered PNGs). Re-render any of them with Edge headless: `msedge --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=W,H --virtual-time-budget=10000 --screenshot=out.png file:///path.html`. After changing the og image, social networks cache it: re-scrape with Facebook's Sharing Debugger / LinkedIn Post Inspector.
- Analytics (Plausible or Umami), privacy policy and terms (the form collects emails; GDPR deletion requests are handled by replying "remove").
- Define the early-access promises: referral reward ("most active members get access earlier") and whether $5 is locked in.
- Marketing plan was discussed: creator-focused short video, free rate-card templates/calculator, founding creators, communities, referral loop. Track results with UTM links per channel (`npm run stats` groups by `utm_source`).
