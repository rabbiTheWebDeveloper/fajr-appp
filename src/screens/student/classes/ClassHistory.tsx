import React, { useCallback, useMemo, useState } from "react";
import { Animated, FlatList, Pressable, RefreshControl, View } from "react-native";

import { copyText, openExternal } from "@/lib/device";
import { formatDate, formatDateTime } from "@/lib/format";
import {
  buildClassFlow,
  buildMonthOptions,
  classTypeLabel,
  conductedAt,
  formatMinutes,
  formatTimeOfDay,
  matchesSearch,
  monthKey,
  monthLabel,
  sessionMinutes,
  sortNewestFirst,
  summariseSessions,
  type HistorySession,
} from "@/screens/student/classes/class-history-utils";
import { shareLessonSummaryPdf } from "@/screens/student/classes/lesson-summary-pdf";
import { useTheme } from "@/theme/ThemeContext";
import { Badge, Banner, Button, Card, Divider, EmptyState, Icon, IconButton, KeyValue, monthOrder, type Option, PAGE, Row, SearchBar, Select, StatTile, T, TextLink, TileGrid, useSlideIn } from "@/ui";

const ALL = "all";

type ListRow = { kind: "month"; key: string; label: string; count: number } | { kind: "session"; session: HistorySession };

/** Only web links are made tappable; anything else a teacher typed stays plain text. */
const isWebLink = (value?: string | null): value is string => !!value && /^https?:\/\//i.test(value);

/** "beginner" -> "Beginner" */
const capitaliseWords = (text: string) => text.replace(/(^|[^\w'’])([a-z])/g, (_match, before: string, ch: string) => before + ch.toUpperCase());

function AttendanceBadge({ value }: { value?: string }) {
  if (value === "present") return <Badge label="Present" tone="success" icon="check" />;
  if (value === "absent") return <Badge label="Absent" tone="danger" icon="x" />;
  return <Badge label="Not marked" tone="neutral" />;
}

/** The opened part of a class card: how the class went, step by step, and what it had. */
function SessionDetails({ session: s }: { session: HistorySession }) {
  const { c } = useTheme();
  const steps = buildClassFlow(s);
  const hasActual = !!s.actualDuration;
  const notes = s.notes?.trim();
  const courseMeta = [s.course?.level, s.course?.category].filter((part): part is string => !!part);

  return (
    <View style={{ paddingHorizontal: 16, paddingBottom: 18, gap: 18 }}>
      {notes ? <T color="muted">“{notes}”</T> : null}

      {/* Class flow */}
      <View>
        {steps.map((step, i) => {
          const last = i === steps.length - 1;
          return (
            <Row key={step.key} gap={14} align="stretch">
              <View style={{ width: 24, alignItems: "center" }}>
                <Icon name={step.recorded ? "check-circle" : "circle"} weight={step.recorded ? "fill" : "regular"} size={24} color={step.recorded ? c.primary : c.borderStrong} />
                {!last ? <View style={{ flex: 1, width: 2, borderRadius: 1, backgroundColor: c.border }} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: last ? 0 : 14, paddingTop: 2 }}>
                <T variant="smallStrong" color={step.recorded ? "text" : "faint"}>
                  {step.label}
                </T>
                <T variant="small" color="muted">
                  {step.when ? `${formatDateTime(step.when)}. ` : ""}
                  {step.detail}
                </T>
              </View>
            </Row>
          );
        })}
      </View>

      {/* What the class had */}
      <View style={{ gap: 9 }}>
        <Divider />
        <KeyValue label="Course" value={[s.course?.title || "—", ...courseMeta.map(capitaliseWords)].join(", ")} />
        <KeyValue label="Teacher" value={s.teacher?.fullName || "Fajr Academy teacher"} />
        <KeyValue label="Kind of class" value={classTypeLabel(s.classType)} />
        <KeyValue label="Time spent" value={hasActual ? `${s.actualDuration} min of ${s.duration || 45}` : `${s.duration || 45} min planned`} />
        <KeyValue label="Class ID" value={s.classId || "—"} />
      </View>

      {s.meetLink ? (
        <Row gap={10}>
          {isWebLink(s.meetLink) ? <Button title="Open link" icon="external-link" size="sm" variant="soft" style={{ flex: 1 }} block onPress={() => void openExternal(s.meetLink)} /> : null}
          <Button title="Copy link" icon="copy" variant="secondary" size="sm" style={{ flex: 1 }} block onPress={() => void copyText(s.meetLink as string, "Copied")} />
        </Row>
      ) : null}
    </View>
  );
}

interface SessionCardProps {
  session: HistorySession;
  open: boolean;
  /** The whole history is on show, so the date carries its year */
  showYear: boolean;
  onToggle: (id: string) => void;
}

/** One lesson: the day, what was taught, and whether the student was there. Tapping it opens the whole story. */
const SessionCard = React.memo(function SessionCard({ session: s, open, showYear, onToggle }: SessionCardProps) {
  const { c } = useTheme();
  const when = conductedAt(s);
  const topic = s.topic?.trim();
  const [day, month] = when ? formatDate(when, "dayMonth").split(" ") : ["–", ""];
  const stamp = when ? formatDate(when, "weekday") : "No date";

  return (
    <Card padding={0}>
      <Pressable
        onPress={() => onToggle(s._id)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${stamp}, ${topic || s.course?.title || "class"}, ${s.studentAttendance === "present" ? "present" : s.studentAttendance === "absent" ? "absent" : "not marked"}`}
        style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 16 }}
      >
        <View style={{ width: 42, alignItems: "center" }}>
          <T variant="h2">{day}</T>
          <T variant="caption" color="faint">
            {month}
          </T>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <T variant="bodyStrong" numberOfLines={open ? undefined : 2}>
            {topic || s.course?.title || "Class"}
          </T>
          <T variant="small" color="muted" numberOfLines={open ? undefined : 2}>
            {[topic ? s.course?.title : "", when ? formatTimeOfDay(when) : "", `${sessionMinutes(s)} min`].filter(Boolean).join(", ")}
          </T>
          {showYear && when ? (
            <T variant="small" color="faint">
              {stamp}
            </T>
          ) : null}
        </View>
        <AttendanceBadge value={s.studentAttendance} />
        <Icon name={open ? "chevron-up" : "chevron-down"} size={16} color={c.textFaint} />
      </Pressable>

      {open ? <SessionDetails session={s} /> : null}
    </Card>
  );
});

interface ClassHistoryProps {
  history: HistorySession[];
  student?: { fullName?: string; studentId?: string } | null;
  /** Opens already searching for this text (a course card's "Class history" button), across all months */
  initialSearch?: string;
  /** What sits above the history on the page (the live-class banner) */
  top?: React.ReactNode;
  refreshing: boolean;
  onRefresh: () => void | Promise<void>;
}

export default function ClassHistory({ history, student = null, initialSearch = "", top, refreshing, onRefresh }: ClassHistoryProps) {
  const { c } = useTheme();
  // Lazy initialiser: "now" is read once, when the tab opens, not on every render
  const [currentKey] = useState(() => monthKey(new Date()));
  const [month, setMonth] = useState<string>(initialSearch ? ALL : currentKey);
  const [search, setSearch] = useState(initialSearch);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const months = useMemo(() => buildMonthOptions(history, currentKey), [history, currentKey]);
  const monthIndex = months.findIndex((m) => m.key === month);
  const latestWithClasses = months.find((m) => m.count > 0);

  const monthChoices = useMemo<Option[]>(
    () => [
      { value: ALL, label: `All months (${history.length} classes)` },
      ...months.map((m) => ({ value: m.key, label: `${m.label} (${m.count})` })),
    ],
    [months, history.length, currentKey]
  );

  const inMonth = useMemo(() => {
    const sorted = sortNewestFirst(history);
    if (month === ALL) return sorted;
    return sorted.filter((s) => {
      const d = conductedAt(s);
      return d !== null && monthKey(d) === month;
    });
  }, [history, month]);

  const visible = useMemo(() => inMonth.filter((s) => matchesSearch(s, search)), [inMonth, search]);

  const rows = useMemo<ListRow[]>(() => {
    if (month !== ALL) return visible.map((session) => ({ kind: "session", session }));
    // Whole history: put a month heading in front of each month's classes
    const keyOf = (s: HistorySession) => {
      const d = conductedAt(s);
      return d ? monthKey(d) : "undated";
    };
    const counts = new Map<string, number>();
    for (const s of visible) counts.set(keyOf(s), (counts.get(keyOf(s)) ?? 0) + 1);
    const out: ListRow[] = [];
    let last = "";
    for (const s of visible) {
      const key = keyOf(s);
      if (key !== last) {
        out.push({ kind: "month", key, label: key === "undated" ? "No date recorded" : monthLabel(key), count: counts.get(key) ?? 0 });
        last = key;
      }
      out.push({ kind: "session", session: s });
    }
    return out;
  }, [visible, month]);

  const totals = useMemo(() => summariseSessions(visible), [visible]);
  const presentPct = totals.classes > 0 ? Math.round((totals.present / totals.classes) * 100) : 0;

  // The PDF is one month's record: it takes every class of the month, whatever the search box says
  const canExport = month !== ALL && inMonth.length > 0;

  const exportSummary = async () => {
    if (!canExport || exporting) return;
    setExporting(true);
    setExportError(null);
    try {
      await shareLessonSummaryPdf({ student, month, sessions: inMonth, generatedAt: new Date() });
    } catch {
      setExportError("The lesson summary could not be created. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const toggle = useCallback(
    (id: string) =>
      setExpanded((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    []
  );

  // The classes of a later month come in from the leading side, those of an earlier one from the other
  const slide = useSlideIn(month === ALL ? 0 : monthOrder(month));

  const monthTitle = month === ALL ? "All months" : monthLabel(month);
  const showYear = month === ALL;

  const header =
    history.length === 0 ? (
      <View style={{ gap: 16 }}>
        {top}
        <Card padding={0}>
          <EmptyState icon="clock" title="No lessons yet" message="Each class you finish shows up here." />
        </Card>
      </View>
    ) : (
      <View style={{ gap: 16 }}>
        {top}

        {/* ── Filters: month, search ── */}
        <View style={{ gap: 10 }}>
          <Row gap={8}>
            <IconButton icon="chevron-left" accessibilityLabel="Earlier month" disabled={monthIndex < 0 || monthIndex >= months.length - 1} onPress={() => setMonth(months[monthIndex + 1].key)} />
            <Select compact value={month} options={monthChoices} onChange={setMonth} title="Choose a month" icon="calendar" containerStyle={{ flex: 1 }} />
            <IconButton icon="chevron-right" accessibilityLabel="Later month" disabled={monthIndex <= 0} onPress={() => setMonth(months[monthIndex - 1].key)} />
          </Row>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Search topic, course or teacher" />
          {month !== currentKey ? <TextLink title="Back to this month" onPress={() => setMonth(currentKey)} style={{ alignSelf: "flex-start", marginLeft: 2 }} /> : null}
        </View>

        {/* ── Totals for what is on screen ── */}
        <TileGrid>
          <StatTile label="Classes" value={totals.classes} />
          <StatTile label="Present" value={`${totals.present} (${presentPct}%)`} tone="success" />
          <StatTile label="Time in class" value={formatMinutes(totals.minutes)} />
          <StatTile label="Topics" value={totals.topics} />
        </TileGrid>

        {/* ── Monthly lesson summary PDF ── */}
        <Button title={exporting ? "Preparing the PDF…" : month === ALL ? "Choose a month to download its summary" : `Download ${monthTitle} summary`} icon="file-pdf" variant="soft" block loading={exporting} disabled={!canExport} onPress={() => void exportSummary()} />
        {exportError ? (
          <Banner tone="danger" message={exportError}>
            <Button title="Try again" variant="danger" size="sm" onPress={() => void exportSummary()} />
          </Banner>
        ) : null}

        {/* ── Nothing to list ── */}
        {visible.length === 0 ? (
          <Animated.View style={slide}>
            <Card style={{ alignItems: "center", gap: 6, paddingVertical: 28 }}>
              {search.trim() ? (
                <>
                  <T variant="bodyStrong" center>
                    No classes found
                  </T>
                  <T variant="small" color="faint" center>
                    Nothing in {monthTitle.toLowerCase()} matches &quot;{search}&quot;.
                  </T>
                  <Button title="Clear search" variant="secondary" size="sm" style={{ alignSelf: "center", marginTop: 8 }} onPress={() => setSearch("")} />
                </>
              ) : (
                <>
                  <T variant="bodyStrong" center>
                    No classes in {monthTitle}
                  </T>
                  <T variant="small" color="faint" center>
                    No completed class was recorded in this period.
                  </T>
                  <Row gap={8} wrap justify="center" style={{ marginTop: 8 }}>
                    {latestWithClasses && latestWithClasses.key !== month ? (
                      <Button title={`Go to ${latestWithClasses.label}`} size="sm" onPress={() => setMonth(latestWithClasses.key)} />
                    ) : null}
                    <Button title="Show all months" variant="secondary" size="sm" onPress={() => setMonth(ALL)} />
                  </Row>
                </>
              )}
            </Card>
          </Animated.View>
        ) : null}
      </View>
    );

  return (
    <FlatList
      data={history.length === 0 ? [] : rows}
      keyExtractor={(item) => (item.kind === "month" ? `month-${item.key}` : item.session._id)}
      extraData={expanded}
      ListHeaderComponent={header}
      renderItem={({ item }) => (
        <Animated.View style={slide}>
          {item.kind === "month" ? (
            <Row gap={8} justify="space-between" style={{ paddingHorizontal: 2, paddingTop: 8 }}>
              <T variant="title">{item.label}</T>
              <T variant="small" color="muted">
                {item.count} class{item.count === 1 ? "" : "es"}
              </T>
            </Row>
          ) : (
            <SessionCard session={item.session} open={expanded.has(item.session._id)} showYear={showYear} onToggle={toggle} />
          )}
        </Animated.View>
      )}
      contentContainerStyle={{ paddingHorizontal: PAGE, paddingTop: 10, gap: 10, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} colors={[c.primary]} tintColor={c.primary} progressBackgroundColor={c.surface} />}
    />
  );
}
