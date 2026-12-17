import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

import { useAppForeground } from "@/lib/hooks";
import { useNav } from "@/navigation/nav";
import { registerPushDevice } from "@/notifications/push-device";
import {
  enableReminders,
  onReminderSyncRequest,
  onReminderTapped,
  reminderChoiceMade,
  remindersEnabled,
  syncReminders,
  type ReminderPlan,
} from "@/notifications/reminders";

// A notification that launched the app is opened once per app run, not again on every sign-in
let launchReminderHandled = false;

/**
 * Keeps this phone's class notifications in step with the routine and opens the right screen when one is tapped.
 * Used once per portal, by the screen that hosts the bottom tabs.
 *
 * - The first time a portal opens on this phone, notifications are turned on by themselves (Android asks the
 *   person once). After that the switch in Settings → Notifications decides.
 * - When the portal opens, each time the app returns to the front, and when a screen asks (a class was just
 *   created), the notifications are re-made from the current routine.
 * - The phone is registered with the server for push (summaries, class started), when the build supports it.
 * - Tapping a notification opens the screen it points at, also when the tap is what started the app.
 */
export function useReminderSync(loadPlan: () => Promise<ReminderPlan>): void {
  const nav = useNav();
  const navRef = useRef(nav);
  navRef.current = nav;
  const loader = useRef(loadPlan);
  loader.current = loadPlan;
  const syncing = useRef(false);
  const again = useRef(false);

  const sync = async () => {
    if (Platform.OS === "web") return;
    if (syncing.current) {
      again.current = true;
      return;
    }
    syncing.current = true;
    try {
      let enabled = await remindersEnabled();
      if (!enabled && !(await reminderChoiceMade())) enabled = (await enableReminders()) === "granted";
      if (!enabled) return;
      await registerPushDevice();
      await syncReminders(await loader.current());
    } catch {
      // Offline or the routine could not be read: the notifications already set stay as they are
    } finally {
      syncing.current = false;
      if (again.current) {
        again.current = false;
        void sync();
      }
    }
  };

  useEffect(() => {
    void sync();
    const unsubscribeTap = onReminderTapped((url) => navRef.current.openPath(url));
    const unsubscribeSync = onReminderSyncRequest(() => void sync());

    if (Platform.OS !== "web" && !launchReminderHandled) {
      launchReminderHandled = true;
      Notifications.getLastNotificationResponseAsync()
        .then((response) => {
          const url = (response?.notification.request.content.data as { url?: unknown } | undefined)?.url;
          if (typeof url === "string" && url) navRef.current.openPath(url);
        })
        .catch(() => {});
    }
    return () => {
      unsubscribeTap();
      unsubscribeSync();
    };
    // Runs once per portal session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useAppForeground(() => void sync());
}

