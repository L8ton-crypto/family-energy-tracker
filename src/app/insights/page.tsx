"use client";

import { useEffect, useState } from "react";
import Nav from "@/components/Nav";
import type { MemberInsight } from "@/lib/types";

interface FamilyStats {
  avg: number | null;
  totalLogs: number;
  yesterdayAvg: number | null;
}

const TREND_ICON: Record<string, string> = {
  up: "📈",
  down: "📉",
  flat: "➡️",
  unknown: "•",
};

const TREND_LABEL: Record<string, string> = {
  up: "Trending up",
  down: "Trending down",
  flat: "Steady",
  unknown: "Not enough data",
};

export default function InsightsPage() {
  const [insights, setInsights] = useState<MemberInsight[]>([]);
  const [family, setFamily] = useState<FamilyStats>({
    avg: null,
    totalLogs: 0,
    yesterdayAvg: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/insights?days=30");
        if (!res.ok) throw new Error("Failed to load insights");
        const data = await res.json();
        setInsights(data.insights || []);
        setFamily(data.family || { avg: null, totalLogs: 0, yesterdayAvg: null });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <h1 className="text-2xl sm:text-3xl font-bold">Insights</h1>
        <p className="text-sm text-zinc-500">Last 30 days</p>

        {error && (
          <div className="p-3 bg-red-950/50 border border-red-800 rounded-lg text-sm text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-zinc-500">Loading...</div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              <StatCard
                label="Family avg"
                value={family.avg != null ? family.avg.toFixed(1) : "-"}
                hint="/ 5"
              />
              <StatCard
                label="Total check-ins"
                value={String(family.totalLogs)}
              />
              <StatCard
                label="Yesterday"
                value={family.yesterdayAvg != null ? family.yesterdayAvg.toFixed(1) : "-"}
                hint="/ 5"
              />
            </div>

            {insights.length === 0 ? (
              <div className="text-center py-12 text-zinc-500">
                No members yet. Add one to get started.
              </div>
            ) : (
              <div className="space-y-3">
                {insights.map((i) => (
                  <div
                    key={i.member.id}
                    className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-xl"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div
                        className="h-10 w-10 rounded-full flex items-center justify-center text-xl"
                        style={{
                          background: `${i.member.color}30`,
                          border: `2px solid ${i.member.color}`,
                        }}
                      >
                        {i.member.emoji}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold">{i.member.name}</h3>
                        <p className="text-xs text-zinc-500">
                          {TREND_ICON[i.trend]} {TREND_LABEL[i.trend]}
                        </p>
                      </div>
                      {i.streakDays > 0 && (
                        <div className="text-right">
                          <div className="text-base font-bold text-orange-400">
                            🔥 {i.streakDays}
                          </div>
                          <div className="text-[10px] text-zinc-500">
                            day streak
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <Stat
                        label="7-day avg"
                        value={i.avg7 != null ? `${i.avg7.toFixed(1)} / 5` : "-"}
                        sub={`${i.count7} check-in${i.count7 !== 1 ? "s" : ""}`}
                      />
                      <Stat
                        label="30-day avg"
                        value={i.avg30 != null ? `${i.avg30.toFixed(1)} / 5` : "-"}
                        sub={`${i.count30} check-in${i.count30 !== 1 ? "s" : ""}`}
                      />
                      <Stat
                        label="Best day"
                        value={i.bestDay || "-"}
                        sub={
                          i.bestDayAvg != null
                            ? `${i.bestDayAvg.toFixed(1)} avg`
                            : "need more data"
                        }
                        color="text-green-400"
                      />
                      <Stat
                        label="Toughest day"
                        value={i.worstDay || "-"}
                        sub={
                          i.worstDayAvg != null
                            ? `${i.worstDayAvg.toFixed(1)} avg`
                            : "need more data"
                        }
                        color="text-orange-400"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="p-4 bg-blue-950/30 border border-blue-900/50 rounded-xl text-xs text-blue-200">
              <div className="font-semibold mb-1">How to read this</div>
              <p className="text-blue-300/80 leading-relaxed">
                Trends compare the last 7 days to the 7 before. &quot;Toughest day&quot; is the weekday with the lowest average energy, useful for planning light-weight days around it. Best/worst needs at least 2 check-ins per weekday to show up.
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl">
      <div className="text-[10px] uppercase tracking-wide text-zinc-500 font-medium">
        {label}
      </div>
      <div className="text-xl sm:text-2xl font-bold mt-1">
        {value}
        {hint && <span className="text-xs text-zinc-500 font-normal ml-1">{hint}</span>}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  color = "text-white",
}: {
  label: string;
  value: string;
  sub?: string;
  color?: string;
}) {
  return (
    <div className="p-2 bg-zinc-950/50 rounded-lg">
      <div className="text-[10px] uppercase tracking-wide text-zinc-500">
        {label}
      </div>
      <div className={`font-semibold ${color}`}>{value}</div>
      {sub && <div className="text-[10px] text-zinc-500">{sub}</div>}
    </div>
  );
}
