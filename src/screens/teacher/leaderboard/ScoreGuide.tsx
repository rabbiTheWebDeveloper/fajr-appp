import React, { useState } from "react";
import { Text, View } from "react-native";

import { banglaDigits as bn } from "@/lib/format";
import { MIN_ABSENT_WAIT_MINS, ON_TIME_MINS } from "@/lib/gem-rules";
import { MIN_ANONYMOUS_REVIEWS } from "@/lib/student-feedback";
import { FEEDBACK_MONTHS, FINAL_FROM_DAY, IMPROVEMENT_STEP, RANKED_CLASSES_PER_WEEK, SCORE_WEIGHTS, STEADY_PCT } from "@/lib/teacher-leaderboard";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Card, Icon, PressScale, Reveal, Row, T } from "@/ui";

/* The Bangla wording below is the website's own, kept as is. */

const PARTS = [
  {
    points: SCORE_WEIGHTS.classes,
    title: "রুটিনের ক্লাস সম্পন্ন করা",
    text: "রুটিন অনুযায়ী এখন পর্যন্ত যত ক্লাস হওয়ার কথা, তার কত শতাংশ সম্পন্ন করেছেন। না নেওয়া ক্লাসও হিসাবে আসে। স্যালারি পেজের ক্লাসের শতাংশও এই নিয়মে হয়।",
  },
  {
    points: SCORE_WEIGHTS.onTime,
    title: "সময়মতো ক্লাস",
    text: `নির্ধারিত সময়ের ${bn(ON_TIME_MINS)} মিনিটের মধ্যে শুরু এবং নির্ধারিত সময়ের অন্তত অর্ধেক ক্লাস নেওয়া। শিক্ষার্থী না এলে অন্তত ${bn(MIN_ABSENT_WAIT_MINS)} মিনিট অপেক্ষা করলেই হবে।`,
  },
  {
    points: SCORE_WEIGHTS.feedback,
    title: "শিক্ষার্থীদের ফিডব্যাক",
    text: `গত ${bn(FEEDBACK_MONTHS)} মাসে শিক্ষার্থীদের দেওয়া ফিডব্যাকের গড়। অন্তত ${bn(MIN_ANONYMOUS_REVIEWS)}টি ফিডব্যাক না থাকলে এই অংশ ধরা হয় না।`,
  },
  {
    points: SCORE_WEIGHTS.improvement,
    title: "নিজের উন্নতি",
    text: `আগের সপ্তাহ বা মাসের তুলনায় ক্লাসের শতাংশ ${bn(IMPROVEMENT_STEP)} বাড়লে, অথবা ${bn(STEADY_PCT)}% বা তার বেশি থাকলে পুরো পয়েন্ট। আগের মতোই থাকলে অর্ধেক। “Today” ট্যাবে এই অংশ নেই।`,
  },
];

const RULES = [
  `র‍্যাংক পেতে সপ্তাহে অন্তত ${bn(RANKED_CLASSES_PER_WEEK)}টি ক্লাস সম্পন্ন করতে হবে। “Today” ট্যাবে ১টি ক্লাসই যথেষ্ট।`,
  "কোনো অংশের তথ্য না থাকলে সেটি বাদ দিয়ে বাকি অংশগুলো ১০০-তে হিসাব হয়, তাই পয়েন্ট কমে না।",
  "স্কোর সমান হলে যিনি বেশি ক্লাস সম্পন্ন করেছেন তিনি আগে থাকেন।",
  `গত মাসের ফলাফল পরের মাসের ${bn(FINAL_FROM_DAY)} তারিখে চূড়ান্ত হয়, এরপর আর বদলায় না।`,
  "শিক্ষার্থীর সংখ্যা ও Gems র‍্যাংকে কোনো প্রভাব ফেলে না।",
];

/** "How are the score and rank worked out?": opens to the four parts of the score and the rules */
export function ScoreGuide() {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <Card padding={0}>
      <PressScale
        scaleTo={0.985}
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54, paddingHorizontal: 16, paddingVertical: 12 }}
      >
        <Icon name="help-circle" size={19} color={c.primary} />
        <T variant="bodyStrong" weight="700" style={{ flex: 1, lineHeight: 22 }}>
          স্কোর ও র‍্যাংক কীভাবে হিসাব হয়?
        </T>
        <Icon name={open ? "chevron-up" : "chevron-down"} size={19} color={c.textMuted} />
      </PressScale>

      {open ? (
        <Reveal style={{ gap: 14, padding: 16, borderTopWidth: 1, borderTopColor: c.border }}>
          {PARTS.map((part) => (
            <Row key={part.title} gap={12} align="flex-start">
              <View style={{ width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: c.primarySoft }}>
                <Text style={{ color: c.primaryText, fontSize: 16, lineHeight: 24, fontWeight: "900" }}>{bn(part.points)}</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <T variant="bodyStrong" weight="700" style={{ lineHeight: 22 }}>
                  {part.title}
                </T>
                <T variant="small" color="muted" style={{ lineHeight: 20 }}>
                  {part.text}
                </T>
              </View>
            </Row>
          ))}
          <View style={{ gap: 8, paddingTop: 14, borderTopWidth: 1, borderTopColor: c.border }}>
            {RULES.map((rule) => (
              <Row key={rule} gap={10} align="flex-start">
                <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 8, backgroundColor: c.textFaint }} />
                <T variant="small" color="muted" style={{ flex: 1, lineHeight: 20 }}>
                  {rule}
                </T>
              </Row>
            ))}
          </View>
        </Reveal>
      ) : null}
    </Card>
  );
}
