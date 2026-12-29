import React, { useState } from "react";
import { Pressable, View } from "react-native";

import { humanizeMins, type Attendance, type RecentClass } from "@/lib/student-dashboard-shared";
import { useNav } from "@/navigation/nav";
import { academyMonthDay } from "@/screens/student/dashboard/utils";
import type { Tone } from "@/theme/palette";
import { Badge, Card, EmptyState, type IconName, ListGroup, Row, Section, T } from "@/ui";

const ATTENDANCE: Record<Attendance, { label: string; tone: Tone; icon?: IconName }> = {
  present: { label: "Present", tone: "success", icon: "check" },
  absent: { label: "Absent", tone: "danger", icon: "x" },
  "not-marked": { label: "Not marked", tone: "neutral" },
};

/** What the teacher wrote about the class: three lines, and the whole note on tap (a phone's lines are short) */
function TeacherNotes({ notes }: { notes: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable onPress={() => setOpen((value) => !value)} accessibilityRole="button" accessibilityLabel={`Teacher's notes: ${notes}`}>
      <T color="muted" numberOfLines={open ? undefined : 3}>
        “{notes}”
      </T>
    </Pressable>
  );
}

/** The last few lessons with what was taught and what the teacher said. Only what the teacher really wrote is shown. */
export default function RecentClasses({ classes }: { classes: RecentClass[] }) {
  const nav = useNav();
  return (
    <Section title={classes.length > 1 ? "Last lessons" : "Last lesson"} link="All lessons" onLink={() => nav.go("StudentClasses", { tab: "history" })}>
      {classes.length === 0 ? (
        <Card padding={0}>
          <EmptyState compact icon="book-open" title="No finished classes yet" message="Each class you finish shows up here with your teacher's notes." />
        </Card>
      ) : (
        <ListGroup inset={16}>
          {classes.map((item) => {
            // The day the class was held, on the academy's calendar
            const date = academyMonthDay(item.at);
            const attendance = ATTENDANCE[item.attendance];
            const facts = [item.topic ? item.courseTitle : "", item.teacherName, date ? `${date.day} ${date.month}` : "", humanizeMins(item.minutes)].filter(Boolean).join(", ");
            return (
              <View key={item.id} style={{ padding: 16, gap: 8 }}>
                <Row gap={10} justify="space-between" align="flex-start">
                  <T variant="title" style={{ flex: 1 }}>
                    {item.topic ?? item.courseTitle}
                  </T>
                  <Badge tone={attendance.tone} icon={attendance.icon} label={attendance.label} />
                </Row>
                {item.notes ? <TeacherNotes notes={item.notes} /> : null}
                <T variant="small" color="faint">
                  {facts}
                </T>
              </View>
            );
          })}
        </ListGroup>
      )}
    </Section>
  );
}
