import React, { useEffect, useMemo, useRef, useState } from "react";

import { useAuth } from "@/auth/AuthContext";
import { useAppForeground, useFetch, useNow } from "@/lib/hooks";
import { routineOfDay } from "@/lib/teacher-today";
import type { GemsReply } from "@/screens/teacher/dashboard/GemsSheet";
import { LeadClassCard } from "@/screens/teacher/dashboard/LeadClassCard";
import { MonthSection, type DashboardStats, type MonthFilter } from "@/screens/teacher/dashboard/MonthSection";
import { NoticeBoard, type Announcement } from "@/screens/teacher/dashboard/NoticeBoard";
import { ProfileCompletionCard } from "@/screens/teacher/dashboard/ProfileCompletionCard";
import { academyToday, type TeacherSchedule, type TodayClass } from "@/screens/teacher/dashboard/schedule-utils";
import { TeacherOnboarding } from "@/screens/teacher/dashboard/TeacherOnboarding";
import { TrialClassesCard } from "@/screens/teacher/dashboard/TrialClassesCard";
import { TodaySchedule } from "@/screens/teacher/dashboard/TodaySchedule";
import { useOnboarding } from "@/screens/teacher/shell/onboarding";
import { ShellNotices } from "@/screens/teacher/shell/TeacherShell";
import { useTeacher } from "@/screens/teacher/TeacherContext";
import type { TeacherTrialsData } from "@/screens/teacher/TrialsScreen";
import { HomeActions, SkyScreen } from "@/sky/SkyScreen";

/** The teacher's home: the sky, the class that matters now, today's list, this month's numbers and gems, and the notice board */
export default function TeacherDashboardScreen() {
  const { user } = useAuth();
  const { profile, refreshProfile, refreshGems } = useTeacher();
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

  const sky = { greeting: "Assalamu alaikum", title: profile?.fullName || user?.fullName || "Teacher", actions: <HomeActions profile="TeacherSettings" />, onRefresh: refresh, refreshing };
  const board = <NoticeBoard announcements={announcements.data?.success ? (announcements.data.announcements ?? []) : null} />;
  const checklist = <TeacherOnboarding onboarding={onboarding} />;

  // Until the steps that block the dashboard are done, show only the checklist. The data above keeps
  // loading underneath, so everything is ready the moment the dashboard unlocks.
  if (onboarding.gate !== "open") {
    return (
      <SkyScreen {...sky} lead={checklist}>
        <ShellNotices />
        {board}
      </SkyScreen>
    );
  }

  const scheduleLoading = schedule.loading && !schedules;

  return (
    <SkyScreen {...sky} lead={<LeadClassCard classes={classes} loading={scheduleLoading} error={schedules || scheduleLoading ? "" : schedule.error || "Please try again."} onRetry={schedule.retry} />}>
      <ShellNotices />

      {/* First-week checklist for new teachers; becomes the "all set" panel when finished */}
      {onboarding.state && !(onboarding.state.allDone && onboarding.state.dismissed) ? checklist : null}

      {schedules || scheduleLoading ? <TodaySchedule classes={classes} today={todayStats} loading={scheduleLoading} /> : null}

      {/* Trial classes the office assigned: the next few, and any waiting for a report */}
      <TrialClassesCard data={trials.data?.success === false ? null : trials.data} now={now.getTime()} />

      <MonthSection
        stats={statsFresh}
        month={monthFilter}
        onMonth={setMonthFilter}
        loading={stats.loading || (!statsFresh && !statsFailed)}
        error={stats.error}
        onRetry={stats.retry}
        gems={gems.data?.success ? gems.data : null}
      />

      <ProfileCompletionCard profile={profile} />
      {board}
    </SkyScreen>
  );
}
