import React, { useState } from "react";
import { Pressable, View } from "react-native";

import { api, errorMessage } from "@/api/client";
import { openExternal } from "@/lib/device";
import { useNow } from "@/lib/hooks";
import { ASSESSED_LEVEL_LABELS, editMinutesLeft, relativeFromNow, type TrialSessionRow } from "@/lib/trial-config";
import { SessionStatusBadge, Stars, TeacherDetails, TeacherProfileSheet } from "@/screens/trial/parts";
import { formatWhen, isCancellable, isJoinable, localPreview } from "@/screens/trial/shared";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Badge, Banner, Button, Card, Icon, Row, T, confirmAsync } from "@/ui";

interface TrialCardProps {
  session: TrialSessionRow;
  onReview: (session: TrialSessionRow) => void;
  /** After a change on the server (cancelled): the message to show, and the lists reload */
  onChanged: (message: string) => void;
  /** The next trial on the home screen gets a blue outline */
  highlight?: boolean;
}

/** One trial of the signed-in trial student: when, with whom, how it went, and what they can do with it */
export function TrialCard({ session, onReview, onChanged, highlight = false }: TrialCardProps) {
  const { c } = useTheme();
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

  const meta = [
    "Bangladesh time",
    local ? `${local} your time` : "",
    session.status === "scheduled" && session.scheduledAt ? relativeFromNow(session.scheduledAt, now) : "",
    session.scheduledAt ? `${session.durationMinutes} min` : "",
  ].filter(Boolean);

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
    <Card padding={0} style={highlight ? { borderColor: c.primary, borderWidth: 2 } : undefined}>
      <Row justify="space-between" align="flex-start" gap={10} style={{ paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: c.border }}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Row gap={8} align="flex-start">
            <Icon name="calendar" size={16} color={c.primaryText} style={{ marginTop: 2 }} />
            <T variant="bodyStrong" style={{ flex: 1 }}>
              {session.status === "requested" ? "Requested for " : ""}
              {formatWhen(when)}
            </T>
          </Row>
          <T variant="caption" color="muted">
            {meta.join(" · ")}
          </T>
        </View>
        <SessionStatusBadge status={session.status} />
      </Row>

      <View style={{ padding: 16, gap: 14 }}>
        {session.course ? (
          <Row gap={8}>
            <Icon name="book-open" size={15} color={c.textFaint} />
            <T variant="body" color="muted" style={{ flex: 1 }}>
              {session.course.title}
            </T>
          </Row>
        ) : null}

        {session.teacher ? (
          <View style={{ padding: 12, borderRadius: radius.md, backgroundColor: c.surfaceAlt, gap: 10 }}>
            <T variant="label" color="faint">
              {session.status === "completed" ? "Your trial instructor" : "Your instructor"}
            </T>
            <TeacherDetails teacher={session.teacher} />
            <Pressable onPress={() => setShowTeacher(true)} hitSlop={6} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" }}>
              <T variant="smallStrong" color="primary">
                View full profile
              </T>
              <Icon name="chevron-right" size={15} color={c.primaryText} />
            </Pressable>
            <TeacherProfileSheet teacherId={showTeacher ? session.teacher._id : null} teacherName={session.teacher.fullName} onClose={() => setShowTeacher(false)} />
          </View>
        ) : session.status === "requested" ? (
          <Banner tone="warning" icon="clock" message="We are choosing the best instructor for you and will confirm the time soon." />
        ) : null}

        {session.requestNote ? (
          <T variant="small" color="muted" style={{ fontStyle: "italic" }}>
            “{session.requestNote}”
          </T>
        ) : null}

        {session.status === "completed" && (session.teacherFeedback || session.assessedLevel) ? (
          <View style={{ padding: 12, borderRadius: radius.md, backgroundColor: c.successSoft, gap: 6 }}>
            <Row justify="space-between" gap={8}>
              <Row gap={6}>
                <Icon name="clipboard" size={13} color={c.successText} />
                <T variant="label" color="success">
                  Instructor&apos;s notes
                </T>
              </Row>
              {session.assessedLevel ? <Badge label={`Level: ${ASSESSED_LEVEL_LABELS[session.assessedLevel]}`} tone="success" solid /> : null}
            </Row>
            {session.teacherFeedback ? <T variant="body">{session.teacherFeedback}</T> : null}
          </View>
        ) : null}

        {session.status === "cancelled" && session.cancelReason ? (
          <T variant="small" color="muted">
            Reason: {session.cancelReason}
          </T>
        ) : null}

        {session.review ? (
          <Row gap={10} align="flex-start" style={{ padding: 12, borderRadius: radius.md, backgroundColor: c.warningSoft }}>
            <Icon name="message-square" size={15} color={c.warningText} style={{ marginTop: 1 }} />
            <View style={{ flex: 1, gap: 4 }}>
              <Stars value={session.review.rating} />
              {session.review.comment ? <T variant="body">{session.review.comment}</T> : null}
            </View>
          </Row>
        ) : null}

        {error ? <Banner tone="danger" message={error} /> : null}

        {session.status === "scheduled" || canReview || canCancel ? (
          <Row gap={8} wrap>
            {session.status === "scheduled" && session.meetLink ? (
              <Button
                title={canJoin ? "Join trial now" : "Class link"}
                icon="video"
                iconRight="external-link"
                variant={canJoin ? "success" : "outline"}
                onPress={() => void openExternal(session.meetLink)}
              />
            ) : null}
            {session.status === "scheduled" && !session.meetLink ? (
              <Row gap={6} style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: radius.md, backgroundColor: c.surfaceAlt }}>
                <Icon name="clock" size={13} color={c.textMuted} />
                <T variant="caption" color="muted">
                  The class link will appear here before your trial
                </T>
              </Row>
            ) : null}
            {canReview ? <Button title={session.review ? "Edit your review" : "Rate this trial"} icon="star" variant="gold" onPress={() => onReview(session)} /> : null}
            {canCancel ? <Button title="Cancel" icon="x-circle" variant="secondary" loading={cancelling} onPress={() => void cancel()} /> : null}
          </Row>
        ) : null}
        {canReview && session.review ? (
          <Row gap={6}>
            <Icon name="clock" size={12} color={c.textFaint} />
            <T variant="caption" color="faint">
              You can change it for {reviewMinutesLeft} more min
            </T>
          </Row>
        ) : null}
      </View>
    </Card>
  );
}
