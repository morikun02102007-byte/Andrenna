# Andrenna — Gentle Text-First Social Network

Andrenna is a calm, safe, text-first social network powered by an **AI Intent Graph**. It is designed especially for introverts, socially anxious or quiet people, those who feel misunderstood or excluded offline, LGBTQ+ members, deaf or mute individuals who communicate naturally through text, and anyone seeking judgment-free connection online.

There are **zero public like buttons**, **zero follower counts**, **zero view counters**, **zero scrolling feeds**, and **zero forced voice/video calls**.

---

## Key Features

- **Calm Minimal Design**: High-contrast light & dark monochrome canvas.
- **Comfort & Identity Preferences**: Interactive tags including `Ưu tiên nhắn tin`, `Thân thiện Khiếm thính`, `LGBTQ+`, `Hướng nội / Yên tĩnh`, `Nhịp độ chậm`, `Cú đêm`, and `Không gian an toàn`.
- **12-Hour Signals**: Rich ephemeral 12-hour Signals with photos, text layers, ambient/custom music, filters, effects, and stickers—no likes or view counts.
- **AI Assistant & Intent Graph (`/api/assistant`)**: Gentle empathetic AI Assistant that infers connection intents, shows tailored life-need cards, and guides 1-on-1 connections cleanly.
- **Realtime 1-on-1 Text Sessions**: Powered by Supabase Realtime (`session_messages`), complete with opening context, icebreaker, and session closing.

---

## Environment Variables

Configure these 3 environment variables in `.env` (or in your hosting platform's Secrets / Environment settings):

1. `NEXT_PUBLIC_SUPABASE_URL` — Your Supabase Project URL (e.g., `https://your-project-ref.supabase.co`)
2. `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Your Supabase Project publishable key
3. `GROQ_API_KEY` — Your Groq.com API key (used server-side via `https://api.groq.com/openai/v1/chat/completions` for `/api/assistant` and `/api/community/*`)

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
