export interface Member {
  id: number;
  name: string;
  emoji: string;
  color: string;
  created_at: string;
}

export interface EnergyLog {
  id: number;
  member_id: number;
  log_date: string;
  energy_level: number;
  mood: string;
  notes: string;
  sleep_hours: number | null;
  created_at: string;
  updated_at: string;
}

export interface MemberInsight {
  member: Member;
  avg7: number | null;
  avg30: number | null;
  count7: number;
  count30: number;
  bestDay: string | null;
  worstDay: string | null;
  bestDayAvg: number | null;
  worstDayAvg: number | null;
  streakDays: number;
  trend: "up" | "down" | "flat" | "unknown";
}
