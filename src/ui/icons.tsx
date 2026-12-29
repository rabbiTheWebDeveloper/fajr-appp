import React from "react";
import type { StyleProp, TextStyle } from "react-native";
import createIconSet from "@expo/vector-icons/createIconSet";

import { ICON_FILES, ICON_FONT } from "@/theme/fonts";
import { useTheme } from "@/theme/ThemeContext";
import { GLYPHS } from "@/ui/glyphs";

export type IconName = keyof typeof GLYPHS;
export type IconWeight = keyof typeof ICON_FONT;

const SETS = {
  regular: createIconSet(GLYPHS, ICON_FONT.regular, ICON_FILES.regular),
  bold: createIconSet(GLYPHS, ICON_FONT.bold, ICON_FILES.bold),
  fill: createIconSet(GLYPHS, ICON_FONT.fill, ICON_FILES.fill),
};

/** Glyphs that read as a solid shape: a brand mark, a prize, a flame */
const SOLID: ReadonlySet<IconName> = new Set<IconName>(["whatsapp", "trophy", "crown", "fire", "sparkle", "star-four", "seal-check", "diamond", "quotes"]);
/** Small arrows and marks are drawn heavier, so they hold their own next to text */
const HEAVY: ReadonlySet<IconName> = new Set<IconName>(["chevron-down", "chevron-left", "chevron-right", "chevron-up", "chevrons-left", "chevrons-right", "check", "x", "plus", "minus", "arrow-left", "arrow-right"]);

interface IconProps {
  name: IconName;
  size?: number;
  /** Defaults to the body text colour */
  color?: string;
  /** "fill" for something that is on, chosen or done; "bold" beside heavy text; regular otherwise */
  weight?: IconWeight;
  style?: StyleProp<TextStyle>;
}

/** An icon of the app's family (Phosphor) */
export function Icon({ name, size = 20, color, weight, style }: IconProps) {
  const { c } = useTheme();
  const Glyph = SETS[weight ?? (SOLID.has(name) ? "fill" : HEAVY.has(name) ? "bold" : "regular")];
  return <Glyph name={name} size={size} color={color ?? c.text} style={style} />;
}
