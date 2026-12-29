import React, { useMemo, useState } from "react";
import { View } from "react-native";

import { errorMessage } from "@/api/client";
import { MONTH_NAMES } from "@/lib/format";
import { shareHtmlAsPdf } from "@/lib/files";
import { useFetch } from "@/lib/hooks";
import { academyClock } from "@/lib/student-dashboard-shared";
import { DAY_LABELS, type SlotDay } from "@/lib/teacher-slot-shared";
import { WeekStrip, weekFromToday, type WeekDay } from "@/screens/shared/WeekStrip";
import TimetableImageSheet from "@/screens/student/schedule/TimetableImageSheet";
import { DAYS, buildTimetableHtml, hasClassOn, timeText, timesOn, type ScheduleDoc, type ScheduleReply } from "@/screens/student/schedule/schedule-utils";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, Button, Card, EmptyState, ErrorState, Icon, Row, Screen, Segmented, Skeleton, SwitchView, T, toast } from "@/ui";

/** One class: when it starts and ends on the left, what and with whom on the card. The class of today is filled. */
function Slot({ schedule, day, filled }: { schedule: ScheduleDoc; day: SlotDay; filled?: boolean }) {
  const { c } = useTheme();
  const { start, end } = timesOn(schedule, day);
  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      <View style={{ width: 66, paddingTop: 13 }}>
        <T variant="smallStrong">{timeText(start)}</T>
        <T variant="caption" color="faint">
          {timeText(end)}
        </T>
      </View>
      <Row gap={12} style={{ flex: 1, paddingVertical: 13, paddingHorizontal: 15, borderRadius: 16, backgroundColor: filled ? c.primary : c.surface }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="bodyStrong" color={filled ? "onPrimary" : "text"}>
            {schedule.course?.title || "Class"}
          </T>
          <T variant="small" color={filled ? "onPrimary" : "muted"}>
            {schedule.teacher?.fullName || "Teacher"}
          </T>
        </View>
        <Icon name="video" size={22} weight={filled ? "fill" : "regular"} color={filled ? c.onPrimary : c.textFaint} />
      </Row>
    </View>
  );
}

/** The chosen day, then the class days after it within the week */
function DayPlan({ schedule, week, from }: { schedule: ScheduleDoc; week: WeekDay[]; from: SlotDay }) {
  const start = week.findIndex((d) => d.day === from);
  const shown = week.slice(start).filter((d, i) => i === 0 || hasClassOn(schedule, d.day));
  return (
    <>
      {shown.map(({ day, date, month, today }) => (
        <View key={day} style={{ gap: 10 }}>
          <T variant="title" style={{ marginLeft: 2 }}>
            {today ? "Today" : DAY_LABELS[day]}, {date} {MONTH_NAMES[month]}
          </T>
          {hasClassOn(schedule, day) ? (
            <Slot schedule={schedule} day={day} filled={today} />
          ) : (
            <Card>
              <T color="muted">No class on this day.</T>
            </Card>
          )}
        </View>
      ))}
    </>
  );
}

export default function StudentScheduleScreen() {
  const { data, loading, refreshing, error, refresh, retry } = useFetch<ScheduleReply>("/api/student-portal/schedule");
  const [view, setView] = useState<"day" | "week">("day");
  const week = useMemo(() => weekFromToday(), []);
  // Opens on today, on the academy's calendar (Bangladesh)
  const [selectedDay, setSelectedDay] = useState<SlotDay>(() => academyClock().day);
  const [imageOpen, setImageOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const schedule = data?.success ? (data.schedule ?? null) : null;
  const failed = !loading && (!data || !data.success);

  const exportPdf = async () => {
    if (!schedule || exporting) return;
    setExporting(true);
    try {
      await shareHtmlAsPdf(buildTimetableHtml(schedule), "my-schedule", { landscape: true });
    } catch (e) {
      toast.error(errorMessage(e, "Could not create the PDF. Please try again."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      {loading ? (
        <View accessibilityLabel="Loading your schedule" style={{ gap: 16 }}>
          <Skeleton height={42} rounded={13} />
          <Skeleton height={76} rounded={14} />
          <Skeleton height={72} rounded={16} />
          <Skeleton height={72} rounded={16} />
        </View>
      ) : failed ? (
        <Card padding={0}>
          <ErrorState title="We could not load your schedule" message={error || data?.message || "Please check your internet connection and try again."} onRetry={retry} />
        </Card>
      ) : !schedule ? (
        <Card padding={0}>
          <EmptyState icon="calendar" title="No weekly times yet" message="The academy sets your class times. Please contact us if you expected to see them here." />
        </Card>
      ) : (
        <>
          {/* A pull-to-refresh that failed keeps the timetable on screen and says so */}
          {error ? <Banner tone="warning" title="Could not refresh" message={`${error} Showing what was loaded last.`} /> : null}

          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "day", label: "Day" },
              { value: "week", label: "Week" },
            ]}
          />

          <SwitchView index={view === "day" ? 0 : 1} style={{ gap: 20 }}>
            {view === "day" ? (
              <>
                <WeekStrip week={week} selected={selectedDay} hasClass={(day) => hasClassOn(schedule, day)} onSelect={setSelectedDay} />
                <DayPlan schedule={schedule} week={week} from={selectedDay} />
              </>
            ) : (
              DAYS.map((day) => (
                <View key={day} style={{ gap: 8 }}>
                  <T variant="title" color={hasClassOn(schedule, day) ? "text" : "faint"} style={{ marginLeft: 2 }}>
                    {DAY_LABELS[day]}
                    {hasClassOn(schedule, day) ? "" : ", free"}
                  </T>
                  {hasClassOn(schedule, day) ? <Slot schedule={schedule} day={day} filled={day === week[0].day} /> : null}
                </View>
              ))
            )}
          </SwitchView>

          <Row gap={10}>
            <Button title="Save image" icon="image" variant="outline" size="sm" style={{ flex: 1 }} block onPress={() => setImageOpen(true)} />
            <Button title={exporting ? "Preparing…" : "Export PDF"} icon="file-pdf" variant="outline" size="sm" style={{ flex: 1 }} block loading={exporting} onPress={() => void exportPdf()} />
          </Row>

          <TimetableImageSheet visible={imageOpen} onClose={() => setImageOpen(false)} schedule={schedule} />
        </>
      )}
    </Screen>
  );
}
