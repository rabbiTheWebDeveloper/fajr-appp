import type { TextStyle } from "react-native";
import { useFonts } from "expo-font";

/**
 * The app's typefaces: Anek Bangla for everything (Bangla and English share one set of shapes) and Amiri for Arabic.
 * Android picks a font file by its name and not by `fontWeight`, so each weight has a name of its own; the Text and
 * TextInput of "@/ui" turn `fontWeight` into the right one.
 */
export const FONT = {
  regular: "AnekBangla-Regular",
  medium: "AnekBangla-Medium",
  semibold: "AnekBangla-SemiBold",
  bold: "AnekBangla-Bold",
  arabic: "Amiri-Regular",
} as const;

export const ICON_FONT = { regular: "Phosphor", bold: "Phosphor-Bold", fill: "Phosphor-Fill" } as const;

export const ICON_FILES = {
  regular: require("../../assets/fonts/Phosphor.ttf"),
  bold: require("../../assets/fonts/Phosphor-Bold.ttf"),
  fill: require("../../assets/fonts/Phosphor-Fill.ttf"),
} as const;

const FILES = {
  [FONT.regular]: require("../../assets/fonts/AnekBangla-Regular.ttf"),
  [FONT.medium]: require("../../assets/fonts/AnekBangla-Medium.ttf"),
  [FONT.semibold]: require("../../assets/fonts/AnekBangla-SemiBold.ttf"),
  [FONT.bold]: require("../../assets/fonts/AnekBangla-Bold.ttf"),
  [FONT.arabic]: require("../../assets/fonts/Amiri-Regular.ttf"),
  [ICON_FONT.regular]: ICON_FILES.regular,
  [ICON_FONT.bold]: ICON_FILES.bold,
  [ICON_FONT.fill]: ICON_FILES.fill,
};

/** True once the fonts are in place, or could not be loaded: the app then opens with the phone's own font */
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts(FILES);
  return loaded || !!error;
}

export function fontForWeight(weight: TextStyle["fontWeight"]): string {
  const n = weight === "bold" ? 700 : Number(weight) || 400;
  if (n >= 700) return FONT.bold;
  if (n >= 600) return FONT.semibold;
  if (n >= 500) return FONT.medium;
  return FONT.regular;
}
