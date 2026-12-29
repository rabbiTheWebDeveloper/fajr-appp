import React, { useState } from "react";
import { Image, View } from "react-native";

import { useFetch } from "@/lib/hooks";
import type { TrialCourse } from "@/screens/trial/shared";
import { useTrial } from "@/screens/trial/TrialContext";
import { RequestTrialSheet } from "@/screens/trial/TrialSheets";
import { Badge, Button, Card, EmptyState, ErrorState, Row, Screen, SkeletonList, T, toast } from "@/ui";

function CourseCard({ course, onTry }: { course: TrialCourse; onTry: () => void }) {
  const [imageFailed, setImageFailed] = useState(false);
  const level = course.level ? course.level[0].toUpperCase() + course.level.slice(1) : "";
  const facts = [level, course.language, course.activeStudents > 0 ? `${course.activeStudents} learning now` : ""].filter(Boolean).join(", ");
  return (
    <Card padding={0} style={{ overflow: "hidden" }}>
      {course.thumbnail && !imageFailed ? <Image source={{ uri: course.thumbnail }} resizeMode="cover" style={{ width: "100%", height: 140 }} onError={() => setImageFailed(true)} accessibilityIgnoresInvertColors /> : null}
      <View style={{ padding: 16, gap: 12 }}>
        <Row justify="space-between" gap={10}>
          <T variant="h2" style={{ flex: 1 }}>
            {course.title}
          </T>
          {course.isPreferred ? <Badge label="Your interest" tone="gold" icon="star" /> : null}
        </Row>
        {course.description ? (
          <T color="muted" numberOfLines={3}>
            {course.description}
          </T>
        ) : null}
        <Row justify="space-between" gap={12}>
          <T variant="small" color="faint" style={{ flex: 1 }}>
            {facts}
          </T>
          <Button title="Try this course" variant="soft" size="sm" onPress={onTry} />
        </Row>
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
      <T color="muted">Try any of them with a free class.</T>

      {!data && loading ? (
        <SkeletonList count={3} lines={3} />
      ) : !data && error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : items.length === 0 ? (
        <EmptyState icon="book-open" title="Courses are coming soon" message="Our course list is being updated. Please check back shortly or ask our team." />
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
