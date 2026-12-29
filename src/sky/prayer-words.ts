import type { PrayerTimeSchedule } from "@/lib/islamic-data";
import { bnPartOfDay } from "@/lib/bangla-date";
import { banglaDigits, formatTime12 } from "@/lib/format";
import type { IconName } from "@/ui";

export type PrayerLang = "en" | "bn";

interface PrayerWords {
  icon: IconName;
  en: string;
  bn: string;
  /** "মাগরিবের বাকি": the name as it stands before "left until" */
  bnOf: string;
}

export const PRAYER_WORDS: Record<keyof PrayerTimeSchedule, PrayerWords> = {
  fajr: { icon: "moon-stars", en: "Fajr", bn: "ফজর", bnOf: "ফজরের" },
  sunrise: { icon: "sun-horizon", en: "Sunrise", bn: "সূর্যোদয়", bnOf: "সূর্যোদয়ের" },
  dhuhr: { icon: "sun", en: "Dhuhr", bn: "যোহর", bnOf: "যোহরের" },
  asr: { icon: "cloud-sun", en: "Asr", bn: "আসর", bnOf: "আসরের" },
  maghrib: { icon: "sun-horizon", en: "Maghrib", bn: "মাগরিব", bnOf: "মাগরিবের" },
  isha: { icon: "moon", en: "Isha", bn: "এশা", bnOf: "এশার" },
};

/** "05:19" -> "5:19 AM", or "ভোর ৫:১৯" */
export function prayerTimeText(time: string, lang: PrayerLang): string {
  const text = formatTime12(time);
  if (lang === "en") return text;
  return `${bnPartOfDay(Number(time.split(":")[0]))} ${banglaDigits(text.replace(/\s*[AP]M$/i, ""))}`;
}

/** "1 h 16 m" / "১ ঘ ১৬ মি"; the last minute counts down in seconds */
export function timeLeftText(seconds: number, lang: PrayerLang): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const [hour, minute, second] = lang === "bn" ? ["ঘ", "মি", "সে"] : ["h", "m", "s"];
  const parts = h > 0 ? [[h, hour], [m, minute]] : m > 0 ? [[m, minute]] : [[seconds, second]];
  const text = parts.map(([n, unit]) => `${n} ${unit}`).join(" ");
  return lang === "bn" ? banglaDigits(text) : text;
}
