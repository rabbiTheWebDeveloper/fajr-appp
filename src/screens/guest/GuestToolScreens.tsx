import React, { useCallback, useEffect, useState } from "react";
import * as Speech from "expo-speech";
import { useFocusEffect } from "@react-navigation/native";

import { academyInstant, academyDateKey } from "@/lib/format";
import { useRouteParams } from "@/navigation/nav";
import { useGuestLang } from "@/screens/guest/GuestLang";
import MasalaList from "@/screens/guest/MasalaList";
import DailyDuaCard from "@/screens/student/tools/DailyDuaCard";
import PrayerTimesCard from "@/screens/student/tools/PrayerTimesCard";
import QuranPracticePlayer from "@/screens/student/tools/QuranPracticePlayer";
import { Screen, Segmented, SwitchView } from "@/ui";

/** The student portal's Islamic tools, one to a tab, open to everyone */

export function GuestPrayerScreen() {
  return (
    <Screen>
      <PrayerTimesCard />
    </Screen>
  );
}

export function GuestQuranScreen() {
  return (
    <Screen>
      <QuranPracticePlayer />
    </Screen>
  );
}

type DuasTab = "duas" | "masala";

export function GuestDuasScreen() {
  const { tr } = useGuestLang();
  const params = useRouteParams<{ tab: DuasTab }>();
  const [tab, setTab] = useState<DuasTab>(params.tab ?? "duas");
  const today = Math.floor(academyInstant(academyDateKey()).getTime() / 86_400_000);

  // The tab stays mounted, so opening it again from a home tile only changes the params (a new object each time)
  useEffect(() => {
    if (params.tab) setTab(params.tab);
  }, [params]);

  // A du'a being read aloud stops when the visitor goes to another tab
  useFocusEffect(
    useCallback(() => {
      return () => {
        Speech.stop().catch(() => {});
      };
    }, [])
  );

  return (
    <Screen>
      <Segmented<DuasTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: "duas", label: tr("দোয়া", "Du'as"), icon: "star" },
          { value: "masala", label: tr("মাসলা", "Masala"), icon: "help-circle" },
        ]}
      />
      <SwitchView index={tab === "duas" ? 0 : 1}>{tab === "duas" ? <DailyDuaCard dayIndex={today} /> : <MasalaList />}</SwitchView>
    </Screen>
  );
}
