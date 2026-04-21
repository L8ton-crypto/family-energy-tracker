# Pulse - Family Energy Level Tracker

Daily mood and energy tracking for each family member. Spot patterns, predict rough days, plan around everyone's rhythm.

## Features

- Quick daily check-in per family member: energy 1-5, mood emoji, optional sleep hours, optional note
- 30-day heatmap view per member
- Weekly insights: best and worst day of week per person, 7-day and 30-day averages, streaks
- Dark mode, mobile-first
- No account, local family setup

## Stack

- Next.js 16 + React 19 + TypeScript
- Tailwind CSS v4
- Neon Postgres (@neondatabase/serverless)
- Vercel analytics + speed insights
- Deployed on Vercel

## Env

- `DATABASE_URL` - Neon connection string

## Schema

Tables:
- `fet_members` - id, name, emoji, color, created_at
- `fet_logs` - id, member_id (FK), log_date, energy_level 1-5, mood, notes, sleep_hours, created_at
