import { useNow } from "@/lib/hooks";

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * How far a running class is. It is worked out from the server's `startedAt` each second, so it is still right
 * after the app was closed and reopened. (The server keeps no pause log, so a paused class keeps counting, exactly
 * as on the website.)
 */
export function useClassClock(startedAt: string | null | undefined, duration = 45): { text: string; percent: number; over: boolean } {
  const now = useNow(1000);
  const target = duration * 60;
  const started = startedAt ? new Date(startedAt).getTime() : NaN;
  const elapsed = Number.isFinite(started) ? Math.max(0, Math.floor((now.getTime() - started) / 1000)) : 0;
  const over = elapsed > target;
  const shown = over ? elapsed - target : target - elapsed;
  const clock = `${Math.floor(shown / 60)}:${pad2(shown % 60)}`;
  return { text: over ? `${clock} over time` : `${clock} left`, percent: target > 0 ? Math.min(100, (elapsed / target) * 100) : 100, over };
}
