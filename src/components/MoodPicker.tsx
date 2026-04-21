"use client";

import { MOODS } from "@/lib/db";

interface Props {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}

export default function MoodPicker({ value, onChange, disabled }: Props) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 w-full">
      {MOODS.map((m) => {
        const active = value === m.id;
        return (
          <button
            key={m.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(m.id)}
            aria-label={m.label}
            title={m.label}
            className={`h-12 rounded-lg border-2 text-2xl transition-all ${
              active
                ? "border-blue-500 bg-blue-500/20 scale-105"
                : "border-zinc-700 bg-zinc-800/50 hover:bg-zinc-800"
            } disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            {m.emoji}
          </button>
        );
      })}
    </div>
  );
}
