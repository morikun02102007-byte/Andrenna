# Andrenna — Gentle No-Newsfeed Social Network

Andrenna is a calm, safe, text-first social network powered by an **AI Intent Graph**. It is designed especially for introverts, socially anxious or quiet people, those who feel misunderstood or excluded offline, LGBTQ+ members, deaf or mute individuals who communicate naturally through text, and anyone seeking judgment-free connection online.

There are **zero public like buttons**, **zero follower counts**, **zero view counters**, **zero infinite scrolling feeds**, and **zero forced voice/video calls**.

---

## Key Features

- **No-Newsfeed Philosophy & Accessible Design**: High-contrast light canvas (`#FAFAFA` / `#FFFFFF`), deep ink text (`#111111`), and warm yellow (`#FACC15` / `#EAB308`) highlights.
- **Comfort & Identity Preferences**: Interactive tags including `Text-First`, `Deaf / Mute Friendly`, `LGBTQ+`, `Quiet / Introvert`, `Slow Pace`, `Night Owl`, and `Safe Space`.
- **12-Hour Ephemeral Signals**: Gentle status rings at the top of the workspace with no view counts or public likes. Clicking a Signal opens a calm card where you can start a private 1-on-1 text session directly.
- **AI Companion & Intent Graph (`/api/assistant`)**: Bilingual (English & Vietnamese) Gemini companion (`gemini-2.5-flash`) that listens empathetically, infers connection intents (`seeking`, `offering`, `pace`, `icebreaker`), and surfaces up to 5 complementary **Kindred Matches** with compatibility `%` and reason. Includes a built-in smart fallback when `GEMINI_API_KEY` is absent.
- **Realtime 1-on-1 Text Sessions**: Powered by Supabase Realtime (`session_messages`), complete with a gentle icebreaker prompt, session switcher, and **Close Session** button that increments `completed_connections`.
- **Instant Demo Seeding**: Click **Seed 6 Demo Members** in your profile sidebar (or **Me** tab on mobile) to populate 6 inclusive member profiles, 12-hour Signals, and active intents for immediate testing.
- **Responsive Layout**:
  - **Desktop (`>= 768px`)**: 3-column `h-screen` workspace (26% Profile & Comfort Tags · 42% Signals & AI Companion · 32% Realtime 1-on-1 Chat).
  - **Mobile (`< 768px`)**: 3 bottom navigation tabs (`Home`, `Chats`, `Me`) with ≥44px touch targets.

---

## Environment Variables

Configure these 3 environment variables in `.env` (or in your hosting platform's Secrets / Environment settings):

1. `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase Project URL (e.g., `https://your-project-ref.supabase.co`)
2. `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Your Supabase Project publishable key
3. `GEMINI_API_KEY` — Your Google Gemini API key (used server-side in `/api/assistant`; if omitted, the app uses a built-in bilingual empathetic fallback)

> **Note:** If `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are not yet set, Andrenna automatically runs in local preview mode (using browser `localStorage` + `BroadcastChannel` realtime sync) so you can test the entire experience right away.

---

## Supabase Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard.
3. Copy the entire contents of `supabase/schema.sql` and click **Run**. This creates:
   - `profiles`
   - `signals`
   - `intents`
   - `intent_matches`
   - `session_messages` (with Supabase Realtime enabled)
   - Permissive MVP Row-Level Security (`RLS`) policies on all 5 tables.
4. In **Authentication → Providers → Email**, ensure Email Auth is enabled. (For instant MVP testing without email verification delays, you may disable **Confirm email** in **Authentication → Sign In / Providers → Email**.)
5. Copy your Project URL and Publishable Key from **Project Settings → API Keys** into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

> **Troubleshooting (`Could not find the table 'public.profiles' in the schema cache`):** Make sure you ran `supabase/schema.sql` on the **exact same** Supabase project matching `NEXT_PUBLIC_SUPABASE_URL`, and execute `notify pgrst, 'reload schema';` in the SQL Editor (already included at the end of `supabase/schema.sql`).

---

## Local Development & Deployment

```bash
# Install dependencies
npm install

# Run full-stack dev server on http://localhost:3000
npm run dev

# Type-check
npm run lint

# Build production bundle
npm run build

# Start production server
npm start
```
