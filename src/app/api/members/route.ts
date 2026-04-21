import { NextRequest, NextResponse } from "next/server";
import { ensureDb, getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
];

export async function GET() {
  try {
    await ensureDb();
    const sql = getDb();
    const rows = await sql`
      SELECT id, name, emoji, color, created_at
      FROM fet_members
      ORDER BY created_at ASC, id ASC
    `;
    return NextResponse.json({ members: rows });
  } catch (err) {
    console.error("GET /api/members failed:", err);
    return NextResponse.json(
      { error: "Failed to load members" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const emoji = typeof body?.emoji === "string" ? body.emoji.trim() : "🙂";
    const color = typeof body?.color === "string" ? body.color.trim() : "";

    if (!name || name.length > 40) {
      return NextResponse.json(
        { error: "Name is required (max 40 chars)" },
        { status: 400 }
      );
    }

    const emojiClean = emoji.slice(0, 8) || "🙂";
    const colorClean = /^#[0-9a-fA-F]{6}$/.test(color)
      ? color
      : COLORS[Math.floor(Math.random() * COLORS.length)];

    await ensureDb();
    const sql = getDb();
    const rows = await sql`
      INSERT INTO fet_members (name, emoji, color)
      VALUES (${name}, ${emojiClean}, ${colorClean})
      RETURNING id, name, emoji, color, created_at
    `;
    return NextResponse.json({ member: rows[0] });
  } catch (err) {
    console.error("POST /api/members failed:", err);
    return NextResponse.json(
      { error: "Failed to add member" },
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
    await sql`DELETE FROM fet_members WHERE id = ${id}`;
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/members failed:", err);
    return NextResponse.json(
      { error: "Failed to delete member" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const id = Number(body?.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    }
    const name = typeof body?.name === "string" ? body.name.trim() : null;
    const emoji = typeof body?.emoji === "string" ? body.emoji.trim() : null;
    const color = typeof body?.color === "string" ? body.color.trim() : null;

    if (name !== null && (!name || name.length > 40)) {
      return NextResponse.json({ error: "Invalid name" }, { status: 400 });
    }
    if (color !== null && color && !/^#[0-9a-fA-F]{6}$/.test(color)) {
      return NextResponse.json({ error: "Invalid color" }, { status: 400 });
    }

    await ensureDb();
    const sql = getDb();
    const rows = await sql`
      UPDATE fet_members
      SET
        name = COALESCE(${name}, name),
        emoji = COALESCE(${emoji}, emoji),
        color = COALESCE(${color}, color)
      WHERE id = ${id}
      RETURNING id, name, emoji, color, created_at
    `;
    if (rows.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ member: rows[0] });
  } catch (err) {
    console.error("PATCH /api/members failed:", err);
    return NextResponse.json(
      { error: "Failed to update member" },
      { status: 500 }
    );
  }
}
