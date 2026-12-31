import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Application from "expo-application";

/**
 * Is a newer version of the app on the Play Store? Google has no public address that answers this, so the app reads
 * the version from its own Play Store page. When the page cannot be read (no internet, Google changed the page, or
 * the listing shows no version) the answer is "no": a person is never told to update to something unknown.
 */

const PACKAGE = Application.applicationId ?? "io.fajracademy.app";
export const STORE_URL = `https://play.google.com/store/apps/details?id=${PACKAGE}`;

const STORE_KEY = "fajr.store_version";
const LATER_KEY = "fajr.update_later";
const HOUR = 3_600_000;
/** The store page is about 200 KB, so its answer is kept this long */
const KEEP_MS = 6 * HOUR;
/** "Later" is respected this long; a version newer than the one put off is offered straight away */
const LATER_MS = 24 * HOUR;
const TIMEOUT_MS = 15_000;

export interface AppUpdate {
  /** The version on the Play Store */
  latest: string;
  /** The version on this phone */
  installed: string;
}

/** Is version `a` higher than `b`? Compared number by number: 2.0.10 is higher than 2.0.9. */
export function isNewerVersion(a: string, b: string): boolean {
  const numbers = (v: string) => (/^\d+(\.\d+)*$/.test(v.trim()) ? v.trim().split(".").map(Number) : null);
  const x = numbers(a);
  const y = numbers(b);
  if (!x || !y) return false;
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const gap = (x[i] ?? 0) - (y[i] ?? 0);
    if (gap !== 0) return gap > 0;
  }
  return false;
}

/**
 * The beta was numbered 2.0.0 to 2.0.14 and the original version after it starts again at 1.00. Without this, a phone
 * with 1.00 would be told to "update" to 2.0.14 for as long as the store's old answer is remembered.
 */
export function isBetaVersion(version: string): boolean {
  const found = /^2\.0\.(\d+)$/.exec(version.trim());
  return found !== null && Number(found[1]) <= 14;
}

/** The version in a Play Store page, or "" when it shows none. In the page it reads [[["2.0.10"]],[[[36]],… (version, Android level). */
export function versionInStorePage(html: string): string {
  const mark = '[[["';
  for (let at = html.indexOf(mark); at >= 0; at = html.indexOf(mark, at + mark.length)) {
    const found = /^\[\[\["([^"\\]{1,60})"\]\],\s*\[\[\[\d+\]\]/.exec(html.slice(at, at + 120));
    if (found) return found[1];
  }
  return "";
}

interface StoreAnswer {
  /** "" when the page shows no version */
  version: string;
  at: number;
}

async function readSaved<V>(key: string): Promise<V | null> {
  try {
    const text = await AsyncStorage.getItem(key);
    return text ? (JSON.parse(text) as V) : null;
  } catch {
    return null;
  }
}

const save = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});

/** True while less than `ms` has passed since `at` (a clock that was moved back does not count) */
const within = (at: number, ms: number) => Date.now() >= at && Date.now() - at < ms;

let asking: Promise<string | null> | null = null;

/** Reads the store page; null when it could not be reached */
function askStore(): Promise<string | null> {
  asking ??= (async () => {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
    try {
      const reply = await fetch(`${STORE_URL}&hl=en`, { credentials: "omit", signal: stop.signal });
      if (!reply.ok) return null;
      const version = versionInStorePage(await reply.text());
      await save(STORE_KEY, { version, at: Date.now() } satisfies StoreAnswer);
      return version;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
      asking = null;
    }
  })();
  return asking;
}

// Also kept here, so "Later" holds for as long as the app stays open even when the phone cannot save it
let later: { version: string; at: number } | null = null;

/** The update to offer now, or null. With `saved` only what is already known is used, without the internet. */
export async function findAppUpdate({ saved = false }: { saved?: boolean } = {}): Promise<AppUpdate | null> {
  const installed = Application.nativeApplicationVersion;
  if (Platform.OS !== "android" || !installed) return null;

  const known = await readSaved<StoreAnswer>(STORE_KEY);
  let latest = known?.version ?? "";
  if (!saved && !(known && within(known.at, KEEP_MS))) latest = (await askStore()) ?? latest;
  if (isBetaVersion(latest) || !isNewerVersion(latest, installed)) return null;

  later ??= await readSaved<{ version: string; at: number }>(LATER_KEY);
  if (later && later.version === latest && within(later.at, LATER_MS)) return null;
  return { latest, installed };
}

export function remindLater(version: string): void {
  later = { version, at: Date.now() };
  void save(LATER_KEY, later);
}
