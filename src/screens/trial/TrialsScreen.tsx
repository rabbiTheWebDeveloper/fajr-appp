import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";

import { useFetch } from "@/lib/hooks";
import { MAX_OPEN_TRIALS, OPEN_SESSION_STATUSES, type TrialSessionRow } from "@/lib/trial-config";
import { useRouteParams } from "@/navigation/nav";
import { TrialCard } from "@/screens/trial/TrialCard";
import { useTrial } from "@/screens/trial/TrialContext";
import { RequestTrialSheet, ReviewSheet } from "@/screens/trial/TrialSheets";
import { Button, Card, EmptyState, ErrorState, Screen, Segmented, SkeletonList, SwitchView, T, toast } from "@/ui";

type Tab = "upcoming" | "history";

/** Every trial the trial student has booked: open ones first (soonest first), then the past ones (latest first) */
export default function TrialTrialsScreen() {
  const { me, reloadMe } = useTrial();
  // `at` changes on every request, so asking for the same tab again still switches to it
  const { tab: tabParam, at } = useRouteParams<{ tab?: string; at?: number }>();
  const { data, loading, refreshing, error, refresh, reload, retry } = useFetch<{ success?: boolean; items?: TrialSessionRow[] }>("/api/trial-portal/sessions", undefined, { pollMs: 60_000 });
  const [tab, setTab] = useState<Tab>(tabParam === "history" ? "history" : "upcoming");
  const [requestOpen, setRequestOpen] = useState(false);
  const [reviewing, setReviewing] = useState<TrialSessionRow | null>(null);

  // Opened from the home screen's tiles or a notification with a tab in mind
  useEffect(() => {
    if (tabParam === "history" || tabParam === "upcoming") setTab(tabParam);
  }, [tabParam, at]);

  const { upcoming, history } = useMemo(() => {
    const items = data?.items ?? [];
    const isOpen = (s: TrialSessionRow) => (OPEN_SESSION_STATUSES as readonly string[]).includes(s.status);
    const time = (s: TrialSessionRow) => new Date(s.scheduledAt ?? s.preferredAt ?? s.createdAt).getTime();
    return {
      upcoming: items.filter(isOpen).sort((a, b) => time(a) - time(b)),
      history: items.filter((s) => !isOpen(s)).sort((a, b) => time(b) - time(a)),
    };
  }, [data]);

  const changed = (message: string) => {
    toast.success(message);
    void reload();
    void reloadMe();
  };

  const onRefresh = async () => {
    await Promise.all([refresh(), reloadMe()]);
  };

  const canRequest = upcoming.length < MAX_OPEN_TRIALS;
  const list = tab === "upcoming" ? upcoming : history;

  return (
    <Screen onRefresh={onRefresh} refreshing={refreshing}>
      <View style={{ gap: 4 }}>
        <T variant="h1">My trials</T>
        <T variant="small" color="muted">
          Every trial class you have booked, with the instructor who took it.
        </T>
      </View>
      <Button title="Request a trial" icon="calendar" variant="navy" block disabled={!canRequest || !me} onPress={() => setRequestOpen(true)} />
      {!canRequest && data ? (
        <T variant="caption" color="muted" center>
          You can have up to {MAX_OPEN_TRIALS} open trials at a time.
        </T>
      ) : null}

      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: "upcoming", label: "Upcoming", icon: "clock", count: data ? upcoming.length : undefined },
          { value: "history", label: "History", icon: "rotate-ccw", count: data ? history.length : undefined },
        ]}
      />

      <SwitchView index={tab === "upcoming" ? 0 : 1}>
        {!data && loading ? (
          <SkeletonList count={3} lines={3} />
        ) : !data && error ? (
          <ErrorState message={error} onRetry={retry} />
        ) : list.length === 0 ? (
          <Card>
            {tab === "upcoming" ? (
              <EmptyState
                compact
                icon="calendar"
                title="No upcoming trials"
                message="Request a trial and we will arrange an instructor and time for you."
                actionLabel={canRequest && me ? "Request a trial" : undefined}
                onAction={canRequest && me ? () => setRequestOpen(true) : undefined}
              />
            ) : (
              <EmptyState compact icon="clock" title="No past trials yet" message="Trials you have attended, missed or cancelled will show here." />
            )}
          </Card>
        ) : (
          <View style={{ gap: 14 }}>
            {list.map((session) => (
              <TrialCard key={session._id} session={session} onReview={setReviewing} onChanged={changed} />
            ))}
          </View>
        )}
      </SwitchView>

      <RequestTrialSheet visible={requestOpen} onClose={() => setRequestOpen(false)} onSent={changed} defaultCourseId={me?.profile.preferredCourse?._id} />
      <ReviewSheet session={reviewing} onClose={() => setReviewing(null)} onSaved={changed} />
    </Screen>
  );
}
