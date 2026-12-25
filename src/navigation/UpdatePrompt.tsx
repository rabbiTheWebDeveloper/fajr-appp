import React, { useCallback, useEffect, useRef, useState } from "react";
import { Modal, ScrollView, View } from "react-native";

import { useAuth } from "@/auth/AuthContext";
import { STORE_URL, findAppUpdate, remindLater, type AppUpdate } from "@/lib/app-update";
import { openExternal } from "@/lib/device";
import { useAppForeground } from "@/lib/hooks";
import { useTheme } from "@/theme/ThemeContext";
import { Button, T, ToastHost, isReduceMotion } from "@/ui";

/** The store is asked a moment after the app opens, so the first screen's own loading comes first */
const ASK_AFTER_MS = 3000;

/**
 * "Update available": shown over any screen when the Play Store has a newer version than this phone.
 * It looks when the app opens and each time the person comes back to it, and closes by itself as soon as the app is
 * up to date. (Android restarts an app when it updates it, so the new version simply opens without this message.)
 */
export default function UpdatePrompt() {
  const { c } = useTheme();
  const ready = useAuth().status !== "loading";
  // Kept after closing, so the text does not vanish while the window fades out
  const [update, setUpdate] = useState<AppUpdate | null>(null);
  const [visible, setVisible] = useState(false);
  const alive = useRef(true);

  const look = useCallback(async (saved = false) => {
    const found = await findAppUpdate({ saved });
    if (!alive.current) return;
    if (found) setUpdate(found);
    setVisible(!!found);
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    void look(true);
    const timer = setTimeout(() => void look(), ASK_AFTER_MS);
    return () => clearTimeout(timer);
  }, [ready, look]);

  useAppForeground(() => {
    if (ready) void look();
  });

  const putOff = () => {
    if (update) remindLater(update.latest);
    setVisible(false);
  };

  return (
    <Modal visible={visible} transparent animationType={isReduceMotion() ? "none" : "fade"} onRequestClose={putOff} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 28, backgroundColor: c.overlay }}>
        <View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={{ width: "100%", maxWidth: 400, maxHeight: "90%", borderRadius: 28, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, paddingTop: 26, paddingBottom: 14 }}
        >
          <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 24, gap: 12 }}>
            <T variant="h1">Update available</T>
            <T>
              A new version {update?.latest} is available. You&apos;re on {update?.installed}. Please update now.
            </T>
          </ScrollView>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 6, paddingHorizontal: 14, paddingTop: 18 }}>
            <Button title="Later" variant="ghost" onPress={putOff} />
            <Button title="Update" variant="ghost" onPress={() => void openExternal(STORE_URL)} />
          </View>
        </View>
      </View>
      {visible ? <ToastHost /> : null}
    </Modal>
  );
}
