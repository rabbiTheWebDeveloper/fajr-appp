import React, { useCallback, useEffect, useState } from "react";
import * as Speech from "expo-speech";
import { useFocusEffect } from "@react-navigation/native";

import { academyInstant, academyDateKey } from "@/lib/format";
import { useRouteParams } from "@/navigation/nav";
import { useGuestLang } from "@/screens/guest/GuestLang";
import MasalaList from "@/screens/guest/MasalaList";
import { DuaList } from "@/screens/student/tools/DuaList";
import QuranPracticePlayer from "@/screens/student/tools/QuranPracticePlayer";
import { PrayerPage } from "@/sky/PrayerPage";
import { Screen, Segmented, SwitchView, T } from "@/ui";

/** The student portal's Islamic tools, one to a tab, open to everyone */

export function GuestPrayerScreen() {
  const { lang, tr } = useGuestLang();
  return (
    <PrayerPage title={tr("নামাজের সময়", "Prayer times")} lang={lang}>
      <T variant="small" color="muted">
        {tr("ওয়াক্তের সময় আপনার বেছে নেওয়া শহর অনুযায়ী হিসাব করা।", "The times are worked out for the city you chose.")}
      </T>
    </PrayerPage>
  );
}

export function GuestQuranScreen() {
  const { lang } = useGuestLang();
  return <QuranPracticePlayer lang={lang} />;
}

type DuasTab = "duas" | "masala";

export function GuestDuasScreen() {
  const { lang, tr } = useGuestLang();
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
          { value: "duas", label: tr("দোয়া", "Du'as") },
          { value: "masala", label: tr("মাসলা", "Masala") },
        ]}
      />
      <SwitchView index={tab === "duas" ? 0 : 1}>{tab === "duas" ? <DuaList dayIndex={today} bangla={lang === "bn"} /> : <MasalaList />}</SwitchView>
    </Screen>
  );
}
