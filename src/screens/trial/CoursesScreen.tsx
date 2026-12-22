import React, { useState } from "react";
import { Image, View } from "react-native";

import { useFetch } from "@/lib/hooks";
import type { TrialCourse } from "@/screens/trial/shared";
import { useTrial } from "@/screens/trial/TrialContext";
import { RequestTrialSheet } from "@/screens/trial/TrialSheets";
import { useTheme } from "@/theme/ThemeContext";
import { radius, type Tone } from "@/theme/palette";
import { Badge, Button, Card, EmptyState, ErrorState, Icon, Row, Screen, SkeletonList, T, toast } from "@/ui";

const LEVEL_TONE: Record<string, Tone> = { beginner: "success", intermediate: "warning", advanced: "danger" };

function CourseCard({ course, onTry }: { course: TrialCourse; onTry: () => void }) {
  const { c } = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const level = course.level ? course.level[0].toUpperCase() + course.level.slice(1) : "";
  return (
    <Card padding={0} style={{ overflow: "hidden" }}>
      <View style={{ height: 140, backgroundColor: c.navy, alignItems: "center", justifyContent: "center" }}>
        {course.thumbnail && !imageFailed ? (
          <Image source={{ uri: course.thumbnail }} resizeMode="cover" style={{ width: "100%", height: "100%" }} onError={() => setImageFailed(true)} accessibilityIgnoresInvertColors />
        ) : (
          <Icon name="book-open" size={44} color="rgba(223,183,108,0.7)" />
        )}
        {course.isPreferred ? (
          <View
            style={{
              position: "absolute",
              left: 12,
              top: 12,
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: radius.pill,
              backgroundColor: "rgba(255,255,255,0.95)",
            }}
          >
            <Icon name="heart" size={11} color="#e11d48" />
            <T variant="caption" color="#e11d48" weight="700">
              Your interest
            </T>
          </View>
        ) : null}
      </View>
      <View style={{ padding: 16, gap: 12 }}>
        <View style={{ gap: 4 }}>
          <T variant="title">{course.title}</T>
          {course.description ? (
            <T variant="small" color="muted" numberOfLines={3}>
              {course.description}
            </T>
          ) : null}
        </View>
        <Row gap={6} wrap>
          {level ? <Badge label={level} tone={LEVEL_TONE[course.level] ?? "success"} icon="bar-chart-2" /> : null}
          {course.language ? <Badge label={course.language} tone="neutral" icon="globe" /> : null}
          {course.activeStudents > 0 ? <Badge label={`${course.activeStudents} learning now`} tone="primary" icon="users" /> : null}
        </Row>
        <Button title="Try this course" icon="calendar" variant="outline" block onPress={onTry} />
      </View>
    </Card>
  );
}

/** Everything the academy teaches; any course can be tried with a free trial class */
export default function TrialCoursesScreen() {
  const { reloadMe } = useTrial();
  const { data, loading, refreshing, error, refresh, retry } = useFetch<{ success?: boolean; items?: TrialCourse[] }>("/api/trial-portal/courses");
  const [trialFor, setTrialFor] = useState<string | null>(null);
  const items = data?.items ?? [];

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <View style={{ gap: 4 }}>
        <T variant="h1">Our courses</T>
        <T variant="small" color="muted">
          Everything you can learn at Fajr Academy. Try any of them with a free trial class.
        </T>
      </View>

      {!data && loading ? (
        <SkeletonList count={3} lines={3} />
      ) : !data && error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState compact icon="book-open" title="Courses are coming soon" message="Our course list is being updated. Please check back shortly or ask our team." />
        </Card>
      ) : (
        <View style={{ gap: 14 }}>
          {items.map((course) => (
            <CourseCard key={course._id} course={course} onTry={() => setTrialFor(course._id)} />
          ))}
        </View>
      )}

      <RequestTrialSheet
        visible={trialFor !== null}
        defaultCourseId={trialFor}
        onClose={() => setTrialFor(null)}
        onSent={(message) => {
          toast.success(message);
          void reloadMe();
        }}
      />
    </Screen>
  );
}
