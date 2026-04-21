"use client";

import { useEffect, useState, useCallback } from "react";
import Nav from "@/components/Nav";
import CheckInCard from "@/components/CheckInCard";
import AddMemberForm from "@/components/AddMemberForm";
import Heatmap from "@/components/Heatmap";
import type { Member, EnergyLog } from "@/lib/types";
import { todayISO, formatDatePretty, isoDaysAgo, isValidIsoDate } from "@/lib/dates";

export default function HomePage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [todayLogs, setTodayLogs] = useState<EnergyLog[]>([]);
  const [heatmapLogs, setHeatmapLogs] = useState<EnergyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logDate, setLogDate] = useState<string>(todayISO());

  const loadMembersAndHeatmap = useCallback(async (signal?: AbortSignal) => {
    setError(null);
    try {
      const [mRes, hRes] = await Promise.all([
        fetch("/api/members", { signal }),
        fetch(`/api/logs?days=30`, { signal }),
      ]);
      if (!mRes.ok) throw new Error("Failed to load members");
      if (!hRes.ok) throw new Error("Failed to load history");
      const mData = await mRes.json();
      const hData = await hRes.json();
      setMembers(mData.members || []);
      setHeatmapLogs(hData.logs || []);
      if (!mData.members || mData.members.length === 0) setShowAdd(true);
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDayLogs = useCallback(
    async (date: string, signal?: AbortSignal) => {
      try {
        const res = await fetch(`/api/logs?date=${date}`, { signal });
        if (!res.ok) throw new Error("Failed to load today's logs");
        const data = await res.json();
        setTodayLogs(data.logs || []);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed");
      }
    },
    []
  );

  const reloadAll = useCallback(async () => {
    await Promise.all([loadMembersAndHeatmap(), loadDayLogs(logDate)]);
  }, [loadMembersAndHeatmap, loadDayLogs, logDate]);

  useEffect(() => {
    const ctrl = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMembersAndHeatmap(ctrl.signal);
    return () => ctrl.abort();
  }, [loadMembersAndHeatmap]);

  useEffect(() => {
    const ctrl = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDayLogs(logDate, ctrl.signal);
    return () => ctrl.abort();
  }, [loadDayLogs, logDate]);

  async function removeMember(id: number) {
    try {
      const res = await fetch(`/api/members?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to remove");
      await reloadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    }
  }

  const isToday = logDate === todayISO();
  const todayStr = formatDatePretty(logDate);

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold">
              {isToday ? "Today's check-in" : todayStr}
            </h1>
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  const diff = getDaysDiff(logDate);
                  if (diff < 365) setLogDate(isoDaysAgo(diff + 1));
                }}
                disabled={getDaysDiff(logDate) >= 365}
                className="h-9 w-9 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Previous day"
              >
                &lt;
              </button>
              <input
                type="date"
                value={logDate}
                max={todayISO()}
                onChange={(e) => {
                  if (isValidIsoDate(e.target.value)) setLogDate(e.target.value);
                }}
                className="px-2 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs"
              />
              <button
                onClick={() => {
                  const diff = getDaysDiff(logDate);
                  if (diff > 0) setLogDate(isoDaysAgo(diff - 1));
                }}
                disabled={isToday}
                className="h-9 w-9 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Next day"
              >
                &gt;
              </button>
            </div>
          </div>
          <p className="text-sm text-zinc-500">
            {isToday ? formatDatePretty(todayISO()) : "Viewing past day"}
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-950/50 border border-red-800 rounded-lg text-sm text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-zinc-500">Loading...</div>
        ) : (
          <>
            {members.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {members.map((m) => {
                  const log = todayLogs.find((l) => l.member_id === m.id) || null;
                  return (
                    <CheckInCard
                      key={`${m.id}-${logDate}-${log?.updated_at ?? "new"}`}
                      member={m}
                      logDate={logDate}
                      existingLog={log}
                      onSaved={reloadAll}
                      onDelete={removeMember}
                    />
                  );
                })}
              </div>
            )}

            {showAdd || members.length === 0 ? (
              <AddMemberForm
                onAdded={() => {
                  setShowAdd(false);
                  reloadAll();
                }}
              />
            ) : (
              <button
                onClick={() => setShowAdd(true)}
                className="w-full py-3 border-2 border-dashed border-zinc-700 hover:border-zinc-500 rounded-xl text-sm text-zinc-400 hover:text-white transition-colors"
              >
                + Add family member
              </button>
            )}

            {members.length > 0 && (
              <section className="mt-8">
                <h2 className="text-sm font-semibold text-zinc-300 mb-3">
                  Last 30 days per person
                </h2>
                <div className="space-y-4">
                  {members.map((m) => {
                    const ml = heatmapLogs.filter((l) => l.member_id === m.id);
                    return (
                      <div
                        key={m.id}
                        className="p-4 bg-zinc-900/50 border border-zinc-800 rounded-xl"
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-lg">{m.emoji}</span>
                          <span className="font-medium text-sm">{m.name}</span>
                          <span className="text-xs text-zinc-500 ml-auto">
                            {ml.length} check-in{ml.length !== 1 ? "s" : ""}
                          </span>
                        </div>
                        <Heatmap logs={ml} days={30} />
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
        <footer className="pt-8 pb-4 text-center text-xs text-zinc-600">
          Pulse - part of the Arc Forge portfolio
        </footer>
      </main>
    </div>
  );
}

function getDaysDiff(iso: string): number {
  const today = todayISO();
  const [y1, m1, d1] = today.split("-").map(Number);
  const [y2, m2, d2] = iso.split("-").map(Number);
  const t = new Date(y1, m1 - 1, d1).getTime();
  const o = new Date(y2, m2 - 1, d2).getTime();
  return Math.round((t - o) / 86400000);
}
