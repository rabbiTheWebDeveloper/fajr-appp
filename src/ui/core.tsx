import React from "react";
import { ActivityIndicator, Image, View, type ImageStyle, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { useTheme } from "@/theme/ThemeContext";
import { gradients, radius, toneColors, type GradientName, type Palette, type Tone } from "@/theme/palette";
import { Icon, type IconName, type IconWeight } from "@/ui/icons";
import { PressScale } from "@/ui/motion";
import { Text } from "@/ui/text";

/* ───────────────────────── Text ───────────────────────── */

type Variant = "display" | "h1" | "h2" | "title" | "body" | "bodyStrong" | "small" | "smallStrong" | "caption" | "label" | "mono";
type ColorName = "text" | "muted" | "faint" | "primary" | "success" | "warning" | "danger" | "info" | "violet" | "onDark" | "onDarkMuted" | "onPrimary" | "gold" | "goldText";

const VARIANTS: Record<Variant, TextStyle> = {
  /** One line per screen at most: a welcome, a result */
  display: { fontSize: 32, lineHeight: 38, fontWeight: "700" },
  h1: { fontSize: 28, lineHeight: 34, fontWeight: "700" },
  h2: { fontSize: 21, lineHeight: 27, fontWeight: "700" },
  title: { fontSize: 17, lineHeight: 23, fontWeight: "600" },
  body: { fontSize: 15.5, lineHeight: 22, fontWeight: "400" },
  bodyStrong: { fontSize: 15.5, lineHeight: 22, fontWeight: "600" },
  small: { fontSize: 13.5, lineHeight: 19, fontWeight: "400" },
  smallStrong: { fontSize: 13.5, lineHeight: 19, fontWeight: "600" },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "500" },
  /** The name of a field or of a small group */
  label: { fontSize: 13.5, lineHeight: 19, fontWeight: "600" },
  /** IDs, codes and running times: figures of equal width */
  mono: { fontSize: 13.5, lineHeight: 19, fontWeight: "600", fontVariant: ["tabular-nums"] },
};

function resolveColor(c: Palette, color: ColorName | (string & {}) | undefined): string {
  switch (color) {
    case undefined:
    case "text":
      return c.text;
    case "muted":
      return c.textMuted;
    case "faint":
      return c.textFaint;
    case "primary":
      return c.primaryText;
    case "success":
      return c.successText;
    case "warning":
      return c.warningText;
    case "danger":
      return c.dangerText;
    case "info":
      return c.infoText;
    case "violet":
      return c.violetText;
    case "onDark":
      return c.onDark;
    case "onDarkMuted":
      return c.onDarkMuted;
    case "onPrimary":
      return c.onPrimary;
    case "gold":
      return c.gold;
    case "goldText":
      return c.goldText;
    default:
      return color;
  }
}

export interface TProps extends TextProps {
  variant?: Variant;
  /** A named theme colour, or any colour string */
  color?: ColorName | (string & {});
  center?: boolean;
  weight?: TextStyle["fontWeight"];
}

/** Themed text. Always use this instead of the bare <Text> so dark mode works. */
export function T({ variant = "body", color, center, weight, style, ...rest }: TProps) {
  const { c } = useTheme();
  return <Text {...rest} style={[VARIANTS[variant], { color: resolveColor(c, color) }, center && { textAlign: "center" }, weight ? { fontWeight: weight } : null, style]} />;
}

/* ───────────────────────── Layout ───────────────────────── */

interface RowProps {
  children?: React.ReactNode;
  gap?: number;
  align?: ViewStyle["alignItems"];
  justify?: ViewStyle["justifyContent"];
  wrap?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Row({ children, gap = 8, align = "center", justify, wrap, style, accessibilityLabel }: RowProps) {
  return (
    <View accessibilityLabel={accessibilityLabel} style={[{ flexDirection: "row", alignItems: align, justifyContent: justify, gap, flexWrap: wrap ? "wrap" : "nowrap" }, style]}>
      {children}
    </View>
  );
}

export function Col({ children, gap = 8, style }: { children?: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ gap }, style]}>{children}</View>;
}

export function Divider({ style, inset = 0 }: { style?: StyleProp<ViewStyle>; inset?: number }) {
  const { c } = useTheme();
  return <View style={[{ height: 1, backgroundColor: c.border, marginLeft: inset }, style]} />;
}

export function Spacer({ size = 12 }: { size?: number }) {
  return <View style={{ height: size, width: size }} />;
}

/* ───────────────────────── Card ───────────────────────── */

interface CardProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Inner padding; default 16. Pass 0 for edge-to-edge content such as lists. */
  padding?: number;
  onPress?: () => void;
  /** Tints the card (e.g. a warning card) */
  tone?: Tone;
  accessibilityLabel?: string;
}

/** The standard surface: a plain rounded block on the page colour, with no border or shadow of its own */
export function Card({ children, style, padding = 16, onPress, tone, accessibilityLabel }: CardProps) {
  const { c } = useTheme();
  const base: ViewStyle = { backgroundColor: tone ? toneColors(c, tone).bg : c.surface, borderRadius: radius.lg, padding };
  if (onPress) {
    return (
      <PressScale onPress={onPress} scaleTo={0.985} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={[base, style]}>
        {children}
      </PressScale>
    );
  }
  return (
    <View accessibilityLabel={accessibilityLabel} style={[base, style]}>
      {children}
    </View>
  );
}

/** A deep-coloured card with white text inside: for the one thing on a page that must stand out */
export function GradientCard({ gradient = "navy", children, style, padding = 20, onPress }: { gradient?: GradientName | readonly [string, string]; children?: React.ReactNode; style?: StyleProp<ViewStyle>; padding?: number; onPress?: () => void }) {
  const colors = typeof gradient === "string" ? gradients[gradient] : gradient;
  const body = (
    <LinearGradient colors={[colors[0], colors[1]]} style={[{ borderRadius: radius.xl, padding, overflow: "hidden" }, style]}>
      {children}
    </LinearGradient>
  );
  if (!onPress) return body;
  return (
    <PressScale onPress={onPress} scaleTo={0.98} accessibilityRole="button">
      {body}
    </PressScale>
  );
}

/** Section heading above a card or list, with an optional action on the right */
function SectionHeader({ title, subtitle, action, style }: { title: string; subtitle?: string; action?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Row justify="space-between" align="center" gap={12} style={[{ paddingHorizontal: 2 }, style]}>
      <View style={{ flex: 1 }}>
        <T variant="title" accessibilityRole="header">
          {title}
        </T>
        {subtitle ? (
          <T variant="small" color="muted">
            {subtitle}
          </T>
        ) : null}
      </View>
      {action}
    </Row>
  );
}

/** A heading with what belongs under it, and an optional link to the whole page */
export function Section({ title, link, onLink, action, gap, children, style }: { title?: string; link?: string; onLink?: () => void; action?: React.ReactNode; gap?: number; children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const end = action ?? (link && onLink ? <TextLink title={link} onPress={onLink} /> : undefined);
  return (
    <View style={[{ gap: gap ?? (end ? 2 : 10) }, style]}>
      {title ? <SectionHeader title={title} action={end} /> : null}
      {children}
    </View>
  );
}

/** A quiet link at the end of a section heading: "Full schedule" */
export function TextLink({ title, onPress, style }: { title: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <PressScale onPress={onPress} scaleTo={0.95} hitSlop={10} accessibilityRole="button" accessibilityLabel={title} style={[{ paddingVertical: 8 }, style]}>
      <T variant="smallStrong" color="primary">
        {title}
      </T>
    </PressScale>
  );
}

/* ───────────────────────── Buttons ───────────────────────── */

type ButtonVariant = "primary" | "navy" | "soft" | "secondary" | "outline" | "ghost" | "danger" | "dangerSoft" | "success" | "gold" | "glass";

interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  icon?: IconName;
  iconRight?: IconName;
  iconWeight?: IconWeight;
  loading?: boolean;
  disabled?: boolean;
  /** Stretch to the full width of the parent */
  block?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const BUTTON_SIZES = {
  sm: { h: 40, px: 14, r: 12, font: 14.5, icon: 17 },
  md: { h: 48, px: 18, r: 14, font: 15.5, icon: 19 },
  lg: { h: 52, px: 20, r: 14, font: 16.5, icon: 20 },
} as const;

export function Button({ title, onPress, variant = "primary", size = "md", icon, iconRight, iconWeight = "bold", loading, disabled, block, style, accessibilityLabel }: ButtonProps) {
  const { c, isDark } = useTheme();
  const look: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: c.primary, fg: c.onPrimary },
    // Night blue would sink into a dark page
    navy: isDark ? { bg: c.primary, fg: c.onPrimary } : { bg: c.navy, fg: c.onDark },
    soft: { bg: c.primarySoft, fg: c.primaryText },
    secondary: { bg: c.surfaceAlt, fg: c.text },
    outline: { bg: c.surface, fg: c.text, border: c.border },
    ghost: { bg: "transparent", fg: c.primaryText },
    danger: { bg: c.danger, fg: c.onPrimary },
    dangerSoft: { bg: c.dangerSoft, fg: c.dangerText },
    success: { bg: c.success, fg: c.onPrimary },
    gold: { bg: c.gold, fg: "#0E1B42" },
    glass: { bg: "rgba(255,255,255,0.16)", fg: c.onDark },
  };
  const dims = BUTTON_SIZES[size];
  const { bg, fg, border } = look[variant];
  const inactive = disabled || loading;

  return (
    <PressScale
      onPress={inactive ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={[
        {
          height: dims.h,
          // A button that fills its place needs no wide margins; two side by side need the room on a small phone
          paddingHorizontal: block ? 10 : dims.px,
          borderRadius: dims.r,
          backgroundColor: bg,
          borderWidth: border ? 1.5 : 0,
          borderColor: border,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          alignSelf: block ? "stretch" : "flex-start",
          opacity: inactive ? 0.55 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={fg} /> : icon ? <Icon name={icon} size={dims.icon} color={fg} weight={iconWeight} /> : null}
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: fg, fontSize: dims.font, fontWeight: "600", flexShrink: 1 }}>
        {title}
      </Text>
      {iconRight && !loading ? <Icon name={iconRight} size={dims.icon} color={fg} weight={iconWeight} /> : null}
    </PressScale>
  );
}

interface IconButtonProps {
  icon: IconName;
  onPress?: () => void;
  size?: number;
  color?: string;
  weight?: IconWeight;
  /** Background behind the icon; omit for a bare icon */
  background?: string;
  disabled?: boolean;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({ icon, onPress, size = 42, color, weight, background, disabled, accessibilityLabel, style }: IconButtonProps) {
  const { c } = useTheme();
  return (
    <PressScale
      onPress={disabled ? undefined : onPress}
      scaleTo={0.9}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      style={[{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: background, opacity: disabled ? 0.4 : 1 }, style]}
    >
      <Icon name={icon} size={Math.round(size * 0.5)} color={color ?? c.textMuted} weight={weight} />
    </PressScale>
  );
}

/* ───────────────────────── Badges & chips ───────────────────────── */

export function Badge({ label, tone = "neutral", icon, solid, style }: { label: string; tone?: Tone; icon?: IconName; solid?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const t = toneColors(c, tone);
  const fg = solid ? c.onPrimary : t.fg;
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", height: 26, paddingHorizontal: 9, borderRadius: 8, backgroundColor: solid ? t.solid : t.bg, flexShrink: 1 }, style]}>
      {icon ? <Icon name={icon} size={14} color={fg} weight="bold" /> : null}
      <Text numberOfLines={1} style={{ color: fg, fontSize: 12.5, lineHeight: 17, fontWeight: "600", flexShrink: 1 }}>
        {label}
      </Text>
    </View>
  );
}

/** A tappable filter pill */
export function Chip({ label, selected, onPress, icon, count, style }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName; count?: number; style?: StyleProp<ViewStyle> }) {
  const { c, isDark } = useTheme();
  const on = isDark ? { bg: c.primary, fg: c.onPrimary } : { bg: c.navy, fg: c.onDark };
  const fg = selected ? on.fg : c.textMuted;
  return (
    <PressScale
      onPress={onPress}
      scaleTo={0.95}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={[{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 15, height: 38, borderRadius: 19, backgroundColor: selected ? on.bg : c.surface }, style]}
    >
      {icon ? <Icon name={icon} size={16} color={fg} /> : null}
      <Text style={{ color: fg, fontSize: 14.5, fontWeight: "600" }}>{label}</Text>
      {typeof count === "number" ? <Text style={{ color: fg, fontSize: 14.5, fontWeight: "600", opacity: 0.72 }}>{count}</Text> : null}
    </PressScale>
  );
}

/* ───────────────────────── Avatar ───────────────────────── */

export function initialsOf(name?: string | null, fallback = "FA"): string {
  if (!name || !name.trim()) return fallback;
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/** Soft grounds for initials: the same person always gets the same one */
const AVATAR_TONES = [
  ["#DCE4FB", "#2343B8"],
  ["#F6E6C6", "#6F4E0E"],
  ["#D5EDE3", "#0C5F42"],
  ["#F6DADA", "#97262E"],
  ["#E3DFF1", "#4B3F85"],
] as const;

function avatarTone(name?: string | null) {
  let sum = 0;
  for (const letter of name?.trim() ?? "") sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

/** A round (or rounded-square) profile picture that falls back to initials when there is no image or it fails to load */
export function Avatar({ uri, name, size = 44, square, style }: { uri?: string | null; name?: string | null; size?: number; square?: boolean; style?: StyleProp<ImageStyle> }) {
  const [failed, setFailed] = React.useState(false);
  const { c } = useTheme();
  const borderRadius = square ? Math.round(size * 0.3) : size / 2;

  React.useEffect(() => setFailed(false), [uri]);

  if (uri && !failed) {
    return <Image source={{ uri }} onError={() => setFailed(true)} style={[{ width: size, height: size, borderRadius, backgroundColor: c.surfaceAlt }, style]} />;
  }
  const [ground, ink] = avatarTone(name);
  return (
    <View style={[{ width: size, height: size, borderRadius, alignItems: "center", justifyContent: "center", backgroundColor: ground }, style as StyleProp<ViewStyle>]}>
      <Text allowFontScaling={false} style={{ color: ink, fontWeight: "700", fontSize: Math.round(size * 0.38), lineHeight: Math.round(size * 0.54) }}>
        {initialsOf(name)}
      </Text>
    </View>
  );
}

/* ───────────────────────── Rows ───────────────────────── */

/** "Label ........ value" line used in detail cards */
export function KeyValue({ label, value, valueColor, mono, style }: { label: string; value: React.ReactNode; valueColor?: TProps["color"]; mono?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Row justify="space-between" align="flex-start" gap={12} style={[{ paddingVertical: 7 }, style]}>
      <T variant="small" color="muted" style={{ flexShrink: 0, maxWidth: "45%" }}>
        {label}
      </T>
      {typeof value === "string" || typeof value === "number" ? (
        <T variant={mono ? "mono" : "smallStrong"} color={valueColor} style={{ flex: 1, textAlign: "right" }} selectable>
          {value}
        </T>
      ) : (
        <View style={{ flex: 1, alignItems: "flex-end" }}>{value}</View>
      )}
    </Row>
  );
}

/** A row of a ListGroup that only tells something: its name on the left, the value on the right */
export function InfoRow({ label, value, sub, color = "muted", strong }: { label: string; value: React.ReactNode; sub?: string; color?: TProps["color"]; strong?: boolean }) {
  return (
    <Row justify="space-between" align="flex-start" gap={16} style={{ paddingVertical: 13, paddingHorizontal: 16 }}>
      <View style={{ flexShrink: 0, maxWidth: "55%" }}>
        <T variant={strong ? "title" : "bodyStrong"}>{label}</T>
        {sub ? (
          <T variant="small" color="muted">
            {sub}
          </T>
        ) : null}
      </View>
      {typeof value === "string" || typeof value === "number" ? (
        <T variant={strong ? "h2" : "body"} color={strong ? "text" : color} selectable style={{ flex: 1, textAlign: "right" }}>
          {value}
        </T>
      ) : (
        <View style={{ flex: 1, alignItems: "flex-end" }}>{value}</View>
      )}
    </Row>
  );
}

interface ListItemProps {
  title: string;
  subtitle?: string;
  left?: React.ReactNode;
  /** An icon in front, instead of `left` */
  icon?: IconName;
  iconTone?: Tone;
  iconWeight?: IconWeight;
  right?: React.ReactNode;
  onPress?: () => void;
  /** Show a chevron on the right (default when onPress is set and no `right` is given) */
  chevron?: boolean;
  style?: StyleProp<ViewStyle>;
  titleLines?: number;
  subtitleLines?: number;
  accessibilityLabel?: string;
}

/** A list row: leading visual, title + subtitle, trailing content. Put several in a ListGroup. */
export function ListItem({ title, subtitle, left, icon, iconTone = "primary", iconWeight, right, onPress, chevron, style, titleLines = 1, subtitleLines = 2, accessibilityLabel }: ListItemProps) {
  const { c } = useTheme();
  const showChevron = chevron ?? (!!onPress && !right);
  const body = (
    <>
      {left ?? (icon ? <Icon name={icon} size={22} color={toneColors(c, iconTone).fg} weight={iconWeight} /> : null)}
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <T variant="bodyStrong" numberOfLines={titleLines}>
          {title}
        </T>
        {subtitle ? (
          <T variant="small" color="muted" numberOfLines={subtitleLines}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {right}
      {showChevron ? <Icon name="chevron-right" size={16} color={c.textFaint} /> : null}
    </>
  );
  const base: ViewStyle = { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 13, paddingHorizontal: 16 };
  if (!onPress) return <View style={[base, style]}>{body}</View>;
  return (
    <PressScale onPress={onPress} scaleTo={0.985} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={[base, style]}>
      {body}
    </PressScale>
  );
}

/** One row of a FlatList that reads as a ListGroup: the first and last rows round the corners */
export function GroupRow({ index, count, inset = 52, children }: { index: number; count: number; inset?: number; children?: React.ReactNode }) {
  const { c } = useTheme();
  const top = index === 0 ? radius.lg : 0;
  const bottom = index === count - 1 ? radius.lg : 0;
  return (
    <View style={{ backgroundColor: c.surface, borderTopLeftRadius: top, borderTopRightRadius: top, borderBottomLeftRadius: bottom, borderBottomRightRadius: bottom }}>
      {index > 0 ? <Divider inset={inset} /> : null}
      {children}
    </View>
  );
}

/** Rows on one surface with hairlines between them. `inset` is where the lines start: 52 lines up with text after an icon. */
export function ListGroup({ children, inset = 52, style }: { children?: React.ReactNode; inset?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const rows = React.Children.toArray(children).filter(Boolean);
  if (!rows.length) return null;
  return (
    <View style={[{ backgroundColor: c.surface, borderRadius: radius.lg }, style]}>
      {rows.map((row, i) => (
        <React.Fragment key={i}>
          {i > 0 ? <Divider inset={inset} /> : null}
          {row}
        </React.Fragment>
      ))}
    </View>
  );
}
