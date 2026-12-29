import React from "react";

import { openExternal } from "@/lib/device";
import { academyClock, classPhase, type NextClass, type TodayClass } from "@/lib/student-dashboard-shared";
import { DAY_LABELS, minsToDisplay } from "@/lib/teacher-slot-shared";
import { useNav } from "@/navigation/nav";
import { leadingClass, timeSpan } from "@/screens/student/dashboard/NextClassCard";
import type { Tone } from "@/theme/palette";
import { Avatar, Badge, Button, ListGroup, ListItem, Section, T, type IconName } from "@/ui";

interface TodayClassesProps {
  classes: TodayClass[];
  nextClass: NextClass | null;
  now: Date;
}

function badgeFor(item: TodayClass, minutes: number): { tone: Tone; label: string; icon?: IconName } {
  switch (classPhase(item, minutes)) {
    case "live":
      return { tone: "danger", label: "Live now" };
    case "paused":
      return { tone: "warning", label: "Paused" };
    case "starting":
      return { tone: "primary", label: "Class time" };
    case "upcoming":
      return { tone: "neutral", label: "Later today" };
    case "done":
      return item.attendance === "present" ? { tone: "success", label: "Present", icon: "check" } : item.attendance === "absent" ? { tone: "danger", label: "Absent", icon: "x" } : { tone: "primary", label: "Done", icon: "check" };
    default:
      return { tone: "neutral", label: "Not held" };
  }
}

/** The other classes of today: the one the card above is about is left out, so a day with one class has no list */
export default function TodayClasses({ classes, nextClass, now }: TodayClassesProps) {
  const nav = useNav();
  const minutes = academyClock(now).minutes;
  const lead = leadingClass(classes, now);
  const rest = classes.filter((item) => item.key !== lead?.key);
  if (!rest.length) return null;
  const allDone = classes.every((item) => ["done", "ended"].includes(classPhase(item, minutes)));

  return (
    <Section title={lead ? "Also today" : "Today"} link="Schedule" onLink={() => nav.go("StudentSchedule")}>
      <ListGroup inset={74}>
        {rest.map((item) => {
          const badge = badgeFor(item, minutes);
          const running = ["live", "paused", "starting"].includes(classPhase(item, minutes));
          return (
            <ListItem
              key={item.key}
              left={<Avatar name={item.teacherName || item.courseTitle} size={44} />}
              title={item.courseTitle}
              titleLines={2}
              subtitle={`${timeSpan(item.startMins, item.endMins)}${item.teacherName ? `, ${item.teacherName}` : ""}`}
              right={running && item.meetLink ? <Button title="Join" size="sm" variant="danger" onPress={() => void openExternal(item.meetLink)} accessibilityLabel={`Join ${item.courseTitle}`} /> : <Badge tone={badge.tone} label={badge.label} icon={badge.icon} />}
            />
          );
        })}
      </ListGroup>
      {allDone ? (
        <T variant="smallStrong" color="success" style={{ marginTop: 10, marginLeft: 2 }}>
          That is all for today, MashaAllah.{nextClass ? ` Next class ${nextClass.daysAhead === 1 ? "tomorrow" : `on ${DAY_LABELS[nextClass.day]}`} at ${minsToDisplay(nextClass.startMins)}.` : ""}
        </T>
      ) : null}
    </Section>
  );
}
