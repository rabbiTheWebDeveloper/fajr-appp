import { academyInstant, banglaDigits } from "@/lib/format";
import type { SlotDay } from "@/lib/teacher-slot-shared";

/** Dates in Bangla, for the pages before sign-in and the teachers' free times */
export const DAY_BN = ["রবিবার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"] as const;
export const DAY_BN_SHORT = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"] as const;
/** The days as the schedules name them */
export const SLOT_DAY_BN: Record<SlotDay, string> = { saturday: "শনিবার", sunday: "রবিবার", monday: "সোমবার", tuesday: "মঙ্গলবার", wednesday: "বুধবার", thursday: "বৃহস্পতিবার", friday: "শুক্রবার" };
/** The week as it runs in Bangladesh */
export const WEEK_BN: SlotDay[] = ["saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"];
export const MONTH_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"] as const;

/** 0 (Sunday) to 6 for a "YYYY-MM-DD" */
export const weekdayOf = (dateKey: string) => academyInstant(dateKey, "12:00").getUTCDay();

/** "2027-01-02" -> "শনিবার, ২ জানুয়ারি" */
export function formatDateBn(dateKey: string): string {
  const [, month, day] = dateKey.split("-").map(Number);
  return `${DAY_BN[weekdayOf(dateKey)]}, ${banglaDigits(day)} ${MONTH_BN[month - 1]}`;
}

/** The part of the day a time falls in, as people say it before a time in Bangla */
export function bnPartOfDay(hour: number): string {
  if (hour < 4) return "রাত";
  if (hour < 6) return "ভোর";
  if (hour < 12) return "সকাল";
  if (hour < 15) return "দুপুর";
  if (hour < 17) return "বিকাল";
  if (hour < 20) return "সন্ধ্যা";
  return "রাত";
}

const clockBn = (mins: number) => banglaDigits(`${Math.floor(mins / 60) % 12 || 12}:${String(mins % 60).padStart(2, "0")}`);

/** 1200 -> "রাত ৮:০০" (minutes from midnight) */
export const minsBn = (mins: number) => `${bnPartOfDay(Math.floor(mins / 60) % 24)} ${clockBn(mins)}`;

/** "রাত ৮:০০ - ৯:০০"; the part of the day is said again only when it changes */
export function rangeBn(start: number, end: number): string {
  const same = bnPartOfDay(Math.floor(start / 60) % 24) === bnPartOfDay(Math.floor(end / 60) % 24);
  return `${minsBn(start)} - ${same ? clockBn(end) : minsBn(end)}`;
}

/** 90 -> "১ ঘণ্টা ৩০ মিনিট" */
export function durationBn(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return banglaDigits([h ? `${h} ঘণ্টা` : "", m || !h ? `${m} মিনিট` : ""].filter(Boolean).join(" "));
}
