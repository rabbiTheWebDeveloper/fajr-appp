import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";

import { api, errorMessage } from "@/api/client";
import { openExternal, successFeedback } from "@/lib/device";
import { formatClock } from "@/lib/format";
import { ASSESSED_LEVELS, ASSESSED_LEVEL_LABELS, EDIT_WINDOW_MINUTES, MAX_NOTE, canStillEdit, editMinutesLeft, relativeFromNow, type AssessedLevel, type TrialSessionRow } from "@/lib/trial-config";
import { SessionStatusBadge, Stars } from "@/screens/trial/parts";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Avatar, Banner, Button, Card, Chip, Icon, Input, Row, Sheet, T } from "@/ui";

export type ReportMode = "complete" | "missed";

/** PATCH /api/teacher-portal/trials/:id; resolves with the server's message */
async function send(id: string, body: Record<string, unknown>): Promise<string> {
  const reply = await api.patch<{ message?: string }>(`/api/teacher-portal/trials/${id}`, body);
  return reply.message || "Saved";
}

/** Held / did not join: the teacher's report on a trial */
export function ReportSheet({ session, mode, onClose, onSaved }: { session: TrialSessionRow | null; mode: ReportMode; onClose: () => void; onSaved: (message: string) => void }) {
  const [level, setLevel] = useState<AssessedLevel>("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Another trial (or the other mode) opened: start from what is saved for it
  const key = session ? `${session._id}:${mode}` : "";
  useEffect(() => {
    if (!session) return;
    setLevel(session.assessedLevel ?? "");
    setFeedback(session.teacherFeedback ?? "");
    setError("");
    // Only when another trial is opened
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const close = () => {
    if (!busy) onClose();
  };

  const submit = async () => {
    if (!session) return;
    if (mode === "complete" && !feedback.trim()) {
      setError("Write your assessment and recommendation for the office and the family.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await send(session._id, mode === "complete" ? { action: "complete", assessedLevel: level, teacherFeedback: feedback.trim() } : { action: "missed", teacherFeedback: feedback.trim() });
      successFeedback();
      onClose();
      onSaved(mode === "complete" ? "Trial report saved. The office and the student can see it." : "Marked as not joined.");
    } catch (e) {
      setError(errorMessage(e, "Could not save. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const name = session?.trialUser?.fullName ?? "the student";
  return (
    <Sheet
      visible={Boolean(session)}
      onClose={close}
      title={mode === "complete" ? `Trial report: ${name}` : `${name} did not join`}
      subtitle={
        mode === "complete"
          ? `Your assessment helps the office place the student, and the family sees your notes. Be kind and specific. You can correct it for ${EDIT_WINDOW_MINUTES} minutes after saving.`
          : "Let the office know the student did not join. Add a note if you tried to reach them. This cannot be changed afterwards."
      }
      footer={
        <Row gap={10}>
          <Button title="Cancel" variant="secondary" style={{ flex: 1 }} block disabled={busy} onPress={close} />
          <Button
            title={mode === "complete" ? "Save report" : "Mark not joined"}
            icon={mode === "complete" ? "check-circle" : "user-x"}
            variant={mode === "complete" ? "success" : "danger"}
            style={{ flex: 1 }}
            block
            loading={busy}
            onPress={() => void submit()}
          />
        </Row>
      }
    >
      {mode === "complete" ? (
        <View style={{ gap: 8 }}>
          <T variant="smallStrong">Student&apos;s level</T>
          <Row gap={8} wrap>
            {ASSESSED_LEVELS.filter(Boolean).map((option) => (
              <Chip key={option} label={ASSESSED_LEVEL_LABELS[option]} selected={level === option} onPress={() => setLevel(option)} />
            ))}
          </Row>
        </View>
      ) : null}
      <Input
        label={mode === "complete" ? "Assessment and recommendation" : "Note (optional)"}
        required={mode === "complete"}
        value={feedback}
        onChangeText={setFeedback}
        multiline
        maxLength={MAX_NOTE}
        placeholder={
          mode === "complete" ? "e.g. Reads Arabic letters well, needs work on makhraj. Recommend Noorani Qaida, 3 classes a week." : "e.g. Waited 15 minutes and messaged on WhatsApp, no reply."
        }
      />
      {error ? <Banner tone="danger" message={error} /> : null}
    </Sheet>
  );
}

/** The class link of a scheduled trial: open it, or add / change it (the student is told) */
function LinkEditor({ session, onSaved }: { session: TrialSessionRow; onSaved: (message: string) => void }) {
  const [editing, setEditing] = useState(!session.meetLink);
  const [value, setValue] = useState(session.meetLink);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // The list reloaded with another link (the office changed it): show that one
  useEffect(() => {
    setValue(session.meetLink);
    setEditing(!session.meetLink);
  }, [session.meetLink]);

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      await send(session._id, { action: "link", meetLink: value.trim() });
      setEditing(false);
      successFeedback();
      onSaved(value.trim() ? "Class link saved. The student has been notified." : "Class link removed.");
    } catch (e) {
      setError(errorMessage(e, "Could not save the link."));
    } finally {
      setBusy(false);
    }
  };

  if (!editing && session.meetLink) {
    return (
      <Row gap={12} wrap>
        <Button title="Open class link" icon="video" iconRight="external-link" variant="primary" size="sm" onPress={() => void openExternal(session.meetLink)} />
        <Pressable onPress={() => setEditing(true)} hitSlop={8} accessibilityRole="button">
          <T variant="smallStrong" color="primary">
            Change link
          </T>
        </Pressable>
      </Row>
    );
  }
  return (
    <View style={{ gap: 6 }}>
      <Row gap={8} align="flex-end">
        <Input
          label="Class link"
          value={value}
          onChangeText={setValue}
          placeholder="https://meet.google.com/…"
          icon="link"
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
          containerStyle={{ flex: 1 }}
        />
        <Button title="Save" variant="primary" loading={busy} onPress={() => void save()} />
      </Row>
      {error ? (
        <T variant="caption" color="danger">
          {error}
        </T>
      ) : null}
    </View>
  );
}

/** One trial on the teacher's list: when, who, what for, the link, and the report once it has been held */
export function TrialRow({
  session,
  now,
  onReport,
  onSaved,
}: {
  session: TrialSessionRow;
  now: number;
  onReport: (session: TrialSessionRow, mode: ReportMode) => void;
  onSaved: (message: string) => void;
}) {
  const { c } = useTheme();
  const learner = session.trialUser;
  const start = session.scheduledAt ? new Date(session.scheduledAt).getTime() : 0;
  const end = start + session.durationMinutes * 60_000;
  // "Mark held" and "Did not join" open from 10 minutes before the start
  const started = start - 10 * 60_000 <= now;
  const live = session.status === "scheduled" && now >= start && now <= end;
  const overdue = session.status === "scheduled" && now > end;
  // A sent report can be corrected for a short while, then it is final (one the office marked as held has none yet)
  const canEditReport = session.status === "completed" && canStillEdit(session.teacherReportedAt, now);
  const reportMinutesLeft = editMinutesLeft(session.teacherReportedAt, now);

  const details = [learner?.gender ? learner.gender[0].toUpperCase() + learner.gender.slice(1) : "", learner?.age ? `${learner.age} yrs` : "", learner?.country ?? ""].filter(Boolean);

  return (
    <Card style={live ? { borderColor: c.success, borderWidth: 2 } : overdue ? { borderColor: c.warning } : undefined}>
      <View style={{ gap: 12 }}>
        <Row justify="space-between" align="flex-start" gap={10}>
          <View style={{ gap: 2 }}>
            <T variant="h2">{formatClock(session.scheduledAt)}</T>
            <Row gap={6}>
              <T variant="caption" color="muted">
                {session.durationMinutes} min
              </T>
              {session.status === "scheduled" ? (
                <T variant="caption" color={live ? "success" : overdue ? "warning" : "primary"} weight="700">
                  · {live ? "Live now" : relativeFromNow(session.scheduledAt, now)}
                </T>
              ) : null}
            </Row>
          </View>
          <SessionStatusBadge status={session.status} />
        </Row>

        <Row gap={12}>
          <Avatar name={learner?.fullName ?? "Trial"} size={40} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <T variant="bodyStrong" numberOfLines={1}>
              {learner?.fullName ?? "Trial student"}
            </T>
            <T variant="caption" color="muted" numberOfLines={2}>
              {["Trial student", ...details].join(" · ")}
            </T>
          </View>
        </Row>

        {session.course ? (
          <Row gap={8}>
            <Icon name="book-open" size={15} color={c.textFaint} />
            <T variant="body" color="muted" style={{ flex: 1 }}>
              {session.course.title}
            </T>
          </Row>
        ) : null}

        {session.requestNote ? (
          <View style={{ padding: 10, borderRadius: radius.md, backgroundColor: c.surfaceAlt }}>
            <T variant="small" color="muted" style={{ fontStyle: "italic" }}>
              “{session.requestNote}”
            </T>
          </View>
        ) : null}

        {session.status === "scheduled" ? <LinkEditor session={session} onSaved={onSaved} /> : null}

        {(session.status === "completed" || session.status === "missed") && session.teacherFeedback ? (
          <View style={{ padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, gap: 4 }}>
            <T variant="label" color="faint">
              Your report{session.assessedLevel ? ` · ${ASSESSED_LEVEL_LABELS[session.assessedLevel]}` : ""}
            </T>
            <T variant="body">{session.teacherFeedback}</T>
          </View>
        ) : null}

        {session.review ? (
          <View style={{ padding: 12, borderRadius: radius.md, backgroundColor: c.warningSoft, gap: 4 }}>
            <Stars value={session.review.rating} />
            {session.review.comment ? <T variant="body">{session.review.comment}</T> : null}
          </View>
        ) : null}

        {session.status === "cancelled" && session.cancelReason ? (
          <T variant="small" color="muted">
            Cancelled: {session.cancelReason}
          </T>
        ) : null}

        {session.status === "scheduled" ? (
          <View style={{ gap: 6, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 12 }}>
            <Row gap={8}>
              <Button title="Mark held" icon="check-circle" variant="success" size="sm" disabled={!started} style={{ flex: 1 }} block onPress={() => onReport(session, "complete")} />
              <Button title="Did not join" icon="user-x" variant="secondary" size="sm" disabled={!started} style={{ flex: 1 }} block onPress={() => onReport(session, "missed")} />
            </Row>
            {!started ? (
              <T variant="caption" color="faint" center>
                Available from 10 minutes before the trial starts
              </T>
            ) : null}
          </View>
        ) : null}

        {canEditReport ? (
          <Row gap={12} wrap>
            <Pressable onPress={() => onReport(session, "complete")} hitSlop={8} accessibilityRole="button">
              <T variant="smallStrong" color="primary">
                {session.teacherFeedback ? "Edit report" : "Write report"}
              </T>
            </Pressable>
            {reportMinutesLeft > 0 ? (
              <Row gap={4}>
                <Icon name="clock" size={12} color={c.textFaint} />
                <T variant="caption" color="faint">
                  Can be changed for {reportMinutesLeft} more min
                </T>
              </Row>
            ) : null}
          </Row>
        ) : null}
      </View>
    </Card>
  );
}
