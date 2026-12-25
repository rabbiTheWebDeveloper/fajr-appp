import type { LeaderboardData, Timeframe } from "@/lib/teacher-leaderboard";
import type { MIconName } from "@/ui";

/** GET /api/teacher-portal/teacher-leaderboard?timeframe=… */
export const LEADERBOARD_PATH = "/api/teacher-portal/teacher-leaderboard";

export interface LeaderboardReply {
  success?: boolean;
  message?: string;
  data?: LeaderboardData;
}

interface TimeframeTab {
  key: Timeframe;
  label: string;
  bangla: string;
  /** "Top instructors {phrase}", "Your rank {phrase}" */
  phrase: string;
  icon: MIconName;
  /** The filled tab, dark enough for white text in both themes */
  color: string;
}

export const TIMEFRAME_TABS: TimeframeTab[] = [
  { key: "today", label: "Today", bangla: "আজকের সেরা", phrase: "today", icon: "clock-outline", color: "#047857" },
  { key: "7days", label: "Last 7 Days", bangla: "গত ৭ দিন", phrase: "in the last 7 days", icon: "fire", color: "#b45309" },
  { key: "thisMonth", label: "This Month", bangla: "এই মাস", phrase: "this month", icon: "calendar-month", color: "#0369a1" },
  { key: "previousMonth", label: "Previous Month", bangla: "গত মাস", phrase: "last month", icon: "trophy", color: "#4f46e5" },
];

export const timeframeIndex = (key: Timeframe) => TIMEFRAME_TABS.findIndex((tab) => tab.key === key);

export const phraseOf = (key: Timeframe) => (TIMEFRAME_TABS.find((tab) => tab.key === key) ?? TIMEFRAME_TABS[0]).phrase;

/** "1 class", "5 classes", "2 points" */
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : word.endsWith("s") ? "es" : "s"}`;
