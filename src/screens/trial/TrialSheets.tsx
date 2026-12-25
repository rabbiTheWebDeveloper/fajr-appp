import React, { useEffect, useState } from "react";
import { View } from "react-native";

import { api, errorMessage } from "@/api/client";
import { successFeedback } from "@/lib/device";
import { academyDateKey, shiftDateKey } from "@/lib/format";
import { EDIT_WINDOW_MINUTES, MAX_REVIEW, dhakaInputToDate, type TrialSessionRow } from "@/lib/trial-config";
import { localPreview } from "@/screens/trial/shared";
import { Banner, Button, DateField, Input, Row, Select, Sheet, StarRating, T, TimeField, type Option } from "@/ui";

const RATING_WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/** The earliest a trial can be asked for (the server's rule is one hour; a few minutes more for the form) */
export const LEAD_MINUTES = 65;
/** And the latest: two months ahead */
export const MAX_DAYS_AHEAD = 60;

/** Ask the office for a trial class: preferred day and time (Bangladesh time), course and a note */
export function RequestTrialSheet({ visible, onClose, onSent, defaultCourseId }: { visible: boolean; onClose: () => void; onSent: (message: string) => void; defaultCourseId?: string | null }) {
  const [courses, setCourses] = useState<Option[]>([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [courseId, setCourseId] = useState(defaultCourseId ?? "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Each time it opens: a clean form for the course it was opened from, and the course list
  useEffect(() => {
    if (!visible) return;
    setDate("");
    setTime("");
    setNote("");
    setError("");
    setCourseId(defaultCourseId ?? "");
    let alive = true;
    api
      .get<{ items?: { _id: string; title: string }[] }>("/api/trial-portal/courses")
      .then((reply) => alive && setCourses((reply.items ?? []).map((course) => ({ value: course._id, label: course.title }))))
      .catch(() => alive && setCourses([]));
    return () => {
      alive = false;
    };
  }, [visible, defaultCourseId]);

  const now = Date.now();
  const minDate = academyDateKey(now + LEAD_MINUTES * 60_000);
  const maxDate = shiftDateKey(academyDateKey(now), MAX_DAYS_AHEAD);
  const preferredAt = date && time ? `${date}T${time}` : "";
  const preview = preferredAt ? localPreview(preferredAt) : null;

  const close = () => {
    if (!busy) onClose();
  };

  const submit = async () => {
    setError("");
    if (!date || !time) {
      setError("Choose the day and time you would like your trial.");
      return;
    }
    const at = dhakaInputToDate(preferredAt);
    if (!at) {
      setError("Choose the day and time you would like your trial.");
      return;
    }
    if (at.getTime() < Date.now() + 60 * 60_000) {
      setError("Choose a time at least one hour from now.");
      return;
    }
    setBusy(true);
    try {
      const reply = await api.post<{ message?: string }>("/api/trial-portal/sessions", { preferredAt, courseId: courseId || undefined, note: note.trim() });
      successFeedback();
      onClose();
      onSent(reply.message || "Request sent. We will confirm your trial instructor and time soon.");
    } catch (e) {
      setError(errorMessage(e, "Could not send your request."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title="Request a trial class"
      subtitle="Tell us when suits you. We will confirm your instructor and the exact time."
      footer={
        <Row gap={10}>
          <Button title="Cancel" variant="secondary" style={{ flex: 1 }} block disabled={busy} onPress={close} />
          <Button title="Send request" icon="send" variant="navy" style={{ flex: 1 }} block loading={busy} onPress={() => void submit()} />
        </Row>
      }
    >
      <View style={{ gap: 6 }}>
        <Row gap={10} align="flex-start">
          <DateField label="Preferred day" required value={date} onChange={setDate} min={minDate} max={maxDate} containerStyle={{ flex: 1 }} />
          <TimeField label="Time" required value={time} onChange={setTime} containerStyle={{ flex: 1 }} />
        </Row>
        <T variant="caption" color="muted">
          Bangladesh time (GMT+6){preview ? ` · that is ${preview} where you are` : ""}
        </T>
      </View>
      <Select label="Course" value={courseId} options={courses} onChange={setCourseId} placeholder="Not sure yet / any" clearValue="" icon="book-open" />
      <Input label="Anything we should know? (optional)" value={note} onChangeText={setNote} multiline maxLength={500} placeholder="e.g. a female instructor please, or the learner is a beginner" />
      {error ? <Banner tone="danger" message={error} /> : null}
    </Sheet>
  );
}

/** Rate a completed trial, or change the rating within the edit window */
export function ReviewSheet({ session, onClose, onSaved }: { session: TrialSessionRow | null; onClose: () => void; onSaved: (message: string) => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // A different trial opened: start from its own review
  const sessionId = session?._id;
  useEffect(() => {
    if (!session) return;
    setRating(session.review?.rating ?? 0);
    setComment(session.review?.comment ?? "");
    setError("");
    // Only when another trial is opened
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  const close = () => {
    if (!busy) onClose();
  };

  const submit = async () => {
    if (!session) return;
    if (!rating) {
      setError("Choose how many stars you would give.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const reply = await api.patch<{ message?: string }>(`/api/trial-portal/sessions/${session._id}`, { action: "review", rating, comment: comment.trim() });
      successFeedback();
      onClose();
      onSaved(reply.message || "Thank you for your review!");
    } catch (e) {
      setError(errorMessage(e, "Could not save your review."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      visible={Boolean(session)}
      onClose={close}
      title="How was your trial?"
      subtitle={`${session?.teacher ? `Your trial with ${session.teacher.fullName}.` : "Your trial class."} You can change your review for ${EDIT_WINDOW_MINUTES} minutes after sending it.`}
      footer={
        <Row gap={10}>
          <Button title="Later" variant="secondary" style={{ flex: 1 }} block disabled={busy} onPress={close} />
          <Button title="Submit review" icon="star" variant="gold" style={{ flex: 1 }} block loading={busy} onPress={() => void submit()} />
        </Row>
      }
    >
      <View style={{ alignItems: "center", gap: 6, paddingVertical: 4 }}>
        <StarRating value={rating} onChange={setRating} size={36} />
        <T variant="smallStrong" color="warning" style={{ minHeight: 18 }}>
          {RATING_WORDS[rating]}
        </T>
      </View>
      <Input label="Your review" value={comment} onChangeText={setComment} multiline maxLength={MAX_REVIEW} placeholder="What did you like? What could be better?" />
      {error ? <Banner tone="danger" message={error} /> : null}
    </Sheet>
  );
}
