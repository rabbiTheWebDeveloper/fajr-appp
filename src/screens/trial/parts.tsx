import React from "react";
import { View } from "react-native";

import { useFetch } from "@/lib/hooks";
import type { TrialSessionStatus, TrialTeacherProfile } from "@/lib/trial-config";
import { STATUS_TONE, statusLabel } from "@/screens/trial/shared";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Avatar, Badge, Banner, Card, ErrorState, Icon, ListGroup, ListItem, Row, Section, Sheet, Skeleton, StatTile, T, TileGrid, useSheetPresence } from "@/ui";

// Shared by the trial portal, the visitors' list of teachers and the teacher's Trial classes page.

export function SessionStatusBadge({ status }: { status: TrialSessionStatus }) {
  return <Badge label={statusLabel(status)} tone={STATUS_TONE[status] ?? "neutral"} />;
}

/** Five small read-only stars */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const { c } = useTheme();
  const full = Math.round(value);
  return (
    <Row gap={2} accessibilityLabel={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" size={size} weight="fill" color={n <= full ? c.gold : c.border} />
      ))}
    </Row>
  );
}

/** Who a teacher is: about, expertise, experience, qualifications. Never a photo of a woman. */
export function TeacherPortfolio({ teacher, bangla }: { teacher: TrialTeacherProfile; bangla?: boolean }) {
  const { c } = useTheme();
  const tr = (bn: string, en: string) => (bangla ? bn : en);
  const female = teacher.gender === "female";
  const figures = [
    teacher.rating > 0 && teacher.totalRatings > 0 ? { label: tr("রেটিং", "Rating"), value: teacher.rating.toFixed(1) } : null,
    teacher.totalRatings > 0 ? { label: tr("জন রেটিং দিয়েছেন", "Ratings"), value: String(teacher.totalRatings) } : null,
  ].filter((figure) => figure !== null);

  return (
    <View style={{ gap: 22 }}>
      <View style={{ alignItems: "center", gap: 4, paddingTop: 6 }}>
        <Avatar uri={female ? null : teacher.avatar || null} name={teacher.fullName} size={88} />
        <T variant="h1" center style={{ marginTop: 8 }}>
          {teacher.fullName}
        </T>
        {teacher.category ? (
          <T color="muted" center>
            {teacher.category}
          </T>
        ) : null}
      </View>

      {figures.length ? (
        <TileGrid columns={2}>
          {figures.map((figure) => (
            <StatTile key={figure.label} label={figure.label} value={figure.value} />
          ))}
        </TileGrid>
      ) : null}

      {teacher.headline || teacher.bio ? (
        <Section title={tr("পরিচিতি", "About")}>
          <Card style={{ gap: 8 }}>
            {teacher.headline ? <T variant="bodyStrong">{teacher.headline}</T> : null}
            {teacher.bio ? <T color="muted">{teacher.bio}</T> : null}
          </Card>
        </Section>
      ) : null}

      {teacher.keyExpertise.length > 0 ? (
        <Section title={tr("যা ভালো পড়ান", "Key expertise")}>
          <Row gap={8} wrap>
            {teacher.keyExpertise.map((item) => (
              <View key={item} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.md, backgroundColor: c.surface }}>
                <T variant="smallStrong">{item}</T>
              </View>
            ))}
          </Row>
        </Section>
      ) : null}

      {teacher.experiences.length > 0 || teacher.currentService ? (
        <Section title={tr("অভিজ্ঞতা", "Experience")}>
          <ListGroup inset={16}>
            {teacher.currentService ? <ListItem title={teacher.currentService} subtitle={tr("এখন আছেন", "Now")} titleLines={3} /> : null}
            {teacher.experiences.map((e, i) => (
              <ListItem key={i} title={e.position || e.institute} subtitle={[e.position ? e.institute : "", e.time, e.description].filter(Boolean).join("\n")} titleLines={3} subtitleLines={10} />
            ))}
          </ListGroup>
        </Section>
      ) : null}

      {teacher.qualifications.length > 0 ? (
        <Section title={tr("শিক্ষাগত যোগ্যতা", "Qualifications")}>
          <ListGroup inset={16}>
            {teacher.qualifications.map((q, i) => (
              <ListItem key={i} title={q.degree || q.institute} subtitle={[q.degree ? q.institute : "", q.passingYear ? String(q.passingYear) : ""].filter(Boolean).join(", ")} titleLines={3} subtitleLines={3} />
            ))}
          </ListGroup>
        </Section>
      ) : null}

      {teacher.achievements.length > 0 ? (
        <Section title={tr("অর্জন", "Achievements")}>
          <ListGroup inset={16}>
            {teacher.achievements.map((a, i) => (
              <ListItem key={i} title={a.title} subtitle={[a.year, a.description].filter(Boolean).join("\n")} titleLines={3} subtitleLines={8} />
            ))}
          </ListGroup>
        </Section>
      ) : null}

      {teacher.impact ? (
        <Section title={tr("শিক্ষার্থীদের জন্য যা করেছেন", "Impact")}>
          <Card>
            <T color="muted">{teacher.impact}</T>
          </Card>
        </Section>
      ) : null}

      {female ? <Banner tone="gold" message={tr("পর্দার প্রতি সম্মান রেখে আমরা মহিলা শিক্ষকদের ছবি দেখাই না।", "Out of respect for modesty, we do not show photos of our female teachers.")} /> : null}
    </View>
  );
}

function PortfolioSkeleton() {
  return (
    <View style={{ gap: 14, alignItems: "center", paddingTop: 6 }} accessibilityLabel="Loading the teacher's profile">
      <Skeleton width={88} height={88} rounded={44} />
      <Skeleton width={190} height={22} />
      <Skeleton height={90} rounded={18} />
      <Skeleton height={130} rounded={18} />
    </View>
  );
}

function ProfileBody({ teacherId }: { teacherId: string }) {
  const { data, loading, error, retry } = useFetch<{ success?: boolean; data?: TrialTeacherProfile }>(`/api/trial-portal/teachers/${teacherId}`, undefined, { refetchOnFocus: false });
  if (data?.data) return <TeacherPortfolio teacher={data.data} />;
  if (error && !loading) return <ErrorState compact message={error} onRetry={retry} />;
  return <PortfolioSkeleton />;
}

/** A trial teacher's portfolio, as the trial portal may show it (no staff ID, contacts or female teachers' photos) */
export function TeacherProfileSheet({ teacherId, onClose }: { teacherId: string | null; onClose: () => void }) {
  const present = useSheetPresence(teacherId !== null);
  const [shown, setShown] = React.useState(teacherId);
  if (teacherId && teacherId !== shown) setShown(teacherId);
  return (
    <Sheet visible={teacherId !== null} onClose={onClose} title="Your teacher" full>
      {present && shown ? <ProfileBody teacherId={shown} /> : null}
    </Sheet>
  );
}

/** What was said about a trial, or by whom, on a quiet ground inside a card */
export function Quote({ title, right, children }: { title: string; right?: React.ReactNode; children?: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 6, padding: 14, borderRadius: radius.md, backgroundColor: c.surfaceAlt }}>
      <Row justify="space-between" gap={10}>
        <T variant="smallStrong" color="muted" style={{ flexShrink: 1 }}>
          {title}
        </T>
        {right}
      </Row>
      {children}
    </View>
  );
}
