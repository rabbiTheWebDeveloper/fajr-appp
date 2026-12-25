import { academyDateKey } from "@/lib/format";

/**
 * The last replies of the pages, so a page opened again shows at once what it showed before while the fresh reply
 * is on its way (see useFetch). Kept in memory only, never on the phone's storage: replies hold salaries and phone
 * numbers.
 *
 * Everything is forgotten when the session changes, and when something is saved: after a write any page may have
 * changed, and an old copy must not be shown as if the change had not happened.
 */

interface Entry {
  data: unknown;
  at: number;
  /** The academy day it was loaded on: "today's classes" of yesterday are of no use after midnight */
  day: string;
}

const MAX_ENTRIES = 40;
const MAX_AGE_MS = 10 * 60_000;

const entries = new Map<string, Entry>();

/** Goes up each time everything is forgotten, so a reply asked for before that is not kept after it */
let epoch = 0;

export const cacheEpoch = () => epoch;

export function forgetReplies(): void {
  epoch += 1;
  entries.clear();
}

export function rememberReply(key: string, data: unknown, askedAtEpoch: number): void {
  if (askedAtEpoch !== epoch) return;
  // Taken out and put back, so the first entry of the map is always the one unused for longest
  entries.delete(key);
  entries.set(key, { data, at: Date.now(), day: academyDateKey() });
  if (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value as string);
}

/** The remembered reply, or undefined when there is none fresh enough to show */
export function recallReply<T>(key: string): T | undefined {
  const entry = entries.get(key);
  if (!entry) return undefined;
  if (Date.now() - entry.at > MAX_AGE_MS || entry.day !== academyDateKey()) {
    entries.delete(key);
    return undefined;
  }
  return entry.data as T;
}

/** Whether two replies hold the same data */
export function sameData(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => Object.prototype.hasOwnProperty.call(right, key) && sameData(left[key], right[key]));
}
