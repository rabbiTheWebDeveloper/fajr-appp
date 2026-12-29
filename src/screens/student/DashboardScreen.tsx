import React, { useCallback, useEffect, useState } from "react";
import * as Network from "expo-network";

import { useAuth } from "@/auth/AuthContext";
import { useAppForeground, useFetch, useNow } from "@/lib/hooks";
import type { DashboardStats } from "@/lib/student-dashboard-shared";
import DailyDuaCard from "@/screens/student/dashboard/DailyDuaCard";
import { DashboardError, DashboardSkeleton } from "@/screens/student/dashboard/DashboardStates";
import FeeCard, { feeNeedsAttention } from "@/screens/student/dashboard/FeeCard";
import MonthFigures from "@/screens/student/dashboard/MonthFigures";
import { InspirationCard, PracticeRow } from "@/screens/student/dashboard/MoreSections";
import NextClassCard, { NextClassSkeleton } from "@/screens/student/dashboard/NextClassCard";
import RecentClasses from "@/screens/student/dashboard/RecentClasses";
import StudentOverviewSheet from "@/screens/student/dashboard/StudentOverviewSheet";
import TodayClasses from "@/screens/student/dashboard/TodayClasses";
import WeekStrip from "@/screens/student/dashboard/WeekStrip";
import { useStudent } from "@/screens/student/StudentContext";
import { HomeActions, SkyScreen } from "@/sky/SkyScreen";
import { Banner, ListGroup, ListItem } from "@/ui";

/** GET /api/student-portal/dashboard (a failure comes back as a 500 with `success: false` and a message) */
interface DashboardReply {
  success?: boolean;
  stats?: DashboardStats;
  message?: string;
}

/** How often the dashboard quietly refreshes itself while it is on screen (a class going live shows up without a reload) */
const REFRESH_MS = 60_000;
/** How often the page's clock moves: what each class of today is doing is worked out again on every tick */
const TICK_MS = 30_000;

export default function StudentDashboardScreen() {
  const { user } = useAuth();
  const { student, refreshStudent } = useStudent();
  const { data, loading, refreshing, error, refresh, reload, retry } = useFetch<DashboardReply>("/api/student-portal/dashboard", undefined, { pollMs: REFRESH_MS });
  const now = useNow(TICK_MS);
  const [overviewOpen, setOverviewOpen] = useState(false);

  // Like the website: refresh when the app comes back to the front and when the connection returns
  useAppForeground(() => void reload());
  useEffect(() => {
    const subscription = Network.addNetworkStateListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) void reload();
    });
    return () => subscription.remove();
  }, [reload]);

  const onRefresh = useCallback(async () => {
    await Promise.all([refresh(), refreshStudent()]);
  }, [refresh, refreshStudent]);

  const stats = data?.success && data.stats ? data.stats : null;

  const feeAlert = stats !== null && feeNeedsAttention(stats.fee);
  // The saved session knows the name too, for when the profile cannot be loaded
  const firstName = (student?.fullName || user?.fullName || "").trim().split(/\s+/)[0] || "Student";
  // The profile route sends the course as its title
  const course = typeof student?.course === "string" ? student.course.trim() : "";

  return (
    <SkyScreen
      greeting="Assalamu alaikum"
      title={firstName}
      actions={<HomeActions profile="StudentSettings" />}
      onRefresh={onRefresh}
      refreshing={refreshing}
      lead={stats ? <NextClassCard classes={stats.todayClasses} nextClass={stats.nextClass} /> : loading ? <NextClassSkeleton /> : <DashboardError message={error || data?.message} onRetry={retry} />}
    >
      {loading && !stats ? <DashboardSkeleton /> : null}

      {stats ? (
        <>
          {/* A pull-to-refresh that failed keeps the last numbers on screen and says so */}
          {error ? <Banner tone="warning" title="Could not refresh" message={`${error} Showing what was loaded last.`} /> : null}

          {feeAlert ? <FeeCard fee={stats.fee} /> : null}
          <TodayClasses classes={stats.todayClasses} nextClass={stats.nextClass} now={now} />
          <WeekStrip days={stats.week} />
          <MonthFigures stats={stats} />
          <RecentClasses classes={stats.recentClasses} />
          <PracticeRow />
          <DailyDuaCard dayIndex={stats.dayIndex} />
          <InspirationCard inspiration={stats.dailyInspiration} />
          {!feeAlert ? <FeeCard fee={stats.fee} /> : null}
        </>
      ) : null}

      {student ? (
        <ListGroup>
          <ListItem icon="id-card" title="Your full overview" subtitle={[student.studentId, course].filter(Boolean).join(", ") || "ID, details and classes"} onPress={() => setOverviewOpen(true)} />
        </ListGroup>
      ) : null}
      <StudentOverviewSheet visible={overviewOpen} onClose={() => setOverviewOpen(false)} student={student} stats={stats} />
    </SkyScreen>
  );
}
