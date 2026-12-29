import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { openInApp } from "@/lib/device";
import { calcTeacherPortalCompletion } from "@/lib/teacher-profile-helper";
import { useNav, useRouteParams } from "@/navigation/nav";
import { RemindersCard } from "@/notifications/RemindersCard";
import { AppearanceSheet, themeModeLabel } from "@/screens/shared/AppearanceSheet";
import { IdCardPhotoGuide } from "@/screens/shared/IdCardPhotoGuide";
import { loadTeacherReminderPlan } from "@/screens/teacher/schedule/reminder-slots";
import { ChecklistSheet } from "@/screens/teacher/settings/ChecklistSheet";
import { IdCardTab } from "@/screens/teacher/settings/IdCardTab";
import { PersonalForm } from "@/screens/teacher/settings/PersonalForm";
import { PortfolioForm } from "@/screens/teacher/settings/PortfolioForm";
import { SecurityPart } from "@/screens/teacher/settings/SecurityPart";
import { getServiceDuration, parsePart, type SaveMode, type SettingsPart } from "@/screens/teacher/settings/types";
import { useSettingsProfile } from "@/screens/teacher/settings/useSettingsProfile";
import { useTheme } from "@/theme/ThemeContext";
import { Avatar, Badge, Banner, Button, Card, ErrorState, ListGroup, ListItem, ProgressBar, Row, Screen, Section, Sheet, Skeleton, SkeletonList, T, TextLink } from "@/ui";

/**
 * Teacher profile and settings: the photo and how complete the profile is, then a row for every part, each opening in
 * a sheet. Opens straight on the part named in the `tab` route param (the website's `?tab=` keys).
 */
export default function TeacherSettingsScreen() {
  const { c, mode } = useTheme();
  const nav = useNav();
  const params = useRouteParams<{ tab?: string }>();
  const [part, setPart] = useState<SettingsPart | "appearance" | "checklist" | null>(() => parsePart(params.tab));
  const settings = useSettingsProfile();
  const { profile, unsaved, uploadingImage } = settings;
  const close = () => setPart(null);

  // A shortcut can re-open this screen on another part while it is already on show. The free-time tab has its own page.
  useEffect(() => {
    if (params.tab === "slots") nav.go("TeacherSlots", { view: "week" });
    else if (parsePart(params.tab)) setPart(parsePart(params.tab));
  }, [params.tab]); // eslint-disable-line react-hooks/exhaustive-deps

  if (settings.loading) {
    return (
      <Screen>
        <View accessibilityLabel="Loading your profile" style={{ alignItems: "center", gap: 10 }}>
          <Skeleton width={92} height={92} rounded={46} />
          <Skeleton width={170} height={20} />
        </View>
        <Skeleton height={110} rounded={18} />
        <SkeletonList count={2} lines={3} />
      </Screen>
    );
  }

  if (!profile) {
    return (
      <Screen>
        <Card padding={0}>
          <ErrorState title="We could not load your profile" message={settings.loadError} onRetry={settings.retry} />
        </Card>
      </Screen>
    );
  }

  const completion = calcTeacherPortalCompletion(profile);
  const missing = completion.checks.filter((check) => !check.done);
  const cardStatus = profile.idCardStatus;
  const service = getServiceDuration(profile.joinDate);
  // Edits stay in the form after its sheet is closed, until they are saved
  const pending: SaveMode | null = unsaved.personal && unsaved.portfolio ? "all" : unsaved.personal ? "personal" : unsaved.portfolio ? "portfolio" : null;

  const saveAndClose = async (what: SaveMode) => {
    if (await settings.save(what)) close();
  };
  const saveFooter = (what: "personal" | "portfolio") => (
    <>
      {settings.error ? <Banner tone="danger" message={settings.error} onClose={settings.clearError} /> : null}
      <Button title="Save" size="lg" block loading={settings.savingMode === what} disabled={settings.busy || !unsaved[what]} onPress={() => void saveAndClose(what)} />
    </>
  );

  return (
    <Screen
      onRefresh={settings.refresh}
      refreshing={settings.refreshing}
      footer={pending ? <Button title="Save your changes" size="lg" block loading={settings.savingMode === pending} disabled={settings.busy} onPress={() => void settings.save(pending)} /> : undefined}
    >
      <View style={{ alignItems: "center", gap: 4 }}>
        <Pressable onPress={uploadingImage ? undefined : () => void settings.uploadAvatar()} accessibilityRole="button" accessibilityLabel="Change profile photo" accessibilityState={{ busy: uploadingImage }} style={{ alignItems: "center" }}>
          <View>
            <Avatar uri={profile.avatar || null} name={profile.fullName || "T"} size={92} />
            {uploadingImage ? (
              <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: 46, alignItems: "center", justifyContent: "center", backgroundColor: c.overlay }}>
                <ActivityIndicator color="#FFFFFF" />
              </View>
            ) : null}
          </View>
          <T variant="h2" center style={{ marginTop: 8 }}>
            {profile.fullName || "Teacher"}
          </T>
          <T color="muted" center>
            {profile.designation || "Teacher"}
          </T>
          <T variant="small" color="faint" center>
            {[profile.teacherId, service ? `${service} with the academy` : ""].filter(Boolean).join(", ")}
          </T>
          <T variant="smallStrong" color="primary" style={{ paddingVertical: 6 }}>
            {uploadingImage ? "Uploading…" : "Change photo"}
          </T>
        </Pressable>
        <IdCardPhotoGuide />
      </View>

      {settings.error && !part ? <Banner tone="danger" message={settings.error} onClose={settings.clearError} /> : null}

      {missing.length ? (
        <Card style={{ gap: 8 }}>
          <Row justify="space-between" gap={12}>
            <T variant="title" style={{ flex: 1 }}>
              Profile {completion.overallPct}% complete
            </T>
            <TextLink title="Finish" onPress={() => setPart("checklist")} />
          </Row>
          <ProgressBar value={completion.overallPct} />
          <T variant="small" color="muted" style={{ marginTop: 2 }}>
            Still to add: {missing.slice(0, 3).map((check) => check.label).join(", ")}
            {missing.length > 3 ? ` and ${missing.length - 3} more` : ""}.
          </T>
        </Card>
      ) : null}

      <Section title="Profile">
        <ListGroup>
          <ListItem icon="user" title="Personal and contact" chevron right={unsaved.personal ? <Badge label="Not saved" tone="warning" /> : null} onPress={() => setPart("personal")} />
          <ListItem icon="briefcase" title="Portfolio and career" chevron right={unsaved.portfolio ? <Badge label="Not saved" tone="warning" /> : null} onPress={() => setPart("portfolio")} />
          <ListItem
            icon="id-card"
            title="Digital ID card"
            chevron
            right={cardStatus === "approved" ? null : <Badge label={cardStatus === "rejected" ? "Not approved" : "Waiting"} tone={cardStatus === "rejected" ? "danger" : "warning"} />}
            onPress={() => setPart("idcard")}
          />
          <ListItem icon="wallet" title="Where your salary is sent" chevron right={completion.modes.payment.pct < 100 ? <Badge label="Add" tone="warning" /> : null} onPress={() => nav.go("TeacherSalary")} />
          <ListItem icon="globe" title="Your public page" subtitle="What families see about you" onPress={() => void openInApp("/teacher-portfolio")} />
        </ListGroup>
      </Section>

      <Section title="App">
        <ListGroup>
          <ListItem icon="bell" title="Notifications" onPress={() => setPart("notifications")} />
          <ListItem icon="moon" title="Appearance" chevron right={<T color="muted">{themeModeLabel(mode)}</T>} onPress={() => setPart("appearance")} />
          <ListItem icon="lock" title="Password and security" chevron right={profile.email && !profile.emailVerified ? <Badge label="Verify email" tone="warning" /> : null} onPress={() => setPart("security")} />
        </ListGroup>
      </Section>

      <Sheet visible={part === "personal"} onClose={close} title="Personal and contact" full footer={saveFooter("personal")}>
        <PersonalForm settings={settings} onVerifyEmail={() => setPart("security")} />
      </Sheet>
      <Sheet visible={part === "portfolio"} onClose={close} title="Portfolio and career" subtitle="Families see this on your public page" full footer={saveFooter("portfolio")}>
        <PortfolioForm settings={settings} />
      </Sheet>
      <Sheet visible={part === "idcard"} onClose={close} title="Digital ID card" full>
        <IdCardTab profile={profile} />
      </Sheet>
      <Sheet visible={part === "notifications"} onClose={close} title="Notifications" full>
        <RemindersCard loadPlan={loadTeacherReminderPlan} role="teacher" />
      </Sheet>
      <Sheet visible={part === "security"} onClose={close} title="Password and security" full>
        <SecurityPart settings={settings} />
      </Sheet>
      <AppearanceSheet visible={part === "appearance"} onClose={close} />
      <ChecklistSheet
        visible={part === "checklist"}
        completion={completion}
        onClose={close}
        onOpen={(item) => {
          if (item.mode === "payment") {
            close();
            nav.openPath(item.href);
          } else {
            setPart(item.mode);
          }
        }}
      />
    </Screen>
  );
}
