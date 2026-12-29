import React from "react";
import { Pressable, View } from "react-native";

import { academyClock } from "@/lib/student-dashboard-shared";
import { DAY_LABELS, SLOT_DAYS, type SlotDay } from "@/lib/teacher-slot-shared";
import { useTheme } from "@/theme/ThemeContext";
import { Row, T } from "@/ui";

export interface WeekDay {
  day: SlotDay;
  date: number;
  /** 0 to 11 */
  month: number;
  today: boolean;
}

/** Seven days from today, on the academy's calendar (Bangladesh) */
export function weekFromToday(now?: Date): WeekDay[] {
  const clock = academyClock(now);
  const [y, m, d] = clock.dateKey.split("-").map(Number);
  const first = SLOT_DAYS.indexOf(clock.day);
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.UTC(y, m - 1, d + i));
    return { day: SLOT_DAYS[(first + i) % 7], date: date.getUTCDate(), month: date.getUTCMonth(), today: i === 0 };
  });
}

/** The next seven days side by side; a dot marks the days with a class */
export function WeekStrip({ week, selected, hasClass, onSelect }: { week: WeekDay[]; selected: SlotDay; hasClass: (day: SlotDay) => boolean; onSelect: (day: SlotDay) => void }) {
  const { c, isDark } = useTheme();
  const on = isDark ? { bg: c.primary, fg: "onPrimary" as const, dot: c.onPrimary } : { bg: c.navy, fg: "onDark" as const, dot: c.gold };
  return (
    <Row gap={6} align="stretch">
      {week.map(({ day, date, today }) => {
        const active = selected === day;
        const busy = hasClass(day);
        return (
          <Pressable
            key={day}
            onPress={() => onSelect(day)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${today ? "Today, " : ""}${DAY_LABELS[day]} ${date}${busy ? ", class day" : ", free day"}`}
            style={{ flex: 1, alignItems: "center", gap: 1, paddingTop: 9, paddingBottom: 8, borderRadius: 14, backgroundColor: active ? on.bg : c.surface }}
          >
            <T variant="caption" color={active ? on.fg : "faint"} numberOfLines={1}>
              {DAY_LABELS[day].slice(0, 3)}
            </T>
            <T variant="title" color={active ? on.fg : "text"}>
              {date}
            </T>
            <View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 2, backgroundColor: busy ? (active ? on.dot : c.primary) : "transparent" }} />
          </Pressable>
        );
      })}
    </Row>
  );
}
