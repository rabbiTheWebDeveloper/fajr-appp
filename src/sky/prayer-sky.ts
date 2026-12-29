import type { PrayerTimeSchedule } from "@/lib/islamic-data";
import type { SkyName } from "@/theme/sky";

/** The five prayers along the arc, in order (sunrise is not one of them) */
export const ARC_PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;

export interface SkyState {
  sky: SkyName;
  /** The prayer that lights up under the arc: the one whose time it is, or Dhuhr during the morning */
  current: number;
  /** Where the sun or moon stands on the arc: 0 is Fajr, 4 is Isha, with fractions in between */
  position: number;
  /** After Isha and before Fajr the moon is out */
  moon: boolean;
}

const minutesOf = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

/** The sky keeps its dawn colours for a while after sunrise, and turns to sunset a little before Maghrib */
const DAWN_LINGERS = 25;
const SUNSET_STARTS = 25;

export function skyAt(schedule: PrayerTimeSchedule, now: Date): SkyState {
  const mins = now.getHours() * 60 + now.getMinutes();
  const times = ARC_PRAYERS.map((key) => minutesOf(schedule[key]));
  const sunrise = minutesOf(schedule.sunrise);
  const [fajr, , asr, maghrib, isha] = times;

  if (mins < fajr || mins >= isha) {
    // The moon moves on from Isha a little at a time, so it is never off the edge of the arc
    const past = mins >= isha ? mins - isha : mins + 1440 - isha;
    return { sky: "isha", current: 4, position: 4.05 + Math.min(0.3, past / 1500), moon: true };
  }

  const before = times.filter((t) => t <= mins).length - 1;
  const position = before + (mins - times[before]) / (times[before + 1] - times[before]);
  const current = before === 0 && mins >= sunrise ? 1 : before;
  const sky: SkyName = mins < sunrise + DAWN_LINGERS ? "fajr" : mins < asr ? "day" : mins < maghrib - SUNSET_STARTS ? "asr" : "maghrib";
  return { sky, current, position, moon: false };
}
