import React, { useCallback, useEffect, useState } from "react";
import { Linking, View } from "react-native";

import { errorMessage } from "@/api/client";
import { successFeedback } from "@/lib/device";
import { registerPushDevice, unregisterPushDevice } from "@/notifications/push-device";
import {
  disableReminders,
  enableReminders,
  getReminderPermission,
  reminderCount,
  remindersEnabled,
  sendTestReminder,
  syncReminders,
  type ReminderPermission,
  type ReminderPlan,
} from "@/notifications/reminders";
import { Banner, Button, Card, IconChip, Row, Skeleton, T, Toggle, toast } from "@/ui";

interface RemindersCardProps {
  /** Loads the person's weekly class routine (from the schedule API), or a trial student's scheduled trials */
  loadPlan: () => Promise<ReminderPlan>;
  role: ReminderPlan["role"];
}

/** What the switch turns on, as the person will see it */
const WHAT_YOU_GET: Record<RemindersCardProps["role"], string[]> = {
  teacher: [
    "30 minutes after Fajr: an overview of today's classes",
    "30, 10 and 5 minutes before each class: a reminder to create the class",
    "2:00 PM: how many classes are done so far",
    "8:00 PM: today's total and when your next class is",
  ],
  student: [
    "When each class starts: an alert with sound and vibration",
    "When your instructor starts the class: a notification right away",
    "8:00 PM: today's classes and your attendance",
  ],
  trial: [
    "When your trial class is scheduled, changed or cancelled",
    "30 minutes before your trial: a reminder from the academy",
    "10 minutes before, and when it starts: an alert with sound and vibration",
  ],
};

/** What the card says when there is nothing to remind about yet */
const NOTHING_YET: Record<RemindersCardProps["role"], string> = {
  teacher: "No classes in your routine yet",
  student: "No classes in your routine yet",
  trial: "No trial class is scheduled yet",
};

/**
 * The "Class notifications" card for the Notifications tab of the settings screens. One switch turns on everything
 * this phone does for the person's classes: the reminders the phone sets by itself from the weekly routine, and the
 * push notifications the server sends (summaries, "your teacher started the class").
 */
export function RemindersCard({ loadPlan, role }: RemindersCardProps) {
  const [ready, setReady] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [permission, setPermission] = useState<ReminderPermission>("undetermined");
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const readState = useCallback(async () => {
    const [on, perm, n] = await Promise.all([remindersEnabled(), getReminderPermission(), reminderCount()]);
    setEnabled(on && perm === "granted");
    setPermission(perm);
    setCount(n);
    setReady(true);
  }, []);

  useEffect(() => {
    void readState();
  }, [readState]);

  const turnOn = async () => {
    setBusy(true);
    setError("");
    try {
      const perm = await enableReminders();
      setPermission(perm);
      if (perm !== "granted") {
        setEnabled(false);
        setError("Notifications are turned off for Fajr Academy on this phone. Allow them in the phone's settings, then switch this on again.");
        return;
      }
      setEnabled(true);
      await registerPushDevice();
      setCount(await syncReminders(await loadPlan()));
      successFeedback();
      toast.success("Notifications are on");
    } catch (e) {
      setError(errorMessage(e, "Could not set the notifications. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    setError("");
    await disableReminders();
    await unregisterPushDevice();
    setEnabled(false);
    setCount(0);
    setBusy(false);
    toast.info("Notifications are off on this phone");
  };

  const refresh = async () => {
    setBusy(true);
    setError("");
    try {
      await registerPushDevice();
      const n = await syncReminders(await loadPlan());
      setCount(n);
      toast.success(n > 0 ? "Notifications updated for the next 7 days" : NOTHING_YET[role]);
    } catch (e) {
      setError(errorMessage(e, "Could not update the notifications. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    const sent = await sendTestReminder();
    if (!sent) toast.error("Notifications are not allowed for Fajr Academy on this phone.");
  };

  if (!ready) {
    return (
      <Card>
        <Skeleton width="50%" height={16} />
        <Skeleton width="90%" height={12} style={{ marginTop: 10 }} />
      </Card>
    );
  }

  return (
    <Card style={{ gap: 12 }}>
      <Row gap={12} align="flex-start">
        <IconChip icon="bell" tone={enabled ? "success" : "primary"} />
        <View style={{ flex: 1 }}>
          <Toggle
            label={role === "trial" ? "Trial class notifications on this phone" : "Class notifications on this phone"}
            description="With sound and vibration, even when the app is closed."
            value={enabled}
            disabled={busy}
            onChange={(next) => void (next ? turnOn() : turnOff())}
          />
        </View>
      </Row>

      <View style={{ gap: 4 }}>
        {WHAT_YOU_GET[role].map((line) => (
          <T key={line} variant="caption" color="faint">
            {`• ${line}`}
          </T>
        ))}
      </View>

      {error ? (
        <Banner tone="danger" message={error}>
          {permission === "denied" ? <Button title="Open phone settings" icon="settings" size="sm" variant="outline" onPress={() => void Linking.openSettings()} /> : null}
        </Banner>
      ) : null}

      {enabled ? (
        <>
          <Banner
            tone="success"
            message={count > 0 ? `${count} notifications are set for the next 7 days. They refresh each time you open the app.` : `Notifications are on. ${NOTHING_YET[role]}.`}
          />
          <Row>
            <Button title="Update now" icon="refresh-cw" variant="secondary" size="sm" loading={busy} onPress={() => void refresh()} />
            <Button title="Send a test" icon="send" variant="secondary" size="sm" onPress={() => void test()} />
          </Row>
        </>
      ) : null}

      <T variant="caption" color="faint">
        If notifications come late or not at all, allow Fajr Academy to run without battery restrictions in the phone's settings.
      </T>
    </Card>
  );
}
