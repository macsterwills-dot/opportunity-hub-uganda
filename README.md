# Opportunity Hub Uganda

A mobile-friendly community platform connecting people in Uganda to jobs, small businesses and services.

## Features
- Browse job, business and service listings.
- Search by keyword and filter by category and location.
- Create an account with Supabase Auth.
- Submit listings for moderator review.
- Contact opportunity owners through WhatsApp.
- Supabase Row Level Security protects user profiles and listing submissions.

## Stack
- React + Vite
- Supabase Auth and Postgres
- Vercel deployment

## Environment variables
Set these in Vercel (Project Settings → Environment Variables):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (a Supabase publishable/anon key only; never use a service-role or secret key in the browser)

The current app includes the public Supabase project URL and publishable key as safe fallback values. Environment variables can override them.

## Local development
```bash
npm install
npm run dev
```

## Moderation
New listings are submitted with status `pending`. An admin or moderator must approve them in Supabase before they appear publicly. Do not expose service-role keys in the frontend.