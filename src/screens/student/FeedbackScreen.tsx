import React, { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";

import { ApiError, api, errorMessage } from "@/api/client";
import { successFeedback, tapFeedback, warningFeedback } from "@/lib/device";
import { formatMonthKey } from "@/lib/format";
import { useFetch } from "@/lib/hooks";
import {
  EMPTY_RATINGS,
  RATING_CRITERIA,
  TEXT_MAX_LENGTH,
  isScore,
  type FeedbackPortalData,
  type RatingKey,
  type Ratings,
  type TextField,
} from "@/lib/student-feedback";
import { FeedbackGuide } from "@/screens/student/feedback/FeedbackGuide";
import { HistoryCard } from "@/screens/student/feedback/HistoryCard";
import { ScoreButtons } from "@/screens/student/feedback/ScoreButtons";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import {
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  Divider,
  EmptyState,
  ErrorState,
  GradientCard,
  Icon,
  IconChip,
  Input,
  ProgressBar,
  Row,
  Screen,
  SectionHeader,
  Skeleton,
  SkeletonList,
  T,
  type IconName,
  type ScrollViewRef,
} from "@/ui";

/** GET /api/student-portal/feedback */
interface FeedbackReply {
  success?: boolean;
  message?: string;
  data?: FeedbackPortalData;
}

const QUESTIONS: { key: TextField; label: string; placeholder: string }[] = [
  { key: "likeMost", label: "What did you like most about the classes?", placeholder: "For example: clear explanations, friendly manner, good examples…" },
  { key: "couldImprove", label: "What could be improved?", placeholder: "For example: slower pace, more revision, more homework checks…" },
  { key: "issuesConcerns", label: "Any problem or concern to report? (only management sees this)", placeholder: "For example: late starts, missed classes, audio or internet problems…" },
];

const EMPTY_TEXTS: Record<TextField, string> = { likeMost: "", couldImprove: "", issuesConcerns: "" };

/** Every required answer: the seven ratings and the recommendation */
const REQUIRED_COUNT = RATING_CRITERIA.length + 1;

function Hero({ monthLabel, done, total }: { monthLabel?: string; done?: number; total?: number }) {
  return (
    <GradientCard gradient="navyDeep" padding={18}>
      <Row gap={14}>
        <View style={{ width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(37,99,235,0.3)", borderWidth: 1, borderColor: "rgba(96,165,250,0.2)" }}>
          <Icon name="message-square" size={22} color="#93c5fd" />
        </View>
        <View style={{ flex: 1 }}>
          <T variant="h2" color="onDark">
            Monthly Feedback
          </T>
          <T variant="small" color="onDarkMuted">
            Your monthly review helps us improve the quality of your classes.
          </T>
        </View>
      </Row>
      {monthLabel && total ? (
        <View style={{ marginTop: 14, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" }}>
          <T variant="label" color="onDarkMuted">
            {monthLabel}
          </T>
          <T variant="smallStrong" color="onDark">
            {done} of {total} {total === 1 ? "course" : "courses"} reviewed
          </T>
        </View>
      ) : null}
    </GradientCard>
  );
}

function StepTitle({ step, title, subtitle, required, right }: { step: number; title: string; subtitle?: string; required?: boolean; right?: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <Row gap={10} align="flex-start">
      <View style={{ width: 22, height: 22, marginTop: 1, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: c.primary }}>
        <T variant="caption" color="#ffffff" weight="800">
          {step}
        </T>
      </View>
      <View style={{ flex: 1 }}>
        <T variant="bodyStrong">
          {title}
          {required ? <T variant="bodyStrong" color="danger">{" *"}</T> : null}
        </T>
        {subtitle ? (
          <T variant="caption" color="muted">
            {subtitle}
          </T>
        ) : null}
      </View>
      {right}
    </Row>
  );
}

/** "Yes" / "No" answer to the recommendation question */
function RecommendButton({ label, icon, selected, tone, invalid, disabled, onPress }: { label: string; icon: IconName; selected: boolean; tone: "success" | "danger"; invalid: boolean; disabled: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const fg = selected ? (tone === "success" ? c.successText : c.dangerText) : c.textMuted;
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => ({
        flex: 1,
        height: 48,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: selected ? (tone === "success" ? c.success : c.danger) : invalid ? c.danger : c.borderStrong,
        backgroundColor: selected ? (tone === "success" ? c.successSoft : c.dangerSoft) : c.surface,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <Icon name={icon} size={16} color={fg} />
      <T variant="bodyStrong" color={fg}>
        {label}
      </T>
    </Pressable>
  );
}

export default function StudentFeedbackScreen() {
  const { c } = useTheme();
  const scrollRef = useRef<ScrollViewRef>(null);
  const { data: reply, loading, refreshing, error: loadError, refresh, reload, retry } = useFetch<FeedbackReply>("/api/student-portal/feedback");

  const [courseId, setCourseId] = useState("");
  const [ratings, setRatings] = useState<Ratings>(EMPTY_RATINGS);
  const [texts, setTexts] = useState<Record<TextField, string>>(EMPTY_TEXTS);
  const [recommend, setRecommend] = useState<boolean | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [formError, setFormError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const data = reply?.success ? (reply.data ?? null) : null;

  // Keep the chosen course while it is still open; otherwise move to the first course still to review
  useEffect(() => {
    if (!data) return;
    setCourseId((current) => {
      const open = data.courses.filter((course) => !data.submittedCourseIds.includes(course._id));
      if (open.some((course) => course._id === current)) return current;
      return open[0]?._id ?? data.courses[0]?._id ?? "";
    });
  }, [data]);

  if (loading && !data) {
    return (
      <Screen>
        <Hero />
        <Skeleton height={64} rounded={16} />
        <Card style={{ gap: 14 }}>
          <Skeleton width="60%" height={16} />
          <Skeleton height={52} rounded={12} />
          <Skeleton height={220} rounded={12} />
          <Skeleton height={48} rounded={12} />
        </Card>
        <SkeletonList count={2} />
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen onRefresh={refresh} refreshing={refreshing}>
        <Hero />
        <Card>
          <ErrorState title="We could not load the feedback page" message={loadError || reply?.message || "Please check your internet connection and try again."} onRetry={retry} />
        </Card>
      </Screen>
    );
  }

  const { courses, teacher, history, submittedCourseIds, period } = data;
  const monthLabel = formatMonthKey(period);
  const doneCount = courses.filter((course) => submittedCourseIds.includes(course._id)).length;
  const allDone = courses.length > 0 && doneCount === courses.length;
  const selectedDone = submittedCourseIds.includes(courseId);
  const canFill = !!teacher && !!courseId && !selectedDone;

  const missingRatings = RATING_CRITERIA.filter((criterion) => !isScore(ratings[criterion.key]));
  const answered = REQUIRED_COUNT - missingRatings.length - (recommend === null ? 1 : 0);

  const setRating = (key: RatingKey, value: number) => setRatings((prev) => ({ ...prev, [key]: value }));
  const showTop = () => scrollRef.current?.scrollTo({ y: 0, animated: true });

  const resetForm = () => {
    setRatings(EMPTY_RATINGS);
    setTexts(EMPTY_TEXTS);
    setRecommend(null);
    setShowErrors(false);
  };

  const submit = async () => {
    if (!canFill || submitting) return;
    setFormError("");
    setSuccess("");

    if (missingRatings.length > 0 || recommend === null) {
      // The rows still to answer turn red; the message sits next to the button the student just pressed
      setShowErrors(true);
      setFormError(`Please answer all required items (${answered} of ${REQUIRED_COUNT} done).`);
      warningFeedback();
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.post<{ success?: boolean; message?: string }>("/api/student-portal/feedback", { courseId, ...ratings, ...texts, recommend });
      if (result.success) {
        const courseTitle = courses.find((course) => course._id === courseId)?.title ?? "your course";
        setSuccess(`Thank you! Your ${monthLabel} evaluation for ${courseTitle} was submitted.`);
        successFeedback();
        resetForm();
        // Brings back the new history entry and marks this course as done for the month
        void reload();
      } else {
        setFormError(result.message || "Could not submit your feedback. Please try again.");
        warningFeedback();
      }
    } catch (e) {
      setFormError(e instanceof ApiError && e.isNetwork ? "Network error. Please check your connection and try again." : errorMessage(e, "Could not submit your feedback. Please try again."));
      warningFeedback();
      // Already submitted (e.g. on the website): refresh so the page shows it
      if (e instanceof ApiError && e.status === 409) void reload();
    } finally {
      setSubmitting(false);
      showTop();
    }
  };

  return (
    <Screen onRefresh={refresh} refreshing={refreshing} scrollRef={scrollRef}>
      <Hero monthLabel={monthLabel} done={doneCount} total={courses.length} />

      {/* A refresh that failed keeps the page on screen: say so instead of failing silently */}
      {loadError ? <Banner tone="warning" title="Could not refresh" message={loadError} /> : null}

      <FeedbackGuide monthLabel={monthLabel} />

      <Card style={{ gap: 16 }}>
        <Row gap={10}>
          <IconChip icon="clipboard" size={36} />
          <View style={{ flex: 1 }}>
            <T variant="title">Teacher evaluation · {monthLabel}</T>
            <T variant="caption" color="muted">
              Items marked <T variant="caption" color="danger">*</T> are required
            </T>
          </View>
        </Row>
        <Divider />

        {success ? <Banner tone="success" icon="check-circle" message={success} /> : null}
        {formError && !showErrors ? <Banner tone="danger" icon="alert-circle" message={formError} /> : null}

        {courses.length === 0 ? (
          <EmptyState compact icon="book-open" title="No active course yet" message="You can give feedback once you are enrolled in a course. If you think this is a mistake, please contact the academy office." />
        ) : allDone ? (
          <EmptyState compact tone="success" icon="award" title={`All done for ${monthLabel}!`} message="You have reviewed every course this month. Thank you! The next evaluation opens on the 1st of next month." />
        ) : (
          <>
            {/* Step 1: course and teacher */}
            <View style={{ gap: 10 }}>
              <StepTitle step={1} title="Choose a course" />
              <View accessibilityRole="radiogroup" accessibilityLabel="Course" style={{ gap: 8 }}>
                {courses.map((course) => {
                  const done = submittedCourseIds.includes(course._id);
                  const selected = course._id === courseId;
                  return (
                    <Pressable
                      key={course._id}
                      disabled={done}
                      onPress={() => {
                        tapFeedback();
                        setCourseId(course._id);
                        setSuccess("");
                        setFormError("");
                      }}
                      accessibilityRole="radio"
                      accessibilityLabel={`${course.title}, ${done ? "submitted" : "to review"}`}
                      accessibilityState={{ selected, disabled: done }}
                      style={({ pressed }) => ({
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 10,
                        padding: 12,
                        borderRadius: radius.md,
                        borderWidth: selected ? 2 : 1,
                        borderColor: selected ? c.primary : c.border,
                        backgroundColor: selected ? c.primarySoft : c.surface,
                        opacity: done ? 0.7 : pressed ? 0.85 : 1,
                      })}
                    >
                      <Icon name="book-open" size={16} color={c.primaryText} />
                      <T variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
                        {course.title}
                      </T>
                      <Badge label={done ? "Submitted" : "To review"} tone={done ? "success" : "warning"} />
                    </Pressable>
                  );
                })}
              </View>

              {teacher ? (
                <Row gap={10} style={{ padding: 10, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceAlt }}>
                  <Avatar uri={teacher.avatar || null} name={teacher.name} size={36} square />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <T variant="label" color="faint">
                      You are reviewing
                    </T>
                    <T variant="bodyStrong" numberOfLines={1}>
                      {teacher.name}
                    </T>
                  </View>
                </Row>
              ) : (
                <Banner tone="warning" icon="alert-circle" message="No teacher is assigned to you yet, so you cannot submit feedback. Please contact the academy office." />
              )}
            </View>

            <View style={{ gap: 18, opacity: canFill ? 1 : 0.6 }} pointerEvents={canFill ? "auto" : "none"}>
              {/* Step 2: ratings */}
              <View style={{ gap: 10 }}>
                <StepTitle
                  step={2}
                  title="Rate your teacher"
                  subtitle="1 = Poor · 5 = Excellent"
                  right={
                    <T variant="caption" color="muted" weight="700">
                      {answered}/{REQUIRED_COUNT} answered
                    </T>
                  }
                />
                <ProgressBar value={answered} max={REQUIRED_COUNT} height={6} />
                <View style={{ borderRadius: radius.md, borderWidth: 1, borderColor: c.border, overflow: "hidden" }}>
                  {RATING_CRITERIA.map((criterion, index) => {
                    const invalid = showErrors && !isScore(ratings[criterion.key]);
                    return (
                      <View key={criterion.key} style={{ padding: 12, gap: 10, borderTopWidth: index === 0 ? 0 : 1, borderTopColor: c.border, backgroundColor: invalid ? c.dangerSoft : "transparent" }}>
                        <View>
                          <T variant="bodyStrong">
                            {criterion.label}
                            <T variant="bodyStrong" color="danger">
                              {" *"}
                            </T>
                          </T>
                          <T variant="caption" color="faint">
                            {criterion.hint}
                          </T>
                          {invalid ? (
                            <T variant="caption" color="danger" weight="700">
                              Please choose a score
                            </T>
                          ) : null}
                        </View>
                        <ScoreButtons label={criterion.label} value={ratings[criterion.key]} onChange={(next) => setRating(criterion.key, next)} invalid={invalid} stars={criterion.key === "rating"} disabled={!canFill} />
                      </View>
                    );
                  })}
                </View>
              </View>

              {/* Step 3: recommendation */}
              <View style={{ gap: 10 }}>
                <StepTitle step={3} title="Would you recommend this teacher to other students?" required />
                <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: 12 }}>
                  {[
                    { value: true, label: "Yes", icon: "thumbs-up" as IconName, tone: "success" as const },
                    { value: false, label: "No", icon: "thumbs-down" as IconName, tone: "danger" as const },
                  ].map((option) => (
                    <RecommendButton
                      key={option.label}
                      label={option.label}
                      icon={option.icon}
                      tone={option.tone}
                      selected={recommend === option.value}
                      invalid={showErrors && recommend === null}
                      disabled={!canFill}
                      onPress={() => {
                        tapFeedback();
                        setRecommend(option.value);
                      }}
                    />
                  ))}
                </View>
                {showErrors && recommend === null ? (
                  <T variant="caption" color="danger" weight="700">
                    Please choose Yes or No
                  </T>
                ) : null}
              </View>

              {/* Step 4: written answers */}
              <View style={{ gap: 12 }}>
                <StepTitle step={4} title="Tell us more" subtitle="Optional, but very helpful" />
                {QUESTIONS.map((question) => (
                  <View key={question.key} style={{ gap: 2 }}>
                    <Input
                      label={question.label}
                      value={texts[question.key]}
                      onChangeText={(value) => setTexts((prev) => ({ ...prev, [question.key]: value }))}
                      placeholder={question.placeholder}
                      maxLength={TEXT_MAX_LENGTH}
                      multiline
                      disabled={!canFill}
                    />
                    <T variant="caption" color="faint" style={{ textAlign: "right" }}>
                      {texts[question.key].length}/{TEXT_MAX_LENGTH}
                    </T>
                  </View>
                ))}
              </View>

              {/* Submit */}
              <View style={{ gap: 8 }}>
                <Divider />
                {formError && showErrors ? <Banner tone="danger" icon="alert-circle" message={formError} /> : null}
                <Button title={submitting ? "Submitting…" : "Submit evaluation"} icon="send" block loading={submitting} disabled={!canFill} onPress={() => void submit()} />
                <T variant="caption" color="faint" center>
                  You can submit once per course each month and cannot edit it afterwards.
                </T>
              </View>
            </View>
          </>
        )}
      </Card>

      <View style={{ gap: 12 }}>
        <SectionHeader title="Your past evaluations" icon="clock" action={<Badge label={String(history.length)} tone="primary" />} />
        {history.length === 0 ? (
          <Card>
            <EmptyState icon="file-text" title="No evaluations yet" message="When you submit your first evaluation, it will appear here." compact />
          </Card>
        ) : (
          history.map((feedback) => (
            <HistoryCard key={feedback._id} feedback={feedback} expanded={expandedId === feedback._id} onToggle={() => setExpandedId((current) => (current === feedback._id ? null : feedback._id))} />
          ))
        )}
      </View>
    </Screen>
  );
}
