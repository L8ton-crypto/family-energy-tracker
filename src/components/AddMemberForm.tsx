"use client";

import { useState } from "react";

interface Props {
  onAdded: () => void;
}

const EMOJIS = ["🙂", "👦", "👧", "👨", "👩", "🧒", "👶", "🧔", "👵", "👴", "🐶", "🐱"];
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

export default function AddMemberForm({ onAdded }: Props) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🙂");
  const [color, setColor] = useState("#3b82f6");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), emoji, color }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to add");
      }
      setName("");
      onAdded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 p-4 bg-zinc-900/60 rounded-xl border border-zinc-800">
      <h3 className="text-sm font-semibold text-zinc-300">Add family member</h3>
      <input
        type="text"
        placeholder="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={40}
        className="w-full px-3 py-2 bg-zinc-950 border border-zinc-700 rounded-lg text-sm focus:border-blue-500 focus:outline-none"
      />
      <div>
        <div className="text-xs text-zinc-500 mb-1">Emoji</div>
        <div className="flex flex-wrap gap-1">
          {EMOJIS.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => setEmoji(e)}
              className={`h-9 w-9 rounded-lg text-lg border-2 ${
                emoji === e
                  ? "border-blue-500 bg-blue-500/20"
                  : "border-zinc-700 bg-zinc-800/50 hover:bg-zinc-800"
              }`}
            >
              {e}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="text-xs text-zinc-500 mb-1">Colour</div>
        <div className="flex gap-2">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className={`h-8 w-8 rounded-full border-2 ${
                color === c ? "border-white" : "border-transparent"
              }`}
              style={{ background: c }}
              aria-label={`Colour ${c}`}
            />
          ))}
        </div>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={saving || !name.trim()}
        className="w-full py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-medium text-sm"
      >
        {saving ? "Adding..." : "Add member"}
      </button>
    </form>
  );
}
