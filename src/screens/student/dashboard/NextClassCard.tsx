import React from "react";
import { View } from "react-native";

import { openExternal } from "@/lib/device";
import { useNow } from "@/lib/hooks";
import { ACADEMY_UTC_OFFSET_MINS, academyClock, classPhase, type NextClass, type TodayClass } from "@/lib/student-dashboard-shared";
import { DAY_LABELS, minsToDisplay } from "@/lib/teacher-slot-shared";
import { useNav } from "@/navigation/nav";
import { PulseDot } from "@/screens/student/dashboard/PulseDot";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Avatar, Badge, Button, Card, Row, Skeleton, T } from "@/ui";

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));

/** The class this card is about: the one running, or the next of today. `null` when nothing is left today. */
export function leadingClass(classes: TodayClass[], now: Date): TodayClass | null {
  const mins = academyClock(now).minutes;
  const open = classes.filter((item) => ["live", "paused", "starting", "upcoming"].includes(classPhase(item, mins))).sort((a, b) => a.startMins - b.startMins);
  return open.find((item) => classPhase(item, mins) !== "upcoming") ?? open[0] ?? null;
}

/** "6:30 to 7:15 AM": the half of the day is said once when both ends share it */
export function timeSpan(startMins: number, endMins: number): string {
  const start = minsToDisplay(startMins);
  const end = minsToDisplay(endMins);
  return `${start.slice(-2) === end.slice(-2) ? start.slice(0, -3) : start} to ${end}`;
}

const lead = { borderRadius: radius.xl, padding: 18, gap: 14 } as const;

/** While the page's first data is on its way */
export function NextClassSkeleton() {
  return (
    <Card style={lead}>
      <Row justify="space-between">
        <Skeleton height={16} width={130} />
        <Skeleton height={16} width={96} />
      </Row>
      <Row gap={13}>
        <Skeleton height={50} width={50} rounded={25} />
        <View style={{ flex: 1, gap: 8 }}>
          <Skeleton height={20} width="80%" />
          <Skeleton height={15} width="55%" />
        </View>
      </Row>
      <Skeleton height={52} rounded={radius.md} />
    </Card>
  );
}

interface NextClassCardProps {
  /** Today's classes, in order */
  classes: TodayClass[];
  /** The first class on a later day */
  nextClass: NextClass | null;
}

/**
 * The one card the home page is about: the class running right now with the time left, or the next one with a
 * countdown to its start, ticking every second. Class times are read on the academy's clock (Bangladesh, UTC+6),
 * so "8:00 PM" is the same moment for a student abroad as for one in Dhaka.
 */
export default function NextClassCard({ classes, nextClass }: NextClassCardProps) {
  const now = useNow(1000);
  const nav = useNav();
  const { c } = useTheme();
  // A phone set to another time zone: say which clock the class times are on
  const abroad = -now.getTimezoneOffset() !== ACADEMY_UTC_OFFSET_MINS;
  const zone = abroad ? (
    <T variant="small" color="faint">
      Class times are in Bangladesh time (UTC+6).
    </T>
  ) : null;

  const session = leadingClass(classes, now);
  if (!session) {
    if (!nextClass) {
      return (
        <Card style={lead}>
          <View style={{ gap: 3 }}>
            <T variant="h2">No class planned yet</T>
            <T color="muted">Your teacher or the academy will set up your class routine soon.</T>
          </View>
          <Button title="See schedule" icon="calendar" variant="soft" size="lg" block onPress={() => nav.go("StudentSchedule")} />
        </Card>
      );
    }
    return (
      <Card style={lead}>
        <Row justify="space-between" gap={10}>
          <T variant="smallStrong" color="primary">
            Next class {nextClass.daysAhead === 1 ? "tomorrow" : `on ${DAY_LABELS[nextClass.day]}`}
          </T>
          <T variant="smallStrong" color="muted">
            {timeSpan(nextClass.startMins, nextClass.endMins)}
          </T>
        </Row>
        <ClassLine title={nextClass.courseTitle} teacher={nextClass.teacherName} />
        <Button title="See schedule" icon="calendar" variant="soft" size="lg" block onPress={() => nav.go("StudentSchedule")} />
        {zone}
      </Card>
    );
  }

  const clock = academyClock(now);
  const seconds = now.getUTCSeconds();
  const phase = classPhase(session, clock.minutes);
  const live = phase === "live" || phase === "paused";
  let when: string;
  if (phase === "upcoming") {
    const total = Math.max(0, (session.startMins - clock.minutes) * 60 - seconds);
    const hours = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    when = hours > 0 ? `Starts in ${hours} h ${mins} min` : mins >= 15 ? `Starts in ${mins} minutes` : `Starts in ${mins}:${pad2(total % 60)}`;
  } else {
    const left = Math.max(0, (session.endMins - clock.minutes) * 60 - seconds);
    const remains = left > 0 ? `, ${Math.floor(left / 60)}:${pad2(left % 60)} left` : "";
    when = phase === "paused" ? "Paused by your teacher" : phase === "live" ? `Live now${remains}` : `Class time${remains}`;
  }
  const meetLink = session.meetLink;

  return (
    <Card style={lead}>
      <Row justify="space-between" gap={10}>
        <Row gap={8} style={{ flexShrink: 1 }}>
          {live ? <PulseDot color={c.danger} /> : null}
          <T variant="smallStrong" color={live ? "danger" : "primary"} style={{ fontVariant: ["tabular-nums"], flexShrink: 1 }}>
            {when}
          </T>
        </Row>
        <T variant="smallStrong" color="muted">
          {timeSpan(session.startMins, session.endMins)}
        </T>
      </Row>
      <ClassLine title={session.courseTitle || "Your class"} teacher={session.teacherName} extra={session.classType} />
      {meetLink ? (
        <Button title={live ? "Join class now" : "Join class"} icon="video" iconWeight="fill" variant={live ? "danger" : "primary"} size="lg" block onPress={() => void openExternal(meetLink)} accessibilityLabel={`Join ${session.courseTitle}`} />
      ) : (
        <Button title={live ? "Open the class" : "Go to my classes"} icon="video" iconWeight="fill" variant={live ? "danger" : "soft"} size="lg" block onPress={() => nav.go("StudentClasses")} />
      )}
      {zone}
    </Card>
  );
}

function ClassLine({ title, teacher, extra }: { title: string; teacher?: string; extra?: string | null }) {
  return (
    <Row gap={13}>
      <Avatar name={teacher || title} size={50} />
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <T variant="h2" numberOfLines={2}>
          {title}
        </T>
        {teacher ? (
          <T color="muted" numberOfLines={1}>
            {teacher}
          </T>
        ) : null}
        {extra ? <Badge tone="violet" label={extra === "makeup" ? "Make-up class" : "Retake class"} style={{ marginTop: 5 }} /> : null}
      </View>
    </Row>
  );
}
