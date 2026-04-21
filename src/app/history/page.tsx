"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import Nav from "@/components/Nav";
import type { Member, EnergyLog } from "@/lib/types";
import { lastNDates, formatDatePretty } from "@/lib/dates";
import { MOODS } from "@/lib/db";

const LEVEL_CLASSES: Record<number, string> = {
  0: "bg-zinc-800/60",
  1: "bg-red-500/70",
  2: "bg-orange-500/70",
  3: "bg-yellow-500/70",
  4: "bg-lime-500/70",
  5: "bg-green-500/80",
};

export default function HistoryPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [logs, setLogs] = useState<EnergyLog[]>([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [mRes, lRes] = await Promise.all([
        fetch("/api/members"),
        fetch(`/api/logs?days=${days}`),
      ]);
      if (!mRes.ok || !lRes.ok) throw new Error("Failed to load history");
      setMembers((await mRes.json()).members || []);
      setLogs((await lRes.json()).logs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const dates = useMemo(() => lastNDates(days).reverse(), [days]);
  const logMap = useMemo(() => {
    const m = new Map<string, EnergyLog>();
    for (const l of logs) m.set(`${l.member_id}:${l.log_date}`, l);
    return m;
  }, [logs]);
  function getLog(memberId: number, date: string): EnergyLog | null {
    return logMap.get(`${memberId}:${date}`) || null;
  }

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-bold">History</h1>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-sm"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={60}>Last 60 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>

        {error && (
          <div className="p-3 bg-red-950/50 border border-red-800 rounded-lg text-sm text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-zinc-500">Loading...</div>
        ) : members.length === 0 ? (
          <div className="text-center py-12 text-zinc-500">
            No members yet. Add one from Today.
          </div>
        ) : (
          <div className="overflow-x-auto -mx-4 px-4">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr>
                  <th className="text-left p-2 sticky left-0 bg-zinc-950 z-10 min-w-[120px]">
                    Date
                  </th>
                  {members.map((m) => (
                    <th key={m.id} className="p-2 text-center min-w-[80px]">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className="text-lg">{m.emoji}</span>
                        <span className="text-xs text-zinc-400 truncate max-w-[80px]">
                          {m.name}
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dates.map((d) => (
                  <tr
                    key={d}
                    className="border-t border-zinc-800 hover:bg-zinc-900/40"
                  >
                    <td className="p-2 text-zinc-400 sticky left-0 bg-zinc-950 z-10 whitespace-nowrap">
                      {formatDatePretty(d)}
                    </td>
                    {members.map((m) => {
                      const log = getLog(m.id, d);
                      const mood = log ? MOODS.find((x) => x.id === log.mood) : null;
                      return (
                        <td key={m.id} className="p-1 text-center">
                          {log ? (
                            <div
                              className={`${LEVEL_CLASSES[log.energy_level]} rounded-lg p-1.5 flex flex-col items-center`}
                              title={log.notes || undefined}
                            >
                              <span className="text-xs">{mood?.emoji ?? ""}</span>
                              <span className="text-[10px] font-bold text-white">
                                {log.energy_level}
                              </span>
                            </div>
                          ) : (
                            <div className="h-8 w-full rounded bg-zinc-800/40 border border-zinc-800" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
