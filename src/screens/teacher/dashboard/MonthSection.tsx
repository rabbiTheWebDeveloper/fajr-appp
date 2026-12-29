import React, { useState } from "react";
import { View } from "react-native";

import { tapFeedback } from "@/lib/device";
import { formatNumber } from "@/lib/format";
import { formatTaka, salaryEarnedExplanation, type SalaryEarned } from "@/lib/teacher-salary-calculator";
import type { TodaySession } from "@/lib/teacher-today";
import { useNav } from "@/navigation/nav";
import type { RouteName } from "@/navigation/routes";
import { GemsSheet, type GemsReply } from "@/screens/teacher/dashboard/GemsSheet";
import { Card, ErrorState, ListGroup, ListItem, Row, Section, Segmented, Sheet, SkeletonTiles, StatTile, SwitchView, T, TileGrid } from "@/ui";

/** The numbers GET /api/teacher-portal/dashboard?month=current|previous returns in `stats` */
export interface DashboardStats {
  /** Assigned right now, whichever month is asked for */
  totalStudents?: number;
  /** With the teacher in the month, the ones who have left since included. This and the class counts are null when the server could not work them out. */
  studentsInMonth?: number | null;
  /** The month's routine classes: all, done and still left */
  classesTotal?: number | null;
  classesDone?: number | null;
  classesRemaining?: number | null;
  /** Of the classes done, the ones outside the routine (extra or substitute classes) */
  classesExtra?: number | null;
  statusScheduled?: number;
  statusInProgress?: number;
  /** What the classes done in the month have earned so far; null when the server could not work it out */
  salaryEarned?: SalaryEarned | null;
  /** Always today (Bangladesh time), whichever month is asked for */
  today?: TodayStats;
}

export interface TodayStats {
  total: number;
  done: number;
  sessions: TodaySession[];
}

export type MonthFilter = "current" | "previous";

const MONTHS: { value: MonthFilter; label: string }[] = [
  { value: "current", label: "This month" },
  { value: "previous", label: "Last month" },
];

const UNKNOWN = "—";

interface Figure {
  label: string;
  value: string | number;
  route: RouteName;
  /** How the number is worked out */
  info: string;
}

function figuresOf(stats: DashboardStats, isPrevious: boolean): Figure[] {
  const extra = stats.classesExtra ?? 0;
  // This month: the students assigned now (the My students page). Last month: the students of that month.
  const students = isPrevious ? stats.studentsInMonth : stats.totalStudents;
  const left = isPrevious ? 0 : Math.max(0, (stats.studentsInMonth ?? 0) - (stats.totalStudents ?? 0));
  return [
    {
      label: "Classes done",
      value: stats.classesDone ?? UNKNOWN,
      route: "TeacherClasses",
      info: `Every class you held and completed in the month.${extra > 0 ? ` ${extra} of them ${extra === 1 ? "is" : "are"} outside the monthly routine (extra or substitute classes).` : ""}`,
    },
    {
      label: isPrevious ? "Not done" : "Left",
      value: stats.classesRemaining ?? UNKNOWN,
      route: "TeacherClasses",
      info: "Routine classes of the month not done yet, counted student by student: an extra class with one student does not reduce what is left with another.",
    },
    {
      label: "In the routine",
      value: stats.classesTotal ?? UNKNOWN,
      route: "TeacherSchedule",
      info: "Classes your students' weekly routines give in the month, counted only on the days each student was with you. Your salary uses the same number.",
    },
    {
      label: "Students",
      value: students ?? UNKNOWN,
      route: "TeacherStudents",
      info: isPrevious
        ? "Every student who was with you last month, even if they have left since."
        : `Students assigned to you right now, the same as your My students page.${
            left > 0 ? ` ${left} more ${left === 1 ? "was" : "were"} with you earlier this month: their classes still count in the class and salary numbers.` : ""
          }`,
    },
    { label: "Scheduled", value: stats.statusScheduled ?? UNKNOWN, route: "TeacherClasses", info: "Classes created in the month that have not been started." },
    { label: "In progress", value: stats.statusInProgress ?? UNKNOWN, route: "TeacherClasses", info: "Classes of the month that were started and not ended yet, paused ones included." },
  ];
}

interface MonthSectionProps {
  stats: DashboardStats | null;
  /** The month `stats` is for */
  month: MonthFilter;
  onMonth: (month: MonthFilter) => void;
  loading: boolean;
  error: string;
  onRetry: () => void;
  gems: GemsReply | null;
}

/** This month or the last: the class figures (each opens its page), what they have earned, and the gems */
export function MonthSection({ stats, month, onMonth, loading, error, onRetry, gems }: MonthSectionProps) {
  const nav = useNav();
  const [infoOpen, setInfoOpen] = useState(false);
  const [gemsOpen, setGemsOpen] = useState(false);
  const isPrevious = month === "previous";
  const figures = stats ? figuresOf(stats, isPrevious) : [];
  const earned = stats?.salaryEarned ?? null;
  const streak = gems?.streak ?? 0;

  return (
    <Section title="Your classes" link={stats ? "How we count" : undefined} onLink={() => setInfoOpen(true)}>
      <View style={{ gap: 12 }}>
        <Segmented
          value={month}
          options={MONTHS}
          onChange={(next) => {
            tapFeedback();
            onMonth(next);
          }}
        />
        <SwitchView index={isPrevious ? 1 : 0}>
          {stats ? (
            <TileGrid columns={3}>
              {figures.map((figure) => (
                <StatTile key={figure.label} label={figure.label} value={figure.value} onPress={() => nav.go(figure.route)} />
              ))}
            </TileGrid>
          ) : loading ? (
            <SkeletonTiles count={4} />
          ) : (
            <Card padding={0}>
              <ErrorState compact title="Could not load your numbers" message={error || "Please try again."} onRetry={onRetry} />
            </Card>
          )}
        </SwitchView>
        <ListGroup>
          {stats ? (
            <ListItem
              icon="wallet"
              iconTone="success"
              title={earned ? `${formatTaka(earned.earned)} earned ${isPrevious ? "last month" : "so far"}` : "Salary earned"}
              subtitle={earned ? `From ${earned.countedClasses} of ${earned.totalClasses} classes` : "Could not be worked out right now"}
              onPress={() => nav.go("TeacherSalary")}
            />
          ) : null}
          {gems ? (
            <ListItem
              icon="diamond"
              iconTone="gold"
              iconWeight="fill"
              title={`${formatNumber(gems.totalGems ?? 0)} gems`}
              subtitle={streak > 0 ? `${streak} class ${streak === 1 ? "day" : "days"} in a row` : gems.tier?.label || "See how you earn them"}
              onPress={() => setGemsOpen(true)}
            />
          ) : null}
        </ListGroup>
      </View>

      <GemsSheet visible={gemsOpen} onClose={() => setGemsOpen(false)} gems={gems} />
      <Sheet visible={infoOpen} onClose={() => setInfoOpen(false)} title="How we count" subtitle={isPrevious ? "Last month" : "This month"}>
        <ListGroup inset={16}>
          {[
            ...figures,
            {
              label: "Salary earned",
              value: earned ? formatTaka(earned.earned) : UNKNOWN,
              info: earned ? salaryEarnedExplanation(earned) : "What the classes done in the month have earned so far. It could not be worked out right now.",
            },
          ].map((figure) => (
            <View key={figure.label} style={{ padding: 16, gap: 3 }}>
              <Row justify="space-between" gap={12}>
                <T variant="bodyStrong" style={{ flex: 1 }}>
                  {figure.label}
                </T>
                <T variant="bodyStrong">{figure.value}</T>
              </Row>
              <T variant="small" color="muted">
                {figure.info}
              </T>
            </View>
          ))}
        </ListGroup>
      </Sheet>
    </Section>
  );
}
