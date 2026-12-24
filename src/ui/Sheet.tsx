import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Animated, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/theme/ThemeContext";
import { IconButton, T } from "@/ui/core";
import { DURATION, EASE, isReduceMotion } from "@/ui/motion";
import { ToastHost } from "@/ui/toast";

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children?: React.ReactNode;
  /** Buttons pinned under the scrolling content */
  footer?: React.ReactNode;
  /** Set false when the content brings its own scrolling list (e.g. a FlatList) */
  scroll?: boolean;
  /** Take (almost) the whole screen: for long forms and detail views */
  full?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}

// Sheets on their way out. One that opens meanwhile waits for them: two phone windows swapping places at the same
// moment is untidy to watch, and on iOS closing the first would take the second down with it.
const leaving = new Set<object>();
const waiting = new Set<() => void>();

function whenOthersHaveLeft(open: () => void): (() => void) | undefined {
  if (leaving.size === 0) {
    open();
    return undefined;
  }
  waiting.add(open);
  return () => {
    waiting.delete(open);
  };
}

/** For a form that is mounted only while its sheet is open: stays true until the sheet has slid off */
export function useSheetPresence(visible: boolean): boolean {
  const [present, setPresent] = useState(visible);
  if (visible && !present) setPresent(true);
  useEffect(() => {
    if (visible || !present) return undefined;
    const timer = setTimeout(() => setPresent(false), DURATION.sheetOut + 80);
    return () => clearTimeout(timer);
  }, [visible, present]);
  return visible || present;
}

/**
 * A bottom sheet: the app's stand-in for the website's modals and dialogs.
 * It slides up while the page behind it dims, moves above the keyboard, and closes on the back button, a tap
 * outside or a drag down on its top edge.
 */
export function Sheet(props: SheetProps) {
  const { visible, onClose } = props;
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();

  const [mounted, setMounted] = useState(false);
  const y = useRef(new Animated.Value(screenHeight)).current;
  const dim = useRef(new Animated.Value(0)).current;
  const onScreen = useRef(false);

  // While it slides off, the sheet keeps what it last showed: the screen has often cleared its data by then
  const shown = useRef(props);
  if (visible) shown.current = props;
  const { title, subtitle, children, footer, scroll = true, full, contentStyle } = shown.current;

  const latest = useRef({ visible, onClose });
  latest.current = { visible, onClose };

  const id = useRef({}).current;
  useLayoutEffect(() => {
    if (visible || !mounted) return undefined;
    leaving.add(id);
    return () => {
      leaving.delete(id);
      if (leaving.size > 0) return;
      const next = [...waiting];
      waiting.clear();
      next.forEach((open) => open());
    };
  }, [visible, mounted, id]);

  useEffect(() => {
    if (!visible || mounted) return undefined;
    return whenOthersHaveLeft(() => setMounted(true));
  }, [visible, mounted]);

  const arrive = () => {
    if (!latest.current.visible) return;
    onScreen.current = true;
    if (isReduceMotion()) y.setValue(0);
    // Started one by one: a finger that catches the sheet on its way up must not stop the dim as well
    Animated.timing(y, { toValue: 0, duration: DURATION.sheetIn, easing: EASE.out, useNativeDriver: true }).start();
    Animated.timing(dim, { toValue: 1, duration: DURATION.slide, easing: EASE.out, useNativeDriver: true }).start();
  };

  useEffect(() => {
    if (!mounted) return undefined;
    if (visible) {
      // Re-opened while sliding off: turn round from where it is
      if (onScreen.current) {
        arrive();
        return undefined;
      }
      // Normally the phone says when the window is up (onShow); this makes sure the sheet never stays hidden
      const timer = setTimeout(() => {
        if (!onScreen.current) arrive();
      }, 350);
      return () => clearTimeout(timer);
    }
    Animated.parallel([
      Animated.timing(y, { toValue: isReduceMotion() ? 0 : screenHeight, duration: DURATION.sheetOut, easing: EASE.in, useNativeDriver: true }),
      Animated.timing(dim, { toValue: 0, duration: DURATION.sheetOut, easing: EASE.in, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (!finished) return;
      onScreen.current = false;
      setMounted(false);
    });
    return undefined;
  }, [visible, mounted]);

  // Dragging the top edge down pulls the sheet with the finger; far or fast enough closes it
  const drag = useRef(
    (() => {
      const settle = () => Animated.spring(y, { toValue: 0, stiffness: 300, damping: 30, mass: 1, useNativeDriver: true }).start();
      return PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => latest.current.visible && g.dy > 6 && g.dy > Math.abs(g.dx),
        onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
        onPanResponderTerminate: settle,
        onPanResponderRelease: (_, g) => {
          if (g.dy < 110 && g.vy < 0.9) {
            settle();
            return;
          }
          latest.current.onClose();
          // A sheet may refuse to close (a notice that must be read first): then it goes back up
          setTimeout(() => {
            if (latest.current.visible) settle();
          }, 60);
        },
      });
    })()
  ).current;

  if (!mounted) return null;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      onShow={() => {
        if (!onScreen.current) arrive();
      }}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <KeyboardAvoidingView behavior={Platform.OS === "web" ? undefined : "padding"} style={{ flex: 1, justifyContent: "flex-end" }}>
        <Animated.View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.overlay, opacity: dim }}>
          <Pressable accessibilityLabel="Close" onPress={onClose} style={{ flex: 1 }} />
        </Animated.View>
        <Animated.View
          // A sheet on its way out no longer takes taps, so nothing is sent twice
          pointerEvents={visible ? "auto" : "none"}
          style={{
            backgroundColor: c.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: full ? "94%" : "88%",
            height: full ? "94%" : undefined,
            paddingBottom: Math.max(insets.bottom, 12),
            borderTopWidth: 1,
            borderColor: c.border,
            // Without movement the sheet fades with the dim behind it
            opacity: dim.interpolate({ inputRange: [0, 1], outputRange: [isReduceMotion() ? 0 : 1, 1] }),
            transform: [{ translateY: y }],
          }}
        >
          <View {...drag.panHandlers}>
            <View style={{ alignItems: "center", paddingTop: 8, paddingBottom: title ? 0 : 8 }}>
              <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: c.borderStrong }} />
            </View>
            {title ? (
              <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 18, paddingRight: 8, paddingTop: 8, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: c.border }}>
                <View style={{ flex: 1 }}>
                  <T variant="h2" numberOfLines={2}>
                    {title}
                  </T>
                  {subtitle ? (
                    <T variant="small" color="muted">
                      {subtitle}
                    </T>
                  ) : null}
                </View>
                <IconButton icon="x" onPress={onClose} accessibilityLabel="Close" />
              </View>
            ) : null}
          </View>
          {scroll ? (
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[{ padding: 18, gap: 14 }, contentStyle]} style={{ flexGrow: 0, flexShrink: 1 }}>
              {children}
            </ScrollView>
          ) : (
            <View style={[{ flexShrink: 1, flexGrow: full ? 1 : 0 }, contentStyle]}>{children}</View>
          )}
          {footer ? <View style={{ paddingHorizontal: 18, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.border, gap: 10 }}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
      {/* Pop-up messages raised while the sheet is open show above it */}
      {visible ? <ToastHost /> : null}
    </Modal>
  );
}
