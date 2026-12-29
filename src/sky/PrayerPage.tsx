import React, { useState } from "react";
import { Pressable, View } from "react-native";

import { useNow } from "@/lib/hooks";
import { calculatePrayerTimes, type PrayerTimeSchedule } from "@/lib/islamic-data";
import { PRAYER_ORDER, nextPrayerAfter } from "@/screens/student/tools/prayer";
import { skyAt } from "@/sky/prayer-sky";
import { PRAYER_WORDS, prayerTimeText, timeLeftText, type PrayerLang } from "@/sky/prayer-words";
import { PrayerArc } from "@/sky/PrayerArc";
import { CitySheet } from "@/sky/PrayerSheet";
import { SkyPage } from "@/sky/SkyPage";
import { usePrayerCity } from "@/sky/usePrayerCity";
import { useTheme } from "@/theme/ThemeContext";
import { Icon, PAGE, T } from "@/ui";

/** How far the list of prayers reaches up over the horizon */
const OVERLAP = 54;

function PrayerRow({ name, next, schedule, lang }: { name: keyof PrayerTimeSchedule; next: boolean; schedule: PrayerTimeSchedule; lang: PrayerLang }) {
  const { c } = useTheme();
  const words = PRAYER_WORDS[name];
  const time = prayerTimeText(schedule[name], lang);
  return (
    <View
      accessible
      accessibilityLabel={`${words[lang]} ${time}${next ? (lang === "bn" ? ", পরের ওয়াক্ত" : ", next") : ""}`}
      style={{ flexDirection: "row", alignItems: "center", gap: 14, minHeight: 52, paddingHorizontal: 16, borderRadius: 18, backgroundColor: next ? c.primarySoft : "transparent" }}
    >
      <Icon name={words.icon} size={22} color={next ? c.primary : c.textFaint} weight={next ? "fill" : "regular"} />
      <T variant="bodyStrong" color={next ? "primary" : "text"} style={{ flex: 1 }}>
        {words[lang]}
      </T>
      <T variant="bodyStrong" color={next ? "primary" : "muted"}>
        {time}
      </T>
    </View>
  );
}

/**
 * Prayer times: the sky of this hour with the time left to the next prayer, the sun on its arc, and today's times
 * for the chosen city. `children` is what follows on the page.
 */
export function PrayerPage({ title, lang = "en", children }: { title: string; lang?: PrayerLang; children?: React.ReactNode }) {
  const now = useNow(1000);
  const city = usePrayerCity();
  const { c } = useTheme();
  const [cityOpen, setCityOpen] = useState(false);
  const schedule = calculatePrayerTimes(city.lat, city.lng, now);
  const state = skyAt(schedule, now);
  const { nextPrayer, secondsLeft } = nextPrayerAfter(schedule, now);
  const words = PRAYER_WORDS[nextPrayer.key];

  return (
    <SkyPage
      sky={state.sky}
      overlap={OVERLAP}
      bangla={lang === "bn"}
      over={<CitySheet visible={cityOpen} onClose={() => setCityOpen(false)} bangla={lang === "bn"} />}
      header={
        <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44, paddingHorizontal: PAGE }}>
            <T variant="h1" color="onDark" numberOfLines={1} accessibilityRole="header" style={{ flex: 1 }}>
              {title}
            </T>
            <Pressable
              onPress={() => setCityOpen(true)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={lang === "bn" ? `শহর: ${city.name}। বদলাতে চাপুন` : `City: ${city.name}, ${city.country}. Tap to change`}
              style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 6, height: 38, maxWidth: "48%", paddingHorizontal: 13, borderRadius: 19, backgroundColor: pressed ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.16)" })}
            >
              <Icon name="map-pin" size={17} color="#FFFFFF" weight="fill" />
              <T variant="smallStrong" color="onDark" numberOfLines={1} style={{ flexShrink: 1 }}>
                {city.name}
              </T>
            </Pressable>
          </View>
          <View style={{ alignItems: "center", gap: 2, paddingTop: 16, paddingBottom: 10, paddingHorizontal: PAGE }}>
            <T color="onDarkMuted">{lang === "bn" ? `${words.bnOf} বাকি` : `${words.en} in`}</T>
            <T color="onDark" weight="700" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 50, lineHeight: lang === "bn" ? 72 : 60 }}>
              {timeLeftText(secondsLeft, lang)}
            </T>
          </View>
          <PrayerArc schedule={schedule} state={state} lang={lang} labels={false} />
        </>
      }
    >
      <View style={{ backgroundColor: c.surface, borderRadius: 24, paddingVertical: 4 }}>
        {PRAYER_ORDER.map((slot) => (
          <PrayerRow key={slot.key} name={slot.key} next={slot.key === nextPrayer.key} schedule={schedule} lang={lang} />
        ))}
      </View>
      {children}
    </SkyPage>
  );
}
