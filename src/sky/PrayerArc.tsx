import React, { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Polyline } from "react-native-svg";

import { banglaDigits, formatTime12 } from "@/lib/format";
import type { PrayerTimeSchedule } from "@/lib/islamic-data";
import { ARC_PRAYERS, type SkyState } from "@/sky/prayer-sky";
import { PRAYER_WORDS } from "@/sky/prayer-words";
import { PressScale, T } from "@/ui";

const HEIGHT = 96;

/** "05:19" as "5:19": the prayer's name already says which half of the day it is */
const short = (time: string) => formatTime12(time).replace(/\s*[AP]M$/i, "");

interface PrayerArcProps {
  schedule: PrayerTimeSchedule;
  state: SkyState;
  lang?: "en" | "bn";
  /** The names and times under the arc (off where the page lists them anyway) */
  labels?: boolean;
  onPress?: () => void;
}

/** The sun (or the moon) on its way over the five prayers of the day. White on the sky, in both themes. */
export function PrayerArc({ schedule, state, lang = "en", labels = true, onPress }: PrayerArcProps) {
  const [width, setWidth] = useState(0);
  const x = (i: number) => (width * (i + 0.5)) / 5;
  const y = (i: number) => 22 + 13.5 * (i - 2) ** 2;
  const line = Array.from({ length: 41 }, (_, k) => -0.5 + (k * 5) / 40)
    .map((i) => `${x(i).toFixed(1)},${y(i).toFixed(1)}`)
    .join(" ");
  const spoken = ARC_PRAYERS.map((key) => `${PRAYER_WORDS[key][lang]} ${formatTime12(schedule[key])}`).join(", ");

  const body = (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} accessible accessibilityLabel={spoken} style={{ gap: 4 }}>
      {width > 0 ? (
        <Svg width={width} height={HEIGHT}>
          <Polyline points={line} fill="none" stroke="#FFFFFF" strokeOpacity={0.42} strokeWidth={1.5} />
          {ARC_PRAYERS.map((key, i) => (
            <Circle key={key} cx={x(i)} cy={y(i)} r={i === state.current ? 4 : 3} fill="#FFFFFF" fillOpacity={i === state.current ? 1 : 0.7} />
          ))}
          <Circle cx={x(state.position)} cy={y(state.position)} r={state.moon ? 17 : 20} fill={state.moon ? "#FFFFFF" : "#FFD48A"} fillOpacity={state.moon ? 0.14 : 0.24} />
          <Circle cx={x(state.position)} cy={y(state.position)} r={state.moon ? 9 : 10} fill={state.moon ? "#F4F1E4" : "#FFD48A"} />
        </Svg>
      ) : (
        <View style={{ height: HEIGHT }} />
      )}
      {labels ? (
        <View style={{ flexDirection: "row" }}>
          {ARC_PRAYERS.map((key, i) => {
            const on = i === state.current;
            const time = short(schedule[key]);
            return (
              <View key={key} style={{ flex: 1, alignItems: "center" }}>
                <T variant={on ? "smallStrong" : "small"} color={on ? "onDark" : "onDarkMuted"} numberOfLines={1}>
                  {PRAYER_WORDS[key][lang]}
                </T>
                <T variant={on ? "smallStrong" : "small"} color={on ? "onDark" : "onDarkMuted"} numberOfLines={1}>
                  {lang === "bn" ? banglaDigits(time) : time}
                </T>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );

  if (!onPress) return body;
  return (
    <PressScale onPress={onPress} scaleTo={0.985} accessibilityRole="button" accessibilityLabel={`${lang === "bn" ? "নামাজের সময়" : "Prayer times"}: ${spoken}`}>
      {body}
    </PressScale>
  );
}
