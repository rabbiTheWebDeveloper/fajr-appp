import React, { useState } from "react";
import { View } from "react-native";

import { api, errorMessage } from "@/api/client";
import { openExternal } from "@/lib/device";
import { formatClock, formatDate } from "@/lib/format";
import { useNow } from "@/lib/hooks";
import { ASSESSED_LEVEL_LABELS, editMinutesLeft, relativeFromNow, type TrialSessionRow } from "@/lib/trial-config";
import { Quote, SessionStatusBadge, Stars, TeacherProfileSheet } from "@/screens/trial/parts";
import { isCancellable, isJoinable, localPreview } from "@/screens/trial/shared";
import { Avatar, Badge, Banner, Button, Card, confirmAsync, Row, T } from "@/ui";

interface TrialCardProps {
  session: TrialSessionRow;
  onReview: (session: TrialSessionRow) => void;
  /** After a change on the server (cancelled): the message to show, and the lists reload */
  onChanged: (message: string) => void;
  /** The next trial, resting on the horizon of the home page */
  lead?: boolean;
}

/** One trial of the signed-in trial student: when, with whom, how it went, and what they can do with it */
export function TrialCard({ session, onReview, onChanged, lead = false }: TrialCardProps) {
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const [showTeacher, setShowTeacher] = useState(false);
  // Re-read the clock twice a minute so "Join now", "Cancel" and "in 2 h" change on their own
  const now = useNow(30_000).getTime();

  const when = session.scheduledAt ?? session.preferredAt;
  const local = localPreview(when);
  const canJoin = isJoinable(session, now);
  const canCancel = isCancellable(session, now);
  // A sent review can be changed for a short while, then it is final
  const reviewMinutesLeft = session.review ? editMinutesLeft(session.review.submittedAt, now) : 0;
  const canReview = session.status === "completed" && (!session.review || reviewMinutesLeft > 0);

  const scheduled = session.status === "scheduled" && session.scheduledAt;
  // Only what is not said by the date and time above
  const meta = [scheduled ? relativeFromNow(session.scheduledAt as string, now) : "", "Bangladesh time", local ? `${local} where you are` : ""].filter(Boolean).join(", ");

  const cancel = async () => {
    const yes = await confirmAsync({ title: "Cancel this trial class?", message: "You can request another trial afterwards.", confirmText: "Cancel trial", cancelText: "Keep it", destructive: true });
    if (!yes) return;
    setCancelling(true);
    setError("");
    try {
      const reply = await api.patch<{ message?: string }>(`/api/trial-portal/sessions/${session._id}`, { action: "cancel" });
      onChanged(reply.message || "Trial cancelled");
    } catch (e) {
      setError(errorMessage(e, "Could not cancel the trial."));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <Card padding={18} style={{ gap: 14, borderRadius: lead ? 24 : undefined }}>
      <View style={{ gap: 2 }}>
        <Row justify="space-between" gap={10}>
          <T variant="smallStrong" color="primary" style={{ flex: 1 }}>
            {when ? formatDate(when, "weekday") : "Day not set"}
          </T>
          <T variant="smallStrong" color="muted">
            {when ? formatClock(when) : ""}
            {session.scheduledAt ? `, ${session.durationMinutes} min` : ""}
          </T>
        </Row>
        {when ? (
          <T variant="small" color="faint">
            {meta}
          </T>
        ) : null}
      </View>

      <Row gap={13}>
        <Avatar uri={session.teacher?.avatar || null} name={session.teacher?.fullName || "?"} size={50} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="h2" numberOfLines={3}>
            {session.course ? `${session.course.title} trial` : "Free trial class"}
          </T>
          <T color="muted" numberOfLines={2}>
            {session.teacher ? session.teacher.fullName : session.status === "requested" ? "We are choosing your teacher" : "Teacher not set"}
          </T>
        </View>
        {session.status === "scheduled" ? null : <SessionStatusBadge status={session.status} />}
      </Row>

      {session.requestNote ? (
        <T variant="small" color="muted">
          Your note: {session.requestNote}
        </T>
      ) : null}

      {session.status === "completed" && (session.teacherFeedback || session.assessedLevel) ? (
        <Quote title="From your teacher" right={session.assessedLevel ? <Badge label={ASSESSED_LEVEL_LABELS[session.assessedLevel]} tone="success" /> : undefined}>
          {session.teacherFeedback ? <T>{session.teacherFeedback}</T> : null}
        </Quote>
      ) : null}
      {session.status === "cancelled" && session.cancelReason ? (
        <T variant="small" color="muted">
          Reason: {session.cancelReason}
        </T>
      ) : null}
      {session.review ? (
        <Quote title="Your review" right={<Stars value={session.review.rating} />}>
          {session.review.comment ? <T>{session.review.comment}</T> : null}
        </Quote>
      ) : null}

      {error ? <Banner tone="danger" message={error} /> : null}

      {canJoin ? <Button title="Join trial now" icon="video" iconWeight="fill" size="lg" block onPress={() => void openExternal(session.meetLink)} /> : null}
      {canReview ? <Button title={session.review ? "Edit your review" : "Rate this trial"} icon="star" iconWeight="fill" variant="soft" block onPress={() => onReview(session)} /> : null}
      {session.teacher || canCancel ? (
        <Row gap={10}>
          {session.teacher ? <Button title="View teacher" variant={canJoin || canReview ? "secondary" : "soft"} block style={{ flex: 1 }} onPress={() => setShowTeacher(true)} /> : null}
          {canCancel ? <Button title={session.status === "requested" ? "Cancel request" : "Cancel trial"} variant="secondary" block style={{ flex: 1 }} loading={cancelling} onPress={() => void cancel()} /> : null}
        </Row>
      ) : null}

      {session.status === "scheduled" && !canJoin ? (
        <T variant="small" color="faint">
          {session.meetLink ? "The button to join appears here 15 minutes before your trial." : "The class link appears here before your trial starts."}
        </T>
      ) : null}
      {canReview && session.review ? (
        <T variant="small" color="faint">
          You can change your review for {reviewMinutesLeft} more minute{reviewMinutesLeft === 1 ? "" : "s"}.
        </T>
      ) : null}
      <TeacherProfileSheet teacherId={showTeacher && session.teacher ? session.teacher._id : null} onClose={() => setShowTeacher(false)} />
    </Card>
  );
}
