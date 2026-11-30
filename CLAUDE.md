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

## Files (this repo is rooted at `landing/`)
| File | Purpose |
|---|---|
| `index.html` | Main landing page + waitlist form. Single file: HTML, CSS and JS inline. |
| `demo.html` | "What brands see" page for Maya Hart (packages, add-ons, brief, request modal). |
| `maya.png` | AI-generated avatar (200×200). Fictional person, demo only. |
| `cover.svg` | Vector cover used on the demo page and the hero phone card. |
| `supabase.sql` | `creator_waitlist` table with RLS (anon can only insert). Not run anywhere yet. |
| `logo.svg` / `favicon.svg` | Final logo mark (option A): violet rounded square, white lowercase "r", yellow price dot. Same file for both. |

Not in the repo on purpose: `cover.png` (old 200×100 blurry cover) and the Romanian market analysis `analiza-collabstr.md` (lives one folder up, internal only).

## Stack and conventions
- Plain static HTML/CSS/JS, **no build step, no framework**. Keep it one file per page.
- Fonts: Bricolage Grotesque (headings), Inter (body) from Google Fonts.
- Colors (CSS variables): bg `#FBF7F0`, ink `#17141F`, accent `#5B3DF5` / dark `#4527D6`, sun `#FFD84D`, ok `#12A150`, line `#E9E2D6`.
- **Mobile first.** Check 390 px width first, then desktop (≥760 px breakpoint).
- Respect `prefers-reduced-motion` for every animation (static fallback).
- Keep the visual language consistent between `index.html` and `demo.html` (timeline steps, pills, rounded cards, violet/yellow).

## Design decisions already made (do not undo without asking)
- **Navbar:** floating pill with the logo mark + wordmark `ratepage.me` (the "r" logo mark is fine; a hamburger-like or generic icon is not) and a dark button **"See live demo"** (links to `demo.html`). **No hamburger menu and no menu icon, on mobile or desktop.** On desktop it also shows text links (How it works, Pricing, FAQ). The logo text and button must be vertically aligned.
- **Hero:** left column is `position: sticky` and stays vertically centred in the viewport while the tall phone card on the right scrolls (hero uses `overflow: clip`, not `hidden`, otherwise sticky breaks). Phone card = Maya's page with cover, avatar, verified badge, interactive price calculator.
- **Section order:** Hero → "From ten messages to one link" (two animated cards) → "How it works" (3-step timeline, centred, horizontal on desktop) → "What you get" (bento cards with mini previews) → Pricing → FAQ → Join form.
- **Comparison cards:** "Today" = fast animated Instagram-style DM thread plus a cost panel (time spent, message count, "deal lost" overlay). "With Ratepage" = dark card with an animated journey: brand opens Maya's Instagram, taps the bio link, picks package and add-ons, types the brief, taps Request, success screen. Animations only run while visible (IntersectionObserver).
- **Pricing:** one card only, "Early access price": ~~$10~~ **$5/month**, "First month free", Month 1 $0 / Month 2 onward $5, three bullets, waitlist note. **No "regular price" card and no button inside the card.** The $10 regular price is mentioned only in the FAQ.
- **FAQ:** custom accordion (buttons, not `<details>`), one open at a time, animated height/opacity, `+` rotates to `–`. First item open on load.
- **Demo page:** "Your script" textbox appears for "Follow our script" and "Mix of both" (placeholder and label differ), fixed height, scrolls without a visible scrollbar. Bottom bar shows package name + total + "Request this package" (button must never shrink or wrap).
- **Footer card on demo page:** "Made with ratepage.me" with button **"Create your own page →"** (goes to `index.html#join`).
- **CTA wording:** buttons say **"Join the waitlist →"** (hero, sticky bottom bar, form submit, demo banner), never "Get early access", because with a visible price it sounded like payment is due. Keep "Free to join, no card needed" visible near the CTA. The hero CTA is full-width and centred on mobile.
- Mobile sticky bottom CTA ("Join the waitlist →") appears after the hero.

## Waitlist backend (not connected yet)
`index.html` has `const CONFIG = { SUPABASE_URL: '', SUPABASE_ANON_KEY: '', TABLE: 'creator_waitlist' }`. While empty, submissions only go to `localStorage` (`ratepage_waitlist`). To go live: create a Supabase project, run `supabase.sql`, paste the project URL and the **anon/publishable** key into `CONFIG` (safe in the browser because RLS only allows inserts). Never put a service-role key in this repo. Form also captures `?ref=` (referral) and UTM params.

## Preview / testing tips
- Open the HTML file directly. In the Claude Code in-app browser, files load as `data:` snapshots, so **relative images (`maya.png`, `cover.svg`) do not render there**; they work from disk or when deployed.
- Set `document.documentElement.style.scrollBehavior='auto'` before scripted `scrollIntoView` during tests (the page uses smooth scroll).
- Test widths: 390×844 (mobile) and ≥1100 (desktop). Check `document.documentElement.scrollWidth - innerWidth` is ≤ 0 (no horizontal overflow).
- Image generation (Canva) returns small thumbnails (~200 px). For crisp assets prefer vector/SVG or ask the user for a high-res export.

## Git and hosting
- Remote: `https://github.com/iustinionita/ratepage.me.git`, branch `main`. Repo root = the `landing/` folder.
- Commit identity used here: `iustinionita <iustinionita@users.noreply.github.com>` (keeps the real email private). Do not put the user's real email in commits.
- **Always include this `CLAUDE.md` in every commit and push** (the user asked for this so the project can be continued from another host). Update it whenever a decision above changes.
- Only commit/push when the user asks. Commit message trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Hosting is not set up yet (Cloudflare Pages / Vercel / Netlify all work, no build step).

## Open items
- **Logo:** chosen (option A, the "r" with a yellow price dot). Used inline in the navbar (mark + `ratepage.me` wordmark) and in the demo page footer card; `favicon.svg` linked in both pages. Still missing: a PNG `og:image` (1200×630) for social sharing and PNG icons (apple-touch-icon).
- Supabase project + wiring the form (needs the user's go-ahead, may cost money).
- Register the domain `ratepage.me` (DNS looked free, but verify at a registrar; check trademarks too). Deploy.
- Analytics (Plausible or Umami), privacy policy and terms (the form collects emails), `og:image`.
- Define the early-access promises: referral reward ("most active members get access earlier") and whether $5 is locked in.
- Marketing plan was discussed: creator-focused short video, free rate-card templates/calculator, founding creators, communities, referral loop. Track results with UTM links per channel.
