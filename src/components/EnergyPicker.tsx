"use client";

interface Props {
  value: number | null;
  onChange: (v: number) => void;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
}

const LABELS = ["", "Drained", "Low", "OK", "Good", "Buzzing"];
const COLORS = [
  "",
  "bg-red-500/80 border-red-500",
  "bg-orange-500/80 border-orange-500",
  "bg-yellow-500/80 border-yellow-500",
  "bg-lime-500/80 border-lime-500",
  "bg-green-500/80 border-green-500",
];

export default function EnergyPicker({
  value,
  onChange,
  size = "md",
  disabled,
}: Props) {
  const btn =
    size === "sm"
      ? "h-10 w-10 text-sm"
      : size === "lg"
        ? "h-16 text-lg"
        : "h-14 text-base";
  return (
    <div className="grid grid-cols-5 gap-2 w-full">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = value === n;
        return (
          <button
            key={n}
            type="button"
            disabled={disabled}
            onClick={() => onChange(n)}
            aria-label={`Energy level ${n}: ${LABELS[n]}`}
            className={`${btn} rounded-lg border-2 font-semibold transition-all ${
              active
                ? `${COLORS[n]} text-white scale-105 shadow-lg`
                : "bg-zinc-800/50 border-zinc-700 text-zinc-400 hover:bg-zinc-800 hover:border-zinc-600"
            } disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <div className="flex flex-col items-center justify-center leading-tight">
              <span className="text-lg font-bold">{n}</span>
              <span className="text-[10px] opacity-90">{LABELS[n]}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
