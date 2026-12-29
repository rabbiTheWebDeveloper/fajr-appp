import React, { useState } from "react";
import { Pressable, View } from "react-native";

import { SLOT_DAY_BN, WEEK_BN, durationBn, minsBn, rangeBn } from "@/lib/bangla-date";
import { academyDayIndex, banglaDigits } from "@/lib/format";
import { useFetch, type FetchState } from "@/lib/hooks";
import { CLASS_MINS, SLOT_DAYS, type SlotDay, type SlotDayData, type TeacherSlotsData } from "@/lib/teacher-slot-shared";
import { useNav } from "@/navigation/nav";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, Card, Divider, ErrorState, Icon, Row, Skeleton, SkeletonTiles, StatTile, T, TextLink, TileGrid } from "@/ui";

interface TeacherSlotsReply {
  success?: boolean;
  message?: string;
  data?: TeacherSlotsData;
}

/** How often the numbers are counted again while the page is open */
const REFRESH_MS = 60_000;
const LOAD_FAILED = "সপ্তাহের হিসাব আনা যায়নি";

/** Hour marks for a day bar: every fourth hour (4 AM, 8 AM, noon, ...) that falls inside the window */
const barHours = (windowStart: number, windowEnd: number) => Array.from({ length: 7 }, (_, i) => i * 4).filter((h) => h * 60 >= windowStart && h * 60 <= windowEnd);

/** Today's weekday in the academy (Bangladesh time), Monday first as the slots are listed */
const academySlotDay = (): SlotDay => SLOT_DAYS[(academyDayIndex() + 6) % 7];

/**
 * Loads the teacher's week. The server counts it again on every request, so it reloads once a minute, on return to
 * the screen and on pull-to-refresh. Nothing is loaded until `active`.
 */
export function useTeacherSlots(active: boolean): FetchState<TeacherSlotsReply> {
  return useFetch<TeacherSlotsReply>(active ? "/api/teacher-portal/slots" : null, undefined, { pollMs: REFRESH_MS });
}

/** For every weekday the classes booked and the free time left, counted from the schedule. Read-only. */
export function WeekSlots({ slots }: { slots: FetchState<TeacherSlotsReply> }) {
  const today = academySlotDay();
  const [open, setOpen] = useState<SlotDay | null>(today);

  const data = slots.data?.success ? (slots.data.data ?? null) : null;
  const error = slots.error || (slots.data && !slots.data.success ? slots.data.message || LOAD_FAILED : "");

  if (!data) {
    if (error && !slots.loading) {
      return (
        <Card padding={0}>
          <ErrorState title={LOAD_FAILED} message={error !== LOAD_FAILED ? error : undefined} onRetry={slots.retry} />
        </Card>
      );
    }
    return (
      <View accessibilityLabel="সপ্তাহের হিসাব লোড হচ্ছে" style={{ gap: 14 }}>
        <SkeletonTiles count={3} />
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={92} rounded={18} />
        ))}
      </View>
    );
  }

  const { totals } = data;
  const days = WEEK_BN.map((key) => data.days.find((d) => d.day === key)).filter((d): d is SlotDayData => !!d);
  return (
    <>
      {error ? <Banner tone="warning" message={`${error} নিচের হিসাব পুরোনো হতে পারে।`} /> : null}
      <TileGrid columns={3}>
        <StatTile label="ক্লাস আছে" value={banglaDigits(totals.bookedCount)} sub={durationBn(totals.bookedMinutes)} />
        <StatTile label="ফাঁকা সময়" value={banglaDigits(totals.freeCount)} sub={durationBn(totals.freeMinutes)} />
        <StatTile label="আরও ধরবে" value={banglaDigits(totals.fitCount)} sub={`${banglaDigits(CLASS_MINS)} মিনিটের ক্লাস`} />
      </TileGrid>
      <T variant="small" color="muted" style={{ marginHorizontal: 2 }}>
        আপনার শিডিউল থেকে নিজে থেকেই গোনা হয়। {banglaDigits(30)} মিনিট বা তার বেশি ফাঁক থাকলে ফাঁকা সময় ধরা হয়, {minsBn(data.windowStart)} থেকে {minsBn(data.windowEnd)} পর্যন্ত।
      </T>
      {days.map((day) => (
        <DayCard key={day.day} day={day} isToday={day.day === today} expanded={open === day.day} onToggle={() => setOpen((current) => (current === day.day ? null : day.day))} />
      ))}
    </>
  );
}

/** One weekday: its counts and a bar of the day always in sight, the classes and free times when it is opened */
function DayCard({ day, isToday, expanded, onToggle }: { day: SlotDayData; isToday: boolean; expanded: boolean; onToggle: () => void }) {
  const { c } = useTheme();
  const nav = useNav();
  const span = Math.max(1, day.windowEnd - day.windowStart);
  const pct = (mins: number) => Math.min(100, Math.max(0, ((mins - day.windowStart) / span) * 100));
  const summary = `${banglaDigits(day.bookedCount)}টি ক্লাস, ${day.freeMinutes ? `${durationBn(day.freeMinutes)} ফাঁকা` : "ফাঁকা সময় নেই"}`;
  const block = (start: number, end: number) => ({ position: "absolute", top: 0, bottom: 0, left: `${pct(start)}%`, width: `${Math.max(0.8, pct(end) - pct(start))}%` }) as const;
  // The day in time order, classes and free times together
  const rows = [
    ...day.booked.map((slot) => ({ ...slot, free: false as const })),
    ...day.free.map((slot) => ({ ...slot, free: true as const })),
  ].sort((a, b) => a.startMins - b.startMins);

  return (
    <Card padding={0}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`${SLOT_DAY_BN[day.day]}: ${summary}`} style={{ padding: 16, gap: 12 }}>
        <Row gap={10}>
          <View style={{ flex: 1 }}>
            <T variant="title">
              {SLOT_DAY_BN[day.day]}
              {isToday ? ", আজ" : ""}
            </T>
            <T variant="small" color="muted">
              {summary}
            </T>
          </View>
          <Icon name={expanded ? "chevron-up" : "chevron-down"} size={16} color={c.textFaint} />
        </Row>

        <View>
          {/* The day as a bar over the teacher's own hours: classes blue, free time green */}
          <View style={{ height: 10, borderRadius: 5, backgroundColor: c.surfaceAlt, overflow: "hidden" }}>
            {day.free.map((range) => (
              <View key={`f${range.startMins}`} style={{ ...block(range.startMins, range.endMins), backgroundColor: c.success, opacity: 0.45 }} />
            ))}
            {day.booked.map((slot, index) => (
              <View key={`b${slot.startMins}-${index}`} style={{ ...block(slot.startMins, slot.endMins), backgroundColor: c.primary }} />
            ))}
          </View>
          <View style={{ height: 18, marginTop: 4 }}>
            {barHours(day.windowStart, day.windowEnd).map((hour) => {
              const at = pct(hour * 60);
              // Marks at the two ends hug the edge instead of hanging outside the card
              const place = at <= 5 ? ({ left: 0, textAlign: "left" } as const) : at >= 95 ? ({ right: 0, textAlign: "right" } as const) : ({ left: `${at}%`, marginLeft: -30, textAlign: "center" } as const);
              return (
                <T key={hour} variant="caption" color="faint" style={[{ position: "absolute", width: 60 }, place]}>
                  {minsBn(hour * 60).replace(":০০", "টা")}
                </T>
              );
            })}
          </View>
        </View>
      </Pressable>

      {expanded ? (
        <View style={{ paddingHorizontal: 16, paddingBottom: 14 }}>
          {rows.map((row, index) => (
            <View key={`${row.startMins}-${index}`}>
              <Divider />
              <Row gap={12} align="flex-start" style={{ paddingVertical: 11 }}>
                <View style={{ width: 9, height: 9, borderRadius: 5, marginTop: 6, backgroundColor: row.free ? c.success : c.primary }} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T variant="smallStrong">{row.free ? "ফাঁকা" : row.studentName || "শিক্ষার্থী"}</T>
                  <T variant="caption" color="muted">
                    {row.free ? roomText(row.endMins - row.startMins) : [row.studentCode, row.courseTitle, row.source === "session" ? "একবারের ক্লাস" : ""].filter(Boolean).join(", ")}
                  </T>
                </View>
                <T variant="small" color="muted">
                  {rangeBn(row.startMins, row.endMins)}
                </T>
              </Row>
            </View>
          ))}
          {day.untimedCount > 0 ? (
            <Banner tone="warning" message={`${banglaDigits(day.untimedCount)}টি ক্লাসের সময় দেওয়া নেই, তাই এই দিনে দেখানো যাচ্ছে না।`}>
              <TextLink title="সময় ঠিক করুন" onPress={() => nav.go("TeacherStudents")} style={{ alignSelf: "flex-start", paddingVertical: 0 }} />
            </Banner>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

function roomText(minutes: number): string {
  const fits = Math.floor(minutes / CLASS_MINS);
  return fits > 0 ? `${durationBn(minutes)}, ${banglaDigits(CLASS_MINS)} মিনিটের ${banglaDigits(fits)}টি ক্লাস ধরবে` : durationBn(minutes);
}
