import React, { useState } from "react";
import { View } from "react-native";

import { minutesToTime12 } from "@/lib/format";
import { Banner, Button, Choices, Field, Input, Row, Select, Sheet, TimeField } from "@/ui";

import { CLASS_TYPES, CREATE_WINDOW_MINUTES, DAYS, DURATION_PRESETS, MAX_DURATION, MIN_DURATION, capitalize, clampDuration, type ClassForm, type ClassType, type Course, type Student } from "@/screens/teacher/classes/types";

interface NewClassSheetProps {
  visible: boolean;
  onClose: () => void;
  form: ClassForm;
  onChange: (patch: Partial<ClassForm>) => void;
  students: Student[];
  courses: Course[];
  /** Day, time and duration were filled in from the chosen student's weekly schedule */
  studentHasSchedule: boolean;
  onStudentChange: (studentId: string) => void;
  onSubmit: () => void;
  submitting: boolean;
  /** Validation or server message shown above the buttons */
  error: string;
  todayDayKey: string;
  nowMinutes: number;
}

/** A new class: the same fields and rules as the website's dialog */
export function NewClassSheet({ visible, onClose, form, onChange, students, courses, studentHasSchedule, onStudentChange, onSubmit, submitting, error, todayDayKey, nowMinutes }: NewClassSheetProps) {
  // The server refuses a class for today that starts more than 30 minutes from now: say so before the teacher submits
  const startMatch = /^(\d{2}):(\d{2})$/.exec(form.startTime);
  const startMins = startMatch ? Number(startMatch[1]) * 60 + Number(startMatch[2]) : null;
  const tooEarly = form.dayOfWeek === todayDayKey && startMins !== null && startMins - nowMinutes > CREATE_WINDOW_MINUTES;

  // A length outside the usual ones is typed
  const preset = DURATION_PRESETS.includes(Number(form.duration));
  const [other, setOther] = useState(false);
  const typed = other || !preset;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="New class"
      full
      footer={<Button title="Schedule class" size="lg" block loading={submitting} onPress={onSubmit} />}
    >
      <Select
        label="Student"
        required
        icon="user"
        value={form.studentId || null}
        onChange={onStudentChange}
        placeholder="Choose a student"
        title="Choose a student"
        searchable
        options={students.map((s) => ({ value: s._id, label: `${s.fullName}, ${s.studentId}` }))}
        hint={students.length === 0 ? "No students assigned to you yet." : undefined}
      />

      <Select
        label="Course"
        required
        value={form.courseId || null}
        onChange={(courseId) => onChange({ courseId })}
        placeholder={courses.length === 0 ? "No courses available" : "Choose a course"}
        title="Choose a course"
        disabled={courses.length === 0}
        options={courses.map((course) => ({ value: course._id, label: `${course.title}${course.courseId ? ` (${course.courseId})` : ""}` }))}
      />

      {studentHasSchedule ? <Banner tone="primary" message="Day, time and length are filled in from the weekly schedule. You can change them." /> : null}

      <Row gap={10} align="flex-start">
        <Select containerStyle={{ flex: 1 }} label="Day" required value={form.dayOfWeek} onChange={(dayOfWeek) => onChange({ dayOfWeek })} title="Day" searchable={false} options={DAYS.map((d) => ({ value: d, label: capitalize(d) }))} />
        <TimeField containerStyle={{ flex: 1 }} label="Start" required value={form.startTime} onChange={(startTime) => onChange({ startTime })} minuteStep={1} placeholder="Start time" />
      </Row>

      {tooEarly && startMins !== null ? (
        <Banner
          tone="warning"
          message={`You can create this class from ${minutesToTime12(startMins - CREATE_WINDOW_MINUTES)}, ${CREATE_WINDOW_MINUTES} minutes before it starts.`}
        />
      ) : null}

      <View style={{ gap: 10 }}>
        <Field label="Length" required>
          <Choices
            columns={4}
            accessibilityLabel="Length"
            value={typed ? "other" : form.duration}
            options={[...DURATION_PRESETS.map((d) => ({ value: String(d), label: `${d} min` })), { value: "other", label: "Other" }]}
            onChange={(value) => {
              setOther(value === "other");
              if (value !== "other") onChange({ duration: value });
            }}
          />
        </Field>
        {typed ? (
          <Input
            keyboardType="number-pad"
            maxLength={3}
            accessibilityLabel="Length in minutes"
            placeholder="Minutes"
            hint={`Between ${MIN_DURATION} and ${MAX_DURATION} minutes`}
            value={form.duration}
            onChangeText={(text) => onChange({ duration: text.replace(/\D/g, "") })}
            // Typing is left alone and the value is pulled back into 15–180 when the field is left
            onBlur={() => onChange({ duration: String(clampDuration(form.duration)) })}
          />
        ) : null}
      </View>

      <Field label="Class type" required>
        <Choices<ClassType> columns={3} accessibilityLabel="Class type" value={form.classType || "regular"} onChange={(classType) => onChange({ classType })} options={CLASS_TYPES} />
      </Field>

      <Input
        label="Topic"
        required
        value={form.topic}
        onChangeText={(topic) => onChange({ topic })}
        placeholder="Surah Al-Fatiha, Tajweed basics"
      />

      <Input
        label="Meeting link"
        required
        icon="link"
        value={form.meetLink}
        onChangeText={(meetLink) => onChange({ meetLink })}
        placeholder="https://meet.google.com/xxx-xxxx-xxx"
        hint="Your Google Meet, Zoom or other video call link"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />

      <Input label="Notes" multiline value={form.notes} onChangeText={(notes) => onChange({ notes })} placeholder="Anything to remember for this class" />

      {error ? <Banner tone="danger" message={error} /> : null}
    </Sheet>
  );
}
