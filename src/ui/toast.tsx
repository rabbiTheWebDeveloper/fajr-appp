import React, { useEffect, useRef, useState } from "react";
import { Alert, Animated, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/theme/ThemeContext";
import { Icon } from "@/ui/icons";
import { EASE, isReduceMotion } from "@/ui/motion";
import { Text } from "@/ui/text";

type ToastKind = "success" | "error" | "info";

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

// One host at the root of the app plus one inside each open bottom sheet (a sheet is a separate window on
// Android and would cover the root host). The host mounted last is the one on top, so it shows the message.
const hosts: ((item: ToastItem) => void)[] = [];
let counter = 0;

function show(kind: ToastKind, message: string) {
  if (!message) return;
  hosts[hosts.length - 1]?.({ id: ++counter, kind, message });
}

/**
 * Short pop-up messages, callable from anywhere:
 *
 *   toast.success("Saved");   toast.error(errorMessage(e));   toast.info("Copied");
 */
export const toast = {
  success: (message: string) => show("success", message),
  error: (message: string) => show("error", message),
  info: (message: string) => show("info", message),
};

/** Mounted at the root of the app, and by Sheet inside every open bottom sheet */
export function ToastHost() {
  const { c, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [item, setItem] = useState<ToastItem | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const host = (next: ToastItem) => {
      if (timer.current) clearTimeout(timer.current);
      setItem(next);
      opacity.setValue(0);
      Animated.timing(opacity, { toValue: 1, duration: 220, easing: EASE.out, useNativeDriver: true }).start();
      timer.current = setTimeout(
        () => {
          Animated.timing(opacity, { toValue: 0, duration: 150, easing: EASE.in, useNativeDriver: true }).start(({ finished }) => {
            if (finished) setItem((current) => (current?.id === next.id ? null : current));
          });
        },
        next.kind === "error" ? 4200 : 2600
      );
    };
    hosts.push(host);
    return () => {
      const index = hosts.indexOf(host);
      if (index >= 0) hosts.splice(index, 1);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [opacity]);

  if (!item) return null;

  const look = {
    success: { bg: c.success, fg: c.onPrimary, icon: "check-circle" as const },
    error: { bg: c.danger, fg: c.onPrimary, icon: "alert-circle" as const },
    // Night blue would be lost on a dark page
    info: { bg: isDark ? c.primary : c.navy, fg: isDark ? c.onPrimary : c.onDark, icon: "info" as const },
  }[item.kind];

  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, top: insets.top + 10, alignItems: "center", zIndex: 9999, elevation: 30 }}>
      <Animated.View style={{ opacity, transform: [{ translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [isReduceMotion() ? 0 : -16, 0] }) }], maxWidth: 520, marginHorizontal: 16 }}>
        <Pressable
          onPress={() => setItem(null)}
          accessibilityRole="alert"
          style={{ flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: look.bg, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 16, shadowColor: c.shadow, shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}
        >
          <Icon name={look.icon} size={20} color={look.fg} weight="fill" />
          <Text style={{ color: look.fg, fontSize: 14.5, lineHeight: 20, fontWeight: "600", flexShrink: 1 }}>{item.message}</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  /** Paints the confirm button red (delete, cancel a class, sign out…) */
  destructive?: boolean;
}

/** A yes/no question in the phone's own dialog. Resolves true when confirmed. */
export function confirmAsync({ title, message, confirmText = "Confirm", cancelText = "Cancel", destructive }: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === "web") {
    const ask = (globalThis as { confirm?: (text: string) => boolean }).confirm;
    return Promise.resolve(ask ? ask(message ? `${title}\n\n${message}` : title) : true);
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelText, style: "cancel", onPress: () => resolve(false) },
        { text: confirmText, style: destructive ? "destructive" : "default", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}
