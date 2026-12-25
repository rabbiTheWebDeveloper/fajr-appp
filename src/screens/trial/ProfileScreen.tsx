import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Constants from "expo-constants";

import { api, errorMessage } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { callPhone, openWhatsApp, successFeedback, tapFeedback } from "@/lib/device";
import { formatDate } from "@/lib/format";
import type { TeacherPreference, TrialLanguage } from "@/lib/trial-config";
import { useRouteParams } from "@/navigation/nav";
import { RemindersCard } from "@/notifications/RemindersCard";
import { useTrial } from "@/screens/trial/TrialContext";
import { loadTrialReminderPlan, type TrialMe } from "@/screens/trial/shared";
import { useTheme, type ThemeMode } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Banner, Button, Card, ErrorState, Icon, Input, KeyValue, Row, Screen, Segmented, Select, SkeletonList, T, confirmAsync, toast, type IconName, type Option, type ScrollViewRef } from "@/ui";

const LANGUAGE_OPTIONS: Option<TrialLanguage>[] = [
  { value: "", label: "No preference" },
  { value: "bangla", label: "Bangla" },
  { value: "english", label: "English" },
  { value: "arabic", label: "Arabic" },
];

const TEACHER_OPTIONS: Option<TeacherPreference>[] = [
  { value: "any", label: "No preference" },
  { value: "female", label: "Female instructor" },
  { value: "male", label: "Male instructor" },
];

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: IconName }[] = [
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
  { value: "system", label: "Auto", icon: "smartphone" },
];

function CardTitle({ icon, title }: { icon: IconName; title: string }) {
  const { c } = useTheme();
  return (
    <Row gap={8}>
      <Icon name={icon} size={16} color={c.textFaint} />
      <T variant="title">{title}</T>
    </Row>
  );
}

function PreferencesForm({ profile, onSaved }: { profile: TrialMe["profile"]; onSaved: (message: string) => void }) {
  const [guardianName, setGuardianName] = useState(profile.guardianName);
  const [whatsappNumber, setWhatsappNumber] = useState(profile.whatsappNumber);
  const [country, setCountry] = useState(profile.country);
  const [preferredLanguage, setPreferredLanguage] = useState<TrialLanguage>(profile.preferredLanguage);
  const [preferredTeacherGender, setPreferredTeacherGender] = useState<TeacherPreference>(profile.preferredTeacherGender);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      const reply = await api.patch<{ message?: string }>("/api/trial-portal/me", {
        guardianName: guardianName.trim(),
        whatsappNumber: whatsappNumber.trim(),
        country: country.trim(),
        preferredLanguage,
        preferredTeacherGender,
      });
      successFeedback();
      onSaved(reply.message || "Preferences saved");
    } catch (e) {
      setError(errorMessage(e, "Could not save your preferences."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <View style={{ gap: 14 }}>
        <CardTitle icon="sliders" title="Preferences" />
        <Input label="Guardian's name" value={guardianName} onChangeText={setGuardianName} maxLength={120} autoCapitalize="words" />
        <Input label="WhatsApp number" value={whatsappNumber} onChangeText={setWhatsappNumber} maxLength={30} keyboardType="phone-pad" />
        <Input label="Country" value={country} onChangeText={setCountry} maxLength={60} autoCapitalize="words" />
        <Select label="Class language" value={preferredLanguage} options={LANGUAGE_OPTIONS} onChange={setPreferredLanguage} icon="globe" />
        <Select label="Preferred instructor" value={preferredTeacherGender} options={TEACHER_OPTIONS} onChange={setPreferredTeacherGender} icon="user" />
        {error ? <Banner tone="danger" message={error} /> : null}
        <Button title="Save preferences" icon="save" variant="navy" block loading={busy} onPress={() => void save()} />
      </View>
    </Card>
  );
}

function PasswordForm({ onSaved }: { onSaved: (message: string) => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setError("");
    if (!current) return setError("Enter your current password.");
    if (next.length < 6) return setError("The new password must be at least 6 characters.");
    if (next !== confirm) return setError("The new passwords do not match.");
    setBusy(true);
    try {
      const reply = await api.patch<{ message?: string }>("/api/trial-portal/me", { currentPassword: current, newPassword: next });
      setCurrent("");
      setNext("");
      setConfirm("");
      successFeedback();
      onSaved(reply.message || "Password updated");
    } catch (e) {
      setError(errorMessage(e, "Could not update your password."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <View style={{ gap: 14 }}>
        <CardTitle icon="key" title="Change password" />
        <T variant="small" color="muted">
          If you take admission, you will sign in as a student with this same password.
        </T>
        <Input label="Current password" value={current} onChangeText={setCurrent} secure autoComplete="current-password" textContentType="password" />
        <Input label="New password" value={next} onChangeText={setNext} secure autoComplete="new-password" textContentType="newPassword" hint="At least 6 characters" />
        <Input label="Repeat new password" value={confirm} onChangeText={setConfirm} secure autoComplete="new-password" textContentType="newPassword" />
        {error ? <Banner tone="danger" message={error} /> : null}
        <Button title="Update password" icon="lock" variant="secondary" block loading={busy} onPress={() => void save()} />
      </View>
    </Card>
  );
}

/** The trial student's profile tab: details, preferences, password, notifications, appearance, help and sign-out */
export default function TrialProfileScreen() {
  const { c, mode, setMode } = useTheme();
  const { signOut } = useAuth();
  const { me, loading, error, reloadMe } = useTrial();
  const { section } = useRouteParams<{ section?: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const scrollRef = useRef<ScrollViewRef>(null);
  const notificationsY = useRef<number | null>(null);

  // Opened for its notifications section (the Settings button on the notifications page): scroll there
  useEffect(() => {
    if (section !== "notifications" || !me) return;
    const timer = setTimeout(() => {
      if (notificationsY.current !== null) scrollRef.current?.scrollTo({ y: Math.max(0, notificationsY.current - 12), animated: true });
    }, 350);
    return () => clearTimeout(timer);
  }, [section, me]);

  const refresh = async () => {
    setRefreshing(true);
    await reloadMe();
    setRefreshing(false);
  };

  const saved = (message: string) => {
    toast.success(message);
    void reloadMe();
  };

  const handleSignOut = async () => {
    const yes = await confirmAsync({ title: "Log out?", message: "You will need your password to sign in again.", confirmText: "Log out", destructive: true });
    if (!yes) return;
    setSigningOut(true);
    await signOut();
  };

  if (loading && !me) {
    return (
      <Screen>
        <SkeletonList count={3} lines={3} />
      </Screen>
    );
  }
  if (!me) {
    return (
      <Screen onRefresh={refresh} refreshing={refreshing}>
        <ErrorState message={error || "Could not load your profile."} onRetry={() => void reloadMe()} />
      </Screen>
    );
  }

  const { profile } = me;
  const gender = profile.gender ? profile.gender[0].toUpperCase() + profile.gender.slice(1) : "";

  return (
    <Screen onRefresh={refresh} refreshing={refreshing} scrollRef={scrollRef}>
      <Card>
        <View style={{ gap: 12 }}>
          <Row gap={12}>
            <View style={{ width: 56, height: 56, borderRadius: radius.lg, backgroundColor: c.navy, alignItems: "center", justifyContent: "center" }}>
              <Icon name="user" size={28} color={c.gold} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="h2" numberOfLines={1}>
                {profile.fullName}
              </T>
              <T variant="mono" color="muted" selectable>
                {profile.trialUserId}
              </T>
            </View>
          </Row>
          <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 12 }}>
            <KeyValue label="Phone" value={profile.phone || "—"} />
            <KeyValue label="Email" value={profile.email || "—"} />
            <KeyValue label="Gender" value={gender || "—"} />
            <KeyValue label="Age" value={profile.age ? String(profile.age) : "—"} />
            <KeyValue label="Course of interest" value={profile.preferredCourse?.title || "—"} />
            <KeyValue label="Trial member since" value={formatDate(profile.memberSince, "long")} />
          </View>
          <T variant="caption" color="faint">
            To change your name, phone or email, please contact our team.
          </T>
        </View>
      </Card>

      <PreferencesForm key={`${profile.memberSince}${profile.preferredTeacherGender}${profile.preferredLanguage}`} profile={profile} onSaved={saved} />
      <PasswordForm onSaved={(message) => toast.success(message)} />

      <View
        style={{ gap: 8 }}
        onLayout={(event) => {
          notificationsY.current = event.nativeEvent.layout.y;
        }}
      >
        <T variant="label" color="faint">
          Notifications
        </T>
        <RemindersCard loadPlan={loadTrialReminderPlan} role="trial" />
      </View>

      <View style={{ gap: 8 }}>
        <T variant="label" color="faint">
          Appearance
        </T>
        <Segmented
          value={mode}
          onChange={(next) => {
            tapFeedback();
            setMode(next);
          }}
          options={THEME_OPTIONS}
        />
      </View>

      <View style={{ gap: 8 }}>
        <T variant="label" color="faint">
          Need help?
        </T>
        <Row>
          <Button
            title="WhatsApp"
            icon="message-circle"
            variant="secondary"
            style={{ flex: 1 }}
            block
            onPress={() => void openWhatsApp("8801641028312", `Hello Fajr Academy Support, I am ${profile.fullName} (${profile.trialUserId}) and I need help with my trial class.`)}
          />
          <Button title="Call support" icon="phone" variant="secondary" style={{ flex: 1 }} block onPress={() => void callPhone("01857381244")} />
        </Row>
      </View>

      <Button title={signingOut ? "Signing out…" : "Log Out"} icon="log-out" variant="dangerSoft" size="lg" block loading={signingOut} onPress={() => void handleSignOut()} />

      <T variant="caption" color="faint" center>
        Fajr Academy · version {Constants.expoConfig?.version ?? "2.0.0"}
      </T>
    </Screen>
  );
}
