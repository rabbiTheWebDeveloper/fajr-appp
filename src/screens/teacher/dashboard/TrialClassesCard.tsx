import React from "react";

import { academyDateKey, formatClock, formatDate } from "@/lib/format";
import { dhakaDayKey, relativeFromNow } from "@/lib/trial-config";
import { useNav } from "@/navigation/nav";
import { TimeAndFace } from "@/screens/teacher/dashboard/TodaySchedule";
import type { TeacherTrialsData } from "@/screens/teacher/TrialsScreen";
import { ListGroup, ListItem, Section, T } from "@/ui";

/**
 * The next few trial classes the office assigned and any waiting for a report. Nothing shows while loading, on an
 * error (the Trial classes page has the full view) and when the teacher has no trials.
 */
export function TrialClassesCard({ data, now }: { data: TeacherTrialsData | null; now: number }) {
  const nav = useNav();
  if (!data?.counts || (data.counts.upcoming === 0 && data.counts.awaitingReport === 0)) return null;

  const today = academyDateKey(now);
  const waiting = data.counts.awaitingReport;
  const open = () => nav.go("TeacherTrials");

  return (
    <Section title={data.counts.today > 0 ? `Trial classes, ${data.counts.today} today` : "Trial classes"} link="See all" onLink={open}>
      <ListGroup inset={16}>
        {(data.items ?? []).slice(0, 3).map((session) => {
          const isToday = session.scheduledAt ? dhakaDayKey(session.scheduledAt) === today : false;
          return (
            <ListItem
              key={session._id}
              left={<TimeAndFace time={formatClock(session.scheduledAt)} name={session.trialUser?.fullName} />}
              title={session.trialUser?.fullName ?? "Trial student"}
              subtitle={[isToday ? "Today" : formatDate(session.scheduledAt, "dayMonth"), session.course?.title].filter(Boolean).join(", ")}
              right={
                <T variant="small" color="muted">
                  {relativeFromNow(session.scheduledAt, now)}
                </T>
              }
              onPress={open}
            />
          );
        })}
        {waiting > 0 ? <ListItem icon="alert-triangle" iconTone="warning" iconWeight="fill" title={`${waiting} ${waiting === 1 ? "trial is" : "trials are"} waiting for your report`} titleLines={2} onPress={open} /> : null}
      </ListGroup>
    </Section>
  );
}
