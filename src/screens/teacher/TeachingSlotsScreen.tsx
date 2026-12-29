import React, { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { api, errorMessage } from "@/api/client";
import { SLOT_DAY_BN, WEEK_BN, durationBn, rangeBn } from "@/lib/bangla-date";
import { banglaDigits } from "@/lib/format";
import { useFetch } from "@/lib/hooks";
import type { SlotDay } from "@/lib/teacher-slot-shared";
import { useRouteParams } from "@/navigation/nav";
import AddTeachingSlotSheet from "@/screens/teacher/schedule/AddTeachingSlotSheet";
import { AUDIENCES, type BookedClass, type InterestedSlot, type SlotsReply } from "@/screens/teacher/schedule/slot-types";
import { WeekSlots, useTeacherSlots } from "@/screens/teacher/schedule/WeekSlots";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, Button, Card, Divider, ErrorState, Icon, InfoRow, ListGroup, PressScale, Row, Screen, Segmented, Sheet, Skeleton, SwitchView, T, TextLink, confirmAsync, toast } from "@/ui";

type View_ = "offers" | "week";

/** The times a teacher offers for new students, and how full their week is. In Bangla, as the office and the teachers speak about it. */
export default function TeachingSlotsScreen() {
  const params = useRouteParams<{ view?: string }>();
  const [view, setView] = useState<View_>(params.view === "week" ? "week" : "offers");
  const offers = useFetch<SlotsReply>("/api/teacher-portal/slots/interested");
  const week = useTeacherSlots(view === "week");
  const [adding, setAdding] = useState<{ open: boolean; day?: SlotDay }>({ open: false });
  const [opened, setOpened] = useState<InterestedSlot | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const data = offers.data?.success ? offers.data : null;
  const bookedByDay = data?.bookedByDay ?? {};
  const slots = data?.interestedSlots ?? [];

  const remove = async (target: { id: string } | { day: SlotDay }, question: string, done: string) => {
    const sure = await confirmAsync({ title: question, confirmText: "মুছে ফেলুন", cancelText: "না", destructive: true });
    if (!sure) return;
    setBusy("id" in target ? target.id : target.day);
    try {
      const json = await api.delete<{ success?: boolean; message?: string }>("/api/teacher-portal/slots/interested", target);
      if (!json.success) throw new Error(json.message || "মুছে ফেলা যায়নি।");
      setOpened(null);
      toast.success(done);
      await offers.reload();
    } catch (err) {
      toast.error(errorMessage(err, "মুছে ফেলা যায়নি। আবার চেষ্টা করুন।"));
    } finally {
      setBusy(null);
    }
  };
  const removeSlot = (slot: InterestedSlot) => remove({ id: slot._id }, `${SLOT_DAY_BN[slot.day]} ${rangeBn(slot.startMins, slot.endMins)} স্লটটি মুছে ফেলবেন?`, "স্লটটি মুছে ফেলা হয়েছে।");

  return (
    <Screen
      onRefresh={view === "week" ? week.refresh : offers.refresh}
      refreshing={view === "week" ? week.refreshing : offers.refreshing}
      footer={view === "offers" && data ? <Button title="একসাথে কয়েক দিন যোগ করুন" size="lg" block onPress={() => setAdding({ open: true })} /> : undefined}
    >
      <Segmented
        value={view}
        onChange={setView}
        options={[
          { value: "offers", label: "আগ্রহী স্লট" },
          { value: "week", label: "সপ্তাহের হিসাব" },
        ]}
      />

      <SwitchView index={view === "offers" ? 0 : 1} style={{ gap: 14 }}>
        {view === "week" ? (
          <WeekSlots slots={week} />
        ) : offers.loading ? (
          <View accessibilityLabel="স্লট লোড হচ্ছে" style={{ gap: 12 }}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={104} rounded={18} />
            ))}
          </View>
        ) : !data ? (
          <Card padding={0}>
            <ErrorState title="স্লটগুলো আনা যায়নি" message={offers.error || offers.data?.message} onRetry={offers.retry} />
          </Card>
        ) : (
          <>
            <T color="muted" style={{ marginHorizontal: 2 }}>
              যে সময়গুলোতে নতুন শিক্ষার্থী নিতে চান। ব্যস্ত সময় নিজে থেকেই বাদ যাবে।
            </T>
            {offers.error ? <Banner tone="warning" message={`${offers.error} আগের তথ্য দেখানো হচ্ছে।`} /> : null}
            {WEEK_BN.map((day) => (
              <DayCard
                key={day}
                day={day}
                booked={bookedByDay[day] ?? []}
                slots={slots.filter((s) => s.day === day).sort((a, b) => a.startMins - b.startMins)}
                busy={busy}
                onAdd={() => setAdding({ open: true, day })}
                onOpen={setOpened}
                onRemove={(slot) => void removeSlot(slot)}
                onClear={() => void remove({ day }, `${SLOT_DAY_BN[day]}ের সব খোলা স্লট মুছে ফেলবেন?`, `${SLOT_DAY_BN[day]}ের স্লটগুলো মুছে ফেলা হয়েছে।`)}
              />
            ))}
            <Banner tone="primary" message="অফিস এই স্লটগুলো দেখে আপনার জন্য শিক্ষার্থী ঠিক করে।" />
          </>
        )}
      </SwitchView>

      <SlotSheet slot={opened} removing={!!opened && busy === opened._id} onClose={() => setOpened(null)} onRemove={(slot) => void removeSlot(slot)} />
      <AddTeachingSlotSheet
        visible={adding.open}
        onClose={() => setAdding((prev) => ({ ...prev, open: false }))}
        initialDay={adding.day}
        onSuccess={(message) => {
          toast.success(message);
          void offers.reload();
        }}
      />
    </Screen>
  );
}

const chip = { flexDirection: "row", alignItems: "center", minHeight: 38, borderRadius: 11 } as const;

interface DayCardProps {
  day: SlotDay;
  booked: BookedClass[];
  slots: InterestedSlot[];
  /** The slot id or day being removed right now */
  busy: string | null;
  onAdd: () => void;
  onOpen: (slot: InterestedSlot) => void;
  onRemove: (slot: InterestedSlot) => void;
  onClear: () => void;
}

/** One weekday: how many classes it has (a tap lists them) and the times offered on it */
function DayCard({ day, booked, slots, busy, onAdd, onOpen, onRemove, onClear }: DayCardProps) {
  const { c } = useTheme();
  const [listed, setListed] = useState(false);
  const open = slots.filter((s) => s.status === "open");
  return (
    <Card style={{ gap: 11 }}>
      <Row justify="space-between" gap={10}>
        <T variant="title">{SLOT_DAY_BN[day]}</T>
        {booked.length ? (
          <Pressable onPress={() => setListed((v) => !v)} hitSlop={10} accessibilityRole="button" accessibilityState={{ expanded: listed }} style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <T variant="small" color="muted">
              {banglaDigits(booked.length)}টি ক্লাস আছে
            </T>
            <Icon name={listed ? "chevron-up" : "chevron-down"} size={13} color={c.textFaint} />
          </Pressable>
        ) : (
          <T variant="small" color="faint">
            কোনো ক্লাস নেই
          </T>
        )}
      </Row>

      {listed && booked.length ? (
        <View style={{ gap: 9, paddingBottom: 3 }}>
          {[...booked]
            .sort((a, b) => a.startMins - b.startMins)
            .map((cls, i) => (
              <View key={`${cls.startMins}-${i}`} style={{ gap: 9 }}>
                {i > 0 ? <Divider /> : null}
                <Row gap={12} align="flex-start">
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <T variant="smallStrong">{cls.studentName}</T>
                    <T variant="caption" color="muted">
                      {[cls.studentCode, cls.courseTitle].filter(Boolean).join(", ")}
                    </T>
                  </View>
                  <T variant="small" color="muted">
                    {rangeBn(cls.startMins, cls.endMins)}
                  </T>
                </Row>
              </View>
            ))}
          <Divider />
        </View>
      ) : null}

      <Row gap={8} wrap>
        {slots.map((slot) => {
          const label = rangeBn(slot.startMins, slot.endMins);
          if (slot.status !== "open") {
            return (
              <PressScale key={slot._id} onPress={() => onOpen(slot)} accessibilityRole="button" accessibilityLabel={`${label}, শিক্ষার্থী পেয়েছেন`} style={{ ...chip, gap: 6, paddingHorizontal: 12, backgroundColor: c.successSoft }}>
                <Icon name="check" size={13} color={c.successText} />
                <T variant="smallStrong" color="success">
                  {label}
                </T>
              </PressScale>
            );
          }
          return (
            <View key={slot._id} style={{ ...chip, backgroundColor: c.primarySoft }}>
              <PressScale onPress={() => onOpen(slot)} accessibilityRole="button" accessibilityLabel={`${label}, বিস্তারিত`} style={{ minHeight: 38, justifyContent: "center", paddingLeft: 12 }}>
                <T variant="smallStrong" color="primary">
                  {label}
                </T>
              </PressScale>
              <Pressable onPress={() => onRemove(slot)} disabled={!!busy} hitSlop={4} accessibilityRole="button" accessibilityLabel={`${label} মুছে ফেলুন`} style={{ width: 36, height: 38, alignItems: "center", justifyContent: "center" }}>
                {busy === slot._id ? <ActivityIndicator size="small" color={c.primary} /> : <Icon name="x" size={13} color={c.primaryText} />}
              </Pressable>
            </View>
          );
        })}
        <PressScale onPress={onAdd} accessibilityRole="button" accessibilityLabel={`${SLOT_DAY_BN[day]} সময় দিন`} style={{ ...chip, gap: 6, paddingHorizontal: 12, backgroundColor: c.surfaceAlt }}>
          <Icon name="plus" size={13} color={c.textMuted} />
          <T variant="smallStrong" color="muted">
            সময় দিন
          </T>
        </PressScale>
      </Row>

      {open.length > 1 ? <TextLink title={busy === day ? "মুছে ফেলা হচ্ছে…" : "এই দিনের সব স্লট মুছুন"} onPress={() => (busy ? undefined : onClear())} style={{ alignSelf: "flex-start", paddingVertical: 2 }} /> : null}
    </Card>
  );
}

/** One offered time: who and what it is for, and whether a student has it yet */
function SlotSheet({ slot, removing, onClose, onRemove }: { slot: InterestedSlot | null; removing: boolean; onClose: () => void; onRemove: (slot: InterestedSlot) => void }) {
  // Keeps the last slot on show while the sheet slides off
  const [last, setLast] = useState<InterestedSlot | null>(slot);
  if (slot && slot !== last) setLast(slot);
  const shown = slot ?? last;
  if (!shown) return null;
  const taken = shown.status !== "open";
  return (
    <Sheet
      visible={!!slot}
      onClose={onClose}
      title={rangeBn(shown.startMins, shown.endMins)}
      subtitle={`${SLOT_DAY_BN[shown.day]}, ${durationBn(shown.duration || shown.endMins - shown.startMins)}`}
      footer={taken ? undefined : <Button title="স্লটটি মুছে ফেলুন" variant="dangerSoft" block loading={removing} onPress={() => onRemove(shown)} />}
    >
      <ListGroup inset={16}>
        <InfoRow label="অবস্থা" value={taken ? "শিক্ষার্থী পেয়েছেন" : "শিক্ষার্থীর অপেক্ষায়"} />
        {shown.assignedStudent?.fullName ? <InfoRow label="শিক্ষার্থী" value={[shown.assignedStudent.fullName, shown.assignedStudent.studentId].filter(Boolean).join(", ")} /> : null}
        <InfoRow label="কোর্স" value={shown.courses?.length ? shown.courses.map((course) => course.title).join(", ") : "যেকোনো কোর্স"} />
        <InfoRow label="কাদের জন্য" value={AUDIENCES.find((a) => a.value === (shown.targetAudience ?? "any"))?.label ?? "যে কেউ"} />
        {shown.note ? <InfoRow label="মন্তব্য" value={shown.note} /> : null}
      </ListGroup>
    </Sheet>
  );
}
