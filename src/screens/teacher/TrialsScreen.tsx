import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, View } from "react-native";

import { academyDateKey, formatDate } from "@/lib/format";
import { useFetch, useLoadedFor, useNow } from "@/lib/hooks";
import { dhakaDayKey, type TrialSessionRow } from "@/lib/trial-config";
import { ReportSheet, TrialRow, type ReportMode } from "@/screens/teacher/trials/TrialRow";
import { useTheme } from "@/theme/ThemeContext";
import { Card, DateField, EmptyState, ErrorState, Icon, Pagination, Row, Screen, Segmented, SkeletonList, SkeletonTiles, StatTile, SwitchView, T, TileGrid, toast, type ScrollViewRef } from "@/ui";

/** GET /api/teacher-portal/trials */
export interface TeacherTrialsData {
  success?: boolean;
  items: TrialSessionRow[];
  counts: { today: number; upcoming: number; completed: number; awaitingReport: number };
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

type TrialsView = "upcoming" | "past";

const PAGE_SIZE = 10;

/** Free trial classes the office assigned to this teacher: by day, with the link, and a report once held */
export default function TeacherTrialsScreen() {
  const { c } = useTheme();
  const [view, setView] = useState<TrialsView>("upcoming");
  const [page, setPage] = useState(1);
  const [range, setRange] = useState({ from: "", to: "" });
  const [report, setReport] = useState<{ session: TrialSessionRow; mode: ReportMode } | null>(null);
  const scrollRef = useRef<ScrollViewRef>(null);
  const now = useNow(30_000).getTime();

  const { data, loading, refreshing, error, refresh, reload, retry } = useFetch<TeacherTrialsData>("/api/teacher-portal/trials", {
    view,
    page,
    limit: PAGE_SIZE,
    from: range.from || undefined,
    to: range.to || undefined,
  });

  // The rows of the tab (or page) left behind stay until the new ones arrive, and slide off with it
  const shownView = useLoadedFor(data, view);
  const shownPage = data?.pagination?.page ?? 1;

  // The last trial of the last page went away (e.g. it moved to Past): step back to the page that still exists
  const totalPages = data?.pagination?.totalPages ?? 1;
  useEffect(() => {
    if (data && !loading && totalPages >= 1 && page > totalPages) setPage(totalPages);
  }, [data, loading, page, totalPages]);

  const goToPage = (next: number) => {
    setPage(next);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };
  const changeView = (next: TrialsView) => {
    setView(next);
    setPage(1);
  };
  const changeRange = (from: string, to: string) => {
    setRange({ from, to });
    setPage(1);
  };

  const groups = useMemo(() => {
    const map = new Map<string, TrialSessionRow[]>();
    for (const item of data?.items ?? []) {
      const key = item.scheduledAt ? dhakaDayKey(item.scheduledAt) : "unscheduled";
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return [...map.entries()];
  }, [data]);

  const todayKey = academyDateKey(now);
  const tomorrowKey = academyDateKey(now + 24 * 60 * 60_000);
  const dayLabel = (key: string, sample: TrialSessionRow) =>
    key === todayKey ? "Today" : key === tomorrowKey ? "Tomorrow" : sample.scheduledAt ? formatDate(sample.scheduledAt, "weekday") : "Not scheduled";

  const filtered = Boolean(range.from || range.to);
  const dayText = (key: string) => formatDate(`${key}T00:00:00+06:00`, "medium");
  const rangeText = range.from && range.to ? `${dayText(range.from)} – ${dayText(range.to)}` : range.from ? `${dayText(range.from)} onwards` : range.to ? `up to ${dayText(range.to)}` : "";

  const saved = (message: string) => {
    toast.success(message);
    void reload();
  };

  const counts = data?.counts;

  return (
    <Screen onRefresh={refresh} refreshing={refreshing} scrollRef={scrollRef}>
      <View style={{ gap: 4 }}>
        <T variant="h1">Trial Classes</T>
        <T variant="small" color="muted">
          Free trial classes the office has assigned to you. Times are Bangladesh time.
        </T>
      </View>

      {counts ? (
        <TileGrid>
          <StatTile label="Today" value={counts.today} icon="calendar" gradient="violet" />
          <StatTile label="Upcoming" value={counts.upcoming} icon="clock" gradient="sky" />
          <StatTile label="Report pending" value={counts.awaitingReport} icon="alert-triangle" gradient="amber" onPress={counts.awaitingReport > 0 ? () => changeView("past") : undefined} />
          <StatTile label="Held" value={counts.completed} icon="check-circle" gradient="emerald" />
        </TileGrid>
      ) : !data && loading ? (
        <SkeletonTiles count={4} />
      ) : null}

      {counts && counts.awaitingReport > 0 && view === "upcoming" ? (
        <Card tone="warning" onPress={() => changeView("past")}>
          <Row gap={10}>
            <Icon name="alert-triangle" size={20} color={c.warning} />
            <T variant="small" style={{ flex: 1 }}>
              <T variant="smallStrong">{counts.awaitingReport}</T> trial{counts.awaitingReport === 1 ? " is" : "s are"} waiting for your report. Tell the office how{" "}
              {counts.awaitingReport === 1 ? "it" : "they"} went.
            </T>
            <Icon name="chevron-right" size={16} color={c.warningText} />
          </Row>
        </Card>
      ) : null}

      <Segmented
        value={view}
        onChange={changeView}
        options={[
          { value: "upcoming", label: "Upcoming", icon: "clock" },
          { value: "past", label: "Past", icon: "rotate-ccw" },
        ]}
      />

      <View style={{ gap: 6 }}>
        <Row gap={10} align="flex-start">
          <DateField label="From" value={range.from} onChange={(from) => changeRange(from, range.to)} max={range.to || undefined} clearable placeholder="Any day" containerStyle={{ flex: 1 }} />
          <DateField label="To" value={range.to} onChange={(to) => changeRange(range.from, to)} min={range.from || undefined} clearable placeholder="Any day" containerStyle={{ flex: 1 }} />
        </Row>
        {filtered ? (
          <Pressable onPress={() => changeRange("", "")} hitSlop={8} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" }}>
            <Icon name="x" size={13} color={c.textMuted} />
            <T variant="smallStrong" color="muted">
              Clear dates
            </T>
          </Pressable>
        ) : null}
      </View>

      <SwitchView index={(shownView === "past" ? 1000 : 0) + shownPage}>
        {!data && loading ? (
          <SkeletonList count={3} lines={3} />
        ) : !data && error ? (
          <ErrorState message={error} onRetry={retry} />
        ) : groups.length === 0 ? (
          <Card>
            {filtered ? (
              <EmptyState
                compact
                icon="calendar"
                title={view === "upcoming" ? "No upcoming trials on these dates" : "No past trials on these dates"}
                message={`Nothing ${view === "upcoming" ? "coming up" : "found"} for ${rangeText}. Try other dates${view === "upcoming" ? " or the Past tab" : " or the Upcoming tab"}.`}
                actionLabel="Clear dates"
                onAction={() => changeRange("", "")}
              />
            ) : (
              <EmptyState
                compact
                icon="zap"
                title={view === "upcoming" ? "No trial classes assigned" : "No past trial classes"}
                message={view === "upcoming" ? "When the office assigns you a trial, it appears here and you get a notification." : "Trials you have taken will show here with your reports."}
              />
            )}
          </Card>
        ) : (
          <View style={{ gap: 18, opacity: loading ? 0.6 : 1 }}>
            {error ? <ErrorState compact message={error} onRetry={retry} /> : null}
            {groups.map(([key, items]) => (
              <View key={key} style={{ gap: 10 }}>
                <T variant="label" color="muted">
                  {dayLabel(key, items[0])}
                </T>
                {items.map((session) => (
                  <TrialRow key={session._id} session={session} now={now} onReport={(s, mode) => setReport({ session: s, mode })} onSaved={saved} />
                ))}
              </View>
            ))}
            {data ? <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} total={data.pagination.total} onChange={goToPage} /> : null}
          </View>
        )}
      </SwitchView>

      <ReportSheet session={report?.session ?? null} mode={report?.mode ?? "complete"} onClose={() => setReport(null)} onSaved={saved} />
    </Screen>
  );
}
