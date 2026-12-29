import React, { useEffect, useState } from "react";
import Constants from "expo-constants";

import { api, errorMessage } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { copyText, successFeedback } from "@/lib/device";
import { formatDate, titleCase } from "@/lib/format";
import type { TeacherPreference, TrialLanguage } from "@/lib/trial-config";
import { useRouteParams } from "@/navigation/nav";
import { RemindersCard } from "@/notifications/RemindersCard";
import { AppearanceSheet, themeModeLabel } from "@/screens/shared/AppearanceSheet";
import { HelpSheet, type HelpDesk } from "@/screens/shared/HelpSheet";
import { useTrial } from "@/screens/trial/TrialContext";
import { loadTrialReminderPlan, type TrialMe } from "@/screens/trial/shared";
import { useTheme } from "@/theme/ThemeContext";
import { Avatar, Banner, Button, confirmAsync, ErrorState, IconButton, InfoRow, Input, ListGroup, ListItem, type Option, Screen, Section, Select, Sheet, SkeletonList, T, toast, useSheetPresence } from "@/ui";

const LANGUAGE_OPTIONS: Option<TrialLanguage>[] = [
  { value: "", label: "No preference" },
  { value: "bangla", label: "Bangla" },
  { value: "english", label: "English" },
  { value: "arabic", label: "Arabic" },
];

const TEACHER_OPTIONS: Option<TeacherPreference>[] = [
  { value: "any", label: "No preference" },
  { value: "female", label: "Female teacher" },
  { value: "male", label: "Male teacher" },
];

/** Guardian, contact, class language and teacher: what the office goes by when it arranges a trial */
function PreferencesSheet({ profile, visible, onClose, onSaved }: { profile: TrialMe["profile"]; visible: boolean; onClose: () => void; onSaved: (message: string) => void }) {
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
    <Sheet visible={visible} onClose={busy ? () => {} : onClose} title="Preferences" subtitle="We go by these when we choose your teacher and time." footer={<Button title="Save" size="lg" block loading={busy} onPress={() => void save()} />}>
      <Select label="Class language" value={preferredLanguage} options={LANGUAGE_OPTIONS} onChange={setPreferredLanguage} />
      <Select label="Preferred teacher" value={preferredTeacherGender} options={TEACHER_OPTIONS} onChange={setPreferredTeacherGender} />
      <Input label="Guardian's name" value={guardianName} onChangeText={setGuardianName} maxLength={120} autoCapitalize="words" />
      <Input label="WhatsApp number" value={whatsappNumber} onChangeText={setWhatsappNumber} maxLength={30} keyboardType="phone-pad" />
      <Input label="Country" value={country} onChangeText={setCountry} maxLength={60} autoCapitalize="words" />
      {error ? <Banner tone="danger" message={error} /> : null}
    </Sheet>
  );
}

function PasswordSheet({ visible, onClose, onSaved }: { visible: boolean; onClose: () => void; onSaved: (message: string) => void }) {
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
    <Sheet visible={visible} onClose={busy ? () => {} : onClose} title="Change password" subtitle="If you take admission, you log in as a student with this same password." footer={<Button title="Change password" size="lg" block loading={busy} onPress={() => void save()} />}>
      <Input label="Current password" icon="lock" value={current} onChangeText={setCurrent} secure autoComplete="current-password" textContentType="password" />
      <Input label="New password" icon="lock" value={next} onChangeText={setNext} secure autoComplete="new-password" textContentType="newPassword" hint="At least 6 characters" />
      <Input label="New password again" icon="lock" value={confirm} onChangeText={setConfirm} secure autoComplete="new-password" textContentType="newPassword" />
      {error ? <Banner tone="danger" message={error} /> : null}
    </Sheet>
  );
}

const DESKS: HelpDesk[] = [{ title: "Your trial class", text: "Time, teacher and the class link", whatsapp: "8801641028312", phone: "01857381244" }];

type OpenSheet = "preferences" | "password" | "notifications" | "appearance" | "help" | null;

const labelOf = <V extends string>(options: Option<V>[], value: V) => options.find((option) => option.value === value)?.label ?? "—";

/** The trial student's profile tab: details, preferences, password, notifications, appearance, help and log out */
export default function TrialProfileScreen() {
  const { mode } = useTheme();
  const { signOut } = useAuth();
  const { me, loading, error, reloadMe } = useTrial();
  const params = useRouteParams<{ section?: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const preferencesPresent = useSheetPresence(sheet === "preferences");
  const passwordPresent = useSheetPresence(sheet === "password");

  // Opened from the Settings button on the notifications page
  useEffect(() => {
    if (params.section === "notifications") setSheet("notifications");
  }, [params]);

  const refresh = async () => {
    setRefreshing(true);
    await reloadMe();
    setRefreshing(false);
  };

  const handleSignOut = async () => {
    const yes = await confirmAsync({ title: "Log out?", message: "You will need your password to log in again.", confirmText: "Log out", destructive: true });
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
  const close = () => setSheet(null);
  const saved = (message: string) => {
    toast.success(message);
    close();
    void reloadMe();
  };
  const preference = (title: string, value: string) => (
    <ListItem
      title={title}
      accessibilityLabel={`${title}: ${value}. Change`}
      onPress={() => setSheet("preferences")}
      chevron
      right={
        <T color="muted" numberOfLines={1} style={{ maxWidth: "50%" }}>
          {value}
        </T>
      }
    />
  );

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <ListGroup>
        <ListItem left={<Avatar name={profile.fullName} size={56} />} title={profile.fullName} titleLines={2} subtitle={`Trial ID ${profile.trialUserId}`} right={<IconButton icon="copy" accessibilityLabel="Copy your Trial ID" onPress={() => void copyText(profile.trialUserId, "Trial ID copied")} />} />
      </ListGroup>

      <Section title="Preferences">
        <ListGroup inset={16}>
          {preference("Class language", labelOf(LANGUAGE_OPTIONS, profile.preferredLanguage))}
          {preference("Preferred teacher", labelOf(TEACHER_OPTIONS, profile.preferredTeacherGender))}
          {preference("Guardian", profile.guardianName || "Not given")}
          {preference("WhatsApp", profile.whatsappNumber || "Not given")}
          {preference("Country", profile.country || "Not given")}
        </ListGroup>
      </Section>

      <Section title="Your details">
        <ListGroup inset={16}>
          <InfoRow label="Phone" value={profile.phone || "—"} />
          {profile.email ? <InfoRow label="Email" value={profile.email} /> : null}
          {profile.gender ? <InfoRow label="Gender" value={titleCase(profile.gender)} /> : null}
          {profile.age ? <InfoRow label="Age" value={String(profile.age)} /> : null}
          {profile.preferredCourse?.title ? <InfoRow label="Course of interest" value={profile.preferredCourse.title} /> : null}
          <InfoRow label="With us since" value={formatDate(profile.memberSince, "short")} />
        </ListGroup>
        <T variant="small" color="faint" style={{ marginHorizontal: 2 }}>
          To change your name, phone or email, please message our team.
        </T>
      </Section>

      <Section title="App">
        <ListGroup>
          <ListItem icon="bell" title="Notifications" onPress={() => setSheet("notifications")} />
          <ListItem icon="moon" title="Appearance" chevron right={<T color="muted">{themeModeLabel(mode)}</T>} onPress={() => setSheet("appearance")} />
          <ListItem icon="lock" title="Change password" onPress={() => setSheet("password")} />
          <ListItem icon="whatsapp" title="Help on WhatsApp" onPress={() => setSheet("help")} />
        </ListGroup>
      </Section>

      <Button title={signingOut ? "Logging out…" : "Log out"} icon="log-out" variant="dangerSoft" size="lg" block loading={signingOut} onPress={() => void handleSignOut()} />
      <T variant="small" color="faint" center>
        Fajr Academy {Constants.expoConfig?.version ?? ""}
      </T>

      {preferencesPresent ? <PreferencesSheet visible={sheet === "preferences"} profile={profile} onClose={close} onSaved={saved} /> : null}
      {passwordPresent ? <PasswordSheet visible={sheet === "password"} onClose={close} onSaved={saved} /> : null}
      <Sheet visible={sheet === "notifications"} onClose={close} title="Notifications">
        <RemindersCard loadPlan={loadTrialReminderPlan} role="trial" />
      </Sheet>
      <AppearanceSheet visible={sheet === "appearance"} onClose={close} />
      <HelpSheet visible={sheet === "help"} onClose={close} desks={DESKS} message={`Hello Fajr Academy Support, I am ${profile.fullName} (${profile.trialUserId}) and I need help with my trial class.`} />
    </Screen>
  );
}
