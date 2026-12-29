import React, { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";

import { errorMessage } from "@/api/client";
import { shareHtmlAsPdf } from "@/lib/files";
import { academyDateKey, academyMonthKey, formatDateTime, formatMonthKey } from "@/lib/format";
import { useDebounced, useFetch } from "@/lib/hooks";
import { useHeaderAction } from "@/navigation/AppHeader";
import { MonthCalendar } from "@/screens/teacher/monthly/MonthCalendar";
import { SessionRow, SessionSheet } from "@/screens/teacher/monthly/parts";
import { buildReportHtml } from "@/screens/teacher/monthly/pdf";
import {
  CLASS_MONTHLY_PATH,
  EMPTY_SUMMARY,
  PAGE_SIZE,
  hoursAndMinutes,
  loadAllSessions,
  sessionDateKey,
  useMonthSessions,
  weekdayDateLabel,
  type MonthlyReply,
  type PageInfo,
  type Session,
} from "@/screens/teacher/monthly/utils";
import { Banner, Card, DateField, EmptyState, ErrorState, ListGroup, monthOrder, MonthPicker, Pagination, Row, Screen, type ScrollViewRef, SearchBar, Section, Segmented, Select, SkeletonList, SkeletonTiles, StatTile, SwitchView, T, TextLink, TileGrid, toast } from "@/ui";

type ViewMode = "calendar" | "list";

const STATUS_OPTIONS = [
  { value: "", label: "Any status" },
  { value: "scheduled", label: "Scheduled" },
  { value: "in-progress", label: "In progress" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const ATTENDANCE_OPTIONS = [
  { value: "", label: "Any attendance" },
  { value: "present", label: "Present" },
  { value: "absent", label: "Absent" },
  { value: "not-marked", label: "Not marked" },
];

const FIRST_PAGE: PageInfo = { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 };
const NO_FILTERS = { date: "", status: "", attendance: "" };

/** Teacher "Monthly report": the month's figures, its days, every class of it, and the whole as a PDF */
export default function TeacherMonthlyReportScreen() {
  const [month, setMonth] = useState(() => academyMonthKey());
  const [day, setDay] = useState(() => academyDateKey());
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>("calendar");
  const [detailId, setDetailId] = useState<string | null>(null);
  const exporting = useRef(false);
  const scrollRef = useRef<ScrollViewRef>(null);

  // The filters belong to the list; the calendar always shows the whole month
  const listing = viewMode === "list";
  const typed = useDebounced(search.trim(), 300);
  const asked = listing ? { ...filters, search: typed } : { ...NO_FILTERS, search: "" };
  const list = useFetch<MonthlyReply>(CLASS_MONTHLY_PATH, { month, page: listing ? page : 1, limit: PAGE_SIZE, ...asked });
  const calendar = useMonthSessions(month);

  const sessions = useMemo(() => list.data?.sessions ?? [], [list.data]);
  const summary = { ...EMPTY_SUMMARY, ...(list.data?.summary ?? {}) };
  const pagination = list.data?.pagination ?? FIRST_PAGE;
  const failed = !list.loading && !!list.error;
  const filtered = !!(search || filters.status || filters.attendance || filters.date);
  const monthName = formatMonthKey(month);

  // Of the classes with attendance marked: scheduled, cancelled and unmarked classes say nothing about attendance
  const marked = summary.present + summary.absent;
  const presentRate = marked > 0 ? Math.round((summary.present / marked) * 100) : null;
  const rest = [
    summary.completed ? `${summary.completed} completed` : "",
    summary.scheduled ? `${summary.scheduled} still to come` : "",
    summary.absent ? `${summary.absent} absent` : "",
    summary.notMarked ? `${summary.notMarked} not marked` : "",
    summary.cancelled ? `${summary.cancelled} cancelled` : "",
  ].filter(Boolean);

  const byDay = useMemo(() => {
    const days: Record<string, Session[]> = {};
    for (const session of calendar.sessions) {
      const key = sessionDateKey(session);
      // While another month loads, the classes in hand are still the previous month's
      if (key.startsWith(month)) (days[key] ??= []).push(session);
    }
    for (const classes of Object.values(days)) classes.sort((a, b) => (a.startTime ?? "").localeCompare(b.startTime ?? ""));
    return days;
  }, [calendar.sessions, month]);

  // The day whose classes are listed: the chosen one, else the last day of the month that had any
  const lastDay = Object.keys(byDay).sort().pop() ?? "";
  const shownDay = day.startsWith(month) ? day : lastDay;
  const dayClasses = byDay[shownDay] ?? [];

  // A class can leave the last page (e.g. while filtering by "In progress"): step back to the last page that exists
  const lastPage = list.data?.pagination?.totalPages ?? 1;
  useEffect(() => {
    if (listing && !list.loading && list.data && page > lastPage) setPage(Math.max(1, lastPage));
  }, [listing, list.loading, list.data, page, lastPage]);

  const changeMonth = (next: string) => {
    setMonth(next);
    setDay(next === academyMonthKey() ? academyDateKey() : "");
    setFilters((prev) => ({ ...prev, date: "" }));
    setPage(1);
  };
  const changeFilter = (patch: Partial<typeof NO_FILTERS>) => {
    // A day always opens its own month, so the list, the figures and the calendar show the same one
    if (patch.date) setMonth(patch.date.slice(0, 7));
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };
  const clearFilters = () => {
    setSearch("");
    setFilters(NO_FILTERS);
    setPage(1);
  };
  const changePage = (next: number) => {
    setPage(next);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const refreshAll = async () => {
    await Promise.all([list.refresh(), calendar.refresh()]);
  };

  /** The PDF holds every class matching the filters (not only the page on screen) */
  const exportPdf = async () => {
    if (exporting.current) return;
    exporting.current = true;
    toast.info("Making the PDF…");
    try {
      const html = buildReportHtml({
        sessions: await loadAllSessions({ month, date: asked.date, status: asked.status, attendance: asked.attendance, search: listing ? search.trim() : "" }),
        summary,
        periodLabel: asked.date ? `Date: ${asked.date}` : monthName,
        generatedAt: formatDateTime(new Date()),
      });
      await shareHtmlAsPdf(html, `FajrAcademy_ClassReport_${asked.date || month}`, { landscape: true });
    } catch (e) {
      toast.error(errorMessage(e, "Could not create the PDF report."));
    } finally {
      exporting.current = false;
    }
  };
  useHeaderAction("file-pdf", "Save as PDF", () => void exportPdf(), summary.total > 0 && !failed);

  const detail = detailId ? (sessions.find((s) => s._id === detailId) ?? calendar.sessions.find((s) => s._id === detailId) ?? null) : null;
  const lastDetail = useRef(detail);
  if (detail) lastDetail.current = detail;

  return (
    <Screen onRefresh={refreshAll} refreshing={list.refreshing || calendar.refreshing} scrollRef={scrollRef}>
      <MonthPicker value={month} onChange={changeMonth} />

      {failed ? (
        <Card padding={0}>
          <ErrorState message={list.error} onRetry={list.retry} />
        </Card>
      ) : !list.data ? (
        <SkeletonTiles count={3} />
      ) : (
        <View style={{ gap: 10 }}>
          <TileGrid columns={3}>
            <StatTile label={summary.total === 1 ? "Class" : "Classes"} value={summary.total} />
            <StatTile label="Teaching" value={hoursAndMinutes(summary.totalMins)} />
            <StatTile label="Present" value={presentRate === null ? "None yet" : `${presentRate}%`} tone="success" />
          </TileGrid>
          {rest.length ? (
            <T variant="small" color="muted" center>
              {rest.join(", ")}
            </T>
          ) : null}
        </View>
      )}

      <Segmented<ViewMode>
        value={viewMode}
        onChange={(next) => {
          setViewMode(next);
          setPage(1);
        }}
        options={[
          { value: "calendar", label: "Calendar" },
          { value: "list", label: "All classes" },
        ]}
      />

      <SwitchView index={listing ? 1 : 0}>
        {listing ? (
          <View style={{ gap: 14 }}>
            <SearchBar
              value={search}
              onChangeText={(text) => {
                setSearch(text);
                setPage(1);
              }}
              placeholder="Search a student or ID"
            />
            <DateField value={filters.date} onChange={(date) => changeFilter({ date })} placeholder="Any day" clearable />
            <Row gap={10} align="flex-start">
              <Select containerStyle={{ flex: 1 }} title="Status" value={filters.status} options={STATUS_OPTIONS} onChange={(status) => changeFilter({ status })} />
              <Select containerStyle={{ flex: 1 }} title="Attendance" value={filters.attendance} options={ATTENDANCE_OPTIONS} onChange={(attendance) => changeFilter({ attendance })} />
            </Row>
            {filtered ? (
              <Row justify="space-between" gap={12}>
                <T variant="small" color="muted" style={{ flex: 1 }}>
                  {list.loading ? "Looking…" : `${pagination.total} found`}
                </T>
                <TextLink title="Clear" onPress={clearFilters} style={{ paddingVertical: 2 }} />
              </Row>
            ) : null}

            {failed ? null : list.loading ? (
              <SkeletonList count={5} />
            ) : sessions.length === 0 ? (
              <EmptyState icon="calendar" title={filtered ? "Nothing found" : `No classes in ${monthName}`} message={filtered ? "Try another day, or clear the filters." : "Choose another month above."} actionLabel={filtered ? "Clear" : undefined} onAction={filtered ? clearFilters : undefined} />
            ) : (
              <SwitchView index={monthOrder(month) * 1000 + page} style={{ gap: 14 }}>
                <ListGroup inset={70}>
                  {sessions.map((s) => (
                    <SessionRow key={s._id} session={s} withDate onPress={() => setDetailId(s._id)} />
                  ))}
                </ListGroup>
                <Pagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} onChange={changePage} />
              </SwitchView>
            )}
          </View>
        ) : (
          <View style={{ gap: 20 }}>
            {calendar.error && !calendar.loading ? (
              <Banner tone="danger" message={calendar.error}>
                <TextLink title="Try again" onPress={calendar.retry} style={{ paddingVertical: 4 }} />
              </Banner>
            ) : null}
            <MonthCalendar byDay={byDay} month={month} day={shownDay} onSelectDay={setDay} />
            {calendar.loading ? (
              <SkeletonList count={2} />
            ) : shownDay ? (
              <Section title={weekdayDateLabel(shownDay)}>
                {dayClasses.length ? (
                  <ListGroup inset={70}>
                    {dayClasses.map((s) => (
                      <SessionRow key={s._id} session={s} onPress={() => setDetailId(s._id)} />
                    ))}
                  </ListGroup>
                ) : (
                  <T color="muted">No classes on this day.</T>
                )}
              </Section>
            ) : (
              <EmptyState compact icon="calendar" title={`No classes in ${monthName}`} />
            )}
          </View>
        )}
      </SwitchView>

      <SessionSheet session={detail ?? lastDetail.current} visible={!!detail} onClose={() => setDetailId(null)} />
    </Screen>
  );
}
