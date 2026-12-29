import React from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { SKIES, type SkyName } from "@/theme/sky";
import { useTheme } from "@/theme/ThemeContext";

/** The dark theme sees the same sky a little dimmer, so a noon horizon does not glare next to a dark page */
const DIM = "rgba(7,15,39,0.3)";

/** The painted sky. Text on it is white in both themes. */
export function SkyGround({ sky, style, children }: { sky: SkyName; style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const { isDark } = useTheme();
  const { colors, stops } = SKIES[sky];
  return (
    <LinearGradient colors={colors} locations={stops} style={style}>
      {isDark && sky !== "isha" ? <LinearGradient colors={[DIM, DIM]} style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }} pointerEvents="none" /> : null}
      {children}
    </LinearGradient>
  );
}
