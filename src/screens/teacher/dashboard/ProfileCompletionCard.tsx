import React from "react";

import { calcTeacherPortalCompletion } from "@/lib/teacher-profile-helper";
import { useNav } from "@/navigation/nav";
import type { TeacherProfile } from "@/screens/teacher/TeacherContext";
import { Card, ProgressBar, Row, T, TextLink } from "@/ui";

/**
 * How much of the profile, portfolio and payment details is filled in, and what is still missing. "Finish" opens the
 * place of the first missing one. A complete profile shows nothing.
 */
export function ProfileCompletionCard({ profile }: { profile: TeacherProfile | null }) {
  const nav = useNav();
  // Without the profile there is nothing true to count
  if (!profile) return null;
  const result = calcTeacherPortalCompletion(profile);
  const missing = result.checks.filter((check) => !check.done);
  if (!missing.length) return null;

  const named = missing.slice(0, 3).map((check) => check.label);
  const more = missing.length - named.length;
  return (
    <Card style={{ gap: 8 }}>
      <Row justify="space-between" gap={12}>
        <T variant="title" style={{ flex: 1 }} accessibilityRole="header">
          Profile {result.overallPct}% complete
        </T>
        <TextLink title="Finish" onPress={() => nav.openPath(missing[0].href)} />
      </Row>
      <ProgressBar value={result.overallPct} />
      <T variant="small" color="muted" style={{ marginTop: 2 }}>
        Still to add: {named.join(", ")}
        {more > 0 ? ` and ${more} more` : ""}.
      </T>
    </Card>
  );
}
