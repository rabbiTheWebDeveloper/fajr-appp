import React, { useEffect, useState } from "react";
import { View } from "react-native";

import { api, errorMessage } from "@/api/client";
import { openExternal, successFeedback } from "@/lib/device";
import { academyDateKey, formatClock, formatDate, titleCase } from "@/lib/format";
import { ASSESSED_LEVELS, ASSESSED_LEVEL_LABELS, EDIT_WINDOW_MINUTES, MAX_NOTE, canStillEdit, dhakaDayKey, editMinutesLeft, relativeFromNow, type AssessedLevel, type TrialSessionRow } from "@/lib/trial-config";
import { Quote, SessionStatusBadge, Stars } from "@/screens/trial/parts";
import { useTheme } from "@/theme/ThemeContext";
import { Avatar, Badge, Banner, Button, Card, Choices, Field, Input, Row, Sheet, T, TextLink } from "@/ui";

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
      setError("Write how it went and what you recommend.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await send(session._id, mode === "complete" ? { action: "complete", assessedLevel: level, teacherFeedback: feedback.trim() } : { action: "missed", teacherFeedback: feedback.trim() });
      successFeedback();
      onClose();
      onSaved(mode === "complete" ? "Report saved. The office and the family can read it." : "Marked as not joined");
    } catch (e) {
      setError(errorMessage(e, "The report could not be saved."));
    } finally {
      setBusy(false);
    }
  };

  const name = session?.trialUser?.fullName ?? "the student";
  return (
    <Sheet
      visible={Boolean(session)}
      onClose={close}
      title={mode === "complete" ? "Trial report" : "Did not join"}
      subtitle={mode === "complete" ? `${name}. You can correct it for ${EDIT_WINDOW_MINUTES} minutes after saving.` : `${name}. This cannot be changed afterwards.`}
      footer={
        mode === "complete" ? (
          <Button title="Save report" size="lg" block loading={busy} onPress={() => void submit()} />
        ) : (
          <Button title="Mark as not joined" variant="danger" size="lg" block loading={busy} onPress={() => void submit()} />
        )
      }
    >
      {mode === "complete" ? (
        <Field label="Level">
          <Choices<AssessedLevel> columns={3} accessibilityLabel="Level" value={level} options={ASSESSED_LEVELS.filter(Boolean).map((value) => ({ value, label: ASSESSED_LEVEL_LABELS[value] }))} onChange={setLevel} />
        </Field>
      ) : null}
      <Input
        label={mode === "complete" ? "How it went, and what you recommend" : "Note for the office"}
        required={mode === "complete"}
        value={feedback}
        onChangeText={setFeedback}
        multiline
        maxLength={MAX_NOTE}
        placeholder={mode === "complete" ? "Reads the letters well, needs work on makhraj. Nazira, 3 classes a week." : "Waited 15 minutes and called, no reply"}
      />
      {error ? <Banner tone="danger" message={error} /> : null}
    </Sheet>
  );
}

/** The class link of a scheduled trial: add, change or remove it. The student is told. */
export function LinkSheet({ session, onClose, onSaved }: { session: TrialSessionRow | null; onClose: () => void; onSaved: (message: string) => void }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const id = session?._id;
  useEffect(() => {
    if (!session) return;
    setValue(session.meetLink);
    setError("");
    // Only when another trial is opened
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const save = async () => {
    if (!session) return;
    setBusy(true);
    setError("");
    try {
      await send(session._id, { action: "link", meetLink: value.trim() });
      successFeedback();
      onClose();
      onSaved(value.trim() ? "Link saved. The student has been told." : "Link removed");
    } catch (e) {
      setError(errorMessage(e, "The link could not be saved."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      visible={Boolean(session)}
      onClose={() => {
        if (!busy) onClose();
      }}
      title="Class link"
      subtitle={session ? `For the trial with ${session.trialUser?.fullName ?? "the student"}` : undefined}
      footer={<Button title="Save link" size="lg" block loading={busy} disabled={value.trim() === (session?.meetLink ?? "")} onPress={() => void save()} />}
    >
      <Input label="Google Meet or Zoom link" value={value} onChangeText={setValue} placeholder="https://meet.google.com/" icon="link" keyboardType="url" autoCapitalize="none" autoCorrect={false} />
      {error ? <Banner tone="danger" message={error} /> : null}
    </Sheet>
  );
}

interface TrialRowProps {
  session: TrialSessionRow;
  now: number;
  onReport: (session: TrialSessionRow, mode: ReportMode) => void;
  onEditLink: (session: TrialSessionRow) => void;
}

/** One trial on the teacher's list: when, who and what for, the link, and the report once it has been held */
export function TrialRow({ session, now, onReport, onEditLink }: TrialRowProps) {
  const { c } = useTheme();
  const learner = session.trialUser;
  const start = session.scheduledAt ? new Date(session.scheduledAt).getTime() : 0;
  const end = start + session.durationMinutes * 60_000;
  const scheduled = session.status === "scheduled";
  // Writing the report and "Did not join" open from 10 minutes before the start
  const started = scheduled && start - 10 * 60_000 <= now;
  const live = scheduled && now >= start && now <= end;
  const overdue = scheduled && now > end;
  // A sent report can be corrected for a short while, then it is final (one the office marked as held has none yet)
  const canEditReport = session.status === "completed" && canStillEdit(session.teacherReportedAt, now);
  const reportMinutesLeft = editMinutesLeft(session.teacherReportedAt, now);

  const dayKey = session.scheduledAt ? dhakaDayKey(session.scheduledAt) : "";
  const dayMs = 24 * 60 * 60_000;
  const near = ([[now, "Today"], [now + dayMs, "Tomorrow"], [now - dayMs, "Yesterday"]] as const).find(([at]) => academyDateKey(at) === dayKey);
  const when = session.scheduledAt ? `${near ? near[1] : formatDate(session.scheduledAt, "weekday")}, ${formatClock(session.scheduledAt)}` : "No time set";
  const about = [session.course?.title, learner?.age ? `${learner.age} years` : "", learner?.gender ? titleCase(learner.gender) : "", learner?.country].filter(Boolean).join(", ");
  const soon = scheduled && !live && !overdue && start - now < dayMs ? relativeFromNow(session.scheduledAt, now) : "";

  return (
    <Card style={{ gap: 13, borderWidth: live ? 1.5 : 0, borderColor: c.success }}>
      <Row justify="space-between" gap={12}>
        <T variant="smallStrong" color={live ? "success" : overdue ? "warning" : scheduled ? "primary" : "muted"} style={{ flex: 1 }}>
          {live ? "Now, " : ""}
          {when}
        </T>
        {scheduled ? (
          <T variant="small" color="muted">
            {overdue ? "Report due" : [soon, `${session.durationMinutes} min`].filter(Boolean).join(", ")}
          </T>
        ) : (
          <SessionStatusBadge status={session.status} />
        )}
      </Row>

      <Row gap={12}>
        <Avatar name={learner?.fullName ?? "Trial"} size={48} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="title" numberOfLines={1}>
            {learner?.fullName ?? "Trial student"}
          </T>
          <T variant="small" color="muted" numberOfLines={2}>
            {about || "Trial student"}
          </T>
        </View>
      </Row>

      {session.requestNote ? (
        <T variant="small" color="muted">
          “{session.requestNote}”
        </T>
      ) : null}

      {!scheduled && session.teacherFeedback ? (
        <Quote title="Your report" right={session.assessedLevel ? <Badge label={ASSESSED_LEVEL_LABELS[session.assessedLevel]} tone="success" /> : undefined}>
          <T>{session.teacherFeedback}</T>
        </Quote>
      ) : null}
      {session.review ? (
        <Quote title="Their review" right={<Stars value={session.review.rating} />}>
          {session.review.comment ? <T>{session.review.comment}</T> : null}
        </Quote>
      ) : null}
      {session.status === "cancelled" && session.cancelReason ? (
        <T variant="small" color="muted">
          Reason: {session.cancelReason}
        </T>
      ) : null}

      {scheduled && !overdue ? (
        session.meetLink ? (
          <Row gap={14}>
            <Button title="Open the class" icon="video" iconWeight="fill" variant={start - now < 60 * 60_000 ? "primary" : "soft"} block style={{ flex: 1 }} onPress={() => void openExternal(session.meetLink)} />
            <TextLink title="Change link" onPress={() => onEditLink(session)} />
          </Row>
        ) : (
          <Button title="Add class link" icon="link" block onPress={() => onEditLink(session)} />
        )
      ) : null}

      {started ? (
        <Row gap={8}>
          <Button title="Write report" variant="soft" size="sm" block style={{ flex: 1 }} onPress={() => onReport(session, "complete")} />
          <Button title="Did not join" variant="secondary" size="sm" block style={{ flex: 1 }} onPress={() => onReport(session, "missed")} />
        </Row>
      ) : null}

      {canEditReport ? (
        <Row gap={12} justify="space-between">
          <TextLink title={session.teacherFeedback ? "Edit report" : "Write report"} onPress={() => onReport(session, "complete")} style={{ paddingVertical: 2 }} />
          {reportMinutesLeft > 0 ? (
            <T variant="small" color="faint">
              {reportMinutesLeft} min left to change it
            </T>
          ) : null}
        </Row>
      ) : null}
    </Card>
  );
}
