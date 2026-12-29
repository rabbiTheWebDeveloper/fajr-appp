import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import { GEM_VALUES, minClassMinutes } from "@/lib/gem-rules";
import { useNow } from "@/lib/hooks";
import { useLast } from "@/screens/teacher/classes/parts";
import { classStudent, type Attendance, type ClassSession } from "@/screens/teacher/classes/types";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Banner, Button, Field, Icon, type IconName, Input, PressScale, Row, Sheet, T, TextLink } from "@/ui";

interface EndClassSheetProps {
  /** The class being ended; null closes the sheet */
  cls: ClassSession | null;
  acting: boolean;
  /** A failed "End and save" or topic update, kept on show above the button */
  error: string;
  onClose: () => void;
  onConfirm: (attendance: Attendance, topic: string) => void;
  /** Saves the topic straight away; resolves true when it was saved */
  onUpdateTopic: (classId: string, topic: string) => Promise<boolean>;
}

const MARKS: { value: Attendance; label: string; icon: IconName }[] = [
  { value: "present", label: "Present", icon: "check-circle" },
  { value: "absent", label: "Absent", icon: "x-circle" },
];

/** End a class: mark the student present or absent, write what was taught, save */
export function EndClassSheet({ cls, acting, error, onClose, onConfirm, onUpdateTopic }: EndClassSheetProps) {
  const { c } = useTheme();
  const shown = useLast(cls);
  const now = useNow(15_000);
  const [attendance, setAttendance] = useState<Attendance>("present");
  const [topic, setTopic] = useState("");
  const [savingTopic, setSavingTopic] = useState(false);

  // A newly opened class starts from its own topic and "Present". Keyed on the class id only:
  // saving the topic replaces the class object and must not reset the attendance choice.
  const openId = cls?._id ?? null;
  const openTopic = useRef("");
  openTopic.current = cls?.topic || "";
  useEffect(() => {
    if (!openId) return;
    setTopic(openTopic.current);
    setAttendance("present");
  }, [openId]);

  const student = shown ? classStudent(shown) : null;
  const startedMs = shown?.startedAt ? new Date(shown.startedAt).getTime() : NaN;
  const elapsedMins = Number.isFinite(startedMs) ? Math.max(0, Math.round((now.getTime() - startedMs) / 60000)) : 0;
  // The rule the server gives gems by: half the planned time, or the wait for a student who does not come
  const neededMins = minClassMinutes(shown?.duration, attendance);
  const topicChanged = topic.trim() !== (shown?.topic || "").trim();

  const saveTopic = async () => {
    if (!shown || savingTopic || !topicChanged) return;
    setSavingTopic(true);
    try {
      await onUpdateTopic(shown._id, topic.trim());
    } finally {
      setSavingTopic(false);
    }
  };

  return (
    <Sheet
      visible={!!cls}
      onClose={onClose}
      title="End class"
      subtitle={shown ? [student?.fullName, shown.course?.title, `${elapsedMins} ${elapsedMins === 1 ? "minute" : "minutes"} so far`].filter(Boolean).join(", ") : undefined}
      footer={<Button title="End and save" size="lg" block loading={acting} onPress={() => onConfirm(attendance, topic.trim())} />}
    >
      <Field label="Did the student attend?">
        <Row gap={10}>
          {MARKS.map((mark) => {
            const on = attendance === mark.value;
            const tone = mark.value === "present" ? { solid: c.success, soft: c.successSoft, text: "success" as const } : { solid: c.danger, soft: c.dangerSoft, text: "danger" as const };
            return (
              <PressScale
                key={mark.value}
                onPress={() => setAttendance(mark.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={mark.label}
                style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, height: 58, borderRadius: radius.lg, borderWidth: 1.5, borderColor: on ? tone.solid : c.border, backgroundColor: on ? tone.soft : c.surface }}
              >
                <Icon name={mark.icon} size={24} color={on ? tone.solid : c.textFaint} weight={on ? "fill" : "regular"} />
                <T variant="title" color={on ? tone.text : "muted"}>
                  {mark.label}
                </T>
              </PressScale>
            );
          })}
        </Row>
      </Field>

      <View>
        <Input label="What did you teach?" value={topic} onChangeText={setTopic} placeholder="Surah Al-Baqarah, ayah 1 to 10" returnKeyType="done" />
        {topicChanged && topic.trim() ? <TextLink title={savingTopic ? "Saving…" : "Save the topic only, keep the class running"} onPress={() => void saveTopic()} /> : null}
      </View>

      {elapsedMins < neededMins ? (
        <Banner tone="warning" message={`A class ended before ${neededMins} minutes earns no gems.`} />
      ) : !topic.trim() ? (
        <Banner tone="gold" icon="diamond" message={`Writing the topic earns ${GEM_VALUES.notes_bonus} bonus gems.`} />
      ) : null}
      {error ? <Banner tone="danger" message={error} /> : null}
    </Sheet>
  );
}
