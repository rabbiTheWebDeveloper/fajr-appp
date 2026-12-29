import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";

import { successFeedback, tapFeedback } from "@/lib/device";
import { formatTime12 } from "@/lib/format";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, Button, Card, Chip, IconButton, Input, type Option, Row, Section, Select, Sheet, T, TextLink, TimeField } from "@/ui";

import {
  DURATION_OPTIONS,
  EMPTY_SCHEDULE_FORM,
  WEEK_DAYS,
  buildEditForm,
  calcEndTimeStr,
  capitalize,
  sendJson,
  useLast,
  withDayCopiedToAll,
  withDayTime,
  withDayToggled,
  withDefaultAppliedToAll,
  withDefaultDuration,
  withDefaultStart,
  type ScheduleForm,
  type TeacherStudent,
} from "@/screens/teacher/students/shared";

/** The duration choices, plus the saved value when it is not one of the standard ones (so it still shows) */
function durationOptions(current: number, short: boolean): Option<number>[] {
  const options = DURATION_OPTIONS.map((opt) => ({ value: opt.value, label: short ? `${opt.value} min` : opt.label }));
  if (current && !options.some((opt) => opt.value === current)) {
    options.push({ value: current, label: short ? `${current} min` : `${current} minutes` });
    options.sort((a, b) => a.value - b.value);
  }
  return options;
}

interface EditScheduleSheetProps {
  /** The student being edited; null keeps the sheet closed */
  student: TeacherStudent | null;
  onClose: () => void;
  onSaved: () => void;
}

/**
 * "Class schedule": the weekly class schedule of one assigned student.
 * A default start time and duration, the class days, and a time and duration for each day.
 */
export function EditScheduleSheet({ student, onClose, onSaved }: EditScheduleSheetProps) {
  const { c } = useTheme();
  const [form, setForm] = useState<ScheduleForm>(EMPTY_SCHEDULE_FORM);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState("");
  const [countError, setCountError] = useState("");
  const shown = useLast(student);

  useEffect(() => {
    if (!student) return;
    setForm(buildEditForm(student));
    setApiError("");
    setCountError("");
  }, [student]);

  const defaultDurations = useMemo(() => durationOptions(form.duration, false), [form.duration]);
  const dayCount = form.weeklyDays.length;
  const severalDays = dayCount > 1;

  const submit = async () => {
    if (!student) return;
    setApiError("");
    // The web input is a number field limited to 1–7
    const count = form.weeklyDaysCount.trim();
    if (count && (Number(count) < 1 || Number(count) > 7)) {
      setCountError("From 1 to 7.");
      return;
    }
    setSaving(true);
    const result = await sendJson("PUT", `/api/teacher-portal/students/${student._id}`, { ...form, duration: Number(form.duration) || 45 }, "The schedule could not be saved.");
    setSaving(false);
    if (!result.ok) {
      setApiError(result.message);
      return;
    }
    successFeedback();
    onSaved();
  };

  return (
    <Sheet
      visible={!!student}
      onClose={onClose}
      full
      title="Class schedule"
      subtitle={[shown?.fullName, shown?.studentId].filter(Boolean).join(", ") || undefined}
      footer={<Button title={saving ? "Saving…" : "Save schedule"} size="lg" block loading={saving} onPress={() => void submit()} />}
    >
      {apiError ? <Banner tone="danger" message={apiError} /> : null}

      <Section title="Class days">
        <Row wrap gap={8}>
          {WEEK_DAYS.map((day) => (
            <Chip key={day} label={capitalize(day)} selected={form.weeklyDays.includes(day)} onPress={() => setForm((p) => withDayToggled(p, day))} />
          ))}
        </Row>
      </Section>

      <Row gap={10} align="flex-start">
        <Input
          label="Classes a week"
          value={form.weeklyDaysCount}
          onChangeText={(text) => {
            setCountError("");
            setForm((p) => ({ ...p, weeklyDaysCount: text.replace(/\D/g, "").slice(0, 2) }));
          }}
          keyboardType="number-pad"
          placeholder="3"
          error={countError}
          containerStyle={{ flex: 1 }}
        />
        <Select<number> label="Each class" value={form.duration} options={defaultDurations} onChange={(value) => setForm((p) => withDefaultDuration(p, value))} containerStyle={{ flex: 1.4 }} />
      </Row>

      <View>
        <TimeField label="Usual time" value={form.startTime} onChange={(time) => setForm((p) => withDefaultStart(p, time))} />
        {form.startTime ? (
          <Row justify="space-between" gap={12} style={{ marginTop: 8 }}>
            <T variant="small" color="muted" style={{ flex: 1 }}>
              Ends at {formatTime12(form.endTime || calcEndTimeStr(form.startTime, form.duration))}
            </T>
            <TextLink title="Clear" onPress={() => setForm((p) => withDefaultStart(p, ""))} style={{ paddingVertical: 2 }} />
            {severalDays ? (
              <TextLink
                title="Use for every day"
                style={{ paddingVertical: 2 }}
                onPress={() => {
                  tapFeedback();
                  setForm(withDefaultAppliedToAll);
                }}
              />
            ) : null}
          </Row>
        ) : null}
      </View>

      {dayCount > 0 ? (
        <Section title="Each day" gap={10}>
          {severalDays ? (
            <T variant="small" color="muted">
              Change a day if its time is different. The copy button gives every day that time.
            </T>
          ) : null}
          {form.weeklyDays.map((day) => {
            const dayTime = form.dayTimes.find((dt) => dt.day.toLowerCase() === day.toLowerCase()) ?? {
              day,
              startTime: form.startTime || "",
              duration: form.duration || 45,
              endTime: form.endTime || calcEndTimeStr(form.startTime, form.duration),
            };
            const duration = dayTime.duration || form.duration || 45;
            return (
              <Card key={day} padding={14} style={{ gap: 10 }}>
                <Row justify="space-between" gap={8}>
                  <View style={{ flex: 1 }}>
                    <T variant="bodyStrong">{capitalize(day)}</T>
                    <T variant="small" color="muted">
                      {dayTime.startTime ? `${formatTime12(dayTime.startTime)} to ${formatTime12(dayTime.endTime || calcEndTimeStr(dayTime.startTime, duration))}` : "No time yet"}
                    </T>
                  </View>
                  <Row gap={4}>
                    {dayTime.startTime ? (
                      <IconButton icon="x" size={40} accessibilityLabel={`Clear the time of ${capitalize(day)}`} onPress={() => setForm((p) => withDayTime(p, day, { startTime: "" }))} />
                    ) : null}
                  </Row>
                </Row>
                <Row gap={8}>
                  <TimeField value={dayTime.startTime} onChange={(time) => setForm((p) => withDayTime(p, day, { startTime: time }))} placeholder="Start time" containerStyle={{ flex: 1 }} />
                  <Select<number>
                    value={duration}
                    options={durationOptions(duration, true)}
                    onChange={(value) => setForm((p) => withDayTime(p, day, { duration: value }))}
                    title={`${capitalize(day)}: each class`}
                    containerStyle={{ width: 108 }}
                  />
                  {severalDays ? (
                    <IconButton
                      icon="copy"
                      size={40}
                      background={c.surfaceAlt}
                      accessibilityLabel={`Give every day the time of ${capitalize(day)}`}
                      onPress={() => {
                        tapFeedback();
                        setForm((p) => withDayCopiedToAll(p, day));
                      }}
                    />
                  ) : null}
                </Row>
              </Card>
            );
          })}
        </Section>
      ) : null}
    </Sheet>
  );
}
