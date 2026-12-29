import React from "react";
import { View } from "react-native";

import { useTheme } from "@/theme/ThemeContext";
import { Avatar, T } from "@/ui/core";

export interface PodiumPlace {
  key: string;
  name: string;
  /** What to call them when it is not their name ("You") */
  label?: string;
  avatar?: string | null;
  /** What earned the place, as it should read ("98", "95.5") */
  score: string;
  /** The number to show when it is not simply first, second, third (two who share a place) */
  rank?: number;
}

const STEP: Record<1 | 2 | 3, number> = { 1: 112, 2: 84, 3: 66 };

function Place({ place, rank: stand }: { place: PodiumPlace; rank: 1 | 2 | 3 }) {
  const { c } = useTheme();
  const rank = place.rank ?? stand;
  const gold = rank === 1;
  return (
    <View accessible accessibilityLabel={`Number ${rank}, ${place.label ?? place.name}, ${place.score}`} style={{ flex: 1, maxWidth: 140, alignItems: "center", gap: 6 }}>
      <Avatar uri={place.avatar} name={place.name} size={gold ? 68 : 56} />
      <T variant="smallStrong" center numberOfLines={2}>
        {place.label ?? place.name}
      </T>
      <View style={{ alignSelf: "stretch", height: STEP[rank === 1 ? 1 : rank === 2 ? 2 : 3], alignItems: "center", justifyContent: "center", borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: gold ? c.gold : c.surfaceAlt }}>
        <T variant="h1" color={gold ? c.navy : "text"}>
          {rank}
        </T>
        <T variant="smallStrong" color={gold ? c.navy : "muted"}>
          {place.score}
        </T>
      </View>
    </View>
  );
}

/** The first three: second, first, third, as they stand on a winners' podium */
export function Podium({ places }: { places: PodiumPlace[] }) {
  const [first, second, third] = places;
  if (!first) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 8 }}>
      {second ? <Place place={second} rank={2} /> : null}
      <Place place={first} rank={1} />
      {third ? <Place place={third} rank={3} /> : null}
    </View>
  );
}
