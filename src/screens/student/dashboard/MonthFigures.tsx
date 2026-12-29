import React from "react";
import { View } from "react-native";

import { humanizeMins, type DashboardStats } from "@/lib/student-dashboard-shared";
import { useNav } from "@/navigation/nav";
import { classWord } from "@/screens/student/dashboard/utils";
import { ListGroup, ListItem, ProgressBar, Section, StatTile, T, TileGrid } from "@/ui";

/** This month's attendance, the run of classes attended and what is finished. All of them are real; each opens My classes. */
export default function MonthFigures({ stats }: { stats: DashboardStats }) {
  const nav = useNav();
  const open = () => nav.go("StudentClasses", { tab: "history" });
  const att = stats.monthlyAttendance;
  const marked = att.present + att.absent;
  const progress = stats.avgProgress && stats.avgProgress > 0 ? stats.avgProgress : null;
  return (
    <Section title={`${att.monthLabel} so far`}>
      <TileGrid columns={3}>
        <StatTile label="Attendance" value={att.percentage === null ? "—" : `${att.percentage}%`} sub={att.percentage !== null ? `${att.present} of ${marked}` : att.held > 0 ? "Not marked yet" : "No class yet"} onPress={open} />
        <StatTile label="In a row" value={String(stats.streakCount)} sub={stats.streakCount > 0 ? `${classWord(stats.streakCount)} attended` : "Attend to start"} onPress={open} />
        <StatTile label="Completed" value={String(stats.completedClasses)} sub={stats.completedClasses > 0 ? `${humanizeMins(stats.learningMinutes)} in all` : "First one soon"} onPress={open} />
      </TileGrid>
      <ListGroup>
        <ListItem
          icon="books"
          title={`${stats.enrolledCourses} ${stats.enrolledCourses === 1 ? "course" : "courses"}`}
          subtitle={stats.weeklyClasses > 0 ? `${stats.weeklyClasses} ${classWord(stats.weeklyClasses)} every week` : "No weekly routine yet"}
          onPress={() => nav.go("StudentClasses")}
          right={
            progress ? (
              <View style={{ width: 92, gap: 5 }}>
                <T variant="small" color="muted" style={{ textAlign: "right" }}>
                  {progress}% done
                </T>
                <ProgressBar value={progress} />
              </View>
            ) : undefined
          }
          chevron
        />
      </ListGroup>
    </Section>
  );
}
