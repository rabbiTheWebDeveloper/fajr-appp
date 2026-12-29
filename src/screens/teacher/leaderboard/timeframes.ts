import type { LeaderboardData, Timeframe } from "@/lib/teacher-leaderboard";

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
  /** "Nobody has a rank {phrase}" */
  phrase: string;
}

export const TIMEFRAME_TABS: TimeframeTab[] = [
  { key: "today", label: "Today", phrase: "today" },
  { key: "7days", label: "Last 7 days", phrase: "in the last 7 days" },
  { key: "thisMonth", label: "This month", phrase: "this month" },
  { key: "previousMonth", label: "Last month", phrase: "last month" },
];

export const timeframeIndex = (key: Timeframe) => TIMEFRAME_TABS.findIndex((tab) => tab.key === key);

export const phraseOf = (key: Timeframe) => (TIMEFRAME_TABS.find((tab) => tab.key === key) ?? TIMEFRAME_TABS[0]).phrase;

/** "1 class", "5 classes", "2 points" */
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : word.endsWith("s") ? "es" : "s"}`;
