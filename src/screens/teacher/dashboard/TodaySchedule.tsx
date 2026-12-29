import React from "react";
import { View } from "react-native";

import type { TodayStats } from "@/screens/teacher/dashboard/MonthSection";
import { useNav } from "@/navigation/nav";
import type { TodayClass } from "@/screens/teacher/dashboard/schedule-utils";
import { useTheme } from "@/theme/ThemeContext";
import { Avatar, Badge, Icon, ListGroup, ListItem, Row, Section, SkeletonList, T } from "@/ui";

/** The time and the face at the start of a row of today */
export function TimeAndFace({ time, name }: { time: string; name?: string | null }) {
  return (
    <Row gap={12}>
      <T variant="smallStrong" style={{ width: 64 }}>
        {time}
      </T>
      <Avatar name={name} size={40} />
    </Row>
  );
}

interface TodayScheduleProps {
  classes: TodayClass[];
  /** Today's counts and sessions; null while unknown: until then a class whose time has passed is neither done nor not done */
  today: TodayStats | null;
  loading: boolean;
}

/** Every class of today's routine and where it stands. It is done only once its session was ended, never because its time has passed. */
export function TodaySchedule({ classes, today, loading }: TodayScheduleProps) {
  const nav = useNav();
  const { c } = useTheme();
  if (loading) return <SkeletonList count={2} />;
  if (!classes.length) return null;

  const openClasses = () => nav.go("TeacherClasses");
  const title = today ? `Today, ${today.done} of ${today.total} ${today.total === 1 ? "class" : "classes"} done` : `Today, ${classes.length} ${classes.length === 1 ? "class" : "classes"}`;

  const mark = (item: TodayClass) => {
    if (item.state === "completed") return <Icon name="check-circle" size={22} color={c.success} weight="fill" />;
    if (item.state === "live") return <Badge label="In progress" tone="danger" />;
    if (item.state === "due") return <Badge label="Class time" tone="primary" />;
    if (item.state === "overdue") return today ? <Badge label="Not held" tone="warning" /> : null;
    return null;
  };
  const words: Record<TodayClass["state"], string> = { completed: "done", live: "in progress", due: "class time now", overdue: today ? "not held" : "time over", upcoming: "later today" };

  return (
    <Section title={title} link="Full routine" onLink={() => nav.go("TeacherSchedule")}>
      <ListGroup inset={16}>
        {classes.map((item, i) => {
          const name = item.student?.fullName || "Student not set";
          const about = [item.course?.title, item.duration ? `${item.duration} min` : "", item.type && item.type.toLowerCase() !== "live" ? item.type : ""].filter(Boolean).join(", ");
          return (
            <ListItem
              key={item._id || i}
              left={<TimeAndFace time={item.startTime || "No time"} name={item.student?.fullName} />}
              title={name}
              subtitle={about}
              onPress={openClasses}
              chevron={false}
              right={<View>{mark(item)}</View>}
              accessibilityLabel={`${item.startTime}, ${name}, ${about}, ${words[item.state]}`}
            />
          );
        })}
      </ListGroup>
    </Section>
  );
}
