import React, { useMemo, useState } from "react";
import { View } from "react-native";

import { MONTH_NAMES, academyMinutesNow } from "@/lib/format";
import { useAppForeground, useFetch, useNow } from "@/lib/hooks";
import { DAY_LABELS, type SlotDay } from "@/lib/teacher-slot-shared";
import { useHeaderAction } from "@/navigation/AppHeader";
import { useNav } from "@/navigation/nav";
import { WeekStrip, weekFromToday } from "@/screens/shared/WeekStrip";
import AddTeachingSlotSheet from "@/screens/teacher/schedule/AddTeachingSlotSheet";
import { DayTimeline, WeeklyRoutine } from "@/screens/teacher/schedule/ScheduleViews";
import { buildTimelineForDay, schedulesForDay, todaySlotDay, type ScheduleReply } from "@/screens/teacher/schedule/schedule-utils";
import { Banner, Card, EmptyState, ErrorState, ListGroup, ListItem, Row, Screen, Segmented, Skeleton, SwitchView, T, toast } from "@/ui";

interface OfferState {
  open: boolean;
  day?: SlotDay;
  range?: { startMins: number; endMins: number };
}

const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** The teacher's weekly routine: one day in detail with the free time in it, or the whole week */
export default function TeacherScheduleScreen() {
  const nav = useNav();
  // Which class is running follows the clock; half a minute is fine-grained enough
  const now = useNow(30000);
  const { data, loading, refreshing, error, refresh, reload, retry } = useFetch<ScheduleReply>("/api/teacher-portal/schedule");
  const [view, setView] = useState<"day" | "week">("day");
  // "Today" and "now" are the academy's (Bangladesh time), whatever the phone's own time zone is
  const todayKey = todaySlotDay(now);
  const currentMinutes = academyMinutesNow(now);
  const week = useMemo(() => weekFromToday(now), [todayKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const [picked, setPicked] = useState<SlotDay | null>(null);
  const day = picked ?? todayKey;
  const [offer, setOffer] = useState<OfferState>({ open: false });

  useHeaderAction("calendar-plus", "Times you offer for new students", () => nav.go("TeacherSlots"));

  // A routine changed elsewhere (a student's schedule was edited) shows up on return to the app
  useAppForeground(() => {
    void reload();
  });

  const schedules = useMemo(() => (data?.success && Array.isArray(data.schedules) ? data.schedules : []), [data]);
  const timeline = useMemo(() => buildTimelineForDay(schedules, day, todayKey, currentMinutes), [schedules, day, todayKey, currentMinutes]);
  const classCount = timeline.filter((s) => !s.isFree).length;
  const freeCount = timeline.length - classCount;
  const shown = week.find((d) => d.day === day) ?? week[0];

  const failed = !loading && !data?.success;

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <Segmented
        value={view}
        onChange={setView}
        options={[
          { value: "day", label: "Day" },
          { value: "week", label: "Week" },
        ]}
      />

      {loading ? (
        <View accessibilityLabel="Loading your schedule" style={{ gap: 14 }}>
          <Skeleton height={76} rounded={14} />
          <Skeleton height={72} rounded={16} />
          <Skeleton height={72} rounded={16} />
          <Skeleton height={72} rounded={16} />
        </View>
      ) : failed ? (
        <Card padding={0}>
          <ErrorState title="We could not load your schedule" message={error || data?.message} onRetry={retry} />
        </Card>
      ) : (
        <>
          {error ? <Banner tone="warning" title="Could not refresh" message={`${error} Showing what was loaded last.`} /> : null}

          <SwitchView index={view === "day" ? 0 : 1} style={{ gap: 20 }}>
            {view === "day" ? (
              <>
                <WeekStrip week={week} selected={day} hasClass={(d) => schedulesForDay(schedules, d).length > 0} onSelect={setPicked} />
                <View style={{ gap: 10 }}>
                  <Row justify="space-between" gap={10} align="baseline" wrap style={{ paddingHorizontal: 2 }}>
                    <T variant="title">
                      {shown.today ? "Today" : DAY_LABELS[day]}, {shown.date} {MONTH_NAMES[shown.month]}
                    </T>
                    {timeline.length ? (
                      <T variant="small" color="muted">
                        {plural(classCount, "class", "classes")}
                        {freeCount ? `, ${plural(freeCount, "free slot")}` : ""}
                      </T>
                    ) : null}
                  </Row>
                  {timeline.length ? (
                    <DayTimeline slots={timeline} onOffer={(range) => setOffer({ open: true, day, range })} onOpenLive={() => nav.go("TeacherClasses")} />
                  ) : (
                    <Card padding={0}>
                      <EmptyState compact icon="coffee" title="No classes on this day" message="You can offer times on this day for new students." actionLabel="Offer a time" onAction={() => setOffer({ open: true, day })} />
                    </Card>
                  )}
                </View>
              </>
            ) : (
              <WeeklyRoutine schedules={schedules} todayKey={todayKey} />
            )}
          </SwitchView>

          <ListGroup>
            <ListItem icon="calendar-plus" title="Times you offer" subtitle="When you can take new students" onPress={() => nav.go("TeacherSlots")} />
            <ListItem icon="users" title="Change a student's days or times" onPress={() => nav.go("TeacherStudents")} />
          </ListGroup>
        </>
      )}

      <AddTeachingSlotSheet
        visible={offer.open}
        onClose={() => setOffer((prev) => ({ ...prev, open: false }))}
        initialDay={offer.day}
        initialStartMins={offer.range?.startMins}
        initialEndMins={offer.range?.endMins}
        onSuccess={(message) => {
          toast.success(message);
          void reload();
        }}
      />
    </Screen>
  );
}
