/**
 * The sky of each prayer window, from the top of the screen down to the horizon. It is the one bold element of the
 * app: the home pages, the prayer page, the wait before a class and the pages before sign-in open with it.
 */
export type SkyName = "fajr" | "day" | "asr" | "maghrib" | "isha";

interface SkyColors {
  colors: readonly [string, string, ...string[]];
  /** Where each colour sits, 0 (top) to 1 (horizon) */
  stops: readonly [number, number, ...number[]];
}

export const SKIES: Record<SkyName, SkyColors> = {
  fajr: { colors: ["#0B1A45", "#1B3070", "#3F5190", "#B98F9F", "#F3BE93"], stops: [0, 0.42, 0.68, 0.88, 1] },
  day: { colors: ["#1A478A", "#2A63A8", "#3F7BB9", "#9CC4E4", "#CBE1F0"], stops: [0, 0.5, 0.76, 0.92, 1] },
  asr: { colors: ["#1F4377", "#2F5A8A", "#50728F", "#CDB48C", "#F4D9A0"], stops: [0, 0.5, 0.76, 0.92, 1] },
  maghrib: { colors: ["#1A1F52", "#4A3468", "#8C4A68", "#DE7F5C", "#F7B870"], stops: [0, 0.44, 0.68, 0.88, 1] },
  isha: { colors: ["#050B1F", "#0B1A45", "#152A62", "#2A4381", "#41599A"], stops: [0, 0.5, 0.76, 0.92, 1] },
};
