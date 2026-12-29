import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Animated, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/ThemeContext";
import { radius, toneColors, type Tone } from "@/theme/palette";
import { Button, IconButton, T } from "@/ui/core";
import { Icon, type IconName } from "@/ui/icons";
import { FORWARD, PressScale, Reveal, useGlide, useReduceMotion } from "@/ui/motion";

/* ───────────────────────── Banner ───────────────────────── */

interface BannerProps {
  tone?: Tone;
  title?: string;
  message?: string;
  icon?: IconName;
  /** Extra content under the message (buttons, links) */
  children?: React.ReactNode;
  onClose?: () => void;
  style?: StyleProp<ViewStyle>;
}

const BANNER_ICONS: Record<Tone, IconName> = { primary: "info", info: "info", success: "check-circle", warning: "alert-triangle", danger: "alert-circle", violet: "info", gold: "info", neutral: "info" };

/** An inline notice: info, success, warning or error */
export function Banner({ tone = "info", title, message, icon, children, onClose, style }: BannerProps) {
  const { c } = useTheme();
  const t = toneColors(c, tone);
  return (
    <View accessibilityRole={tone === "danger" ? "alert" : undefined} style={[{ flexDirection: "row", gap: 11, paddingVertical: 13, paddingHorizontal: 15, borderRadius: radius.md, backgroundColor: t.bg }, style]}>
      <Icon name={icon ?? BANNER_ICONS[tone]} size={20} color={t.fg} weight="fill" />
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <T variant="smallStrong">{title}</T> : null}
        {message ? <T variant="small">{message}</T> : null}
        {children ? <View style={{ marginTop: 8 }}>{children}</View> : null}
      </View>
      {onClose ? <IconButton icon="x" size={28} color={t.fg} onPress={onClose} accessibilityLabel="Dismiss" style={{ marginTop: -4, marginRight: -6 }} /> : null}
    </View>
  );
}

/** Where someone is in a form of a few steps: one bar per step, filled up to this one */
export function StepBar({ step, count, label }: { step: number; count: number; label?: string }) {
  const { c } = useTheme();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label ?? `Step ${step} of ${count}`} style={{ flexDirection: "row", gap: 6 }}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i < step ? c.primary : c.border }} />
      ))}
    </View>
  );
}

/* ───────────────────────── Empty / error / loading ───────────────────────── */

interface StateViewProps {
  icon: IconName;
  title: string;
  message?: string;
  button?: React.ReactNode;
  compact?: boolean;
  alert?: boolean;
  style?: StyleProp<ViewStyle>;
}

function StateView({ icon, title, message, button, compact, alert, style }: StateViewProps) {
  const { c } = useTheme();
  const size = compact ? 64 : 104;
  return (
    <View accessibilityRole={alert ? "alert" : undefined} style={[{ alignItems: "center", paddingVertical: compact ? 24 : 48, paddingHorizontal: 20, gap: 6 }, style]}>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.surfaceAlt, alignItems: "center", justifyContent: "center", marginBottom: compact ? 6 : 12 }}>
        <Icon name={icon} size={compact ? 30 : 50} color={c.textFaint} weight="regular" />
      </View>
      <T variant={compact ? "title" : "h2"} center>
        {title}
      </T>
      {message ? (
        <T variant={compact ? "small" : "body"} color="muted" center style={{ maxWidth: 310 }}>
          {message}
        </T>
      ) : null}
      {button ? <View style={{ marginTop: 10 }}>{button}</View> : null}
    </View>
  );
}

interface EmptyStateProps {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Smaller, for use inside a card */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** What a list, table or card shows when there is nothing in it */
export function EmptyState({ icon = "inbox", title, message, actionLabel, onAction, compact, style }: EmptyStateProps) {
  return <StateView icon={icon} title={title} message={message} compact={compact} style={style} button={actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} variant="soft" size={compact ? "sm" : "md"} /> : undefined} />;
}

/** What a screen shows when its data could not be loaded: the message and a button to try again */
export function ErrorState({ message, onRetry, title = "Could not load this", compact, style }: { message?: string; onRetry?: () => void; title?: string; compact?: boolean; style?: StyleProp<ViewStyle> }) {
  return <StateView icon="cloud-off" title={title} message={message} compact={compact} alert style={style} button={onRetry ? <Button title="Try again" icon="refresh-cw" onPress={onRetry} size={compact ? "sm" : "md"} /> : undefined} />;
}

export function LoadingView({ label, style }: { label?: string; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View style={[{ alignItems: "center", justifyContent: "center", paddingVertical: 40, gap: 10 }, style]}>
      <ActivityIndicator size="large" color={c.primary} />
      {label ? (
        <T variant="small" color="muted">
          {label}
        </T>
      ) : null}
    </View>
  );
}

/* ───────────────────────── Skeletons ───────────────────────── */

/** A pulsing block that stands in for content while it loads */
export function Skeleton({ width = "100%", height = 14, rounded = 8, color, style }: { width?: DimensionValue; height?: DimensionValue; rounded?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const pulse = useRef(new Animated.Value(0.55)).current;
  const reduced = useReduceMotion();
  useEffect(() => {
    if (reduced) {
      pulse.setValue(0.8);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }), Animated.timing(pulse, { toValue: 0.55, duration: 650, useNativeDriver: true })])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced]);
  return <Animated.View style={[{ width, height, borderRadius: rounded, backgroundColor: color ?? c.skeleton, opacity: pulse }, style]} />;
}

/** A card-shaped skeleton: a row with a round picture and two lines */
export function SkeletonCard({ lines = 2, style }: { lines?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <View style={[{ backgroundColor: c.surface, borderRadius: radius.lg, padding: 16, flexDirection: "row", gap: 13 }, style]}>
      <Skeleton width={44} height={44} rounded={22} />
      <View style={{ flex: 1, gap: 9, justifyContent: "center" }}>
        <Skeleton width="62%" height={15} />
        {Array.from({ length: Math.max(0, lines - 1) }, (_, i) => (
          <Skeleton key={i} width={i % 2 === 0 ? "92%" : "74%"} height={12} />
        ))}
      </View>
    </View>
  );
}

/** Several skeleton cards: the standard first-load state of a list screen */
export function SkeletonList({ count = 4, lines = 2, style }: { count?: number; lines?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View accessibilityLabel="Loading" style={[{ gap: 12 }, style]}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} lines={lines} />
      ))}
    </View>
  );
}

/** Stands in for a TileGrid of figures */
export function SkeletonTiles({ count = 4 }: { count?: number }) {
  const { c } = useTheme();
  return (
    <View accessibilityLabel="Loading" style={{ flexDirection: "row", flexWrap: "wrap", backgroundColor: c.surface, borderRadius: radius.lg, padding: 16, rowGap: 20 }}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: "50%", gap: 8 }}>
          <Skeleton width={64} height={20} />
          <Skeleton width={96} height={12} />
        </View>
      ))}
    </View>
  );
}

/* ───────────────────────── Progress ───────────────────────── */

/** The fill glides to its new place when the value changes */
export function ProgressBar({ value, max = 100, tone = "primary", height = 8, color, trackColor, style }: { value: number; max?: number; tone?: Tone; height?: number; color?: string; trackColor?: string; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const [trackWidth, setTrackWidth] = useState(0);
  const filled = useGlide(pct / 100);
  // The fill is as wide as the track and pushed back out of it, so that only its position changes
  const translateX = useMemo(() => filled.interpolate({ inputRange: [0, 1], outputRange: [-FORWARD * trackWidth, 0] }), [filled, trackWidth]);
  const fill: ViewStyle = { height: "100%", borderRadius: height / 2, backgroundColor: color ?? toneColors(c, tone).solid };
  return (
    <View onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }} style={[{ height, borderRadius: height / 2, backgroundColor: trackColor ?? c.surfaceAlt, overflow: "hidden" }, style]}>
      {trackWidth > 0 ? <Animated.View style={[fill, { width: "100%", transform: [{ translateX }] }]} /> : <View style={[fill, { width: `${pct}%` }]} />}
    </View>
  );
}

/* ───────────────────────── Figures ───────────────────────── */

interface StatTileProps {
  label: string;
  value: string | number;
  /** A small line under the label */
  sub?: string;
  /** Colours the figure, when it is good or bad news; plain text colour otherwise */
  tone?: Tone;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Set inside a TileGrid of nothing but figures, which draws the surface for them */
const InFigures = createContext(false);

/** One figure: the number, and under it what it counts. Put them in <TileGrid>. */
export function StatTile({ label, value, sub, tone, onPress, style }: StatTileProps) {
  const { c } = useTheme();
  const shared = useContext(InFigures);
  const body = (
    <View style={[{ flex: 1, paddingVertical: 14, paddingHorizontal: 16, gap: 1 }, shared ? null : { backgroundColor: c.surface, borderRadius: radius.lg }, style]}>
      <T variant="h2" color={tone ? toneColors(c, tone).fg : undefined} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </T>
      <T variant="small" color="muted" numberOfLines={2}>
        {label}
      </T>
      {sub ? (
        <T variant="caption" color="faint" numberOfLines={2}>
          {sub}
        </T>
      ) : null}
    </View>
  );
  if (!onPress) return body;
  return (
    <PressScale onPress={onPress} scaleTo={0.98} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} style={{ flex: 1 }}>
      {body}
    </PressScale>
  );
}

interface TileGridProps {
  children: React.ReactNode;
  columns?: number;
  gap?: number;
  /** The tiles rise into place one after the other when the grid appears */
  reveal?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Lays children out in equal columns (2 by default) that wrap. Figures (StatTile) share one surface with hairlines
 * between them; anything else keeps its own surface and a gap.
 */
export function TileGrid({ children, columns = 2, gap = 12, reveal, style }: TileGridProps) {
  const { c } = useTheme();
  const items = React.Children.toArray(children).filter(Boolean);
  const figures = items.length > 0 && items.every((item) => React.isValidElement(item) && item.type === StatTile);
  const rows: React.ReactNode[][] = [];
  for (let i = 0; i < items.length; i += columns) rows.push(items.slice(i, i + columns));

  if (figures) {
    return (
      <InFigures.Provider value={true}>
        <View style={[{ backgroundColor: c.surface, borderRadius: radius.lg }, style]}>
          {rows.map((row, rowIndex) => (
            <View key={rowIndex} style={{ flexDirection: "row", borderTopWidth: rowIndex ? 1 : 0, borderTopColor: c.border }}>
              {row.map((item, index) => (
                <View key={index} style={{ flex: 1, borderLeftWidth: index ? 1 : 0, borderLeftColor: c.border }}>
                  {item}
                </View>
              ))}
            </View>
          ))}
        </View>
      </InFigures.Provider>
    );
  }

  return (
    <View style={[{ gap }, style]}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={{ flexDirection: "row", gap }}>
          {row.map((item, index) =>
            reveal ? (
              <Reveal key={index} index={rowIndex * columns + index} style={{ flex: 1 }}>
                {item}
              </Reveal>
            ) : (
              <View key={index} style={{ flex: 1 }}>
                {item}
              </View>
            )
          )}
          {row.length < columns ? Array.from({ length: columns - row.length }, (_, i) => <View key={`pad-${i}`} style={{ flex: 1 }} />) : null}
        </View>
      ))}
    </View>
  );
}
