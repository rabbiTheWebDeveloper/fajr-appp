import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";

import { api } from "@/api/client";
import { ensureChannels, getReminderPermission } from "@/notifications/reminders";

/**
 * Server push to this phone: the 2 PM / 8 PM class summaries, "your teacher started the class", notices.
 *
 * The phone gets an Expo push token (which needs the app built with a Firebase google-services.json on Android)
 * and gives it to the server, which sends through Expo's push service. Without Firebase the token cannot be made:
 * then this quietly does nothing and the phone still has its own class reminders (reminders.ts).
 */

const TOKEN_KEY = "fajr.push.token";
const DEVICE_PATH = "/api/push/app-device";

function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? undefined;
}

// The server is told about this phone once per sign-in
let registered = false;

/** After a sign-out: the next person to sign in registers this phone for themselves */
export function resetPushRegistration(): void {
  registered = false;
}

/** Registers this phone for server push for whoever is signed in (once per sign-in). Never throws. */
export async function registerPushDevice(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  if (registered) return true;
  try {
    if ((await getReminderPermission()) !== "granted") return false;
    await ensureChannels();
    const id = projectId();
    if (!id) return false;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId: id })).data;
    if (!token) return false;
    const reply = await api.post<{ success?: boolean }>(DEVICE_PATH, { token, platform: Platform.OS });
    if (!reply?.success) return false;
    await AsyncStorage.setItem(TOKEN_KEY, token);
    registered = true;
    return true;
  } catch {
    // No Firebase in this build, offline, or the server does not know the route yet
    return false;
  }
}

/** Tells the server to stop pushing to this phone (sign-out, or notifications turned off). Never throws. */
export async function unregisterPushDevice(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    if (!token) return;
    await AsyncStorage.removeItem(TOKEN_KEY);
    await api.delete(DEVICE_PATH, undefined, { token }, { timeoutMs: 6000, keepSessionOn401: true });
  } catch {
    // Offline: the server drops the token on its own once the next push to it fails
  }
}
