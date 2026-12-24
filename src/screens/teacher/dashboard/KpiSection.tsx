import React, { useState } from "react";
import { Text, View } from "react-native";

import { formatTaka, salaryEarnedExplanation, type SalaryEarned } from "@/lib/teacher-salary-calculator";
import type { TodaySession } from "@/lib/teacher-today";
import { useNav } from "@/navigation/nav";
import type { RouteName } from "@/navigation/routes";
import { useTheme } from "@/theme/ThemeContext";
import type { GradientName } from "@/theme/palette";
import { Button, Card, ErrorState, GradientCard, Icon, IconChip, Row, SectionHeader, Sheet, SkeletonTiles, T, TileGrid, type IconName } from "@/ui";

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

const UNKNOWN = "—";

interface KpiCard {
  title: string;
  value: string | number;
  subtitle: string;
  icon: IconName;
  gradient: GradientName;
  route: RouteName;
  /** How the number is worked out (the website shows this on hover) */
  info: string;
  trendUp?: boolean;
  /** 0-100: draws a progress bar inside the tile */
  progressPct?: number;
}

function KpiTile({ card, onPress }: { card: KpiCard; onPress: () => void }) {
  return (
    <GradientCard gradient={card.gradient} padding={14} onPress={onPress} style={{ minHeight: 112, justifyContent: "space-between", gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
        <Text numberOfLines={2} style={{ flex: 1, color: "rgba(255,255,255,0.88)", fontSize: 11.5, fontWeight: "700" }}>
          {card.title}
        </Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          {card.trendUp ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.22)" }}>
              <Icon name="trending-up" size={10} color="#ffffff" />
              <Text style={{ color: "#ffffff", fontSize: 9, fontWeight: "800" }}>UP</Text>
            </View>
          ) : null}
          <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" }}>
            <Icon name={card.icon} size={15} color="#ffffff" />
          </View>
        </View>
      </View>

      <View>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: "#ffffff", fontSize: 23, fontWeight: "800", letterSpacing: -0.3 }}>
          {card.value}
        </Text>
        <Text numberOfLines={1} style={{ color: "rgba(255,255,255,0.8)", fontSize: 11, fontWeight: "500" }}>
          {card.subtitle}
        </Text>
      </View>

      {typeof card.progressPct === "number" ? (
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 10.5, fontWeight: "600" }}>Progress</Text>
            <Text style={{ color: "#ffffff", fontSize: 10.5, fontWeight: "800" }}>{card.progressPct}%</Text>
          </View>
          <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: card.progressPct }} style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.25)", overflow: "hidden" }}>
            <View style={{ width: `${card.progressPct}%`, height: "100%", borderRadius: 3, backgroundColor: "#ffffff" }} />
          </View>
        </View>
      ) : null}
    </GradientCard>
  );
}

interface KpiSectionProps {
  stats: DashboardStats | null;
  /** The month `stats` is for */
  month: MonthFilter;
  /** Today's classes; null while they are not known */
  today: TodayStats | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
}

/** The eight number tiles of the dashboard. Each opens the page it summarises; "Calculation Logic" explains each number. */
export function KpiSection({ stats, month, today, loading, error, onRetry }: KpiSectionProps) {
  const { c } = useTheme();
  const nav = useNav();
  const [infoOpen, setInfoOpen] = useState(false);

  if (loading) return <SkeletonTiles count={6} />;

  if (!stats) {
    return (
      <Card padding={0}>
        <ErrorState compact title="Could not load your numbers" message={error || "Please try again."} onRetry={onRetry} />
      </Card>
    );
  }

  const todayTotal = today?.total ?? 0;
  const todayDone = today?.done ?? 0;
  const progressPct = todayTotal > 0 ? Math.min(100, Math.round((todayDone / todayTotal) * 100)) : 0;
  const salaryEarned = stats.salaryEarned ?? null;
  const classesExtra = stats.classesExtra ?? 0;

  // This month: the students assigned now (the My Students page). Last month: the students of that month.
  const isPrevious = month === "previous";
  const monthLabel = isPrevious ? "last month" : "this month";
  const studentCount = isPrevious ? stats.studentsInMonth : stats.totalStudents;
  const studentsLeft = isPrevious ? 0 : Math.max(0, (stats.studentsInMonth ?? 0) - (stats.totalStudents ?? 0));

  const cards: KpiCard[] = [
    {
      title: "Total Students",
      value: studentCount ?? UNKNOWN,
      subtitle: isPrevious ? "With you last month" : studentsLeft > 0 ? `Now, ${studentsLeft} left this month` : "Assigned students",
      icon: "users",
      gradient: "emerald",
      route: "TeacherStudents",
      info: isPrevious
        ? "Every student who was with you last month, even if they have left since."
        : `Students assigned to you right now, the same as your My Students page.${
            studentsLeft > 0 ? ` ${studentsLeft} more ${studentsLeft === 1 ? "was" : "were"} with you earlier this month: their classes still count in the class and salary numbers.` : ""
          }`,
    },
    {
      title: "Monthly Total Classes",
      value: stats.classesTotal ?? UNKNOWN,
      subtitle: `Routine ${monthLabel}`,
      icon: "book-open",
      gradient: "blue",
      route: "TeacherClasses",
      info: "Classes your students' weekly routines give in the selected month, counted only on the days each student was with you. Salary Earned uses the same number.",
    },
    {
      title: "Monthly Class Done",
      value: stats.classesDone ?? UNKNOWN,
      subtitle: `Done ${monthLabel}`,
      icon: "check-circle",
      gradient: "emerald",
      route: "TeacherClasses",
      info: `Every class you held and completed in the selected month.${
        classesExtra > 0 ? ` ${classesExtra} of them ${classesExtra === 1 ? "is" : "are"} outside the monthly routine (extra or substitute classes).` : ""
      }`,
    },
    {
      title: "Monthly Remaining",
      value: stats.classesRemaining ?? UNKNOWN,
      subtitle: isPrevious ? "Not done last month" : "Left this month",
      icon: "clock",
      gradient: "amber",
      route: "TeacherClasses",
      info: "Routine classes of the selected month not done yet, counted student by student: an extra class with one student does not reduce what is left with another.",
    },
    {
      title: "Scheduled",
      value: stats.statusScheduled ?? UNKNOWN,
      subtitle: "Waiting to start",
      icon: "calendar",
      gradient: "sky",
      route: "TeacherClasses",
      info: "Class sessions created in the selected month that have not been started.",
    },
    {
      title: "In Progress",
      value: stats.statusInProgress ?? UNKNOWN,
      subtitle: "Currently running",
      icon: "clock",
      gradient: "amber",
      route: "TeacherClasses",
      trendUp: true,
      info: "Class sessions of the selected month that were started and not ended yet, paused ones included.",
    },
    {
      title: "Today Progress",
      value: today ? `${todayDone}/${todayTotal}` : UNKNOWN,
      subtitle: "Done today",
      icon: "zap",
      gradient: "violet",
      route: "TeacherSchedule",
      progressPct: today ? progressPct : undefined,
      info: today
        ? `Formula: (${todayDone} completed / ${todayTotal} classes today) × 100% = ${progressPct}%. A class counts as completed only after you end it.`
        : "Today's classes could not be counted right now. A class counts as completed only after you end it.",
    },
  ];

  const salaryCard: KpiCard = {
    title: "Salary Earned",
    value: salaryEarned ? formatTaka(salaryEarned.earned) : UNKNOWN,
    subtitle: salaryEarned ? `From ${salaryEarned.countedClasses} of ${salaryEarned.totalClasses} classes done` : "From classes done",
    icon: "dollar-sign",
    gradient: "emerald",
    route: "TeacherSalary",
    info: salaryEarned
      ? salaryEarnedExplanation(salaryEarned)
      : "Salary earned so far from the classes done in the selected month. It could not be worked out right now.",
  };

  const pairs = cards.slice(0, 6);
  const todayCard = cards[6];
  // In the website's order for the "Calculation Logic" sheet: Salary Earned comes after Monthly Class Done
  const infoCards = [...cards.slice(0, 3), salaryCard, ...cards.slice(3)];

  return (
    <View style={{ gap: 12 }}>
      <SectionHeader title="Overview" action={<Button title="Calculation Logic" icon="info" variant="ghost" size="sm" onPress={() => setInfoOpen(true)} />} />

      <TileGrid reveal>
        {pairs.map((card) => (
          <KpiTile key={card.title} card={card} onPress={() => nav.go(card.route)} />
        ))}
      </TileGrid>
      <KpiTile card={salaryCard} onPress={() => nav.go(salaryCard.route)} />
      <KpiTile card={todayCard} onPress={() => nav.go(todayCard.route)} />

      <Sheet visible={infoOpen} onClose={() => setInfoOpen(false)} title="Calculation Logic" subtitle="How each number on your dashboard is worked out">
        {infoCards.map((card) => (
          <Row key={card.title} gap={12} align="flex-start">
            <IconChip icon={card.icon} tone="primary" size={34} />
            <View style={{ flex: 1 }}>
              <T variant="bodyStrong">
                {card.title}
                <T variant="bodyStrong" color="muted">{`  ·  ${card.value}`}</T>
              </T>
              <T variant="small" color="muted" style={{ lineHeight: 18 }}>
                {card.info}
              </T>
            </View>
          </Row>
        ))}
        <Row gap={6}>
          <Icon name="info" size={13} color={c.textFaint} />
          <T variant="caption" color="faint" style={{ flex: 1 }}>
            Tap a tile on the dashboard to open the page behind the number.
          </T>
        </Row>
      </Sheet>
    </View>
  );
}
