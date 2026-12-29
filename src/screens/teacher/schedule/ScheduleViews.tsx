import React from "react";
import { View } from "react-native";

import { DAY_LABELS, SLOT_DAYS, type SlotDay } from "@/lib/teacher-slot-shared";
import { useTheme } from "@/theme/ThemeContext";
import { formatTime, parseTimeToMinutes, schedulesForDay, type ScheduleItem, type SlotStatus, type TimeSlot } from "@/screens/teacher/schedule/schedule-utils";
import { Button, Icon, PressScale, Row, T } from "@/ui";

/** The start and end of a row, left of its card */
function Times({ start, end }: { start: string; end: string }) {
  return (
    <View style={{ width: 66, paddingTop: 13 }}>
      <T variant="smallStrong">{start}</T>
      <T variant="caption" color="faint">
        {end}
      </T>
    </View>
  );
}

const STATUS_WORD: Partial<Record<SlotStatus, string>> = { ongoing: "in progress", completed: "done" };

/** One class: when it starts and ends on the left, whose and what on the card. The one running now is filled and opens the classes. */
function ClassRow({ item, start, end, status, onPress }: { item: ScheduleItem; start: string; end: string; status?: SlotStatus; onPress?: () => void }) {
  const { c } = useTheme();
  const live = status === "ongoing";
  const done = status === "completed";
  const name = item.student?.fullName || item.course?.title || "Class";
  const about = [item.student ? item.course?.title : null, item.duration ? `${item.duration} min` : null, status ? STATUS_WORD[status] : null].filter(Boolean).join(", ");
  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      <Times start={start} end={end} />
      <PressScale
        onPress={onPress}
        disabled={!onPress}
        scaleTo={0.985}
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={onPress ? `${name}, ${about}. Open your classes` : undefined}
        style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, paddingHorizontal: 15, borderRadius: 16, backgroundColor: live ? c.primary : c.surface }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="bodyStrong" color={live ? "onPrimary" : "text"}>
            {name}
          </T>
          {about ? (
            <T variant="small" color={live ? "onPrimary" : "muted"}>
              {about}
            </T>
          ) : null}
        </View>
        {live ? <Icon name="video" size={22} weight="fill" color={c.onPrimary} /> : done ? <Icon name="check-circle" size={22} weight="fill" color={c.success} /> : null}
      </PressScale>
    </View>
  );
}

/** Room for this many classes of 45 minutes */
function roomText(minutes: number): string {
  const fits = Math.floor(minutes / 45);
  return fits > 1 ? `Room for ${fits} classes` : fits === 1 ? "Room for one class" : `${minutes} minutes`;
}

interface DayTimelineProps {
  slots: TimeSlot[];
  /** Opens the offer form with the free gap's time filled in */
  onOffer: (range: { startMins: number; endMins: number }) => void;
  /** Opens the classes page, where a live class is run */
  onOpenLive: () => void;
}

/** One day in detail: every class in time order with the free time between them */
export function DayTimeline({ slots, onOffer, onOpenLive }: DayTimelineProps) {
  const { c } = useTheme();
  return (
    <>
      {slots.map((slot, index) =>
        slot.item ? (
          <ClassRow key={`${slot.item._id}-${index}`} item={slot.item} start={slot.startTime} end={slot.endTime} status={slot.status} onPress={slot.status === "ongoing" ? onOpenLive : undefined} />
        ) : (
          <View key={`free-${index}`} style={{ flexDirection: "row", gap: 12 }}>
            <Times start={slot.startTime} end={slot.endTime} />
            <Row gap={12} style={{ flex: 1, paddingVertical: 11, paddingLeft: 15, paddingRight: 11, borderRadius: 16, borderWidth: 1.5, borderStyle: "dashed", borderColor: c.borderStrong }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T variant="bodyStrong" color="muted">
                  Free
                </T>
                <T variant="small" color="faint">
                  {roomText(slot.endMinutes - slot.startMinutes)}
                </T>
              </View>
              <Button title="Offer" variant="soft" size="sm" accessibilityLabel={`Offer ${slot.startTime} to ${slot.endTime}`} onPress={() => onOffer({ startMins: slot.startMinutes, endMins: slot.endMinutes })} />
            </Row>
          </View>
        )
      )}
    </>
  );
}

/** The whole week, day by day */
export function WeeklyRoutine({ schedules, todayKey }: { schedules: ScheduleItem[]; todayKey: SlotDay }) {
  const days = SLOT_DAYS.map((day) => ({ day, items: schedulesForDay(schedules, day).sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)) }));
  const total = days.reduce((sum, d) => sum + d.items.length, 0);
  return (
    <>
      <T variant="small" color="muted" style={{ marginLeft: 2, marginBottom: -8 }}>
        {total === 1 ? "1 class a week" : `${total} classes a week`}
      </T>
      {days.map(({ day, items }) => (
        <View key={day} style={{ gap: 10 }}>
          <T variant="title" color={items.length ? "text" : "faint"} style={{ marginLeft: 2 }}>
            {DAY_LABELS[day]}
            {day === todayKey ? ", today" : items.length ? "" : ", free"}
          </T>
          {items.map((item, i) => (
            <ClassRow key={`${item._id}-${i}`} item={item} start={formatTime(item.startTime)} end={formatTime(item.endTime)} />
          ))}
        </View>
      ))}
    </>
  );
}
