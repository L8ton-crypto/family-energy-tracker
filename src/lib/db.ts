import { neon } from "@neondatabase/serverless";

let initialized = false;
let initPromise: Promise<void> | null = null;
let lastInitAttempt = 0;
const INIT_BACKOFF_MS = 15_000;

export function getDb() {
  return neon(process.env.DATABASE_URL!);
}

async function doInit(): Promise<void> {
  const sql = getDb();

  await sql`
    CREATE TABLE IF NOT EXISTS fet_members (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      emoji TEXT NOT NULL DEFAULT '🙂',
      color TEXT NOT NULL DEFAULT '#3b82f6',
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS fet_logs (
      id SERIAL PRIMARY KEY,
      member_id INTEGER NOT NULL REFERENCES fet_members(id) ON DELETE CASCADE,
      log_date DATE NOT NULL,
      energy_level INTEGER NOT NULL CHECK (energy_level BETWEEN 1 AND 5),
      mood TEXT NOT NULL DEFAULT 'neutral',
      notes TEXT DEFAULT '',
      sleep_hours NUMERIC(4,2),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(member_id, log_date)
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS fet_logs_member_date_idx
    ON fet_logs(member_id, log_date DESC)
  `;

  initialized = true;
}

export async function ensureDb(): Promise<void> {
  if (initialized) return;
  if (!initPromise) {
    const now = Date.now();
    if (now - lastInitAttempt < INIT_BACKOFF_MS) {
      throw new Error("Database unavailable - retry in a moment");
    }
    lastInitAttempt = now;
    initPromise = doInit().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export const MOODS = [
  { id: "excited", emoji: "🤩", label: "Excited" },
  { id: "happy", emoji: "😊", label: "Happy" },
  { id: "neutral", emoji: "😐", label: "Neutral" },
  { id: "tired", emoji: "😴", label: "Tired" },
  { id: "stressed", emoji: "😣", label: "Stressed" },
  { id: "sad", emoji: "😔", label: "Sad" },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];
export const MOOD_IDS = MOODS.map((m) => m.id) as readonly string[];
