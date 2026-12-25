import React, { useState } from "react";
import { Pressable, View } from "react-native";

import { tapFeedback } from "@/lib/device";
import { MIN_ANONYMOUS_REVIEWS, SCALE_LABELS } from "@/lib/student-feedback";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Card, Icon, IconChip, Row, T } from "@/ui";

const STEPS = [
  { title: "Choose your course", text: "Pick the course you want to review. Your instructor is filled in for you." },
  { title: "Rate 7 areas", text: "Tap a score from 1 to 5 for each area. Every rating is required." },
  { title: "Add comments (optional)", text: "Say what you liked, what could be better, or any problem. Be specific and polite." },
  { title: "Submit once a month", text: "One evaluation per course each month. It cannot be changed after you submit, so check it first." },
];

const TIPS = [
  "Think only about this month's classes, not earlier months.",
  "Be honest: a fair low score helps us fix problems, and a high score rewards good teaching.",
  "Have an urgent problem, such as missed classes? Tell the academy office right away. Don't wait for this form.",
];

/** How the monthly evaluation works: steps, what each score means and who reads it. Open at first; tap to fold. */
export function FeedbackGuide({ monthLabel }: { monthLabel: string }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(true);

  return (
    <Card padding={0}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          tapFeedback();
          setOpen((v) => !v);
        }}
        style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14 }}
      >
        <IconChip icon="info" size={36} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="bodyStrong">How monthly feedback works</T>
          <T variant="caption" color="muted">
            Takes about 2 minutes · open for {monthLabel}
          </T>
        </View>
        <Icon name={open ? "chevron-up" : "chevron-down"} size={18} color={c.textFaint} />
      </Pressable>

      {open ? (
        <View style={{ gap: 14, paddingHorizontal: 14, paddingBottom: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.border }}>
          <View style={{ gap: 8 }}>
            {STEPS.map((step, i) => (
              <Row key={step.title} gap={10} align="flex-start" style={{ padding: 10, borderRadius: radius.md, backgroundColor: c.surfaceAlt }}>
                <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: c.primary }}>
                  <T variant="caption" color="#ffffff" weight="800">
                    {i + 1}
                  </T>
                </View>
                <View style={{ flex: 1 }}>
                  <T variant="smallStrong">{step.title}</T>
                  <T variant="caption" color="muted">
                    {step.text}
                  </T>
                </View>
              </Row>
            ))}
          </View>

          <View style={{ gap: 6 }}>
            <T variant="label" color="muted">
              What the scores mean
            </T>
            <Row gap={6} wrap>
              {Object.entries(SCALE_LABELS).map(([score, label]) => (
                <Row key={score} gap={5} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.sm, borderWidth: 1, borderColor: c.border }}>
                  <T variant="caption" color="primary" weight="800">
                    {score}
                  </T>
                  <T variant="caption" color="muted">
                    {label}
                  </T>
                </Row>
              ))}
            </Row>
          </View>

          <View style={{ gap: 6 }}>
            <T variant="label" color="muted">
              Tips for useful feedback
            </T>
            {TIPS.map((tip) => (
              <Row key={tip} gap={6} align="flex-start">
                <T variant="caption" color="primary">
                  •
                </T>
                <T variant="caption" color="muted" style={{ flex: 1 }}>
                  {tip}
                </T>
              </Row>
            ))}
          </View>

          <Row gap={8} align="flex-start" style={{ padding: 10, borderRadius: radius.md, backgroundColor: c.successSoft }}>
            <Icon name="lock" size={13} color={c.successText} style={{ marginTop: 2 }} />
            <T variant="caption" color="success" style={{ flex: 1, lineHeight: 16 }}>
              Your feedback is private. Fajr Academy management reads it to improve your classes. Your instructor sees only an anonymous summary
              (average scores and comments, never your name), and only once at least {MIN_ANONYMOUS_REVIEWS} students have rated them. Problems you
              report go to management only.
            </T>
          </Row>
        </View>
      ) : null}
    </Card>
  );
}
