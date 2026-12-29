import React from "react";
import { View } from "react-native";

import { formatNumber } from "@/lib/format";
import { CEO_MEETING_GEMS, GEM_VALUES, MIN_ABSENT_WAIT_MINS, ON_TIME_MINS } from "@/lib/gem-rules";
import { useNav } from "@/navigation/nav";
import { useTheme } from "@/theme/ThemeContext";
import { Button, Card, Icon, InfoRow, ListGroup, ProgressBar, Row, Section, Sheet, StatTile, T, TileGrid } from "@/ui";

/** GET /api/teacher-portal/gems: the teacher's gems, monthly gain, streak and tier */
export interface GemsReply {
  success?: boolean;
  totalGems?: number;
  monthlyGems?: number;
  streak?: number;
  tier?: {
    name?: string;
    label?: string;
    emoji?: string;
    /** 0-100 towards the next tier (100 on the last tier) */
    progressToNext?: number;
    next?: { label?: string; emoji?: string; minGems?: number } | null;
  };
}

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

const EARN: { label: string; gems: number; sub?: string }[] = [
  { label: "Schedule a class", gems: GEM_VALUES.class_scheduled },
  { label: "Complete a class", gems: GEM_VALUES.class_completed },
  { label: "Student was present", gems: GEM_VALUES.student_present },
  { label: "Write what you taught", gems: GEM_VALUES.notes_bonus, sub: "As the topic, when you end the class" },
  { label: "7 class days in a row", gems: GEM_VALUES.streak_7, sub: "Your days off do not break it" },
  { label: "30 class days in a row", gems: GEM_VALUES.streak_30 },
];

const LOSE: { label: string; gems: number; sub?: string }[] = [
  { label: "Cancel a class", gems: GEM_VALUES.class_cancelled },
  { label: "Reset a class", gems: GEM_VALUES.class_reset },
  { label: "Student was absent", gems: GEM_VALUES.student_absent },
  { label: "Start too early", gems: GEM_VALUES.early_start_penalty, sub: `${ON_TIME_MINS} or more minutes before the time` },
];

const USES = [
  `Ask for a meeting with the CEO. It costs ${CEO_MEETING_GEMS} gems, taken from your total.`,
  "Your total sets your tier, from Starter up to Elite Master, which other teachers see on the leaderboard.",
  "Gems do not change your leaderboard rank. The rank comes from your classes and your students' feedback.",
];

/** The gems of a teacher: total, tier and the way to the next, this month's gain, the streak, and how gems are earned and used */
export function GemsSheet({ visible, onClose, gems }: { visible: boolean; onClose: () => void; gems: GemsReply | null }) {
  const nav = useNav();
  const { c } = useTheme();
  const total = gems?.totalGems ?? 0;
  const month = gems?.monthlyGems ?? 0;
  const next = gems?.tier?.next;
  const pct = Math.max(0, Math.min(100, gems?.tier?.progressToNext ?? 0));

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Your gems"
      full
      footer={
        <Button
          title="See the leaderboard"
          variant="soft"
          size="lg"
          block
          onPress={() => {
            onClose();
            nav.go("TeacherLeaderboard");
          }}
        />
      }
    >
      <Card padding={18} style={{ gap: 14 }}>
        <Row gap={14}>
          <Icon name="diamond" size={40} color={c.gold} weight="fill" />
          <View style={{ flex: 1 }}>
            <T variant="h1">{formatNumber(total)}</T>
            {gems?.tier?.label ? <T color="muted">{gems.tier.label}</T> : null}
          </View>
        </Row>
        {next ? (
          <View style={{ gap: 7 }}>
            <ProgressBar value={pct} tone="gold" />
            <T variant="small" color="muted">
              {formatNumber(Math.max(0, (next.minGems ?? 0) - total))} more to reach {next.label}
            </T>
          </View>
        ) : null}
      </Card>
      <TileGrid columns={2}>
        <StatTile label="This month" value={`${month > 0 ? "+" : ""}${formatNumber(month)}`} />
        <StatTile label="Class days in a row" value={formatNumber(gems?.streak ?? 0)} />
      </TileGrid>

      <Section title="How you earn them">
        <ListGroup inset={16}>
          {EARN.map((rule) => (
            <InfoRow key={rule.label} label={rule.label} sub={rule.sub} value={signed(rule.gems)} color="success" />
          ))}
        </ListGroup>
      </Section>
      <Section title="How you lose them">
        <ListGroup inset={16}>
          {LOSE.map((rule) => (
            <InfoRow key={rule.label} label={rule.label} sub={rule.sub} value={signed(rule.gems)} color="danger" />
          ))}
        </ListGroup>
        <T variant="small" color="muted" style={{ marginHorizontal: 2 }}>
          A class that ran for less than half its planned time earns nothing. When the student does not come, wait at least {MIN_ABSENT_WAIT_MINS} minutes.
        </T>
      </Section>
      <Section title="What they are for">
        <ListGroup inset={16}>
          {USES.map((text) => (
            <View key={text} style={{ padding: 16 }}>
              <T>{text}</T>
            </View>
          ))}
        </ListGroup>
      </Section>
    </Sheet>
  );
}
