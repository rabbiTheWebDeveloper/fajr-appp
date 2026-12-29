import React, { useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";

import { api, errorMessage } from "@/api/client";
import { DAY_BN_SHORT, SLOT_DAY_BN, WEEK_BN, durationBn, rangeBn } from "@/lib/bangla-date";
import { successFeedback } from "@/lib/device";
import { banglaDigits } from "@/lib/format";
import { SLOT_DAYS, minsToDisplay, type SlotDay } from "@/lib/teacher-slot-shared";
import { AUDIENCES, type Audience, type SlotsReply } from "@/screens/teacher/schedule/slot-types";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Banner, Button, Card, Chip, Choices, Field, Icon, IconButton, Input, ListGroup, PressScale, Row, Sheet, Skeleton, T, TextLink, TimeField, useSheetPresence } from "@/ui";

interface Range {
  startMins: number;
  endMins: number;
}

interface DaySlot extends Range {
  day: SlotDay;
}

interface AddTeachingSlotSheetProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
  initialDay?: SlotDay;
  /** Pre-fills the time when the teacher taps one of their own free gaps */
  initialStartMins?: number;
  initialEndMins?: number;
}

/** Free time is looked for between these hours; a class outside them still blocks, it is just not offered. */
const DAY_START = 6 * 60;
const DAY_END = 23 * 60;
/** The server refuses anything shorter. */
const MIN_SLOT_MINS = 15;
/** A gap shorter than this is not worth offering as free time. */
const MIN_FREE_MINS = 30;
const DURATION_CHOICES = [30, 45, 60, 90];
const PRESETS: { start: number; duration: number }[] = [
  { start: 20 * 60, duration: 60 },
  { start: 21 * 60, duration: 60 },
  { start: 19 * 60, duration: 60 },
  { start: 16 * 60, duration: 60 },
  { start: 10 * 60, duration: 60 },
  { start: 20 * 60, duration: 45 },
];
/** The day buttons sit four to a row so each stays wide enough to tap */
const DAY_ROWS: (SlotDay | null)[][] = [WEEK_BN.slice(0, 4), [...WEEK_BN.slice(4), null]];
/** "শনি" */
const shortDay = (day: SlotDay) => DAY_BN_SHORT[(SLOT_DAYS.indexOf(day) + 1) % 7];

const overlaps = (a: Range, b: Range) => Math.max(a.startMins, b.startMins) < Math.min(a.endMins, b.endMins);
const rangeLabel = (r: Range) => rangeBn(r.startMins, r.endMins);
const sameRange = (a: Range, b: Range) => a.startMins === b.startMins && a.endMins === b.endMins;

/** 750 -> "12:30", the value format of the time field */
function toInputValue(mins: number): string {
  const m = Math.min(Math.max(mins, 0), 1439);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

function fromInputValue(value: string): number | null {
  const [h, m] = value.split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
}

/** The stretches of the day, left to right, that no busy range covers. */
function freeGaps(busy: Range[]): Range[] {
  const sorted = [...busy].sort((a, b) => a.startMins - b.startMins);
  const gaps: Range[] = [];
  let cursor = DAY_START;
  for (const b of sorted) {
    if (cursor >= DAY_END) break;
    const gapEnd = Math.min(b.startMins, DAY_END);
    if (gapEnd - cursor >= MIN_FREE_MINS) gaps.push({ startMins: cursor, endMins: gapEnd });
    cursor = Math.max(cursor, b.endMins);
  }
  if (DAY_END - cursor >= MIN_FREE_MINS) gaps.push({ startMins: cursor, endMins: DAY_END });
  return gaps;
}

const sortDays = (list: SlotDay[]) => SLOT_DAYS.filter((d) => list.includes(d));

/** The "add teaching slots" form: pick days, pick a time, submit one slot or a whole list of them. */
export default function AddTeachingSlotSheet(props: AddTeachingSlotSheetProps) {
  // Mounting the body only while open (or still sliding off) gives every opening a fresh form for the day and time that was tapped
  if (!useSheetPresence(props.visible)) return null;
  return <SlotSheetBody {...props} />;
}

function SlotSheetBody({ visible, onClose, onSuccess, initialDay, initialStartMins, initialEndMins }: AddTeachingSlotSheetProps) {
  const { c } = useTheme();
  const firstStart = initialStartMins ?? 20 * 60;
  const firstEnd = initialEndMins && initialEndMins > firstStart ? initialEndMins : firstStart + 60;

  const [days, setDays] = useState<SlotDay[]>(initialDay ? [initialDay] : []);
  const [startMins, setStartMins] = useState(firstStart);
  const [endMins, setEndMins] = useState(Math.min(firstEnd, 1440));
  const [pending, setPending] = useState<DaySlot[]>([]);

  const [booked, setBooked] = useState<NonNullable<SlotsReply["bookedByDay"]>>({});
  const [openSlots, setOpenSlots] = useState<DaySlot[]>([]);
  const [courses, setCourses] = useState<NonNullable<SlotsReply["courses"]>>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");

  const [showBusy, setShowBusy] = useState(false);
  const [showOptional, setShowOptional] = useState(false);
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [audience, setAudience] = useState<Audience>("any");
  const [note, setNote] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Bumped by "try again" to run the load once more
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api
      .get<SlotsReply>("/api/teacher-portal/slots/interested")
      .then((json) => {
        if (!json.success) throw new Error(json.message || "load failed");
        if (cancelled) return;
        setBooked(json.bookedByDay || {});
        setOpenSlots((json.interestedSlots || []).filter((s) => s.status === "open"));
        setCourses(json.courses || []);
        setLoadState("ready");
      })
      .catch(() => {
        if (!cancelled) setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  const retryLoad = () => {
    setLoadState("loading");
    setLoadAttempt((n) => n + 1);
  };

  const current: Range = { startMins, endMins };
  const duration = endMins - startMins;

  const rangeIssue =
    endMins <= startMins ? "শেষের সময় শুরুর সময়ের পরে হতে হবে।" : duration < MIN_SLOT_MINS ? "স্লট কমপক্ষে ১৫ মিনিটের হতে হবে।" : endMins > 1440 ? "স্লট মধ্যরাতের আগে শেষ হতে হবে।" : null;

  // Plain-language reasons the chosen time cannot be added, one per day it clashes on
  const clashes = useMemo(() => {
    if (rangeIssue) return [];
    const chosen: Range = { startMins, endMins };
    const out: string[] = [];
    for (const day of days) {
      const classHit = (booked[day] || []).find((b) => overlaps(b, chosen));
      if (classHit) {
        out.push(`${SLOT_DAY_BN[day]} ${rangeLabel(classHit)} সময়ে ${classHit.studentName}-এর ক্লাস আছে।`);
        continue;
      }
      const openHit = openSlots.find((s) => s.day === day && overlaps(s, chosen));
      if (openHit) {
        out.push(`${SLOT_DAY_BN[day]} ${rangeLabel(openHit)} সময়ে আপনার স্লট আগেই দেওয়া আছে।`);
        continue;
      }
      const listed = pending.find((s) => s.day === day && overlaps(s, chosen));
      if (listed) out.push(`${SLOT_DAY_BN[day]} ${rangeLabel(listed)} নিচের তালিকায় আগেই আছে।`);
    }
    return out;
  }, [rangeIssue, days, booked, openSlots, pending, startMins, endMins]);

  const canUseBuilder = !rangeIssue && clashes.length === 0 && days.length > 0;

  // Time that is free on every selected day: whatever any selected day has busy is taken out
  const freeChips = useMemo(() => {
    const busy: Range[] = days.flatMap((day) => [...(booked[day] || []), ...openSlots.filter((s) => s.day === day), ...pending.filter((s) => s.day === day)]);
    return freeGaps(busy);
  }, [days, booked, openSlots, pending]);

  // With nothing in the list yet, the time being picked is itself what gets submitted: open, pick, submit.
  const toSubmit: DaySlot[] = pending.length > 0 ? pending : canUseBuilder ? days.map((day) => ({ day, startMins, endMins })) : [];

  const toggleDay = (day: SlotDay) => {
    setFormError(null);
    setDays((prev) => sortDays(prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const setStart = (value: number) => {
    setFormError(null);
    setStartMins(value);
    // Keep the length the teacher already chose, so changing only the start moves the whole slot
    setEndMins(Math.min(value + Math.max(duration, MIN_SLOT_MINS), 1440));
  };

  const pickRange = (r: Range) => {
    setFormError(null);
    setStartMins(r.startMins);
    setEndMins(r.endMins);
  };

  const addToList = () => {
    if (!canUseBuilder) return;
    setFormError(null);
    setPending((prev) => [...prev, ...days.map((day) => ({ day, startMins, endMins }))]);
    // Move on to the slot right after, so a second one is a single tap away
    if (endMins + duration <= 1440) {
      setStartMins(endMins);
      setEndMins(endMins + duration);
    }
  };

  const removePending = (target: DaySlot) => {
    setFormError(null);
    setPending((prev) => prev.filter((s) => s !== target));
  };

  const handleSubmit = async () => {
    if (toSubmit.length === 0) {
      setFormError(rangeIssue || clashes[0] || "অনুগ্রহ করে অন্তত একটি দিন ও সময় বেছে নিন।");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const dayWiseSlots = SLOT_DAYS.filter((d) => toSubmit.some((s) => s.day === d)).map((day) => ({
        day,
        timeSlots: toSubmit
          .filter((s) => s.day === day)
          .map((s) => ({
            startTime: minsToDisplay(s.startMins),
            endTime: minsToDisplay(s.endMins),
            duration: s.endMins - s.startMins,
          })),
      }));

      const json = await api.post<{ success?: boolean; message?: string }>("/api/teacher-portal/slots/interested", {
        dayWiseSlots,
        courses: selectedCourses,
        targetAudience: audience,
        note: note.trim(),
      });
      if (!json.success) throw new Error(json.message || "স্লট যোগ করা যায়নি।");

      successFeedback();
      onSuccess(json.message || `${banglaDigits(toSubmit.length)}টি স্লট যোগ হয়েছে।`);
      onClose();
    } catch (err) {
      setFormError(errorMessage(err, "স্লট যোগ করা যায়নি। আবার চেষ্টা করুন।"));
    } finally {
      setSubmitting(false);
    }
  };

  const busyOnSelectedDays = days.filter((d) => (booked[d] || []).length > 0);
  // Popular times that no class of the chosen days stands in the way of
  const presets = PRESETS.map((p) => ({ startMins: p.start, endMins: p.start + p.duration })).filter((r) => !days.some((d) => (booked[d] || []).some((b) => overlaps(b, r))));
  const issues = rangeIssue ? [rangeIssue] : clashes;

  return (
    <Sheet
      visible={visible}
      full
      // The sheet stays up while the slots are being saved
      onClose={submitting ? () => {} : onClose}
      title="আগ্রহী স্লট যোগ করুন"
      footer={
        <>
          {formError ? <Banner tone="danger" message={formError} /> : null}
          <Button title={toSubmit.length > 0 ? `${banglaDigits(toSubmit.length)}টি স্লট যোগ করুন` : "স্লট যোগ করুন"} size="lg" block loading={submitting} disabled={toSubmit.length === 0} onPress={() => void handleSubmit()} />
        </>
      }
    >
      {/* ── Days ── */}
      <View style={{ gap: 8 }}>
        <Row justify="space-between" gap={10}>
          <T variant="title" style={{ flex: 1 }}>
            কোন কোন দিন?
          </T>
          <TextLink title="সব দিন" onPress={() => setDays([...SLOT_DAYS])} />
          <TextLink title="শুক্রবার বাদে" onPress={() => setDays(SLOT_DAYS.filter((d) => d !== "friday"))} />
        </Row>
        {DAY_ROWS.map((row, rowIndex) => (
          <Row key={rowIndex} gap={8}>
            {row.map((day, index) => {
              if (!day) return <View key={`blank-${index}`} style={{ flex: 1 }} />;
              const selected = days.includes(day);
              const bookedCount = (booked[day] || []).length;
              return (
                <PressScale
                  key={day}
                  onPress={() => toggleDay(day)}
                  accessibilityRole="checkbox"
                  accessibilityLabel={`${SLOT_DAY_BN[day]}${bookedCount ? `, ${banglaDigits(bookedCount)}টি ক্লাস আছে` : ""}`}
                  accessibilityState={{ checked: selected }}
                  style={{ flex: 1, minHeight: 56, alignItems: "center", justifyContent: "center", borderRadius: radius.md, borderWidth: 1.5, borderColor: selected ? c.primary : c.border, backgroundColor: selected ? c.primarySoft : c.surface }}
                >
                  <T variant="bodyStrong" color={selected ? "primary" : "text"}>
                    {shortDay(day)}
                  </T>
                  <T variant="caption" color={selected ? "primary" : "faint"}>
                    {bookedCount ? `${banglaDigits(bookedCount)} ক্লাস` : "ফাঁকা"}
                  </T>
                </PressScale>
              );
            })}
          </Row>
        ))}
        {busyOnSelectedDays.length > 0 ? (
          <Pressable onPress={() => setShowBusy((v) => !v)} hitSlop={6} accessibilityRole="button" accessibilityState={{ expanded: showBusy }} style={{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 36, alignSelf: "flex-start" }}>
            <T variant="smallStrong" color="muted">
              এই দিনগুলোর ব্যস্ত সময়
            </T>
            <Icon name={showBusy ? "chevron-up" : "chevron-down"} size={13} color={c.textFaint} />
          </Pressable>
        ) : null}
        {showBusy && busyOnSelectedDays.length > 0 ? (
          <Card style={{ gap: 8 }}>
            {busyOnSelectedDays.map((day) => (
              <Row key={day} gap={12} align="flex-start">
                <T variant="smallStrong" style={{ width: 44 }}>
                  {shortDay(day)}
                </T>
                <T variant="small" color="muted" style={{ flex: 1 }}>
                  {(booked[day] || []).map((b) => `${rangeLabel(b)} (${b.studentName})`).join(", ")}
                </T>
              </Row>
            ))}
          </Card>
        ) : null}
      </View>

      {/* ── Time ── */}
      <View style={{ gap: 14 }}>
        <T variant="title">কোন সময়?</T>
        <Row gap={10} align="flex-start">
          <TimeField
            label="শুরু"
            value={toInputValue(startMins)}
            onChange={(value) => {
              const v = fromInputValue(value);
              if (v !== null) setStart(v);
            }}
            containerStyle={{ flex: 1 }}
          />
          <TimeField
            label="শেষ"
            value={toInputValue(endMins)}
            onChange={(value) => {
              const v = fromInputValue(value);
              if (v !== null) {
                setFormError(null);
                setEndMins(v);
              }
            }}
            containerStyle={{ flex: 1 }}
          />
        </Row>
        <Choices
          columns={4}
          accessibilityLabel="কতক্ষণ"
          value={duration}
          options={DURATION_CHOICES.map((m) => ({ value: m, label: `${banglaDigits(m)} মি.` }))}
          onChange={(m) => {
            setFormError(null);
            setEndMins(Math.min(startMins + m, 1440));
          }}
        />

        {/* Why the chosen time cannot be added, shown before the teacher presses anything */}
        {issues.length > 0 ? <Banner tone="danger" message={issues.join("\n")} /> : null}

        {/* Free time on the chosen days: one tap fills the time */}
        <Field label={days.length > 1 ? "সব দিনে আপনার ফাঁকা সময়" : "আপনার ফাঁকা সময়"}>
          {loadState === "loading" ? (
            <Row gap={8} accessibilityLabel="ফাঁকা সময় লোড হচ্ছে">
              <Skeleton width={150} height={38} rounded={19} />
              <Skeleton width={150} height={38} rounded={19} />
            </Row>
          ) : loadState === "error" ? (
            <Banner tone="warning" message="ফাঁকা সময় আনা যায়নি। উপরে নিজে সময় দিতে পারেন।">
              <TextLink title="আবার চেষ্টা করুন" onPress={retryLoad} style={{ alignSelf: "flex-start", paddingVertical: 0 }} />
            </Banner>
          ) : days.length === 0 ? (
            <T variant="small" color="muted">
              আগে অন্তত একটি দিন বেছে নিন।
            </T>
          ) : freeChips.length === 0 ? (
            <T variant="small" color="muted">
              বেছে নেওয়া সব দিনে একসাথে ফাঁকা, এমন সময় নেই। কম দিন বেছে দেখুন।
            </T>
          ) : (
            <Row gap={8} wrap>
              {freeChips.map((gap) => (
                <Chip key={gap.startMins} label={rangeLabel(gap)} selected={sameRange(gap, current)} onPress={() => pickRange(gap)} />
              ))}
            </Row>
          )}
        </Field>

        {presets.length ? (
          <Field label="যে সময়গুলো বেশি চাওয়া হয়">
            <Row gap={8} wrap>
              {presets.map((r) => (
                <Chip key={`${r.startMins}-${r.endMins}`} label={rangeLabel(r)} selected={sameRange(r, current)} onPress={() => pickRange(r)} />
              ))}
            </Row>
          </Field>
        ) : null}

        <Button title="তালিকায় রেখে আরেকটি সময় দিন" icon="plus" variant="soft" block disabled={!canUseBuilder} onPress={addToList} />
      </View>

      {/* ── The list so far ── */}
      {pending.length > 0 ? (
        <Field label={`তালিকায় ${banglaDigits(pending.length)}টি স্লট`} hint={canUseBuilder ? "উপরের সময়টিও চাইলে আগে তালিকায় রাখুন। না রাখলে শুধু এই তালিকা যোগ হবে।" : undefined}>
          <ListGroup inset={16}>
            {WEEK_BN.flatMap((day) => pending.filter((s) => s.day === day)).map((s) => (
              <Row key={`${s.day}-${s.startMins}`} gap={12} style={{ minHeight: 52, paddingLeft: 16, paddingRight: 8 }}>
                <View style={{ flex: 1 }}>
                  <T variant="bodyStrong">{SLOT_DAY_BN[s.day]}</T>
                  <T variant="small" color="muted">
                    {rangeLabel(s)}, {durationBn(s.endMins - s.startMins)}
                  </T>
                </View>
                <IconButton icon="x" size={40} color={c.textMuted} accessibilityLabel={`${SLOT_DAY_BN[s.day]} ${rangeLabel(s)} বাদ দিন`} onPress={() => removePending(s)} />
              </Row>
            ))}
          </ListGroup>
        </Field>
      ) : null}

      {/* ── Optional ── */}
      <View style={{ gap: 14 }}>
        <Pressable onPress={() => setShowOptional((v) => !v)} hitSlop={6} accessibilityRole="button" accessibilityState={{ expanded: showOptional }} style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 40 }}>
          <T variant="title" style={{ flex: 1 }}>
            পছন্দের কোর্স ও শিক্ষার্থী
          </T>
          <T variant="small" color="faint">
            না দিলেও চলবে
          </T>
          <Icon name={showOptional ? "chevron-up" : "chevron-down"} size={15} color={c.textFaint} />
        </Pressable>
        {showOptional ? (
          <>
            <Field label="কোর্স" hint={courses.length ? "না বাছলে যেকোনো কোর্স" : undefined}>
              {courses.length === 0 ? (
                <T variant="small" color="muted">
                  কোনো কোর্স পাওয়া যায়নি।
                </T>
              ) : (
                <Row gap={8} wrap>
                  {courses.map((course) => {
                    const on = selectedCourses.includes(course._id);
                    return <Chip key={course._id} label={course.title} selected={on} onPress={() => setSelectedCourses((prev) => (on ? prev.filter((id) => id !== course._id) : [...prev, course._id]))} />;
                  })}
                </Row>
              )}
            </Field>
            <Field label="কাদের পড়াতে চান">
              <Choices<Audience> accessibilityLabel="কাদের পড়াতে চান" value={audience} options={AUDIENCES} onChange={setAudience} />
            </Field>
            <Input label="মন্তব্য" value={note} onChangeText={setNote} maxLength={200} placeholder="নতুন শিক্ষার্থীদের তাজবীদ পড়াতে চাই" />
          </>
        ) : null}
      </View>
    </Sheet>
  );
}
