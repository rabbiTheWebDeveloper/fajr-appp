import React from "react";
import { View } from "react-native";

import { openExternal } from "@/lib/device";
import { useNow } from "@/lib/hooks";
import { useNav } from "@/navigation/nav";
import { NextClassSkeleton, timeSpan } from "@/screens/student/dashboard/NextClassCard";
import { PulseDot } from "@/screens/student/dashboard/PulseDot";
import { academyToday, type TodayClass } from "@/screens/teacher/dashboard/schedule-utils";
import { radius } from "@/theme/palette";
import { useTheme } from "@/theme/ThemeContext";
import { Avatar, Button, Card, ErrorState, Row, T } from "@/ui";

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));
const lead = { borderRadius: radius.xl, padding: 18, gap: 14 } as const;

interface LeadClassCardProps {
  /** Today's routine classes, in order */
  classes: TodayClass[];
  loading: boolean;
  /** Set when the schedule could not be loaded */
  error: string;
  onRetry: () => void;
}

/**
 * The one card the teacher's home is about: the class that is running (or should be), else the
 * next class of today with a countdown, ticking every second on the academy's clock. With nothing left today it says so.
 */
export function LeadClassCard({ classes, loading, error, onRetry }: LeadClassCardProps) {
  const nav = useNav();
  const { c } = useTheme();
  const now = useNow(1000);
  const { minutes, seconds } = academyToday(now);

  if (loading) return <NextClassSkeleton />;
  if (error) {
    return (
      <Card padding={0} style={{ borderRadius: radius.xl }}>
        <ErrorState compact title="Could not load today's classes" message={error} onRetry={onRetry} />
      </Card>
    );
  }

  const openClasses = () => nav.go("TeacherClasses");
  const timed = classes.flatMap((item) => (item.startMins === null || item.endMins === null || item.state === "completed" ? [] : [{ ...item, startMins: item.startMins, endMins: item.endMins }]));
  // A class started in the app comes first, then the one whose time it is, then the next one
  const session = timed.find((item) => item.state === "live") ?? timed.find((item) => minutes >= item.startMins && minutes < item.endMins) ?? timed.find((item) => item.startMins > minutes);

  if (!session) {
    const missed = classes.filter((item) => item.state === "overdue").length;
    return (
      <Card style={lead}>
        <View style={{ gap: 3 }}>
          <T variant="h2">{classes.length ? "No more classes today" : "No classes today"}</T>
          <T color="muted">{missed ? `${missed} of today's classes ${missed === 1 ? "was" : "were"} not held in the app.` : classes.length ? "Every class of today is done." : "Your whole week is in the schedule."}</T>
        </View>
        <Button title={missed ? "Go to my classes" : "Full routine"} icon="calendar" variant="soft" size="lg" block onPress={missed ? openClasses : () => nav.go("TeacherSchedule")} />
      </Card>
    );
  }

  const live = session.state === "live";
  const ongoing = live || minutes >= session.startMins;
  let status: string;
  let clock = "";
  if (ongoing) {
    const left = (session.endMins - minutes) * 60 - seconds;
    status = live ? "Class in progress" : "It is class time";
    // A class that is running may have begun late: how much of it is left stands on the classes page, which knows when it began
    if (!live) clock = left > 0 ? `${Math.floor(left / 60)}:${pad2(left % 60)} left` : "Time is up";
  } else {
    const total = Math.max(0, (session.startMins - minutes) * 60 - seconds);
    const hours = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    status = hours > 0 ? `Next class in ${hours} h ${mins} min` : mins >= 15 ? `Next class in ${mins} minutes` : `Next class in ${mins}:${pad2(total % 60)}`;
  }
  const meetLink = session.meetLink;
  const course = session.course?.title || "Class";

  return (
    <Card style={lead}>
      <Row justify="space-between" gap={10}>
        <Row gap={8} style={{ flexShrink: 1 }}>
          {ongoing ? <PulseDot color={c.danger} size={9} /> : null}
          <T variant="smallStrong" color={ongoing ? "danger" : "primary"} style={{ fontVariant: ["tabular-nums"], flexShrink: 1 }}>
            {status}
          </T>
        </Row>
        {clock ? (
          <T variant="smallStrong" color="muted" style={{ fontVariant: ["tabular-nums"] }}>
            {clock}
          </T>
        ) : null}
      </Row>
      <Row gap={13}>
        <Avatar name={session.student?.fullName || course} size={50} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <T variant="h2" numberOfLines={2}>
            {session.student?.fullName || course}
          </T>
          <T color="muted" numberOfLines={2}>
            {session.student?.fullName ? `${course}, ` : ""}
            {timeSpan(session.startMins, session.endMins)}
          </T>
        </View>
      </Row>
      <Row gap={10}>
        {live ? (
          <>
            {meetLink ? <Button title="Open class" icon="video" iconWeight="fill" size="lg" block style={{ flex: 1.3 }} onPress={() => void openExternal(meetLink)} /> : null}
            <Button title="End class" variant={meetLink ? "secondary" : "primary"} size="lg" block style={{ flex: 1 }} onPress={() => nav.go("TeacherClasses", { end: Date.now() })} />
          </>
        ) : (
          <>
            <Button title={ongoing ? "Start class" : "My classes"} icon="video" iconWeight="fill" variant={ongoing ? "primary" : "soft"} size="lg" block style={{ flex: 1 }} onPress={openClasses} />
            {meetLink ? <Button title="Open meeting" variant="secondary" size="lg" block style={{ flex: 1 }} onPress={() => void openExternal(meetLink)} /> : null}
          </>
        )}
      </Row>
    </Card>
  );
}
