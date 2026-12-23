import React, { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { openWhatsApp } from "@/lib/device";
import { useFetch } from "@/lib/hooks";
import { useNav } from "@/navigation/nav";
import type { RouteName, RouteParams } from "@/navigation/routes";
import { useGuestLang } from "@/screens/guest/GuestLang";
import { TRIAL_WHATSAPP, openCourses, type PublicCourse } from "@/screens/guest/trial-signup";
import { GradientIcon } from "@/screens/student/dashboard/parts";
import PrayerTimesCompact from "@/screens/student/dashboard/PrayerTimesCompact";
import type { GradientName } from "@/theme/palette";
import { useTheme } from "@/theme/ThemeContext";
import { Button, Card, ErrorState, GradientCard, IconChip, ListItem, MIcon, Row, Screen, SectionHeader, SkeletonList, T, TileGrid, type MIconName } from "@/ui";

interface Tile {
  route: RouteName;
  params?: RouteParams;
  icon: MIconName;
  gradient: GradientName;
  bn: string;
  en: string;
}

const TILES: Tile[] = [
  { route: "GuestQuran", icon: "book-open-page-variant", gradient: "blue", bn: "কুরআন তেলাওয়াত", en: "Qur'an recitation" },
  { route: "GuestPrayer", icon: "mosque", gradient: "emerald", bn: "নামাজের সময়", en: "Prayer times" },
  { route: "GuestDuas", params: { tab: "duas" }, icon: "hands-pray", gradient: "amber", bn: "দৈনন্দিন দোয়া", en: "Daily du'as" },
  { route: "GuestDuas", params: { tab: "masala" }, icon: "comment-question-outline", gradient: "violet", bn: "মাসলা-মাসায়েল", en: "Masala (Q&A)" },
];

/** The first page for visitors: the next prayer, the free Islamic tools, and the way into a free trial class */
export default function GuestHomeScreen() {
  const { c } = useTheme();
  const nav = useNav();
  const { tr } = useGuestLang();
  const { data, loading, error, refreshing, refresh, retry } = useFetch<{ courses?: PublicCourse[] }>("/api/courses", { limit: 50 }, { refetchOnFocus: false });
  const courses = openCourses(data?.courses);

  // The prayer card reads the chosen city when it mounts: made anew on return, it follows a city picked on the prayer tab
  const [visit, setVisit] = useState(0);
  useFocusEffect(useCallback(() => setVisit((n) => n + 1), []));

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <GradientCard gradient="navy" padding={18}>
        <View style={{ gap: 12 }}>
          <View style={{ gap: 4 }}>
            <T variant="h2" color="onDark" style={{ lineHeight: 30, letterSpacing: 0 }}>
              {tr("একটি ফ্রি ট্রায়াল ক্লাস নিন", "Take a free trial class")}
            </T>
            <T variant="small" color="onDarkMuted" style={{ lineHeight: 20 }}>
              {tr("অভিজ্ঞ শিক্ষকের সঙ্গে ওয়ান-টু-ওয়ান কুরআন, তাজবিদ ও আরবি। কোনো পেমেন্ট লাগবে না।", "One-to-one Qur'an, Tajweed and Arabic with an experienced teacher. No payment needed.")}
            </T>
          </View>
          <Button title={tr("ফ্রি ট্রায়াল বুক করুন", "Book a free trial")} icon="calendar" variant="gold" size="lg" block onPress={() => nav.go("GuestTrial", { mode: "book" })} />
          <Pressable onPress={() => nav.go("GuestTrial", { mode: "account" })} accessibilityRole="button" hitSlop={6} style={{ alignSelf: "center", minHeight: 32, justifyContent: "center" }}>
            <T variant="smallStrong" color="onDark">
              {tr("শুধু ট্রায়াল অ্যাকাউন্ট খুলুন", "Only create a trial account")} →
            </T>
          </Pressable>
        </View>
      </GradientCard>

      <PrayerTimesCompact key={visit} />

      <TileGrid columns={2} gap={12}>
        {TILES.map((tile) => (
          <Card key={tile.en} padding={14} onPress={() => nav.go(tile.route, tile.params && { ...tile.params })} style={{ flex: 1 }}>
            <View style={{ gap: 10 }}>
              <GradientIcon mIcon={tile.icon} gradient={tile.gradient} />
              <T variant="bodyStrong" style={{ lineHeight: 22 }}>
                {tr(tile.bn, tile.en)}
              </T>
            </View>
          </Card>
        ))}
      </TileGrid>

      <View style={{ gap: 10 }}>
        <SectionHeader icon="book-open" title={tr("আমাদের কোর্স", "Our courses")} subtitle={tr("যেকোনো কোর্স ফ্রি ট্রায়ালে দেখে নিন", "Try any of them with a free class")} />
        {!data && loading ? (
          <SkeletonList count={3} lines={1} />
        ) : !data && error ? (
          <Card>
            <ErrorState compact title={tr("কোর্সের তালিকা আনা যায়নি", "Could not load the courses")} message={error} onRetry={retry} />
          </Card>
        ) : courses.length ? (
          <Card padding={0}>
            {courses.map((course, i) => (
              <ListItem
                key={course._id}
                title={course.title}
                left={<IconChip icon="book" tone="primary" size={34} />}
                onPress={() => nav.go("GuestTrial", { mode: "book", courseId: course._id })}
                style={i ? { borderTopWidth: 1, borderTopColor: c.border } : undefined}
              />
            ))}
          </Card>
        ) : null}
      </View>

      <Card onPress={() => void openWhatsApp(TRIAL_WHATSAPP, "Assalamu Alaikum, I would like to know more about Fajr Academy.")}>
        <Row gap={12}>
          <MIcon name="whatsapp" size={26} color={c.success} />
          <View style={{ flex: 1 }}>
            <T variant="bodyStrong">{tr("কোনো প্রশ্ন আছে?", "Any questions?")}</T>
            <T variant="small" color="muted">
              {tr("হোয়াটসঅ্যাপে আমাদের সঙ্গে কথা বলুন", "Talk to us on WhatsApp")}
            </T>
          </View>
        </Row>
      </Card>
    </Screen>
  );
}
