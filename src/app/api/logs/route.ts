import { NextRequest, NextResponse } from "next/server";
import { ensureDb, getDb, MOOD_IDS } from "@/lib/db";
import { isValidIsoDate, isoDaysAgo, todayISO } from "@/lib/dates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await ensureDb();
    const sql = getDb();

    const memberIdRaw = req.nextUrl.searchParams.get("member_id");
    const dateRaw = req.nextUrl.searchParams.get("date");
    const daysRaw = req.nextUrl.searchParams.get("days");

    const memberId = memberIdRaw ? Number(memberIdRaw) : null;
    if (memberIdRaw && (!Number.isInteger(memberId) || (memberId ?? 0) <= 0)) {
      return NextResponse.json({ error: "Invalid member_id" }, { status: 400 });
    }

    if (dateRaw) {
      if (!isValidIsoDate(dateRaw)) {
        return NextResponse.json({ error: "Invalid date" }, { status: 400 });
      }
      const rows = memberId
        ? await sql`
            SELECT id, member_id, log_date::text AS log_date, energy_level, mood, notes, sleep_hours, created_at, updated_at
            FROM fet_logs
            WHERE log_date = ${dateRaw} AND member_id = ${memberId}
            ORDER BY member_id ASC
          `
        : await sql`
            SELECT id, member_id, log_date::text AS log_date, energy_level, mood, notes, sleep_hours, created_at, updated_at
            FROM fet_logs
            WHERE log_date = ${dateRaw}
            ORDER BY member_id ASC
          `;
      return NextResponse.json({ logs: rows });
    }

    const days = Math.max(1, Math.min(365, Number(daysRaw) || 30));
    const since = isoDaysAgo(days - 1);

    const rows = memberId
      ? await sql`
          SELECT id, member_id, log_date::text AS log_date, energy_level, mood, notes, sleep_hours, created_at, updated_at
          FROM fet_logs
          WHERE log_date >= ${since} AND member_id = ${memberId}
          ORDER BY log_date DESC, member_id ASC
        `
      : await sql`
          SELECT id, member_id, log_date::text AS log_date, energy_level, mood, notes, sleep_hours, created_at, updated_at
          FROM fet_logs
          WHERE log_date >= ${since}
          ORDER BY log_date DESC, member_id ASC
        `;

    return NextResponse.json({ logs: rows });
  } catch (err) {
    console.error("GET /api/logs failed:", err);
    return NextResponse.json({ error: "Failed to load logs" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const memberId = Number(body?.member_id);
    const energyLevel = Number(body?.energy_level);
    const mood = typeof body?.mood === "string" ? body.mood.trim() : "neutral";
    const notesRaw = typeof body?.notes === "string" ? body.notes : "";
    if (notesRaw.length > 500) {
      return NextResponse.json(
        { error: "notes too long (max 500)" },
        { status: 400 }
      );
    }
    const notes = notesRaw.trim();
    const logDateRaw =
      typeof body?.log_date === "string" && body.log_date
        ? body.log_date
        : todayISO();
    const sleepHoursRaw = body?.sleep_hours;

    if (!Number.isInteger(memberId) || memberId <= 0) {
      return NextResponse.json(
        { error: "Invalid member_id" },
        { status: 400 }
      );
    }
    if (
      !Number.isInteger(energyLevel) ||
      energyLevel < 1 ||
      energyLevel > 5
    ) {
      return NextResponse.json(
        { error: "energy_level must be 1-5" },
        { status: 400 }
      );
    }
    if (!MOOD_IDS.includes(mood)) {
      return NextResponse.json({ error: "Invalid mood" }, { status: 400 });
    }
    if (!isValidIsoDate(logDateRaw)) {
      return NextResponse.json({ error: "Invalid log_date" }, { status: 400 });
    }

    let sleepHours: number | null = null;
    if (sleepHoursRaw !== null && sleepHoursRaw !== undefined && sleepHoursRaw !== "") {
      const sh = Number(sleepHoursRaw);
      if (Number.isNaN(sh) || sh < 0 || sh > 24) {
        return NextResponse.json(
          { error: "sleep_hours must be 0-24" },
          { status: 400 }
        );
      }
      sleepHours = Math.round(sh * 100) / 100;
    }

    await ensureDb();
    const sql = getDb();

    // Verify member exists
    const m = await sql`SELECT id FROM fet_members WHERE id = ${memberId}`;
    if (m.length === 0) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const rows = await sql`
      INSERT INTO fet_logs (member_id, log_date, energy_level, mood, notes, sleep_hours)
      VALUES (${memberId}, ${logDateRaw}, ${energyLevel}, ${mood}, ${notes}, ${sleepHours})
      ON CONFLICT (member_id, log_date) DO UPDATE
      SET energy_level = EXCLUDED.energy_level,
          mood = EXCLUDED.mood,
          notes = EXCLUDED.notes,
          sleep_hours = EXCLUDED.sleep_hours,
          updated_at = NOW()
      RETURNING id, member_id, log_date::text AS log_date, energy_level, mood, notes, sleep_hours, created_at, updated_at
    `;
    return NextResponse.json({ log: rows[0] });
  } catch (err) {
    console.error("POST /api/logs failed:", err);
    return NextResponse.json(
      { error: "Failed to save log" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = Number(req.nextUrl.searchParams.get("id"));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    }
    await ensureDb();
    const sql = getDb();
    await sql`DELETE FROM fet_logs WHERE id = ${id}`;
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/logs failed:", err);
    return NextResponse.json(
      { error: "Failed to delete log" },
      { status: 500 }
    );
  }
}
