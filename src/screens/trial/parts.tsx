import React from "react";
import { View } from "react-native";

import { useFetch } from "@/lib/hooks";
import type { TrialSessionStatus, TrialTeacherCard, TrialTeacherProfile } from "@/lib/trial-config";
import { STATUS_TONE, statusLabel } from "@/screens/trial/shared";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Avatar, Badge, ErrorState, Icon, IconChip, Row, Sheet, Skeleton, T, type IconName } from "@/ui";

// Shared by the trial portal and the teacher's Trial Classes page, like the website's components/trial/trial-ui.

export function SessionStatusBadge({ status }: { status: TrialSessionStatus }) {
  return <Badge label={statusLabel(status)} tone={STATUS_TONE[status] ?? "neutral"} />;
}

/** Five small read-only stars */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const { c } = useTheme();
  const full = Math.round(value);
  return (
    <Row gap={2} accessibilityLabel={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" size={size} color={n <= full ? c.warning : c.borderStrong} />
      ))}
    </Row>
  );
}

/** Who took (or will take) a trial: photo, name, role, rating, languages and a short bio */
export function TeacherDetails({ teacher, compact = false }: { teacher: TrialTeacherCard; compact?: boolean }) {
  const { c } = useTheme();
  return (
    <Row gap={12} align="flex-start">
      <Avatar uri={teacher.avatar || null} name={teacher.fullName} size={compact ? 44 : 54} square />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <T variant="bodyStrong" numberOfLines={1}>
          {teacher.fullName}
        </T>
        <T variant="caption" color="muted" numberOfLines={1}>
          {teacher.designation || "Instructor"}
          {teacher.teacherId ? ` · ${teacher.teacherId}` : ""}
        </T>
        {teacher.rating > 0 || teacher.languages.length > 0 ? (
          <Row gap={12} wrap style={{ marginTop: 2 }}>
            {teacher.rating > 0 ? (
              <Row gap={4}>
                <Icon name="star" size={13} color={c.warning} />
                <T variant="smallStrong">{teacher.rating.toFixed(1)}</T>
                {teacher.totalRatings > 0 ? (
                  <T variant="caption" color="muted">
                    ({teacher.totalRatings})
                  </T>
                ) : null}
              </Row>
            ) : null}
            {teacher.languages.length > 0 ? (
              <Row gap={4} style={{ flexShrink: 1 }}>
                <Icon name="globe" size={13} color={c.textMuted} />
                <T variant="caption" color="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {teacher.languages.join(", ")}
                </T>
              </Row>
            ) : null}
          </Row>
        ) : null}
        {!compact && teacher.bio ? (
          <T variant="small" color="muted" numberOfLines={3} style={{ marginTop: 4 }}>
            {teacher.bio}
          </T>
        ) : null}
      </View>
    </Row>
  );
}

function Section({ icon, title, children }: { icon: IconName; title: string; children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Row gap={6}>
        <Icon name={icon} size={13} color={c.warningText} />
        <T variant="label" color="muted">
          {title}
        </T>
      </Row>
      {children}
    </View>
  );
}

function Profile({ teacher }: { teacher: TrialTeacherProfile }) {
  const { c } = useTheme();
  const female = teacher.gender === "female";
  return (
    <View style={{ gap: 18 }}>
      <Row gap={14}>
        {female ? <IconChip icon="shield" tone="danger" size={72} /> : <Avatar uri={teacher.avatar || null} name={teacher.fullName} size={72} square />}
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <T variant="h2">{teacher.fullName}</T>
          <Row gap={12} wrap>
            {teacher.rating > 0 ? (
              <Row gap={4}>
                <Icon name="star" size={13} color={c.warning} />
                <T variant="smallStrong">{teacher.rating.toFixed(1)}</T>
                {teacher.totalRatings > 0 ? (
                  <T variant="caption" color="muted">
                    ({teacher.totalRatings})
                  </T>
                ) : null}
              </Row>
            ) : null}
            {teacher.category ? (
              <Row gap={4}>
                <Icon name="check-circle" size={13} color={c.success} />
                <T variant="caption" color="muted">
                  {teacher.category}
                </T>
              </Row>
            ) : null}
          </Row>
        </View>
      </Row>

      {female ? (
        <View style={{ padding: 10, borderRadius: radius.md, backgroundColor: c.dangerSoft }}>
          <T variant="caption" color="danger">
            Out of respect for modesty, we do not show photos of our female instructors.
          </T>
        </View>
      ) : null}

      {teacher.headline ? (
        <View style={{ padding: 14, borderRadius: radius.lg, backgroundColor: c.navy, flexDirection: "row", gap: 10 }}>
          <Icon name="message-square" size={16} color={c.gold} style={{ marginTop: 2 }} />
          <T variant="body" color="onDark" style={{ flex: 1, fontStyle: "italic" }}>
            {teacher.headline}
          </T>
        </View>
      ) : null}

      {teacher.bio ? (
        <Section icon="feather" title="About">
          <T variant="body" color="muted">
            {teacher.bio}
          </T>
        </Section>
      ) : null}

      {teacher.keyExpertise.length > 0 ? (
        <Section icon="award" title="Key expertise">
          <Row gap={6} wrap>
            {teacher.keyExpertise.map((item) => (
              <Badge key={item} label={item} tone="warning" />
            ))}
          </Row>
        </Section>
      ) : null}

      {teacher.currentService ? (
        <Section icon="home" title="Currently">
          <T variant="body">{teacher.currentService}</T>
        </Section>
      ) : null}

      {teacher.experiences.length > 0 ? (
        <Section icon="briefcase" title="Experience">
          <View style={{ gap: 12, borderLeftWidth: 2, borderLeftColor: c.border, paddingLeft: 14 }}>
            {teacher.experiences.map((e, i) => (
              <View key={i} style={{ gap: 2 }}>
                <View style={{ position: "absolute", left: -20, top: 5, width: 10, height: 10, borderRadius: 5, backgroundColor: c.warning, borderWidth: 2, borderColor: c.surface }} />
                <T variant="bodyStrong">{e.position || e.institute}</T>
                {e.position || e.time ? (
                  <T variant="caption" color="muted">
                    {[e.position ? e.institute : "", e.time].filter(Boolean).join(" · ")}
                  </T>
                ) : null}
                {e.description ? (
                  <T variant="small" color="muted">
                    {e.description}
                  </T>
                ) : null}
              </View>
            ))}
          </View>
        </Section>
      ) : null}

      {teacher.qualifications.length > 0 ? (
        <Section icon="book" title="Qualifications">
          <View style={{ gap: 8 }}>
            {teacher.qualifications.map((q, i) => (
              <View key={i} style={{ padding: 10, borderRadius: radius.md, backgroundColor: c.surfaceAlt }}>
                <T variant="bodyStrong">{q.degree || q.institute}</T>
                {(q.degree && q.institute) || q.passingYear ? (
                  <T variant="caption" color="muted">
                    {[q.degree ? q.institute : "", q.passingYear ? String(q.passingYear) : ""].filter(Boolean).join(" · ")}
                  </T>
                ) : null}
              </View>
            ))}
          </View>
        </Section>
      ) : null}

      {teacher.achievements.length > 0 ? (
        <Section icon="star" title="Achievements">
          <View style={{ gap: 8 }}>
            {teacher.achievements.map((a, i) => (
              <View key={i}>
                <T variant="bodyStrong">
                  {a.title}
                  {a.year ? <T variant="caption" color="muted">{`  ${a.year}`}</T> : null}
                </T>
                {a.description ? (
                  <T variant="small" color="muted">
                    {a.description}
                  </T>
                ) : null}
              </View>
            ))}
          </View>
        </Section>
      ) : null}

      {teacher.impact ? (
        <Section icon="trending-up" title="Impact">
          <T variant="body" color="muted">
            {teacher.impact}
          </T>
        </Section>
      ) : null}
    </View>
  );
}

function ProfileSkeleton() {
  return (
    <View style={{ gap: 14 }} accessibilityLabel="Loading the instructor's profile">
      <Row gap={14}>
        <Skeleton width={72} height={72} rounded={20} />
        <View style={{ flex: 1, gap: 8 }}>
          <Skeleton width="70%" height={18} />
          <Skeleton width="40%" height={12} />
        </View>
      </Row>
      <Skeleton height={70} rounded={14} />
      <Skeleton height={70} rounded={14} />
    </View>
  );
}

function ProfileBody({ teacherId }: { teacherId: string }) {
  const { data, loading, error, retry } = useFetch<{ success?: boolean; data?: TrialTeacherProfile }>(`/api/trial-portal/teachers/${teacherId}`, undefined, { refetchOnFocus: false });
  if (data?.data) return <Profile teacher={data.data} />;
  if (error && !loading) return <ErrorState compact message={error} onRetry={retry} />;
  return <ProfileSkeleton />;
}

/** A trial teacher's portfolio, as the trial portal may show it (no staff ID, contacts or female teachers' photos) */
export function TeacherProfileSheet({ teacherId, teacherName, onClose }: { teacherId: string | null; teacherName?: string; onClose: () => void }) {
  return (
    <Sheet visible={Boolean(teacherId)} onClose={onClose} title="Instructor profile" subtitle={teacherName ? `Get to know ${teacherName}.` : "Get to know your instructor."} full>
      {teacherId ? <ProfileBody teacherId={teacherId} /> : null}
    </Sheet>
  );
}
