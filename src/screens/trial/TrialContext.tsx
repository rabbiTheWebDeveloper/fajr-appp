import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

import { api, apiRaw, errorMessage } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import type { TrialMe } from "@/screens/trial/shared";

interface TrialValue {
  me: TrialMe | null;
  /** True until the first answer (or failure) */
  loading: boolean;
  /** A message fit to show when the first load failed, otherwise "" */
  error: string;
  /** Fetch again (after a request, a cancellation or a review) */
  reloadMe: () => Promise<void>;
}

const TrialContext = createContext<TrialValue>({ me: null, loading: true, error: "", reloadMe: async () => {} });

export function useTrial(): TrialValue {
  return useContext(TrialContext);
}

const POLL_MS = 60_000;

/**
 * The signed-in trial student, shared by the app bar and every trial screen: GET /api/trial-portal/me (profile,
 * next trial, counts), refreshed every minute while the app is open and when it comes back to the front, like the
 * website's trial layout. A 401 (the account was admitted or closed) ends the session centrally.
 */
export function TrialProvider({ children }: { children: React.ReactNode }) {
  const { updateUser } = useAuth();
  const [me, setMe] = useState<TrialMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const alive = useRef(true);
  const hasData = useRef(false);

  const reloadMe = useCallback(async () => {
    // Nothing on screen yet (a retry after a failure): show the loading state again
    if (!hasData.current) {
      setLoading(true);
      setError("");
    }
    try {
      const reply = await api.get<{ success?: boolean; data?: TrialMe }>("/api/trial-portal/me");
      if (!alive.current) return;
      if (reply.data) {
        hasData.current = true;
        setMe(reply.data);
        setError("");
        updateUser({ fullName: reply.data.profile.fullName, trialUserId: reply.data.profile.trialUserId });
      }
    } catch (e) {
      // A quiet refresh that fails keeps what is on screen
      if (alive.current && !hasData.current) setError(errorMessage(e, "Could not load your trial portal."));
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [updateUser]);

  useEffect(() => {
    alive.current = true;
    void reloadMe();
    // Visit tracking, as the website does on opening the portal (fire and forget)
    apiRaw("/api/track-visit", { method: "POST", body: {} }).catch(() => {});

    const timer = setInterval(() => {
      if (AppState.currentState === "active") void reloadMe();
    }, POLL_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void reloadMe();
    });
    return () => {
      alive.current = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [reloadMe]);

  const value = useMemo(() => ({ me, loading: loading && !me, error, reloadMe }), [me, loading, error, reloadMe]);
  return <TrialContext.Provider value={value}>{children}</TrialContext.Provider>;
}
