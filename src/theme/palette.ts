/**
 * The app's colours: the night and the gold of the academy's logo, a calm blue for actions, and quiet page colours.
 * Every screen reads colours from here (through useTheme) so light and dark both work. The skies of the home pages
 * are in src/theme/sky.ts.
 */

export interface Palette {
  /** Page background (also behind the cards of a sheet) */
  bg: string;
  /** Cards, inputs, round header buttons */
  surface: string;
  /** A quieter surface: tracks, wells, skeletons, secondary buttons */
  surfaceAlt: string;
  /** Hairlines between rows, input borders */
  border: string;
  borderStrong: string;

  text: string;
  textMuted: string;
  textFaint: string;
  /** Text on the sky, on night blue and on photos (the same in both themes) */
  onDark: string;
  onDarkMuted: string;

  /** Night blue, for the one dark card a page may have */
  navy: string;
  navyDeep: string;
  gold: string;
  goldSoft: string;
  goldText: string;

  /** Main action colour */
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  primaryText: string;
  /** Text and icons on a solid primary, success, warning, danger or violet background (dark in the dark theme, where those are light) */
  onPrimary: string;

  success: string;
  successSoft: string;
  successText: string;
  warning: string;
  warningSoft: string;
  warningText: string;
  danger: string;
  dangerSoft: string;
  dangerText: string;
  info: string;
  infoSoft: string;
  infoText: string;
  violet: string;
  violetSoft: string;
  violetText: string;
  neutralSoft: string;
  neutralText: string;

  tabBar: string;
  inputBg: string;
  placeholder: string;
  skeleton: string;
  overlay: string;
  shadow: string;
}

export const lightPalette: Palette = {
  bg: "#F3F5FB",
  surface: "#FFFFFF",
  surfaceAlt: "#E8ECF6",
  border: "#DCE2EF",
  borderStrong: "#C3CCE0",

  text: "#0E1B42",
  textMuted: "#465273",
  textFaint: "#626D8E",
  onDark: "#FFFFFF",
  onDarkMuted: "rgba(255,255,255,0.84)",

  navy: "#0B1A45",
  navyDeep: "#071233",
  gold: "#DFB76C",
  goldSoft: "#FAF0DC",
  goldText: "#7E5A12",

  primary: "#2343B8",
  primaryPressed: "#1B3594",
  primarySoft: "#E6EBFB",
  primaryText: "#2343B8",
  onPrimary: "#FFFFFF",

  success: "#0F7551",
  successSoft: "#DFF3EA",
  successText: "#0F7551",
  warning: "#94580A",
  warningSoft: "#FCEFD8",
  warningText: "#94580A",
  danger: "#C2343C",
  dangerSoft: "#FCE6E6",
  dangerText: "#C2343C",
  info: "#2343B8",
  infoSoft: "#E6EBFB",
  infoText: "#2343B8",
  violet: "#4B3F85",
  violetSoft: "#ECE9F7",
  violetText: "#4B3F85",
  neutralSoft: "#E8ECF6",
  neutralText: "#465273",

  tabBar: "#FFFFFF",
  inputBg: "#FFFFFF",
  placeholder: "#626D8E",
  skeleton: "#E1E6F2",
  overlay: "rgba(7,15,39,0.56)",
  shadow: "#0B1A45",
};

export const darkPalette: Palette = {
  bg: "#070F27",
  surface: "#111C3D",
  surfaceAlt: "#1C2950",
  border: "#24325C",
  borderStrong: "#3A4A7A",

  text: "#F1F4FD",
  textMuted: "#B4BFDC",
  textFaint: "#8F9CC0",
  onDark: "#FFFFFF",
  onDarkMuted: "rgba(255,255,255,0.84)",

  navy: "#0B1A45",
  navyDeep: "#071233",
  gold: "#DFB76C",
  goldSoft: "#2E2A2A",
  goldText: "#EBCB8D",

  primary: "#8FA8FF",
  primaryPressed: "#7490F2",
  primarySoft: "#1D2C5E",
  primaryText: "#8FA8FF",
  onPrimary: "#0A1533",

  success: "#6FD3AC",
  successSoft: "#12352F",
  successText: "#6FD3AC",
  warning: "#F2BE74",
  warningSoft: "#352A22",
  warningText: "#F2BE74",
  danger: "#FF9A9C",
  dangerSoft: "#3B1E30",
  dangerText: "#FF9A9C",
  info: "#8FA8FF",
  infoSoft: "#1D2C5E",
  infoText: "#8FA8FF",
  violet: "#C2B8F5",
  violetSoft: "#2A2654",
  violetText: "#C2B8F5",
  neutralSoft: "#1C2950",
  neutralText: "#B4BFDC",

  tabBar: "#0C1633",
  inputBg: "#111C3D",
  placeholder: "#8F9CC0",
  skeleton: "#1C2950",
  overlay: "rgba(2,6,18,0.7)",
  shadow: "#000000",
};

/** Deep, nearly flat grounds for the few cards that carry white text (the same in light and dark) */
export const gradients = {
  blue: ["#2343B8", "#1D3A9F"],
  violet: ["#4B3F85", "#3F3572"],
  emerald: ["#0F7551", "#0C6144"],
  amber: ["#94580A", "#7C4908"],
  rose: ["#B0303A", "#962831"],
  sky: ["#2A63A8", "#1F4E88"],
  navy: ["#0B1A45", "#10235A"],
  navyDeep: ["#0B1A45", "#0B1A45"],
  gold: ["#DFB76C", "#D3A758"],
  slate: ["#465273", "#37415C"],
} as const satisfies Record<string, readonly [string, string]>;

export type GradientName = keyof typeof gradients;

/** The tones a badge, banner or icon can take */
export type Tone = "primary" | "success" | "warning" | "danger" | "info" | "violet" | "gold" | "neutral";

export function toneColors(c: Palette, tone: Tone): { fg: string; bg: string; solid: string } {
  switch (tone) {
    case "success":
      return { fg: c.successText, bg: c.successSoft, solid: c.success };
    case "warning":
      return { fg: c.warningText, bg: c.warningSoft, solid: c.warning };
    case "danger":
      return { fg: c.dangerText, bg: c.dangerSoft, solid: c.danger };
    case "info":
      return { fg: c.infoText, bg: c.infoSoft, solid: c.info };
    case "violet":
      return { fg: c.violetText, bg: c.violetSoft, solid: c.violet };
    case "gold":
      return { fg: c.goldText, bg: c.goldSoft, solid: c.goldText };
    case "neutral":
      return { fg: c.neutralText, bg: c.neutralSoft, solid: c.textMuted };
    default:
      return { fg: c.primaryText, bg: c.primarySoft, solid: c.primary };
  }
}

/** sm: badges and small wells; md: buttons and inputs; lg: cards; xl: the one leading card of a page */
export const radius = { sm: 10, md: 14, lg: 18, xl: 24, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
