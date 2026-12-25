import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

import { ACADEMY_UTC_OFFSET_MINUTES, academyDateKey, formatClock, minutesToTime12, shiftDateKey, timeToMinutes } from "@/lib/format";
import { calculatePrayerTimes } from "@/lib/islamic-data";
import { loadSavedCity } from "@/screens/student/tools/prayer";

/**
 * Class notifications this phone makes by itself, from the weekly class routine (no internet needed once they are set):
 *
 * - Teacher: a short overview of the day's classes 30 minutes after Fajr, and a reminder 30, 10 and 5 minutes before
 *   each class ("create the class"). A class the teacher has already created today gets no more reminders.
 * - Student: a notification with sound and vibration when each class starts.
 * - Trial student: 10 minutes before each scheduled trial class and when it starts.
 *
 * They are set as dated notifications for the next week and re-made each time the app opens or comes back to the
 * front, so a routine change is picked up. Notifications that need live data (the 2 PM and 8 PM summaries, "your
 * teacher started the class") come from the server as push notifications: see push-device.ts.
 */

/** One weekly class, in academy (Bangladesh) time */
export interface ClassSlot {
  /** 0 = Sunday … 6 = Saturday */
  dayOfWeek: number;
  /** 24-hour "HH:MM" (or "h:mm AM") start time */
  time: string;
  /** Who the class is with: the student's name for a teacher, the teacher's for a student */
  who: string;
  course?: string;
  /** The student's id (teacher) or the schedule's id (student): marks a class already created today */
  key: string;
  /** First and last academy dates ("YYYY-MM-DD") the class runs on, when the schedule has them */
  startsOn?: string | null;
  endsOn?: string | null;
}

/** One trial class on a set date (a trial student's trials are one-off, not weekly) */
export interface TrialSlot {
  /** The real start instant (ISO) */
  at: string;
  /** The teacher's name, when one is assigned */
  who: string;
  course?: string;
}

export interface ReminderPlan {
  role: "teacher" | "student" | "trial";
  slots: ClassSlot[];
  /** Keys of today's classes the teacher has already created or started: no "create the class" reminder for them */
  handledToday?: string[];
  /** Trial student: the scheduled trial classes */
  trials?: TrialSlot[];
}

/** Trial student: reminders this many minutes before a trial, and one when it starts */
export const TRIAL_LEAD_MINUTES = [10, 0];

export type ReminderPermission = "granted" | "denied" | "undetermined";

const ENABLED_KEY = "fajr.reminders.enabled";
const COUNT_KEY = "fajr.reminders.count";

/**
 * Android notification channels. A channel's sound and importance cannot change once it exists on a phone,
 * so these are new ids (the old "class-reminders" channel is removed). The server's push messages name the same ids.
 */
export const CHANNELS = {
  reminders: "fajr-class-reminders",
  classStart: "fajr-class-start",
  summary: "fajr-daily-summary",
  general: "fajr-general",
} as const;
const OLD_CHANNELS = ["class-reminders"];

/** Teacher reminders, in minutes before the class */
export const TEACHER_LEAD_MINUTES = [30, 10, 5];
/** The teacher's day overview comes this long after Fajr begins */
export const OVERVIEW_AFTER_FAJR_MINUTES = 30;
/** How many days ahead notifications are set (re-made whenever the app opens) */
const DAYS_AHEAD = 7;
/** Android keeps at most 500 pending alarms per app; stay well below */
const MAX_SCHEDULED = 400;

const supported = Platform.OS !== "web";

if (supported) {
  // Show notifications even while the app is open
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
/** 30 -> "৩০" */
export const bn = (value: number | string) => String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

let channelsReady = false;
export async function ensureChannels(): Promise<void> {
  if (Platform.OS !== "android" || channelsReady) return;
  const common = { lightColor: "#DFB76C", sound: "default", enableVibrate: true, lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC };
  await Notifications.setNotificationChannelAsync(CHANNELS.reminders, {
    ...common,
    name: "Class reminders",
    description: "Reminders 30, 10 and 5 minutes before a class, and the morning overview",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 400, 250, 400],
  });
  await Notifications.setNotificationChannelAsync(CHANNELS.classStart, {
    ...common,
    name: "Class starting",
    description: "When your class starts or your instructor opens it",
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 600, 300, 600, 300, 600],
    bypassDnd: false,
  });
  await Notifications.setNotificationChannelAsync(CHANNELS.summary, {
    ...common,
    name: "Daily summaries",
    description: "The afternoon and evening class summaries",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 200, 250],
  });
  await Notifications.setNotificationChannelAsync(CHANNELS.general, {
    ...common,
    name: "Academy updates",
    description: "Notices and other updates from Fajr Academy",
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  for (const id of OLD_CHANNELS) await Notifications.deleteNotificationChannelAsync(id).catch(() => {});
  channelsReady = true;
}

export async function getReminderPermission(): Promise<ReminderPermission> {
  if (!supported) return "denied";
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return "granted";
    return current.canAskAgain ? "undetermined" : "denied";
  } catch {
    return "denied";
  }
}

/** Whether notifications are on (on this phone, for whoever is signed in) */
export async function remindersEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(ENABLED_KEY)) === "1";
}

/** Whether the person has ever turned notifications on or off: until then the app turns them on by itself */
export async function reminderChoiceMade(): Promise<boolean> {
  return (await AsyncStorage.getItem(ENABLED_KEY)) !== null;
}

/** How many notifications are currently set */
export async function reminderCount(): Promise<number> {
  return Number((await AsyncStorage.getItem(COUNT_KEY)) ?? 0) || 0;
}

/* ───────────────────────── Planning ───────────────────────── */

interface Planned {
  at: Date;
  title: string;
  body: string;
  channelId: string;
  data: Record<string, string>;
}

/** The instant an academy date + minutes-from-midnight happens */
function academyInstant(dateKey: string, minutes: number): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + (minutes - ACADEMY_UTC_OFFSET_MINUTES) * 60_000);
}

function weekdayOf(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

interface DayClass {
  start: number;
  slot: ClassSlot;
}

function classesOn(slots: ClassSlot[], dateKey: string): DayClass[] {
  const day = weekdayOf(dateKey);
  const seen = new Set<string>();
  const out: DayClass[] = [];
  for (const slot of slots) {
    if (slot.dayOfWeek !== day) continue;
    if (slot.startsOn && dateKey < slot.startsOn) continue;
    if (slot.endsOn && dateKey > slot.endsOn) continue;
    const start = timeToMinutes(slot.time);
    if (start === null || start < 0 || start >= 1440) continue;
    const id = `${slot.key}|${start}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ start, slot });
  }
  return out.sort((a, b) => a.start - b.start);
}

const label = (slot: ClassSlot) => (slot.course ? `${slot.who} (${slot.course})` : slot.who);

function joinNames(names: string[], max = 3): string {
  const shown = names.slice(0, max).join(", ");
  return names.length > max ? `${shown} +${bn(names.length - max)}` : shown;
}

/** When Fajr begins on this academy date, on the phone's clock, for the city chosen in Prayer Times (Dhaka by default) */
function fajrInstant(dateKey: string, city: { lat: number; lng: number }): Date | null {
  const [y, m, d] = dateKey.split("-").map(Number);
  const noon = new Date(y, m - 1, d, 12, 0, 0);
  const fajr = timeToMinutes(calculatePrayerTimes(city.lat, city.lng, noon).fajr);
  if (fajr === null) return null;
  return new Date(y, m - 1, d, Math.floor(fajr / 60), fajr % 60, 0);
}

function planTeacher(plan: ReminderPlan, now: Date, city: { lat: number; lng: number }): Planned[] {
  const out: Planned[] = [];
  const today = academyDateKey(now);
  const handled = new Set(plan.handledToday ?? []);
  const url = "/teacher/class";

  for (let i = 0; i < DAYS_AHEAD; i += 1) {
    const dateKey = shiftDateKey(today, i);
    const classes = classesOn(plan.slots, dateKey);

    // Morning overview, 30 minutes after Fajr (never after the first class has begun)
    const fajr = fajrInstant(dateKey, city);
    if (fajr) {
      let at = new Date(fajr.getTime() + OVERVIEW_AFTER_FAJR_MINUTES * 60_000);
      const first = classes[0] ? academyInstant(dateKey, classes[0].start) : null;
      if (first && at.getTime() > first.getTime() - 15 * 60_000) at = new Date(first.getTime() - 60 * 60_000);
      if (at.getTime() > now.getTime() + 5_000) {
        const lines = classes.slice(0, 6).map((c) => `${minutesToTime12(c.start)} · ${label(c.slot)}`);
        if (classes.length > 6) lines.push(`আরও ${bn(classes.length - 6)}টি ক্লাস`);
        out.push({
          at,
          title: classes.length ? `আসসালামু আলাইকুম! আজ আপনার ${bn(classes.length)}টি ক্লাস` : "আসসালামু আলাইকুম! আজ রুটিনে কোনো ক্লাস নেই",
          body: classes.length ? `প্রথম ক্লাস ${minutesToTime12(classes[0].start)}।\n${lines.join("\n")}` : "আজকের দিনটি বরকতময় হোক।",
          channelId: CHANNELS.reminders,
          data: { url, kind: "teacher-overview", dateKey },
        });
      }
    }

    // 30 / 10 / 5 minutes before each start time (one notification for all students at the same time)
    const groups = new Map<number, ClassSlot[]>();
    for (const c of classes) {
      if (i === 0 && handled.has(c.slot.key)) continue;
      groups.set(c.start, [...(groups.get(c.start) ?? []), c.slot]);
    }
    for (const [start, group] of groups) {
      const classAt = academyInstant(dateKey, start);
      for (const lead of TEACHER_LEAD_MINUTES) {
        const at = new Date(classAt.getTime() - lead * 60_000);
        if (at.getTime() <= now.getTime() + 5_000) continue;
        const names = joinNames(group.map(label));
        out.push({
          at,
          title: `⏰ আপনার ক্লাসটি আর ${bn(lead)} মিনিট পর শুরু হবে`,
          body: `${names} · ${minutesToTime12(start)}\nদ্রুত ক্লাস ক্রিয়েট করুন।`,
          channelId: CHANNELS.reminders,
          data: { url, kind: "teacher-reminder", dateKey, start: String(start), keys: group.map((s) => s.key).join(",") },
        });
      }
    }
  }
  return out;
}

function planStudent(plan: ReminderPlan, now: Date): Planned[] {
  const out: Planned[] = [];
  const today = academyDateKey(now);
  for (let i = 0; i < DAYS_AHEAD; i += 1) {
    const dateKey = shiftDateKey(today, i);
    for (const c of classesOn(plan.slots, dateKey)) {
      const at = academyInstant(dateKey, c.start);
      if (at.getTime() <= now.getTime() + 5_000) continue;
      const withWhom = c.slot.who ? ` · ${c.slot.who}` : "";
      out.push({
        at,
        title: "🔔 আপনার ক্লাসের সময় হয়েছে",
        body: `${c.slot.course || "Class"}${withWhom} · ${minutesToTime12(c.start)}\nক্লাসে যোগ দিতে ট্যাপ করুন।`,
        channelId: CHANNELS.classStart,
        data: { url: "/student/classes", kind: "student-class-start", dateKey },
      });
    }
  }
  return out;
}

/**
 * Trial student: 10 minutes before each scheduled trial and when it starts. (The server also sends a push 30
 * minutes before, so the phone's own reminders come later and do not repeat it.)
 */
function planTrial(plan: ReminderPlan, now: Date): Planned[] {
  const out: Planned[] = [];
  const horizon = now.getTime() + DAYS_AHEAD * 24 * 60 * 60_000;
  for (const trial of plan.trials ?? []) {
    const start = new Date(trial.at);
    if (Number.isNaN(start.getTime()) || start.getTime() > horizon) continue;
    const dateKey = academyDateKey(start);
    const what = `${trial.course || "Trial class"}${trial.who ? ` · ${trial.who}` : ""} · ${formatClock(start)}`;
    for (const lead of TRIAL_LEAD_MINUTES) {
      const at = new Date(start.getTime() - lead * 60_000);
      if (at.getTime() <= now.getTime() + 5_000) continue;
      out.push({
        at,
        title: lead > 0 ? `⏰ আপনার ট্রায়াল ক্লাস ${bn(lead)} মিনিট পর শুরু হবে` : "🔔 আপনার ট্রায়াল ক্লাসের সময় হয়েছে",
        body: lead > 0 ? `${what}\nক্লাস লিংক অ্যাপে আছে।` : `${what}\nক্লাসে যোগ দিতে ট্যাপ করুন।`,
        channelId: lead > 0 ? CHANNELS.reminders : CHANNELS.classStart,
        data: { url: "/trial/trials", kind: lead > 0 ? "trial-reminder" : "trial-start", dateKey },
      });
    }
  }
  return out;
}

/* ───────────────────────── Setting them ───────────────────────── */

let running: Promise<number> = Promise.resolve(0);

/**
 * Sets this phone's class notifications from the routine, replacing the ones set before.
 * Returns how many were set. Does nothing (returns 0) unless notifications are on and allowed.
 * Calls are queued, so two syncs at once never mix their notifications.
 */
export function syncReminders(plan: ReminderPlan): Promise<number> {
  running = running.catch(() => 0).then(() => syncNow(plan));
  return running;
}

async function syncNow(plan: ReminderPlan): Promise<number> {
  if (!supported) return 0;
  if (!(await remindersEnabled()) || (await getReminderPermission()) !== "granted") return 0;

  await ensureChannels();
  const now = new Date();
  const city = plan.role === "teacher" ? await loadSavedCity() : { lat: 0, lng: 0 };
  const planned = (plan.role === "teacher" ? planTeacher(plan, now, city) : plan.role === "trial" ? planTrial(plan, now) : planStudent(plan, now))
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_SCHEDULED);

  await Notifications.cancelAllScheduledNotificationsAsync();
  let count = 0;
  for (const item of planned) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: item.title,
          body: item.body,
          data: item.data,
          sound: "default",
          priority: Notifications.AndroidNotificationPriority.MAX,
          vibrate: [0, 400, 250, 400],
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: item.at, channelId: item.channelId },
      });
      count += 1;
    } catch {
      // Skip one the phone refuses; the rest are still set
    }
  }

  await AsyncStorage.setItem(COUNT_KEY, String(count));
  return count;
}

/** Asks for permission if needed and turns notifications on. Turning them on is remembered only when allowed. */
export async function enableReminders(): Promise<ReminderPermission> {
  if (!supported) return "denied";
  let permission = await getReminderPermission();
  if (permission !== "granted") {
    try {
      const asked = await Notifications.requestPermissionsAsync();
      permission = asked.granted ? "granted" : asked.canAskAgain ? "undetermined" : "denied";
    } catch {
      permission = "denied";
    }
  }
  await AsyncStorage.setItem(ENABLED_KEY, permission === "granted" ? "1" : "0");
  if (permission === "granted") await ensureChannels().catch(() => {});
  return permission;
}

/** Turns notifications off (remembered) and removes the ones already set */
export async function disableReminders(): Promise<void> {
  await AsyncStorage.setItem(ENABLED_KEY, "0");
  await AsyncStorage.removeItem(COUNT_KEY);
  if (!supported) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Nothing was set
  }
}

/**
 * Removes the notifications that are set, keeping the on/off choice. Called at sign-out, so nobody receives
 * the previous person's class notifications; they are re-made for whoever signs in next.
 */
export async function clearScheduledReminders(): Promise<void> {
  await AsyncStorage.removeItem(COUNT_KEY).catch(() => {});
  if (!supported) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Nothing was set
  }
}

/** Shows one notification straight away, with sound and vibration, so the person can check their phone */
export async function sendTestReminder(): Promise<boolean> {
  if (!supported || (await getReminderPermission()) !== "granted") return false;
  await ensureChannels();
  await Notifications.scheduleNotificationAsync({
    content: { title: "Fajr Academy", body: "নোটিফিকেশন ঠিকমতো কাজ করছে। ✅", sound: "default", vibrate: [0, 400, 250, 400] },
    trigger: Platform.OS === "android" ? { channelId: CHANNELS.reminders } : null,
  });
  return true;
}

/* ───────────────────────── Re-sync requests ───────────────────────── */

const syncListeners = new Set<() => void>();

/** Asks the open portal to re-make its notifications now, e.g. right after the teacher created a class */
export function requestReminderSync(): void {
  for (const listener of syncListeners) listener();
}

export function onReminderSyncRequest(listener: () => void): () => void {
  syncListeners.add(listener);
  return () => syncListeners.delete(listener);
}

/** Calls the handler with the website path of a notification the person tapped. Returns the unsubscribe function. */
export function onReminderTapped(handler: (url: string) => void): () => void {
  if (!supported) return () => {};
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const url = (response.notification.request.content.data as { url?: unknown } | undefined)?.url;
    if (typeof url === "string" && url) handler(url);
  });
  return () => subscription.remove();
}
