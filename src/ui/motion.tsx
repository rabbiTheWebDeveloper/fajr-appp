import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AccessibilityInfo, Animated, Easing, I18nManager, Pressable, type PressableProps, type StyleProp, type ViewProps, type ViewStyle } from "react-native";

/**
 * The app's motion: one set of timings and a few building blocks, so every screen moves the same way.
 * Only opacity and transforms are animated, on the native driver, so motion stays smooth while a screen is loading.
 *
 * Direction carries meaning: going forward (a later tab, a deeper page, the next step) comes in from the leading
 * side, going back comes in from the other. On a right-to-left phone both sides swap.
 */

/** Which way "forward" lies on the screen: 1 is right, -1 is left (right-to-left phones) */
export const FORWARD = I18nManager.isRTL ? -1 : 1;

/** Milliseconds. Leaving is always quicker than arriving. */
export const DURATION = { press: 110, release: 180, fade: 160, slide: 260, sheetIn: 320, sheetOut: 200 } as const;

export const EASE = {
  /** Arriving */
  out: Easing.bezier(0.2, 0, 0, 1),
  /** Leaving */
  in: Easing.bezier(0.4, 0, 1, 1),
  /** Moving between two resting places */
  inOut: Easing.bezier(0.4, 0, 0.2, 1),
} as const;

/** How far content travels when it slides in */
const SLIDE_DISTANCE = 32;

/* ───────────────────────── Reduced motion ───────────────────────── */

// The phone's "remove animations" setting, read once and followed live
let reduceMotion = false;
const reduceListeners = new Set<() => void>();
const setReduceMotion = (next: boolean) => {
  if (next === reduceMotion) return;
  reduceMotion = next;
  reduceListeners.forEach((listener) => listener());
};
AccessibilityInfo.isReduceMotionEnabled()
  .then(setReduceMotion)
  .catch(() => {});
AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);

/** For event handlers and effects */
export const isReduceMotion = () => reduceMotion;

const subscribeReduceMotion = (listener: () => void) => {
  reduceListeners.add(listener);
  return () => {
    reduceListeners.delete(listener);
  };
};

/** True while the phone asks apps to avoid movement */
export function useReduceMotion(): boolean {
  return useSyncExternalStore(subscribeReduceMotion, isReduceMotion, isReduceMotion);
}

/* ───────────────────────── Directional slide ───────────────────────── */

// When content is already sliding in, the tiles inside it do not add a second motion of their own
let lastSlideAt = 0;
export const markSlide = () => {
  lastSlideAt = Date.now();
};

/**
 * The style of content that follows a tab, a filter or a step. When `index` grows the new content slides in from
 * the leading side, when it shrinks from the other. The first render does not move. Put it on an Animated.View;
 * several may share it (the rows of a list).
 */
export function useSlideIn(index: number) {
  const [state, setState] = useState(() => ({ index, direction: 0, progress: new Animated.Value(1) }));
  let current = state;
  if (state.index !== index) {
    // A new value that starts at 0, in the same render as the new content: it is never seen at its resting place first
    markSlide();
    current = { index, direction: Math.sign(index - state.index), progress: new Animated.Value(0) };
    setState(current);
  }

  useEffect(() => {
    if (state.direction === 0) return undefined;
    const animation = Animated.timing(state.progress, { toValue: 1, duration: reduceMotion ? DURATION.fade : DURATION.slide, easing: EASE.out, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [state]);

  return useMemo(() => {
    const from = reduceMotion ? 0 : current.direction * FORWARD * SLIDE_DISTANCE;
    return { opacity: current.progress, transform: [{ translateX: current.progress.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] };
  }, [current.direction, current.progress]);
}

/** Holds the content of a tab row or a step form; `index` is the place of what is on show (see useSlideIn) */
export function SwitchView({ index, style, children, ...rest }: ViewProps & { index: number }) {
  const slide = useSlideIn(index);
  return (
    <Animated.View {...rest} style={[{ gap: 16 }, style, slide]}>
      {children}
    </Animated.View>
  );
}

/* ───────────────────────── Moving between places ───────────────────────── */

/**
 * A number that glides to `target` each time it changes, from wherever it is at that moment (the thumb of a
 * Segmented, the fill of a progress bar). A negative target means "nowhere": the next move is a jump.
 */
export function useGlide(target: number): Animated.Value {
  const [value] = useState(() => new Animated.Value(target));
  const at = useRef(target);
  useLayoutEffect(() => {
    const from = at.current;
    at.current = target;
    if (from === target || target < 0) return;
    if (from < 0 || reduceMotion) value.setValue(target);
    else Animated.timing(value, { toValue: target, duration: DURATION.slide, easing: EASE.inOut, useNativeDriver: true }).start();
  }, [target, value]);
  return value;
}

/* ───────────────────────── Arriving content ───────────────────────── */

/** Fades a whole page in when it mounts */
export function FadeIn({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const [opacity] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: DURATION.slide, easing: EASE.out, useNativeDriver: true }).start();
  }, [opacity]);
  return <Animated.View style={[style, { opacity }]}>{children}</Animated.View>;
}

/** Content that takes the place of a skeleton: it rises a little as it fades in, each `index` just after the one before */
export function Reveal({ index = 0, children, style }: { index?: number; children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const [progress] = useState(() => new Animated.Value(reduceMotion || Date.now() - lastSlideAt < DURATION.slide ? 1 : 0));
  useEffect(() => {
    const animation = Animated.timing(progress, { toValue: 1, duration: DURATION.slide, delay: Math.min(index * 40, 320), easing: EASE.out, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
    // Once, on arrival: a tile that changes place later stays put
  }, [progress]);
  return <Animated.View style={[style, { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>{children}</Animated.View>;
}

/* ───────────────────────── Press feedback ───────────────────────── */

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface PressScaleProps extends Omit<PressableProps, "style" | "children"> {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** How small it gets under the finger; use a value nearer 1 for wide cards */
  scaleTo?: number;
}

/** A Pressable that gives under the finger. Without an onPress it stays still. */
export function PressScale({ style, scaleTo = 0.97, onPressIn, onPressOut, ...rest }: PressScaleProps) {
  const [press] = useState(() => new Animated.Value(0));
  const reduced = useReduceMotion();
  const live = !!rest.onPress && !rest.disabled;
  const feedback = useMemo(() => {
    const to = (value: number) => press.interpolate({ inputRange: [0, 1], outputRange: [1, value] });
    // No movement wanted: the press shows as a dimming instead
    return reduced ? { transform: [{ scale: 1 }], ...(live ? { opacity: to(0.75) } : null) } : { transform: [{ scale: to(scaleTo) }] };
  }, [press, reduced, live, scaleTo]);

  const move = (toValue: number) => Animated.timing(press, { toValue, duration: toValue ? DURATION.press : DURATION.release, easing: EASE.out, useNativeDriver: true }).start();

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(event) => {
        if (live) move(1);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        move(0);
        onPressOut?.(event);
      }}
      style={[style, feedback]}
    />
  );
}
