"use client";

import { lastNDates, formatDatePretty, DAY_NAMES_SHORT, dayOfWeek } from "@/lib/dates";
import type { EnergyLog } from "@/lib/types";

interface Props {
  logs: EnergyLog[];
  days?: number;
}

const LEVEL_CLASSES: Record<number, string> = {
  0: "bg-zinc-800/60",
  1: "bg-red-500/70",
  2: "bg-orange-500/70",
  3: "bg-yellow-500/70",
  4: "bg-lime-500/70",
  5: "bg-green-500/80",
};

export default function Heatmap({ logs, days = 30 }: Props) {
  const dates = lastNDates(days);
  const byDate = new Map<string, EnergyLog>();
  for (const l of logs) byDate.set(l.log_date, l);

  return (
    <div className="w-full">
      <div className="flex gap-1 overflow-x-auto pb-2">
        {dates.map((d) => {
          const log = byDate.get(d);
          const level = log?.energy_level ?? 0;
          const dow = dayOfWeek(d);
          return (
            <div
              key={d}
              className="flex flex-col items-center gap-1 flex-shrink-0"
              title={`${formatDatePretty(d)}${log ? ` - Energy ${log.energy_level}/5` : " - no log"}`}
            >
              <div
                className={`h-8 w-6 sm:w-8 rounded ${LEVEL_CLASSES[level]} border border-zinc-700/50`}
                aria-label={`${d} energy ${level}`}
              />
              <span className="text-[9px] text-zinc-500">
                {DAY_NAMES_SHORT[dow][0]}
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2 mt-2 text-xs text-zinc-500">
        <span>Low</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className={`h-3 w-3 rounded ${LEVEL_CLASSES[n]}`} />
        ))}
        <span>High</span>
      </div>
    </div>
  );
}
