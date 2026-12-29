import React from "react";
import { View } from "react-native";

import { MIN_ANONYMOUS_REVIEWS, SCALE_LABELS } from "@/lib/student-feedback";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, Icon, ListGroup, ListItem, Row, Section, Sheet, T } from "@/ui";

const STEPS = [
  { title: "Choose your course", text: "Your teacher is filled in for you." },
  { title: "Rate seven areas", text: "Tap a score from 1 to 5 for each. Every rating is needed." },
  { title: "Add comments if you like", text: "What you liked, what could be better, or a problem. Be specific and polite." },
  { title: "Submit once a month", text: "One evaluation per course. It cannot be changed afterwards, so check it first." },
];

const TIPS = [
  "Think only about this month's classes, not earlier months.",
  "Be honest: a fair low score helps us fix problems, and a high score rewards good teaching.",
  "Have an urgent problem, such as missed classes? Tell the academy office right away. Don't wait for this form.",
];

/** How the monthly evaluation works: the steps, what each score means and who reads it */
export function FeedbackGuide({ visible, onClose, monthLabel }: { visible: boolean; onClose: () => void; monthLabel: string }) {
  const { c } = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose} full title="How feedback works" subtitle={`About two minutes. Open for ${monthLabel}.`}>
      <ListGroup inset={16}>
        {STEPS.map((step) => (
          <ListItem key={step.title} title={step.title} subtitle={step.text} subtitleLines={3} />
        ))}
      </ListGroup>
      <Section title="What the scores mean">
        <ListGroup>
          {Object.entries(SCALE_LABELS).map(([score, label]) => (
            <ListItem key={score} left={<T variant="title" color="primary" style={{ width: 22 }}>{score}</T>} title={label} />
          ))}
        </ListGroup>
      </Section>
      <Section title="Tips">
        <View style={{ gap: 9, paddingHorizontal: 2 }}>
          {TIPS.map((tip) => (
            <Row key={tip} gap={10} align="flex-start">
              <Icon name="check" size={18} color={c.primary} style={{ marginTop: 2 }} />
              <T color="muted" style={{ flex: 1 }}>
                {tip}
              </T>
            </Row>
          ))}
        </View>
      </Section>
      <Banner
        tone="success"
        icon="lock"
        message={`Your feedback is private. Management reads it to improve your classes. Your teacher sees only average scores and comments, never your name, and only once at least ${MIN_ANONYMOUS_REVIEWS} students have rated them. Problems you report go to management only.`}
      />
    </Sheet>
  );
}
