# Huurbaken — Next.js + Supabase

Bilingual (Dutch / English) lead-generation website for **Huurbaken**, a fictional
company that buys rented homes and buildings directly from owners. Built by
Md Sabuj Mia for the Marstark Senior Web Developer — AI-Native Builder
24-hour build challenge.

**Primary goal:** property owners leave their details so Huurbaken can contact them.
Both forms (hero callback + full valuation form) POST to a Next.js API route
that validates the lead and stores it in **Supabase Postgres**.

## Stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **Supabase** (`@supabase/supabase-js`, service-role key, server-only) for lead storage
- Hand-written CSS design system (`app/globals.css`) — no UI framework,
  Inter only (self-hosted via `next/font`)
- Photos: Unsplash free stock (stable `images.unsplash.com` URLs, lazy-loaded)
- Deploys on **Vercel** (free Hobby plan is enough; Supabase free plan too)

## What's inside

- Professional hero (two-tone headline, full-height image, trust bar),
  city strip, callback lead form as its own section after the hero
- How it works (4 steps), owner benefits, an honest "suitable / not suitable"
  section, tenant reassurance, property types with photo cards
- Interactive valuation calculator — rent slider + input, animated ±10% range
  with stated assumptions (annual rent × 20, adjusted for location and
  condition); its CTA pre-fills rent/units in the lead form
- Process timeline (4–8 weeks), fictional testimonials, FAQ accordion (one open at a time)
- Full lead form: name, email, phone, property type, city, monthly rent,
  tenants/units, message — client + server validation, inline errors, success states
- **NL / EN as real routes** — `/nl` and `/en` (root `/` redirects to `/nl`),
  language switcher is real links, all strings per language in
  `lib/i18n.ts` (identical key sets), correct `<html lang>` per route
- Design system: white page with `#F4F6F4` bands, deep forest `#1B3A2F`,
  copper only on primary buttons and the logo dot (80/15/5 ratio), Inter
  only, 8px radius everywhere, hairline borders instead of shadows, one
  1200px container grid, one inline SVG icon set on dark forest tiles,
  54px inputs, sticky mobile CTA that hides while the lead form/footer
  is visible
- Example transactions (labelled as examples) and a document checklist
  (tenancy agreement, owners' association documents, interior photos)
- Motion near-zero: hover colour only, short reveal below the fold,
  no hero animation — disabled under `prefers-reduced-motion`
- Responsive 360px–1440px, accessible (skip link, focus rings, 44px+ touch
  targets, live calculator region)
- SEO per language: own title/description, canonical, hreflang
  (nl/en/x-default), Open Graph + Twitter cards, `Organization` + `Service` +
  `FAQPage` JSON-LD (no fake ratings), `app/sitemap.ts`, `app/robots.ts`.
  Base URL lives in `lib/site.ts` / `NEXT_PUBLIC_SITE_URL`
  (default `https://huurbaken-one.vercel.app`) — set the env var when a
  custom domain/subdomain is connected and all SEO URLs follow.
- Original brand identity in `/brand` (logo, favicon, colours, fonts)

## Backend — how leads are stored

```
Browser form ──POST /api/leads──▶ Next.js route handler (app/api/leads/route.ts)
                                     │ validates fields
                                     ▼
                                  Supabase table `leads` (supabase/schema.sql)
                                  RLS on, no public policies — service role only
```

- `GET /api/leads` returns `{ ok: true, storage: "supabase" | "demo" }`
  so you can verify configuration without exposing anything.
- **Demo mode:** if the env vars below are missing, the API still returns
  success with `{ ok: true, demo: true }` and logs the lead server-side.
  The site therefore works before keys are added — but leads are **not**
  stored until Supabase is connected.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in the values (optional for demo mode)
npm run dev                  # http://localhost:3000 → redirects to /nl
npm run build                # production build check
```

## Supabase setup (free, ~5 minutes)

1. Go to [supabase.com](https://supabase.com) → sign in (GitHub or email) →
   **New project**, name it `huurbaken`, choose a strong database password
   (save it in your password manager), region: EU (e.g. Frankfurt).
2. Wait for the project to finish provisioning.
3. Open **SQL Editor → New query**, paste the whole of
   [`supabase/schema.sql`](supabase/schema.sql), click **Run**.
   This creates the `leads` table with indexes and row-level security.
4. Open **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **service_role key** (under "Project API keys", click Reveal) →
     `SUPABASE_SERVICE_ROLE_KEY` — this is a secret, never commit it,
     never put it in chat, never expose it to the browser.
5. In **Vercel → your project → Settings → Environment Variables**, add both
   variables for **Production** (and Preview), then **redeploy**.
6. Verify: open `https://your-site.vercel.app/api/leads` — it should say
   `"storage":"supabase"`. Submit a test lead and check
   **Supabase → Table Editor → leads** for the row.

## Deploy on Vercel

1. Push this folder to a GitHub repository.
2. Vercel → **Add New → Project** → import the repo.
   Framework preset: **Next.js** (auto-detected), root directory: `./`,
   build command / output: defaults. No extra config needed.
3. Add the two Supabase env vars (above) and deploy.
4. Submit the live HTTPS URL + GitHub repo URL.

## Brand

- Logo: `brand/logo.svg` · Favicon: `brand/favicon.svg`
  (also `public/logo.svg` / `public/favicon.svg`)
- Colours: White `#FFFFFF`, Band `#F4F6F4`, Deep Forest `#1B3A2F`,
  Copper `#C98A2D` (primary buttons + logo dot only), Hairline `#DEE4DE`
- Fonts: **Inter** only (400/500/600/700, self-hosted via `next/font`)
- Radius: 8px on buttons, cards, images and inputs
- Full details: [`brand/brand.md`](brand/brand.md)

## What Sabuj needs to provide / do on his Mac

Nothing is needed to view or deploy the site in demo mode. To store real leads:

1. Create the free Supabase project and run `supabase/schema.sql` (steps above).
2. Copy the Project URL + service_role key into **Vercel env vars**
   (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) — not into chat/code.
3. Create/select the GitHub repository so the code can be pushed.
4. Redeploy on Vercel and verify `GET /api/leads` says `"storage":"supabase"`.

## Notes

- Test data only; Huurbaken is fictional. Contact details are placeholders
  (`hello@huurbaken.example`, `+31 (0)10 123 4567`).
- The calculator is an indication, not an offer — stated on the page.
