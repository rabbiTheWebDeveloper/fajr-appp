import React, { useRef, useState } from "react";
import { Pressable, View } from "react-native";

import { useNow } from "@/lib/hooks";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { PulseDot } from "@/screens/student/dashboard/PulseDot";
import { Avatar, Button, GradientCard, Icon, type IconName, ListGroup, Row, Section, Sheet, T } from "@/ui";

/** The class the student is about to join, or has joined */
export interface Meeting {
  id: string;
  courseTitle: string;
  teacherName: string;
  /** "Monday · 2:00 PM – 2:45 PM" */
  scheduleLabel: string;
  meetLink: string | null;
}

/** 75 -> "01:15", 3725 -> "01:02:05" */
function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h > 0) return `${String(h).padStart(2, "0")}:${String(remM).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(remM).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface LiveClassBannerProps {
  meeting: Meeting;
  /** When the student opened the classroom (ms) */
  startedAt: number;
  /** Opens the meeting again */
  onReturn: () => void;
  onEnd: () => void;
}

/**
 * Shown after the student has opened the classroom (Zoom / Meet), so the way back to it is one tap away.
 * The time is counted from the moment of joining, not by ticks: the app's timers sleep while the meeting app is in front.
 */
export function LiveClassBanner({ meeting, startedAt, onReturn, onEnd }: LiveClassBannerProps) {
  const now = useNow(1000);
  const elapsed = Math.max(0, Math.floor((now.getTime() - startedAt) / 1000));

  return (
    <GradientCard gradient="navy" style={{ gap: 16 }}>
      <Row justify="space-between" gap={10}>
        <Row gap={8} style={{ flexShrink: 1 }}>
          <PulseDot color="#6FD3AC" />
          <T variant="smallStrong" color="onDark">
            You are in class
          </T>
        </Row>
        <T variant="mono" color="onDarkMuted" accessibilityLabel={`Time in class ${formatElapsed(elapsed)}`}>
          {formatElapsed(elapsed)}
        </T>
      </Row>
      <View style={{ gap: 1 }}>
        <T variant="h2" color="onDark">
          {meeting.courseTitle || "Live class"}
        </T>
        <T color="onDarkMuted">{meeting.teacherName || "Fajr Academy teacher"}</T>
      </View>
      <Row gap={10}>
        <Button title="Back to class" icon="video" iconWeight="fill" variant="gold" style={{ flex: 1 }} block onPress={onReturn} />
        <Button title="I have left" variant="glass" style={{ flex: 1 }} block onPress={onEnd} />
      </Row>
    </GradientCard>
  );
}

function ReadinessRow({ icon, label, hint, checked, onToggle }: { icon: IconName; label: string; hint: string; checked: boolean; onToggle: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onToggle} accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={label} style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 13, paddingHorizontal: 16 }}>
      <Icon name={icon} size={22} color={c.textMuted} />
      <View style={{ flex: 1, gap: 1 }}>
        <T variant="bodyStrong">{label}</T>
        <T variant="small" color="muted">
          {hint}
        </T>
      </View>
      <Icon name={checked ? "check-circle" : "circle"} weight={checked ? "fill" : "regular"} size={26} color={checked ? c.success : c.borderStrong} />
    </Pressable>
  );
}

interface JoinSheetProps {
  /** The class to join; null keeps the sheet closed */
  meeting: Meeting | null;
  onClose: () => void;
  /** Opens the meeting link */
  onJoin: (meeting: Meeting) => void;
}

/** The step before a class: who teaches, when, a short checklist, and the button that opens the class. */
export function JoinSheet({ meeting, onClose, onJoin }: JoinSheetProps) {
  const { c } = useTheme();
  const [micChecked, setMicChecked] = useState(true);
  const [cameraChecked, setCameraChecked] = useState(true);
  // The sheet slides away after `meeting` is cleared: keep showing the class it was opened for until it is gone
  const last = useRef<Meeting | null>(null);
  if (meeting) last.current = meeting;
  const shown = meeting ?? last.current;

  return (
    <Sheet
      visible={!!meeting}
      onClose={onClose}
      title="Join class"
      footer={
        shown?.meetLink ? (
          <Button title="Join class now" icon="video" iconWeight="fill" size="lg" block onPress={() => onJoin(shown)} />
        ) : (
          <T color="muted" center style={{ paddingVertical: 14 }}>
            Your teacher has not shared the class link yet.
          </T>
        )
      }
    >
      <View style={{ alignItems: "center", gap: 2, padding: 20, borderRadius: radius.xl, backgroundColor: c.surface }}>
        <Avatar name={shown?.teacherName || shown?.courseTitle || "T"} size={72} />
        <T variant="h2" center style={{ marginTop: 10 }}>
          {shown?.courseTitle || "Live class"}
        </T>
        <T color="muted" center>
          {shown?.teacherName || "Fajr Academy teacher"}
        </T>
        {shown?.scheduleLabel ? (
          <T variant="bodyStrong" color="primary" center style={{ marginTop: 6 }}>
            {shown.scheduleLabel}
          </T>
        ) : null}
      </View>

      <Section title="Ready for class?">
        <ListGroup>
          <ReadinessRow icon="mic" label="Microphone" hint="Your teacher can hear you" checked={micChecked} onToggle={() => setMicChecked((v) => !v)} />
          <ReadinessRow icon="camera" label="Camera" hint="Sit where your face is well lit" checked={cameraChecked} onToggle={() => setCameraChecked((v) => !v)} />
        </ListGroup>
      </Section>

      <Row gap={10} align="flex-start">
        <Icon name="shield" size={19} color={c.textFaint} />
        <T variant="small" color="faint" style={{ flex: 1 }}>
          This link belongs to your own account. Please do not share it, so every class stays safe and private.
        </T>
      </Row>
    </Sheet>
  );
}
