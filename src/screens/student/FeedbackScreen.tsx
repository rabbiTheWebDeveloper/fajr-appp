import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";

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
import { Avatar, Banner, Button, EmptyState, ErrorState, Icon, type IconName, Input, ListGroup, ListItem, PressScale, ProgressBar, Row, Screen, type ScrollViewRef, Section, Skeleton, SkeletonList, T, TextLink } from "@/ui";

/** GET /api/student-portal/feedback */
interface FeedbackReply {
  success?: boolean;
  message?: string;
  data?: FeedbackPortalData;
}

const QUESTIONS: { key: TextField; label: string; placeholder: string }[] = [
  { key: "likeMost", label: "What did you like most?", placeholder: "For example: clear explanations, friendly manner, good examples…" },
  { key: "couldImprove", label: "What could be improved?", placeholder: "For example: slower pace, more revision, more homework checks…" },
  { key: "issuesConcerns", label: "Any problem? Only management sees this", placeholder: "For example: late starts, missed classes, audio or internet problems…" },
];

const EMPTY_TEXTS: Record<TextField, string> = { likeMost: "", couldImprove: "", issuesConcerns: "" };

/** Every required answer: the seven ratings and the recommendation */
const REQUIRED_COUNT = RATING_CRITERIA.length + 1;

/** "Yes" / "No" answer to the recommendation question */
function RecommendButton({ label, icon, selected, tone, invalid, disabled, onPress }: { label: string; icon: IconName; selected: boolean; tone: "success" | "danger"; invalid: boolean; disabled: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const fg = selected ? (tone === "success" ? c.successText : c.dangerText) : c.textMuted;
  return (
    <PressScale
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      style={{
        flex: 1,
        height: 54,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 9,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: selected ? (tone === "success" ? c.success : c.danger) : invalid ? c.danger : c.border,
        backgroundColor: selected ? (tone === "success" ? c.successSoft : c.dangerSoft) : c.surface,
      }}
    >
      <Icon name={icon} size={21} color={fg} weight={selected ? "fill" : "regular"} />
      <T variant="bodyStrong" color={fg}>
        {label}
      </T>
    </PressScale>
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
  const [guideOpen, setGuideOpen] = useState(false);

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
        <Skeleton height={72} rounded={18} />
        <Skeleton height={8} rounded={4} />
        <Skeleton height={360} rounded={18} />
        <SkeletonList count={2} />
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen onRefresh={refresh} refreshing={refreshing}>
        <ErrorState title="We could not load the feedback page" message={loadError || reply?.message || "Please check your internet connection and try again."} onRetry={retry} />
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

  const filling = courses.length > 0 && !allDone;

  return (
    <Screen
      onRefresh={refresh}
      refreshing={refreshing}
      scrollRef={scrollRef}
      footer={
        filling ? (
          <>
            {formError && showErrors ? <Banner tone="danger" message={formError} /> : null}
            <Button title={submitting ? "Sending…" : "Submit evaluation"} size="lg" block loading={submitting} disabled={!canFill} onPress={() => void submit()} />
          </>
        ) : undefined
      }
    >
      <Row justify="space-between" gap={12}>
        <T variant="title" style={{ flex: 1 }}>
          {monthLabel}
        </T>
        <TextLink title="How it works" onPress={() => setGuideOpen(true)} />
      </Row>

      {/* A refresh that failed keeps the page on screen: say so instead of failing silently */}
      {loadError ? <Banner tone="warning" title="Could not refresh" message={loadError} /> : null}
      {success ? <Banner tone="success" message={success} /> : null}
      {formError && !showErrors ? <Banner tone="danger" message={formError} /> : null}

      {courses.length === 0 ? (
        <EmptyState compact icon="book-open" title="No active course yet" message="You can give feedback once you are enrolled in a course. If you think this is a mistake, please contact the academy office." />
      ) : allDone ? (
        <EmptyState compact icon="check-circle" title={`All done for ${monthLabel}`} message="You have reviewed every course this month. Thank you! The next evaluation opens on the 1st." />
      ) : (
        <>
          {/* Which course: only asked when there is more than one */}
          {courses.length > 1 ? (
            <Section title={`Choose a course, ${doneCount} of ${courses.length} reviewed`}>
              <View accessibilityRole="radiogroup" accessibilityLabel="Course">
                <ListGroup>
                  {courses.map((course) => {
                    const done = submittedCourseIds.includes(course._id);
                    const selected = course._id === courseId;
                    return (
                      <ListItem
                        key={course._id}
                        left={<Icon name={done ? "check-circle" : selected ? "radio-on" : "circle"} weight={done || selected ? "fill" : "regular"} size={24} color={done ? c.success : selected ? c.primary : c.textFaint} />}
                        title={course.title}
                        subtitle={done ? "Submitted" : undefined}
                        accessibilityLabel={`${course.title}, ${done ? "submitted" : selected ? "chosen" : "to review"}`}
                        chevron={false}
                        onPress={
                          done
                            ? undefined
                            : () => {
                                tapFeedback();
                                setCourseId(course._id);
                                setSuccess("");
                                setFormError("");
                              }
                        }
                      />
                    );
                  })}
                </ListGroup>
              </View>
            </Section>
          ) : null}

          {teacher ? (
            <ListGroup>
              <ListItem left={<Avatar uri={teacher.avatar || null} name={teacher.name} size={46} />} title={teacher.name} subtitle={courses.find((course) => course._id === courseId)?.title} />
            </ListGroup>
          ) : (
            <Banner tone="warning" message="No teacher is assigned to you yet, so you cannot submit feedback. Please contact the academy office." />
          )}

          <View style={{ gap: 20, opacity: canFill ? 1 : 0.6 }} pointerEvents={canFill ? "auto" : "none"}>
            <View style={{ gap: 9 }}>
              <Row justify="space-between">
                <T variant="smallStrong" color="muted">
                  {answered} of {REQUIRED_COUNT} answered
                </T>
                <T variant="small" color="faint">
                  1 is poor, 5 is excellent
                </T>
              </Row>
              <ProgressBar value={answered} max={REQUIRED_COUNT} />
            </View>

            <ListGroup inset={16}>
              {RATING_CRITERIA.map((criterion) => {
                const invalid = showErrors && !isScore(ratings[criterion.key]);
                return (
                  <View key={criterion.key} style={{ paddingVertical: 14, paddingHorizontal: 16, gap: 10 }}>
                    <View>
                      <T variant="bodyStrong">{criterion.label}</T>
                      <T variant="small" color={invalid ? "danger" : "muted"}>
                        {invalid ? "Please choose a score" : criterion.hint}
                      </T>
                    </View>
                    <ScoreButtons label={criterion.label} value={ratings[criterion.key]} onChange={(next) => setRating(criterion.key, next)} invalid={invalid} stars={criterion.key === "rating"} disabled={!canFill} />
                  </View>
                );
              })}
            </ListGroup>

            <Section title="Would you recommend this teacher?">
              <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: 10 }}>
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
                <T variant="small" color="danger">
                  Please choose Yes or No
                </T>
              ) : null}
            </Section>

            <Section title="Tell us more, if you like" gap={14}>
              {QUESTIONS.map((question) => (
                <Input
                  key={question.key}
                  label={question.label}
                  value={texts[question.key]}
                  onChangeText={(value) => setTexts((prev) => ({ ...prev, [question.key]: value }))}
                  placeholder={question.placeholder}
                  maxLength={TEXT_MAX_LENGTH}
                  hint={texts[question.key].length > TEXT_MAX_LENGTH * 0.8 ? `${texts[question.key].length} of ${TEXT_MAX_LENGTH} letters` : undefined}
                  multiline
                  disabled={!canFill}
                />
              ))}
            </Section>

            <Banner tone="primary" message="Your teacher sees only an anonymous summary. You can send one evaluation per course each month, and it cannot be changed afterwards." />
          </View>
        </>
      )}

      {history.length > 0 ? (
        <Section title="Your past evaluations">
          <ListGroup inset={16}>
            {history.map((feedback) => (
              <HistoryCard key={feedback._id} feedback={feedback} expanded={expandedId === feedback._id} onToggle={() => setExpandedId((current) => (current === feedback._id ? null : feedback._id))} />
            ))}
          </ListGroup>
        </Section>
      ) : null}

      <FeedbackGuide visible={guideOpen} onClose={() => setGuideOpen(false)} monthLabel={monthLabel} />
    </Screen>
  );
}
