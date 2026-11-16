# RR Closet — Your Personal AI Luxury Stylist

A luxury digital wardrobe with an AI stylist. You catalogue your pieces, and RR Closet builds outfits from them. Each outfit gets a 0–100 score across **color harmony, season, occasion, style, weather and proportion**, plus the reasons behind it.

**Stack:** Next.js 15 (App Router) · TypeScript · Tailwind CSS · Framer Motion · shadcn-style UI (Radix) · Supabase (Auth, Postgres, Storage) · TanStack Query · Zustand · OpenAI SDK · dnd-kit · PWA.

---

## Quick start

```bash
npm install
cp .env.example .env.local   # optional — see "Modes"
npm run dev                  # http://localhost:3000
```

### Modes

| Mode | When | Storage | Auth |
|---|---|---|---|
| **Demo Mode** | no Supabase env vars | IndexedDB on the device | skipped |
| **Cloud Mode** | `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` set | Supabase Postgres + Storage | Supabase Auth, routes protected by middleware |

The **AI Stylist** works without an API key. The recommendation engine picks the pieces, and a built-in composer writes the reply. Set `OPENAI_API_KEY` and the replies come from OpenAI as a stream, with the engine's outfit passed in as grounding. Photo recognition also switches to GPT vision. Without a key, color and pattern detection runs on the device instead.

---

## Features

- **Wardrobe:** 36 categories plus custom categories.
  - Multiple images per piece, drag-and-drop upload and camera capture.
  - Automatic color detection (k-means) and pattern detection.
  - Tags, season, brand, style, price, notes, favorites, wear count, last-worn date and purchase date.
- **RR AI Stylist:**
  - **Consult:** a streaming chat that understands what you ask for (occasion, style, a specific piece, a closet audit, packing).
  - **Smart Match:** pick a hero piece and get the full outfit, bag, jewelry and color coordination.
  - **Looks Studio:** looks for 6 occasions × 12 style types.
- **Recommendation engine** ([src/lib/engine](src/lib/engine)):
  - Color harmony in HSL, with neutral, monochrome, analogous, complementary, split and triadic rules.
  - Season matching by date and hemisphere, or by "feels-like" temperature.
  - Formality matching against the occasion, plus hard bans (no hoodies at work).
  - A style-affinity matrix.
  - Warmth budgeting and rain/UV rules for weather.
  - Pattern balance, diversity-aware selection and greedy accessorizing.
- **Closet intelligence:** missing essentials, overused and unused pieces, color gaps and seasonal gaps.
- **Outfit builder:** drag-and-drop canvas (works with mouse, touch and keyboard) with a live score, "Complete with AI", save, favorite, edit, share and schedule.
- **Planner:** a month calendar where you assign a saved look or generate one for a given day.
- **Inspo:** a Pinterest-style masonry feed across 8 categories. Save looks, build moodboards, or use **Recreate** to rebuild a look from your own closet (the engine is biased toward that palette).
- **Insights:** animated analytics covering closet value, cost per wear, most and least worn, favorite colors and brands, categories, and outfit stats. Every chart has a table view.
- **Virtual closet:** a hanging rail, shoe shelves, bag shelves, jewelry drawers and an accessories section, with animated transitions between them.
- **Weather:** live data from Open-Meteo (no key needed). It turns the forecast into layer, shoe and accessory advice.
- **Auth:** login, sign-up, email verification, password reset, remember me (session-only cookies when unchecked), and a profile and settings page.
- **PWA:** a manifest with generated icons, a service worker (offline shell) and app shortcuts.

---

## Project structure

```
src/
  app/
    page.tsx                 Landing
    (auth)/                  login · signup · verify-email · forgot-password · reset-password
    (app)/                   home · wardrobe · wardrobe/[id] · closet · stylist · outfits · outfits/builder
                             planner · inspo · insights · profile · onboarding
    api/stylist/chat         Streaming stylist (OpenAI or built-in composer)
    api/stylist/recognize    GPT-vision garment recognition
    api/outfits/generate     Stateless engine endpoint (for mobile clients, cron jobs, integrations)
    api/weather              Open-Meteo proxy + geocoding
    auth/confirm, auth/signout
    share/[token]            Public look page
    manifest.ts, icon.tsx, icons/[size]
  components/                ui/ (shadcn-style), fx/, garment/, outfit/, nav/, charts/, weather/
  lib/
    engine/                  color · recommend · intelligence · weather · analytics
    data/                    repo interface · local-repo (IndexedDB) · supabase-repo · demo-seed
    ai/                      intent parser · stylist prompt/composer · OpenAI client
    supabase/                browser/server clients, config
    hooks/queries.ts         React Query hooks
supabase/migrations/         Full SQL schema with RLS, triggers, RPCs, storage bucket, seed categories
```

---

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Apply the schema. Either:
   - **SQL editor:** paste and run [`supabase/migrations/20261116000000_init.sql`](supabase/migrations/20261116000000_init.sql), or
   - **CLI:** `npx supabase link --project-ref <ref>` and then `npx supabase db push`.
3. Under **Authentication → URL Configuration**:
   - Set **Site URL** to your domain.
   - Add `https://<your-domain>/auth/confirm` to the redirect URLs (and `http://localhost:3000/auth/confirm` for local work).
4. Copy the Project URL and the anon key into `.env.local`.

**Tables:** `profiles`, `settings`, `categories`, `clothes`, `outfits`, `outfit_items`, `outfit_schedules`, `favorites`, `notifications`, `ai_recommendations`, `inspiration_boards`, `chat_history`.

Every user table has row-level security keyed on `auth.uid()`. A trigger on `auth.users` creates the profile, settings and welcome notification for each new user. `log_wear()` updates wear counts atomically. `get_shared_outfit()` serves public share links. Photos go in the `wardrobe` storage bucket under `<user_id>/…`.

---

## Deploying to Vercel

1. Push this repo to GitHub and import it at [vercel.com/new](https://vercel.com/new). Next.js is detected automatically, and `vercel.json` sets function durations.
2. Add these environment variables (Production and Preview):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL`: your production URL
   - `OPENAI_API_KEY`: optional
   - `OPENAI_MODEL` and `OPENAI_VISION_MODEL`: optional, both default to `gpt-4o-mini`
3. Deploy, then add `https://<domain>/auth/confirm` to the Supabase redirect URLs.

Or use the CLI: `npx vercel --prod`.

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript check |
