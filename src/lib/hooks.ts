import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { api, errorMessage } from "@/api/client";
import { cacheEpoch, recallReply, rememberReply, sameData } from "@/api/reply-cache";

type Params = Record<string, string | number | boolean | null | undefined>;

interface UseFetchOptions<T> {
  /** Skip loading while false (e.g. until a required id is known) */
  enabled?: boolean;
  /** Reload every N milliseconds while the screen is on show */
  pollMs?: number;
  /** Reload quietly each time the screen comes back into view (default true) */
  refetchOnFocus?: boolean;
  /**
   * Show the last reply for these parameters at once while the fresh one loads (default true). Off for a page that
   * fills a form or an amount to pay from its reply: that must start from the server's latest.
   */
  cache?: boolean;
  /** Called with each successful reply, and with a remembered one when it is shown */
  onData?: (data: T) => void;
}

export interface FetchState<T> {
  data: T | null;
  /** True during the first load (show a skeleton) */
  loading: boolean;
  /** True during a pull-to-refresh */
  refreshing: boolean;
  /** A message fit to show, or "" */
  error: string;
  /** Pull-to-refresh: reload and show the refresh spinner */
  refresh: () => Promise<void>;
  /** Reload quietly, keeping what is on screen (after saving something) */
  reload: () => Promise<void>;
  /** Start over with the skeleton (the Retry button) */
  retry: () => void;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

interface Loaded<T> {
  /** The request on show: path and parameters, or null while there is nothing to ask for */
  key: string | null;
  data: T | null;
  /** The request `data` answers. It lags behind `key` while the reply for new parameters is on its way. */
  dataKey: string | null;
  loading: boolean;
  refreshing: boolean;
  error: string;
}

/** Turns to another request: a remembered reply is on show at once, otherwise the old data stays until the new one is in */
function turnTo<T>(key: string | null, cached: T | undefined, before: Loaded<T> | null): Loaded<T> {
  if (cached !== undefined) return { key, data: cached, dataKey: key, loading: false, refreshing: false, error: "" };
  const dataKey = before?.dataKey ?? null;
  return { key, data: before?.data ?? null, dataKey, loading: key !== null && dataKey !== key, refreshing: false, error: before?.error ?? "" };
}

/**
 * Loads a GET endpoint and tracks the three states every screen must show (loading, error, data).
 *
 *   const { data, loading, error, refreshing, refresh, retry } = useFetch<Reply>("/api/student-portal/payments", { month });
 *   if (loading) return <Screen><SkeletonList /></Screen>;
 *   if (error && !data) return <Screen><ErrorState message={error} onRetry={retry} /></Screen>;
 *
 * Changing `path` or `params` loads again. Pass `path = null` to wait.
 *
 * A page, tab or month seen a moment ago opens with what it showed then, without a skeleton, and is brought up to
 * date quietly. A quiet reload that brings nothing new does not draw the screen again.
 */
export function useFetch<T = any>(path: string | null, params?: Params, options: UseFetchOptions<T> = {}): FetchState<T> {
  const { enabled = true, pollMs, refetchOnFocus = true, cache = true, onData } = options;

  const paramsKey = JSON.stringify(params ?? {});
  const key = path && enabled ? `${path} ${paramsKey}` : null;
  const remembered = () => (cache && key !== null ? recallReply<T>(key) : undefined);

  const [state, setState] = useState<Loaded<T>>(() => turnTo<T>(key, remembered(), null));
  let shown = state;
  if (state.key !== key) {
    // In the same render as the new parameters, so the old page is never seen under the new tab
    shown = turnTo<T>(key, remembered(), state);
    setState(shown);
  }

  const requestId = useRef(0);
  const mounted = useRef(true);
  const onDataRef = useRef(onData);
  onDataRef.current = onData;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(
    async (mode: "initial" | "refresh" | "silent") => {
      if (!path || key === null) return;
      const id = ++requestId.current;
      if (mode === "initial") setState((s) => (s.loading ? s : { ...s, loading: true }));
      if (mode === "refresh") setState((s) => ({ ...s, refreshing: true }));
      const askedAt = cacheEpoch();
      try {
        const reply = await api.get<T>(path, JSON.parse(paramsKey) as Params);
        // A "success: false" answer is a problem to show now, not something to open the page with next time
        if (cache && (reply as { success?: unknown } | null)?.success !== false) rememberReply(key, reply, askedAt);
        if (!mounted.current || id !== requestId.current) return;
        setState((s) => {
          // The same data keeps its identity, so nothing on the screen is worked out or drawn again for it
          const same = mode === "silent" && s.dataKey === key && sameData(s.data, reply);
          if (same && !s.loading && !s.refreshing && !s.error) return s;
          return { key, data: same ? s.data : reply, dataKey: key, loading: false, refreshing: false, error: "" };
        });
        onDataRef.current?.(reply);
      } catch (e) {
        if (!mounted.current || id !== requestId.current) return;
        setState((s) => {
          // A quiet background reload that fails keeps what is on screen
          const quiet = mode === "silent" && s.dataKey === key;
          return { ...s, loading: false, refreshing: false, error: quiet ? s.error : errorMessage(e) };
        });
      }
    },
    [path, key, paramsKey, cache]
  );

  // A remembered reply counts as data like any other. Before the screen is painted, so what a page notes in onData
  // (whose month this is) is there from the first frame.
  const recalled = shown.key !== null && shown.dataKey === shown.key ? shown.data : null;
  const recalledRef = useRef(recalled);
  recalledRef.current = recalled;
  useLayoutEffect(() => {
    // From here on an answer to the previous parameters comes too late
    requestId.current += 1;
    if (key !== null && recalledRef.current !== null) onDataRef.current?.(recalledRef.current);
  }, [key]);

  // First load, and again whenever the path or parameters change
  useEffect(() => {
    if (key === null) return;
    void run(recalledRef.current === null ? "initial" : "silent");
  }, [key, run]);

  // Quiet reload on return to the screen
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
      } else if (refetchOnFocus) {
        void run("silent");
      }
      if (!pollMs) return undefined;
      const timer = setInterval(() => {
        if (AppState.currentState === "active") void run("silent");
      }, pollMs);
      return () => clearInterval(timer);
    }, [run, refetchOnFocus, pollMs])
  );

  const refresh = useCallback(() => run("refresh"), [run]);
  const reload = useCallback(() => run("silent"), [run]);
  const retry = useCallback(() => {
    void run("initial");
  }, [run]);
  const setData = useCallback<FetchState<T>["setData"]>((next) => {
    setState((s) => ({ ...s, data: typeof next === "function" ? (next as (data: T | null) => T | null)(s.data) : next }));
  }, []);

  return { data: shown.data, loading: shown.loading, refreshing: shown.refreshing, error: shown.error, refresh, reload, retry, setData };
}

/**
 * What the data in hand was loaded for (a tab, a period). It lags behind the choice while the new data is on its
 * way, so a page that keeps the old rows on show until then can tell which choice they belong to.
 */
export function useLoadedFor<K>(data: unknown, choice: K): K {
  const [loaded, setLoaded] = useState({ data, choice });
  if (data !== loaded.data) {
    setLoaded({ data, choice });
    return choice;
  }
  return data === null ? choice : loaded.choice;
}

/** A value that only changes after the person stops typing: for search boxes */
export function useDebounced<T>(value: T, delayMs = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/**
 * Re-renders on a timer and returns the current time: for live clocks and countdowns. Only while the screen is on
 * show: the clocks of the tabs behind it stand still, so they take nothing from the page in use, and are set right
 * the moment their screen (or the app) comes back.
 */
export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(
    useCallback(() => {
      const tick = () => setNow(new Date());
      // Nothing to put right on the first showing: the clock was read a moment ago
      setNow((before) => (Date.now() - before.getTime() < Math.min(intervalMs, 1000) ? before : new Date()));
      const timer = setInterval(() => {
        if (AppState.currentState === "active") tick();
      }, intervalMs);
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") tick();
      });
      return () => {
        clearInterval(timer);
        subscription.remove();
      };
    }, [intervalMs])
  );
  return now;
}

/** Runs the callback whenever the app returns to the foreground */
export function useAppForeground(callback: () => void): void {
  const saved = useRef(callback);
  saved.current = callback;
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") saved.current();
    });
    return () => subscription.remove();
  }, []);
}
