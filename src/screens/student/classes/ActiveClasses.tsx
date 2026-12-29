import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";

import { useAppForeground } from "@/lib/hooks";
import { useNav } from "@/navigation/nav";
import { conductedAt, formatMonthDay, monthKey, summariseSessions, type HistorySession } from "@/screens/student/classes/class-history-utils";
import {
  buildClassPlan,
  countdownText,
  courseFacts,
  dayHeading,
  dayName,
  type ActiveSession,
  type ClassItem,
  type WeeklyClass,
} from "@/screens/student/classes/class-schedule-utils";
import { PulseDot } from "@/screens/student/dashboard/PulseDot";
import { timeSpan } from "@/screens/student/dashboard/NextClassCard";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Avatar, Badge, Button, Card, Divider, EmptyState, ListGroup, ProgressBar, Row, Section, StatTile, T, TileGrid } from "@/ui";

export interface CourseCard {
  _id?: string;
  title: string;
  category?: string;
  level?: string;
  /** A teacher record when the server filled it in; otherwise only an id, which has no name to show */
  instructor?: { fullName?: string } | string | null;
  progress?: number;
  enrollmentStatus?: string;
}

interface ActiveClassesProps {
  courses: CourseCard[];
  history: HistorySession[];
  weekly: WeeklyClass[];
  sessions: ActiveSession[];
  /** Opens the join screen for a class that has a meeting link */
  onJoin: (item: ClassItem) => void;
  /** Opens the history tab on this course */
  onViewHistory: (courseTitle: string) => void;
}

const TICK_MS = 30_000;

const instructorName = (course: CourseCard) => (course.instructor && typeof course.instructor === "object" ? course.instructor.fullName : undefined);

/** "pre-intermediate" -> "Pre-Intermediate" */
const capitaliseWords = (text: string) => text.replace(/(^|[^\w'’])([a-z])/g, (_match, before: string, ch: string) => before + ch.toUpperCase());

/** The class this page is about: the one running now, or the next one, with the button that opens its join screen */
function LeadCard({ item, now, onJoin }: { item: ClassItem; now: Date; onJoin: (item: ClassItem) => void }) {
  const { c } = useTheme();
  const live = item.state === "live";
  const paused = item.state === "paused";
  const countdown = countdownText(item.startsAt, item.endsAt, now);
  const waiting = paused ? "Your teacher will resume soon." : live ? "Your teacher has not shared the class link yet." : "The join button appears here when your teacher shares the class link.";
  return (
    <Card accessibilityLabel={live || paused ? "Live class" : "Next class"} style={{ borderRadius: radius.xl, padding: 18, gap: 14 }}>
      <Row justify="space-between" gap={10} align="flex-start">
        <Row gap={8} style={{ flexShrink: 1 }}>
          {live ? <PulseDot color={c.danger} /> : null}
          <T variant="smallStrong" color={live ? "danger" : paused ? "warning" : "primary"} style={{ flexShrink: 1 }}>
            {live ? "Live now" : paused ? "On a short break" : countdown.text}
          </T>
        </Row>
        <T variant="smallStrong" color="muted" style={{ textAlign: "right" }}>
          {live || paused ? timeSpan(item.startMins, item.endMins) : `${dayHeading(item.startsAt, now)}, ${timeSpan(item.startMins, item.endMins)}`}
        </T>
      </Row>
      <Row gap={13}>
        <Avatar name={item.teacherName || item.courseTitle} size={50} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <T variant="h2">{item.courseTitle}</T>
          {item.teacherName ? <T color="muted">{item.teacherName}</T> : null}
        </View>
      </Row>
      {item.startsOn ? (
        <T variant="small" color="muted">
          This class begins on {formatMonthDay(item.startsOn, true)}.
        </T>
      ) : null}
      {item.meetLink ? (
        <Button title={live ? "Join class now" : "Join class"} icon="video" iconWeight="fill" variant={live ? "danger" : "primary"} size="lg" block onPress={() => onJoin(item)} />
      ) : (
        <T variant="small" color="faint">
          {waiting}
        </T>
      )}
    </Card>
  );
}

export default function ActiveClasses({ courses, history, weekly, sessions, onJoin, onViewHistory }: ActiveClassesProps) {
  const nav = useNav();
  // The clock moves on by itself so "Starts in 25 min" and "Live now" stay true while the screen is open
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  // Timers do not run while the app is in the background: catch up the moment it returns
  useAppForeground(() => setNow(new Date()));

  const plan = useMemo(() => buildClassPlan({ weekly, sessions, now }), [weekly, sessions, now]);
  // Live and paused classes, the rest in time order, and the rest grouped under "Today", "Tomorrow", ...
  const { live, upcoming, groups } = useMemo(() => {
    const upcomingItems = plan.filter((p) => p.state === "scheduled");
    const grouped: { heading: string; items: ClassItem[] }[] = [];
    for (const item of upcomingItems) {
      const heading = dayHeading(item.startsAt, now);
      const last = grouped[grouped.length - 1];
      if (last && last.heading === heading) last.items.push(item);
      else grouped.push({ heading, items: [item] });
    }
    return { live: plan.filter((p) => p.state !== "scheduled"), upcoming: upcomingItems, groups: grouped };
  }, [plan, now]);
  const next = upcoming[0] ?? null;

  const thisMonth = useMemo(() => {
    const key = monthKey(now);
    return summariseSessions(
      history.filter((h) => {
        const d = conductedAt(h);
        return d !== null && monthKey(d) === key;
      })
    );
  }, [history, now]);
  const attendancePct = thisMonth.classes > 0 ? Math.round((thisMonth.present / thisMonth.classes) * 100) : null;

  return (
    <>
      {/* ── What to do right now ── */}
      {live.length > 0 ? (
        live.map((item) => <LeadCard key={item.key} item={item} now={now} onJoin={onJoin} />)
      ) : next ? (
        <LeadCard item={next} now={now} onJoin={onJoin} />
      ) : (
        <Card padding={0} style={{ borderRadius: radius.xl }}>
          <EmptyState icon="calendar" title="No classes planned yet" message="Your weekly class times appear here as soon as your teacher sets them. If you expected classes, please contact the academy." />
        </Card>
      )}

      {/* ── Quick numbers ── */}
      <TileGrid columns={3}>
        <StatTile label="A week" value={String(weekly.length)} />
        <StatTile label="This month" value={String(thisMonth.classes)} />
        <StatTile label="Attendance" value={attendancePct === null ? "—" : `${attendancePct}%`} />
      </TileGrid>

      {/* ── This week ── */}
      {groups.length > 0 ? (
        <Section title="Coming up" link="Schedule" onLink={() => nav.go("StudentSchedule")}>
          <ListGroup inset={16}>
            {upcoming.map((item) => {
              const countdown = countdownText(item.startsAt, item.endsAt, now);
              const soon = countdown.tone !== "later";
              return (
                <View key={item.key} style={{ paddingHorizontal: 16, paddingVertical: 13, gap: 10 }}>
                  <Row gap={14}>
                    <Avatar name={item.teacherName || item.courseTitle} size={44} />
                    <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                      <T variant="bodyStrong">{item.courseTitle}</T>
                      <T variant="small" color="muted">
                        {dayHeading(item.startsAt, now)}, {timeSpan(item.startMins, item.endMins)}
                      </T>
                      <T variant="small" color={soon ? "success" : "faint"} weight={soon ? "600" : "400"}>
                        {countdown.text}
                        {item.startsOn ? `, begins ${formatMonthDay(item.startsOn)}` : ""}
                      </T>
                    </View>
                    {item.meetLink ? <Button title="Join" size="sm" variant="soft" onPress={() => onJoin(item)} accessibilityLabel={`Join ${item.courseTitle}, ${dayName(item.day)}`} /> : item === next ? <Badge label="Next" tone="primary" /> : null}
                  </Row>
                </View>
              );
            })}
          </ListGroup>
        </Section>
      ) : null}

      {/* ── My courses ── */}
      <Section title="My courses">
        {courses.length === 0 ? (
          <Card padding={0}>
            <EmptyState icon="book-open" title="No courses yet" message="You are not enrolled in any course." />
          </Card>
        ) : (
          <View style={{ gap: 12 }}>
            {courses.map((course, idx) => {
              const facts = courseFacts({ _id: course._id, title: course.title }, plan, weekly, history);
              const progress = Math.min(100, Math.max(0, course.progress || 0));
              const joinItem = facts.live?.meetLink ? facts.live : facts.next?.meetLink ? facts.next : null;
              const isActive = !course.enrollmentStatus || course.enrollmentStatus === "active";
              const kind = [course.category, course.level ? capitaliseWords(course.level) : ""].filter(Boolean).join(", ");
              return (
                <Card key={course._id || course.title || String(idx)} style={{ gap: 12 }}>
                  <View style={{ gap: 2 }}>
                    <Row justify="space-between" gap={10} align="flex-start">
                      <T variant="title" style={{ flex: 1 }}>
                        {course.title}
                      </T>
                      {facts.live ? <Badge label="Live now" tone="danger" /> : !isActive && course.enrollmentStatus ? <Badge label={capitaliseWords(course.enrollmentStatus)} tone="neutral" /> : <T variant="smallStrong" color="primary">{progress}%</T>}
                    </Row>
                    <T variant="small" color="muted">
                      {instructorName(course) || "Teacher to be announced"}
                      {kind ? `, ${kind}` : ""}
                    </T>
                  </View>
                  <ProgressBar value={progress} />
                  <T variant="small" color="muted">
                    {facts.completed === 0 ? "No classes done yet" : `${facts.completed} class${facts.completed === 1 ? "" : "es"} done${facts.lastClass ? `, last on ${formatMonthDay(facts.lastClass)}` : ""}`}
                  </T>
                  <Divider />
                  <View style={{ gap: 2 }}>
                    <T variant="small" color="faint">
                      {facts.times.length > 0 ? "Every week" : "No fixed weekly time yet"}
                    </T>
                    {facts.times.map((time) => (
                      <T key={time} variant="bodyStrong">
                        {time}
                      </T>
                    ))}
                  </View>
                  {joinItem || facts.completed > 0 ? (
                    <Row gap={10}>
                      {joinItem ? <Button title="Join class" icon="video" iconWeight="fill" size="sm" variant={joinItem.state === "scheduled" ? "soft" : "danger"} style={{ flex: 1 }} block onPress={() => onJoin(joinItem)} /> : null}
                      {facts.completed > 0 ? <Button title="Class history" icon="rotate-ccw" size="sm" variant="secondary" style={{ flex: 1 }} block onPress={() => onViewHistory(course.title)} /> : null}
                    </Row>
                  ) : null}
                </Card>
              );
            })}
          </View>
        )}
      </Section>
    </>
  );
}
