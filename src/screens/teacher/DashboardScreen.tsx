import React, { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";

import { tapFeedback } from "@/lib/device";
import { useAppForeground, useFetch, useNow } from "@/lib/hooks";
import { routineOfDay } from "@/lib/teacher-today";
import { useNav } from "@/navigation/nav";
import { AnnouncementsCard, type Announcement } from "@/screens/teacher/dashboard/AnnouncementsCard";
import { GemsCard, type GemsReply } from "@/screens/teacher/dashboard/GemsCard";
import { KpiSection, type DashboardStats, type MonthFilter } from "@/screens/teacher/dashboard/KpiSection";
import { LiveClassCountdown } from "@/screens/teacher/dashboard/LiveClassCountdown";
import { ProfileCompletionCard } from "@/screens/teacher/dashboard/ProfileCompletionCard";
import { QuickLinks } from "@/screens/teacher/dashboard/QuickLinks";
import { academyToday, type TeacherSchedule, type TodayClass } from "@/screens/teacher/dashboard/schedule-utils";
import { TeacherOnboarding } from "@/screens/teacher/dashboard/TeacherOnboarding";
import { TrialClassesCard } from "@/screens/teacher/dashboard/TrialClassesCard";
import { NextSessionBanner, TodayScheduleCard } from "@/screens/teacher/dashboard/TodaySchedule";
import { useOnboarding } from "@/screens/teacher/shell/onboarding";
import { useTeacher } from "@/screens/teacher/TeacherContext";
import { WhatsAppGroupCard } from "@/screens/teacher/dashboard/WhatsAppGroupCard";
import type { TeacherTrialsData } from "@/screens/teacher/TrialsScreen";
import { Screen, Segmented, SwitchView, T } from "@/ui";

const MONTH_OPTIONS: { value: MonthFilter; label: string }[] = [
  { value: "current", label: "Current Month" },
  { value: "previous", label: "Previous Month" },
];

/** The teacher's home: the Get Started checklist, the live class alert, this month's numbers, gems, today's classes and profile completion */
export default function TeacherDashboardScreen() {
  const nav = useNav();
  const { profile, profileLoading, refreshProfile, refreshGems } = useTeacher();
  const onboarding = useOnboarding();

  const [monthFilter, setMonthFilter] = useState<MonthFilter>("current");
  // Which month, and which day, the numbers on screen belong to: one month's figures are never shown under the
  // other's name, and yesterday's classes never count as today's
  const [loaded, setLoaded] = useState<{ month: MonthFilter; dateKey: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Each block loads on its own and shows as soon as its data arrives
  const stats = useFetch<{ success?: boolean; stats?: DashboardStats }>(
    "/api/teacher-portal/dashboard",
    { month: monthFilter },
    { onData: () => setLoaded({ month: monthFilter, dateKey: academyToday(new Date()).dateKey }) }
  );
  const schedule = useFetch<{ success?: boolean; schedules?: TeacherSchedule[] }>("/api/teacher-portal/schedule");
  const announcements = useFetch<{ success?: boolean; announcements?: Announcement[] }>("/api/teacher-portal/announcements");
  const gems = useFetch<GemsReply>("/api/teacher-portal/gems");
  const trials = useFetch<TeacherTrialsData>("/api/teacher-portal/trials", { view: "upcoming" });

  // Re-read the clock twice a minute so Upcoming / Class Time Now / Not Done stay true while the screen is open
  const now = useNow(30_000);
  const today = academyToday(now);

  // Back in the app, or past midnight with the screen open: classes may have been held, moved or added meanwhile
  const reloadToday = () => {
    void stats.reload();
    void schedule.reload();
  };
  useAppForeground(reloadToday);
  const shownDay = useRef(today.dateKey);
  useEffect(() => {
    if (shownDay.current === today.dateKey) return;
    shownDay.current = today.dateKey;
    reloadToday();
  });

  const reply = stats.data?.success ? (stats.data.stats ?? null) : null;
  const statsFresh = loaded?.month === monthFilter ? reply : null;
  const statsFailed = !!stats.error || (!!stats.data && !stats.data.success);
  // The server's "today" is the same whichever month is asked for, so it stays while the other month loads
  const todayStats = loaded?.dateKey === today.dateKey ? (reply?.today ?? null) : null;

  const schedules = schedule.data?.success ? schedule.data.schedules : undefined;
  const classes: TodayClass[] = useMemo(() => routineOfDay(schedules ?? [], today.key, today.minutes, todayStats?.sessions ?? []), [schedules, today.key, today.minutes, todayStats]);

  const refresh = async () => {
    setRefreshing(true);
    onboarding.reload();
    await Promise.all([stats.reload(), schedule.reload(), announcements.reload(), gems.reload(), trials.reload(), refreshProfile(), refreshGems()]);
    setRefreshing(false);
  };

  const welcome = (
    <View>
      <T variant="h1" accessibilityRole="header">
        Welcome back, Instructor! 👋
      </T>
      <T variant="small" color="muted" style={{ marginTop: 2 }}>
        {today.dateLine}
      </T>
    </View>
  );

  // Until the steps that block the dashboard are done, show only the checklist. The data above keeps
  // loading underneath, so everything is ready the moment the dashboard unlocks.
  if (onboarding.gate !== "open") {
    return (
      <Screen onRefresh={refresh} refreshing={refreshing}>
        {welcome}
        <WhatsAppGroupCard />
        <TeacherOnboarding onboarding={onboarding} />
      </Screen>
    );
  }

  const scheduleLoading = schedule.loading && !schedules;
  const openClasses = () => nav.go("TeacherClasses");
  const openSchedule = () => nav.go("TeacherSchedule");

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      {welcome}

      <WhatsAppGroupCard />

      {/* First-week checklist for new teachers; becomes the "all set" panel when finished */}
      <TeacherOnboarding onboarding={onboarding} />

      {/* Trial classes the office assigned: the next few, and any waiting for a report */}
      <TrialClassesCard data={trials.data?.success === false ? null : trials.data} now={now.getTime()} />

      <LiveClassCountdown schedules={classes} onOpenClasses={openClasses} />

      <View style={{ gap: 8 }}>
        <T variant="smallStrong" color="muted">
          Stats for:
        </T>
        <Segmented
          value={monthFilter}
          options={MONTH_OPTIONS}
          onChange={(next) => {
            tapFeedback();
            setMonthFilter(next);
          }}
        />
      </View>

      <SwitchView index={MONTH_OPTIONS.findIndex((option) => option.value === monthFilter)}>
        <KpiSection stats={statsFresh} month={monthFilter} today={todayStats} loading={stats.loading || (!statsFresh && !statsFailed)} error={stats.error} onRetry={stats.retry} />
      </SwitchView>

      <GemsCard gems={gems.data?.success ? gems.data : null} loading={gems.loading} error={gems.error} onRetry={gems.retry} onLeaderboard={() => nav.go("TeacherLeaderboard")} />

      {/* Without the schedule there is no telling whether today has a class, so the banner waits for it */}
      {schedules || scheduleLoading ? <NextSessionBanner classes={classes} todayName={today.name} loading={scheduleLoading} onOpenClasses={openClasses} /> : null}

      <TodayScheduleCard
        classes={classes}
        sessionsKnown={!!todayStats}
        todayName={today.name}
        loading={scheduleLoading}
        error={schedules ? "" : schedule.error}
        onRetry={schedule.retry}
        onOpenSchedule={openSchedule}
        onOpenClasses={openClasses}
      />

      <ProfileCompletionCard profile={profile} loading={profileLoading} onRetry={() => void refreshProfile()} />

      <AnnouncementsCard
        announcements={announcements.data?.success ? (announcements.data.announcements ?? []) : null}
        loading={announcements.loading}
        error={announcements.error}
        onRetry={announcements.retry}
        onOpenNoticeBoard={() => nav.go("TeacherAnnouncements")}
      />

      <QuickLinks />
    </Screen>
  );
}
