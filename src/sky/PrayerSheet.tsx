import React from "react";
import { View } from "react-native";

import { tapFeedback } from "@/lib/device";
import { useNow } from "@/lib/hooks";
import { POPULAR_CITIES, calculatePrayerTimes } from "@/lib/islamic-data";
import { nextPrayerAfter } from "@/screens/student/tools/prayer";
import { PRAYER_WORDS, prayerTimeText, timeLeftText, type PrayerLang } from "@/sky/prayer-words";
import { choosePrayerCity, usePrayerCity } from "@/sky/usePrayerCity";
import { useTheme } from "@/theme/ThemeContext";
import { Icon, ListGroup, ListItem, Sheet, T } from "@/ui";

interface CitySheetProps {
  visible: boolean;
  onClose: () => void;
  bangla?: boolean;
}

/** The cities prayer times can be worked out for; the choice counts for the whole app */
export function CitySheet({ visible, onClose, bangla }: CitySheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} title={bangla ? "আপনার শহর" : "Choose a city"} subtitle={bangla ? "এই শহর অনুযায়ী ওয়াক্ত হিসাব করা হবে" : "Prayer times are worked out for this city"}>
      <CityList onChosen={onClose} />
    </Sheet>
  );
}

function CityList({ onChosen }: { onChosen?: () => void }) {
  const { c } = useTheme();
  const chosen = usePrayerCity();
  return (
    <ListGroup inset={16}>
      {POPULAR_CITIES.map((city) => {
        const on = city.name === chosen.name;
        return (
          <ListItem
            key={city.name}
            title={city.name}
            subtitle={city.country}
            accessibilityLabel={`${city.name}, ${city.country}${on ? ", chosen" : ""}`}
            onPress={() => {
              tapFeedback();
              choosePrayerCity(city);
              onChosen?.();
            }}
            right={on ? <Icon name="check" size={20} color={c.primary} /> : <View style={{ width: 20 }} />}
          />
        );
      })}
    </ListGroup>
  );
}

function NextPrayer({ bangla }: { bangla?: boolean }) {
  const now = useNow(1000);
  const city = usePrayerCity();
  const schedule = calculatePrayerTimes(city.lat, city.lng, now);
  const { nextPrayer, secondsLeft } = nextPrayerAfter(schedule, now);
  const lang: PrayerLang = bangla ? "bn" : "en";
  return (
    <View style={{ gap: 2 }}>
      <T variant="small" color="muted">
        {PRAYER_WORDS[nextPrayer.key][lang]}, {prayerTimeText(schedule[nextPrayer.key], lang)}
      </T>
      <T variant="h1">
        {bangla ? `আর ${timeLeftText(secondsLeft, lang)}` : `In ${timeLeftText(secondsLeft, lang)}`}
      </T>
    </View>
  );
}

/** What a tap on the arc opens: how long is left to the next prayer, and the city the times are for */
export function PrayerSheet({ visible, onClose, bangla }: CitySheetProps) {
  return (
    <Sheet visible={visible} onClose={onClose} title={bangla ? "নামাজের সময়" : "Prayer times"}>
      <NextPrayer bangla={bangla} />
      <CityList />
    </Sheet>
  );
}
