import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import { formatDate } from "@/lib/format";
import { useFetch, useLoadedFor, useNow } from "@/lib/hooks";
import type { TrialSessionRow } from "@/lib/trial-config";
import { useHeaderAction } from "@/navigation/AppHeader";
import { LinkSheet, ReportSheet, TrialRow, type ReportMode } from "@/screens/teacher/trials/TrialRow";
import { Banner, Button, DateField, EmptyState, ErrorState, Pagination, Row, Screen, type ScrollViewRef, Segmented, Sheet, SkeletonList, SwitchView, T, TextLink, toast } from "@/ui";

/** GET /api/teacher-portal/trials */
export interface TeacherTrialsData {
  success?: boolean;
  items: TrialSessionRow[];
  counts: { today: number; upcoming: number; completed: number; awaitingReport: number };
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

type TrialsView = "upcoming" | "due" | "past";

const VIEWS: TrialsView[] = ["upcoming", "due", "past"];
const PAGE_SIZE = 10;
/** The most the route gives at once: where the trials that still wait for a report are looked for */
const DUE_LIMIT = 50;
const TRIALS_API = "/api/teacher-portal/trials";

const EMPTY: Record<TrialsView, { icon: "sun-horizon" | "check-circle" | "clock"; title: string; message: string }> = {
  upcoming: { icon: "sun-horizon", title: "No trial classes ahead", message: "When the office gives you a trial it shows here, and you get a notification." },
  due: { icon: "check-circle", title: "No reports waiting", message: "A trial shows here once its time has passed and you have not said how it went." },
  past: { icon: "clock", title: "No past trials", message: "Trials you have taken show here with your reports." },
};

/** Free trial classes the office gave this teacher: when and with whom, the class link, and a report once held */
export default function TeacherTrialsScreen() {
  const [view, setView] = useState<TrialsView>("upcoming");
  const [page, setPage] = useState(1);
  const [range, setRange] = useState({ from: "", to: "" });
  const [choosingDates, setChoosingDates] = useState(false);
  const [report, setReport] = useState<{ session: TrialSessionRow; mode: ReportMode } | null>(null);
  const [linkOf, setLinkOf] = useState<TrialSessionRow | null>(null);
  const scrollRef = useRef<ScrollViewRef>(null);
  const now = useNow(30_000).getTime();

  const due = view === "due";
  const list = useFetch<TeacherTrialsData>(TRIALS_API, {
    view: due ? "past" : view,
    page: due ? 1 : page,
    limit: due ? DUE_LIMIT : PAGE_SIZE,
    from: range.from || undefined,
    to: range.to || undefined,
  });
  // A trial stays under Upcoming for an hour after its start: those that are already over wait for a report too
  const recent = useFetch<TeacherTrialsData>(TRIALS_API, { view: "upcoming", page: 1, limit: PAGE_SIZE, from: range.from || undefined, to: range.to || undefined }, { enabled: due });
  const { data, loading, refreshing, error, retry } = list;

  // The rows of the tab (or page) left behind stay until the new ones arrive, and slide off with it
  const shownView = useLoadedFor(data, view) ?? view;
  const shownPage = data?.pagination?.page ?? 1;

  // The last trial of the last page went away (e.g. it moved to Past): step back to the page that still exists
  const totalPages = data?.pagination?.totalPages ?? 1;
  useEffect(() => {
    if (data && !loading && !due && totalPages >= 1 && page > totalPages) setPage(totalPages);
  }, [data, loading, due, page, totalPages]);

  const over = (session: TrialSessionRow) => session.status === "scheduled" && !!session.scheduledAt && new Date(session.scheduledAt).getTime() + session.durationMinutes * 60_000 < now;
  const items = shownView === "due" ? [...(recent.data?.items ?? []), ...(data?.items ?? [])].filter((session, index, all) => over(session) && all.findIndex((s) => s._id === session._id) === index) : (data?.items ?? []);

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
  const reload = () => {
    void list.reload();
    if (due) void recent.reload();
  };
  const refreshAll = async () => {
    await Promise.all([list.refresh(), due ? recent.refresh() : null]);
  };
  const saved = (message: string) => {
    toast.success(message);
    reload();
  };

  useHeaderAction("filter", "Choose dates", () => setChoosingDates(true));

  const counts = data?.counts;
  const filtered = Boolean(range.from || range.to);
  const day = (key: string) => formatDate(key, "short");
  const rangeText = range.from && range.to ? `${day(range.from)} to ${day(range.to)}` : range.from ? `From ${day(range.from)}` : `Until ${day(range.to)}`;

  return (
    <Screen onRefresh={refreshAll} refreshing={refreshing} scrollRef={scrollRef}>
      <Segmented<TrialsView>
        value={view}
        onChange={changeView}
        options={[
          { value: "upcoming", label: "Upcoming" },
          { value: "due", label: counts?.awaitingReport ? `Report due ${counts.awaitingReport}` : "Report due" },
          { value: "past", label: "Past" },
        ]}
      />

      {filtered ? (
        <Row justify="space-between" gap={12}>
          <T variant="smallStrong" color="muted" style={{ flex: 1 }}>
            {rangeText}
          </T>
          <TextLink title="Show all dates" onPress={() => changeRange("", "")} style={{ paddingVertical: 2 }} />
        </Row>
      ) : null}

      <SwitchView index={VIEWS.indexOf(shownView) * 1000 + shownPage}>
        {!data && loading ? (
          <SkeletonList count={3} lines={3} />
        ) : !data ? (
          <ErrorState message={error} onRetry={retry} />
        ) : items.length === 0 ? (
          filtered ? (
            <EmptyState icon="calendar" title="Nothing on these dates" message="Choose other dates, or look at all of them." actionLabel="Show all dates" onAction={() => changeRange("", "")} />
          ) : (
            <EmptyState {...EMPTY[shownView]} />
          )
        ) : (
          <View style={{ gap: 12, opacity: loading ? 0.6 : 1 }}>
            {error ? <ErrorState compact message={error} onRetry={retry} /> : null}
            {items.map((session) => (
              <TrialRow key={session._id} session={session} now={now} onReport={(s, mode) => setReport({ session: s, mode })} onEditLink={setLinkOf} />
            ))}
            {shownView === "due" ? null : <Pagination page={shownPage} totalPages={totalPages} total={data.pagination.total} onChange={goToPage} />}
          </View>
        )}
      </SwitchView>

      <Banner tone="warning" icon="note" message="The family reads your report too. Be kind and specific." />

      <Sheet visible={choosingDates} onClose={() => setChoosingDates(false)} title="Choose dates" footer={<Button title="Show trials" size="lg" block onPress={() => setChoosingDates(false)} />}>
        <DateField label="From" value={range.from} onChange={(from) => changeRange(from, range.to)} max={range.to || undefined} clearable placeholder="Any day" />
        <DateField label="To" value={range.to} onChange={(to) => changeRange(range.from, to)} min={range.from || undefined} clearable placeholder="Any day" />
      </Sheet>
      <LinkSheet session={linkOf} onClose={() => setLinkOf(null)} onSaved={saved} />
      <ReportSheet session={report?.session ?? null} mode={report?.mode ?? "complete"} onClose={() => setReport(null)} onSaved={saved} />
    </Screen>
  );
}
