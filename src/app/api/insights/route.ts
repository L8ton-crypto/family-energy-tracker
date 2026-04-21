import { NextRequest, NextResponse } from "next/server";
import { ensureDb, getDb } from "@/lib/db";
import { isoDaysAgo, dayOfWeek, DAY_NAMES } from "@/lib/dates";
import type { EnergyLog, Member, MemberInsight } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function avg(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sum = nums.reduce((a, b) => a + b, 0);
  return Math.round((sum / nums.length) * 100) / 100;
}

function analyseMember(member: Member, logs: EnergyLog[]): MemberInsight {
  const last7cutoff = isoDaysAgo(6);
  const last7 = logs.filter((l) => l.log_date >= last7cutoff);
  const last30 = logs;

  const avg7 = avg(last7.map((l) => l.energy_level));
  const avg30 = avg(last30.map((l) => l.energy_level));

  // Best/worst day of week (needs at least 2 samples in that day for reliability)
  const byDay: Record<number, number[]> = {};
  for (const l of logs) {
    const d = dayOfWeek(l.log_date);
    (byDay[d] ||= []).push(l.energy_level);
  }
  let bestDay: string | null = null;
  let worstDay: string | null = null;
  let bestDayAvg: number | null = null;
  let worstDayAvg: number | null = null;
  for (let d = 0; d < 7; d++) {
    const samples = byDay[d];
    if (!samples || samples.length < 2) continue;
    const a = avg(samples);
    if (a === null) continue;
    if (bestDayAvg === null || a > bestDayAvg) {
      bestDayAvg = a;
      bestDay = DAY_NAMES[d];
    }
    if (worstDayAvg === null || a < worstDayAvg) {
      worstDayAvg = a;
      worstDay = DAY_NAMES[d];
    }
  }
  // Only surface best/worst if there's a meaningful gap between them
  if (
    bestDayAvg !== null &&
    worstDayAvg !== null &&
    bestDayAvg - worstDayAvg < 0.25
  ) {
    bestDay = null;
    worstDay = null;
    bestDayAvg = null;
    worstDayAvg = null;
  }

  // Streak: consecutive days logged ending today or yesterday
  const logged = new Set(logs.map((l) => l.log_date));
  let streak = 0;
  for (let i = 0; i < 60; i++) {
    const d = isoDaysAgo(i);
    if (logged.has(d)) {
      streak++;
    } else if (i === 0) {
      // allow skipping today only
      continue;
    } else {
      break;
    }
  }

  // Trend: compare last 7 to previous 7
  const prev7cutoff = isoDaysAgo(13);
  const prev7 = logs.filter(
    (l) => l.log_date >= prev7cutoff && l.log_date < last7cutoff
  );
  const prev7Avg = avg(prev7.map((l) => l.energy_level));
  let trend: MemberInsight["trend"] = "unknown";
  if (avg7 !== null && prev7Avg !== null) {
    const diff = avg7 - prev7Avg;
    if (diff > 0.3) trend = "up";
    else if (diff < -0.3) trend = "down";
    else trend = "flat";
  }

  return {
    member,
    avg7,
    avg30,
    count7: last7.length,
    count30: last30.length,
    bestDay,
    worstDay,
    bestDayAvg,
    worstDayAvg,
    streakDays: streak,
    trend,
  };
}

export async function GET(req: NextRequest) {
  try {
    const daysRaw = req.nextUrl.searchParams.get("days");
    const days = Math.max(7, Math.min(90, Number(daysRaw) || 30));

    await ensureDb();
    const sql = getDb();

    const members = (await sql`
      SELECT id, name, emoji, color, created_at
      FROM fet_members
      ORDER BY created_at ASC, id ASC
    `) as unknown as Member[];

    const since = isoDaysAgo(days - 1);
    const logs = (await sql`
      SELECT id, member_id, log_date::text AS log_date, energy_level, mood, notes, sleep_hours, created_at, updated_at
      FROM fet_logs
      WHERE log_date >= ${since}
      ORDER BY log_date DESC
    `) as unknown as EnergyLog[];

    const byMember: Record<number, EnergyLog[]> = {};
    for (const l of logs) {
      (byMember[l.member_id] ||= []).push(l);
    }

    const insights = members.map((m) =>
      analyseMember(m, byMember[m.id] || [])
    );

    // Family-wide
    const allEnergies = logs.map((l) => l.energy_level);
    const familyAvg = avg(allEnergies);

    // Predict today: average of yesterday's family energy if available
    const yIso = isoDaysAgo(1);
    const yLogs = logs.filter((l) => l.log_date === yIso);
    const yesterdayAvg = avg(yLogs.map((l) => l.energy_level));

    return NextResponse.json({
      insights,
      family: {
        avg: familyAvg,
        totalLogs: logs.length,
        yesterdayAvg,
      },
    });
  } catch (err) {
    console.error("GET /api/insights failed:", err);
    return NextResponse.json(
      { error: "Failed to compute insights" },
      { status: 500 }
    );
  }
}
