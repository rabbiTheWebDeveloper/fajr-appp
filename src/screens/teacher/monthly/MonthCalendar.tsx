import React, { useMemo } from "react";
import { View } from "react-native";

import { useTheme } from "@/theme/ThemeContext";
import type { Palette } from "@/theme/palette";
import { Calendar, Card, Row, T } from "@/ui";
import type { Session } from "@/screens/teacher/monthly/utils";

/** The one thing a day's dot says, the most pressing first */
type DayState = "absent" | "unmarked" | "present" | "planned";

const LEGEND: { state: DayState; label: string }[] = [
  { state: "present", label: "All present" },
  { state: "absent", label: "Someone absent" },
  { state: "unmarked", label: "Not marked" },
  { state: "planned", label: "Scheduled" },
];

const dotColor = (state: DayState, c: Palette) => (state === "present" ? c.success : state === "absent" ? c.danger : state === "unmarked" ? c.gold : c.textFaint);

function dayState(sessions: Session[]): DayState {
  const done = sessions.filter((s) => s.status === "completed");
  if (done.some((s) => s.studentAttendance === "absent")) return "absent";
  if (done.some((s) => s.studentAttendance !== "present")) return "unmarked";
  return done.length ? "present" : "planned";
}

interface MonthCalendarProps {
  /** The classes of each day, "YYYY-MM-DD" */
  byDay: Record<string, Session[]>;
  month: string;
  day: string;
  onSelectDay: (dateKey: string) => void;
}

/** The month as a grid: a dot under each day with classes says how its attendance went */
export function MonthCalendar({ byDay, month, day, onSelectDay }: MonthCalendarProps) {
  const { c } = useTheme();
  const { marks, states } = useMemo(() => {
    const found = Object.entries(byDay).map(([key, sessions]) => [key, dayState(sessions)] as const);
    return { marks: Object.fromEntries(found.map(([key, state]) => [key, dotColor(state, c)])), states: new Set(found.map(([, state]) => state)) };
  }, [byDay, c]);

  return (
    <Card padding={12} style={{ gap: 10 }}>
      <Calendar bare month={month} value={day} marks={marks} onSelect={onSelectDay} />
      {states.size ? (
        <Row gap={16} wrap justify="center" style={{ rowGap: 6, paddingBottom: 4 }}>
          {LEGEND.filter((item) => states.has(item.state)).map((item) => (
            <Row key={item.state} gap={6}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dotColor(item.state, c) }} />
              <T variant="small" color="muted">
                {item.label}
              </T>
            </Row>
          ))}
        </Row>
      ) : null}
    </Card>
  );
}
