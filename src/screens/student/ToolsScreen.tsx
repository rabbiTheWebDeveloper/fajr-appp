import React from "react";

import { PRACTICE_SURAHS } from "@/lib/islamic-data";
import { academyClock } from "@/lib/student-dashboard-shared";
import { useNav, useRouteParams } from "@/navigation/nav";
import { DuaList, duaOfDay } from "@/screens/student/tools/DuaList";
import QuranPracticePlayer from "@/screens/student/tools/QuranPracticePlayer";
import { PrayerPage } from "@/sky/PrayerPage";
import { useTheme } from "@/theme/ThemeContext";
import { Icon, ListGroup, ListItem, Screen, Section, Text } from "@/ui";

/** The Ibadah tab: prayer times, and the way to Qur'an practice and the daily du'as */
export default function StudentToolsScreen() {
  const { c } = useTheme();
  const nav = useNav();
  const dua = duaOfDay(academyClock().dayOfYear);

  return (
    <PrayerPage title="Ibadah">
      <Section title="Practise the Qur'an">
        <ListGroup>
          {PRACTICE_SURAHS.map((surah) => (
            <ListItem
              key={surah.number}
              left={<Icon name="play-circle" size={26} weight="fill" color={c.primary} />}
              title={surah.nameEnglish}
              subtitle={`${surah.meaning}, ${surah.versesCount} ayahs`}
              onPress={() => nav.go("StudentQuran", { surah: surah.number })}
              right={<Text style={{ fontSize: 22, lineHeight: 40, color: c.text }}>{surah.nameArabic}</Text>}
            />
          ))}
        </ListGroup>
      </Section>
      <Section title="Du'a">
        <ListGroup>
          <ListItem icon="hands-praying" title={dua.title} subtitle="Du'a for today" onPress={() => nav.go("StudentDuas")} />
          <ListItem icon="book" title="All daily du'as" subtitle="With their meaning and how to say them" onPress={() => nav.go("StudentDuas")} />
        </ListGroup>
      </Section>
    </PrayerPage>
  );
}

/** Opened from Ibadah and the home page, with the number of the surah to start with */
export function StudentQuranScreen() {
  const params = useRouteParams<{ surah: number }>();
  return <QuranPracticePlayer surahNumber={params.surah} />;
}

export function StudentDuasScreen() {
  return (
    <Screen>
      <DuaList dayIndex={academyClock().dayOfYear} />
    </Screen>
  );
}
