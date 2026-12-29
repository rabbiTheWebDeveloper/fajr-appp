import React from "react";
import { Pressable, View } from "react-native";

import type { WeekDay, WeekDayState } from "@/lib/student-dashboard-shared";
import { useNav } from "@/navigation/nav";
import { useTheme } from "@/theme/ThemeContext";
import type { Palette } from "@/theme/palette";
import { Icon, type IconName, type IconWeight, Section, T, toast } from "@/ui";

interface Mark {
  icon: IconName | null;
  weight?: IconWeight;
  color: string;
  text: string;
}

function markFor(state: WeekDayState, c: Palette): Mark {
  switch (state) {
    case "attended":
      return { icon: "check-circle", weight: "fill", color: c.success, text: "Attended" };
    case "absent":
      return { icon: "x-circle", weight: "fill", color: c.danger, text: "Absent" };
    case "held":
      return { icon: "check-circle", color: c.primary, text: "Class held, not marked yet" };
    case "missed":
      return { icon: "minus", color: c.textFaint, text: "No class recorded" };
    case "upcoming":
      return { icon: "video", color: c.primary, text: "Class planned" };
    default:
      return { icon: null, color: c.textFaint, text: "No class" };
  }
}

/** The three days behind you, today and the three ahead. What a day's mark means is spelled out on tap. */
export default function WeekStrip({ days }: { days: WeekDay[] }) {
  const { c } = useTheme();
  const nav = useNav();
  return (
    <Section title="Your week" link="Full schedule" onLink={() => nav.go("StudentSchedule")}>
      <View style={{ flexDirection: "row", paddingVertical: 12, paddingHorizontal: 8, borderRadius: 18, backgroundColor: c.surface }}>
        {days.map((day) => {
          const mark = markFor(day.state, c);
          const on = day.isToday;
          const meaning = `${day.label} ${day.dayOfMonth}: ${mark.text}${day.state === "upcoming" && day.planned > 1 ? ` (${day.planned} classes)` : ""}`;
          return (
            <Pressable key={day.dateKey} onPress={() => toast.info(meaning)} accessibilityLabel={on ? `Today, ${meaning}` : meaning} style={{ flex: 1, alignItems: "center", gap: 5, paddingVertical: 8, borderRadius: 12, backgroundColor: on ? c.primary : "transparent" }}>
              <T variant="caption" color={on ? "onPrimary" : "faint"} numberOfLines={1}>
                {day.label}
              </T>
              <T variant="bodyStrong" color={on ? "onPrimary" : "text"}>
                {day.dayOfMonth}
              </T>
              <View style={{ height: 22, justifyContent: "center" }}>{mark.icon ? <Icon name={mark.icon} weight={on ? "fill" : mark.weight} size={22} color={on ? c.onPrimary : mark.color} /> : null}</View>
            </Pressable>
          );
        })}
      </View>
    </Section>
  );
}
