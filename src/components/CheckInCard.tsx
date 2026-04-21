"use client";

import { useState } from "react";
import EnergyPicker from "./EnergyPicker";
import MoodPicker from "./MoodPicker";
import type { Member, EnergyLog } from "@/lib/types";
import { MOODS } from "@/lib/db";

interface Props {
  member: Member;
  logDate: string;
  existingLog: EnergyLog | null;
  onSaved: () => void;
  onDelete?: (memberId: number) => void;
}

export default function CheckInCard({
  member,
  logDate,
  existingLog,
  onSaved,
  onDelete,
}: Props) {
  const [energy, setEnergy] = useState<number | null>(
    existingLog?.energy_level ?? null
  );
  const [mood, setMood] = useState<string>(existingLog?.mood ?? "neutral");
  const [sleep, setSleep] = useState<string>(
    existingLog?.sleep_hours != null ? String(existingLog.sleep_hours) : ""
  );
  const [notes, setNotes] = useState<string>(existingLog?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const currentMood = MOODS.find((m) => m.id === mood);

  async function save() {
    if (energy == null) {
      setError("Pick an energy level first");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          member_id: member.id,
          log_date: logDate,
          energy_level: energy,
          mood,
          notes,
          sleep_hours: sleep === "" ? null : Number(sleep),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to save");
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="rounded-2xl bg-zinc-900/70 border p-4 sm:p-5 shadow-sm"
      style={{ borderColor: `${member.color}40` }}
    >
      <div className="flex items-center gap-3 mb-4">
        <div
          className="h-11 w-11 rounded-full flex items-center justify-center text-2xl"
          style={{ background: `${member.color}30`, border: `2px solid ${member.color}` }}
        >
          {member.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-semibold truncate">{member.name}</h2>
          <p className="text-xs text-zinc-500">
            {existingLog
              ? `Logged ${currentMood?.emoji ?? ""} energy ${existingLog.energy_level}/5`
              : "Not logged yet"}
          </p>
        </div>
        {onDelete && (
          <button
            onClick={() => {
              if (confirm(`Remove ${member.name}? All their logs will be deleted.`)) {
                onDelete(member.id);
              }
            }}
            className="text-xs text-zinc-500 hover:text-red-400 px-2 py-1"
            aria-label={`Remove ${member.name}`}
          >
            ✕
          </button>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs text-zinc-400 mb-2 font-medium">
            Energy
          </label>
          <EnergyPicker value={energy} onChange={setEnergy} disabled={saving} />
        </div>
        <div>
          <label className="block text-xs text-zinc-400 mb-2 font-medium">
            Mood
          </label>
          <MoodPicker value={mood} onChange={setMood} disabled={saving} />
        </div>

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="text-xs text-zinc-500 hover:text-zinc-300"
        >
          {expanded ? "- Less" : "+ Sleep & notes"}
        </button>

        {expanded && (
          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Sleep (hours)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="24"
                value={sleep}
                onChange={(e) => setSleep(e.target.value)}
                placeholder="e.g. 7.5"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-700 rounded-lg text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value.slice(0, 500))}
                placeholder="Anything worth remembering..."
                rows={2}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-700 rounded-lg text-sm focus:border-blue-500 focus:outline-none resize-none"
              />
              <p className="text-[10px] text-zinc-600 mt-1">{notes.length}/500</p>
            </div>
          </div>
        )}

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="button"
          onClick={save}
          disabled={saving || !energy}
          className="w-full py-2.5 rounded-lg font-medium text-sm text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ background: member.color }}
        >
          {saving ? "Saving..." : existingLog ? "Update check-in" : "Save check-in"}
        </button>
      </div>
    </div>
  );
}
