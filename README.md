# Fitcheck

Fitcheck is a camera-first Next.js 16 app that scores a live outfit from a fullscreen webcam feed. The deployed app uses OpenAI for the fitcheck and benchmark-profile routes, Open-Meteo for live Sydney weather context, and can persist analysis history to Supabase when the Supabase env vars are configured.

## Stack

- Next.js 16 App Router
- React 19
- Tailwind CSS v4
- MediaPipe Tasks Vision
- OpenAI Responses API
- Supabase (optional persistence for deployed scans/profile snapshots)
- Vercel (hosting)

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env.local` from `.env.example`.
3. Fill in `OPENAI_API_KEY`.
4. Optional: fill in the Supabase vars if you want local persistence too.
5. Start the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | Powers `/api/analyze` and `/api/benchmark-profiles`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional now | Supabase project URL. Required for persistence. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional now | Browser-safe Supabase key for future client features. |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional now | Server-side insert access for Fitcheck persistence. |

If the Supabase vars are omitted, the app still runs and deploys, but it will not store fitcheck history or generated benchmark-profile snapshots.

## Supabase Setup

This repo includes a production bootstrap SQL migration at [supabase/migrations/20260422090000_init_fitcheck.sql](/C:/Users/Simon/Desktop/Fitcheck/supabase/migrations/20260422090000_init_fitcheck.sql).

The migration creates:

- `public.fitcheck_analyses` for completed scan results
- `public.fitcheck_profiles` for generated Look/Fit benchmark brief snapshots

Recommended setup flow:

1. Create a Supabase project.
2. Open the SQL editor and run the migration file.
3. Copy these values into both Vercel and your local `.env.local`:
   `NEXT_PUBLIC_SUPABASE_URL`
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   `SUPABASE_SERVICE_ROLE_KEY`

The current app writes to Supabase only from server routes. There is no public read/write policy yet because the UI does not expose history screens yet.

## Vercel Deployment

1. Log into Vercel:

```bash
npx vercel@latest login
```

2. Link or create the project from the repo root:

```bash
npx vercel@latest
```

3. Add environment variables in Vercel:

```bash
npx vercel@latest env add OPENAI_API_KEY production
npx vercel@latest env add OPENAI_API_KEY preview
npx vercel@latest env add OPENAI_API_KEY development
```

If you want persistence enabled, also add:

```bash
npx vercel@latest env add NEXT_PUBLIC_SUPABASE_URL production
npx vercel@latest env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
npx vercel@latest env add SUPABASE_SERVICE_ROLE_KEY production
```

Repeat those for `preview` and `development` as needed.

4. Deploy to production:

```bash
npx vercel@latest --prod
```

## Verification

Run these before calling the repo deployment-ready:

```bash
npm run typecheck
npm run build
```

## Notes

- The AI routes explicitly use `runtime = "nodejs"` and `maxDuration = 60` for Vercel.
- Supabase persistence is best-effort. If inserts fail, the fitcheck response still returns to the user.
