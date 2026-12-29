import React, { useEffect, useRef, useState } from "react";

import { apiRaw } from "@/api/client";
import { successFeedback } from "@/lib/device";
import { RecentLogins } from "@/screens/shared/RecentLogins";
import { EmailVerification } from "@/screens/teacher/settings/EmailVerification";
import type { SettingsProfile } from "@/screens/teacher/settings/useSettingsProfile";
import { Banner, Button, Input, Section } from "@/ui";

/** The account's email, its password, and where it was logged in to */
export function SecurityPart({ settings }: { settings: SettingsProfile }) {
  const { profile } = settings;
  return (
    <>
      <EmailVerification email={profile?.email} verified={!!profile?.emailVerified} verifiedAt={profile?.emailVerifiedAt} onVerified={settings.markEmailVerified} />
      <PasswordForm />
      <RecentLogins />
    </>
  );
}

function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const messageTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (messageTimer.current) clearTimeout(messageTimer.current);
    },
    []
  );

  const update = async () => {
    if (newPassword !== confirmPassword) {
      setError("The two new passwords are not the same.");
      return;
    }
    setUpdating(true);
    setMessage("");
    setError("");
    try {
      // A wrong current password comes back as 401: that is an answer here, not an ended session
      const res = await apiRaw<{ success?: boolean; message?: string }>("/api/teacher-portal/profile/password", { method: "PUT", body: { currentPassword, newPassword }, keepSessionOn401: true });
      if (res.data?.success) {
        setMessage("Your password is changed.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        successFeedback();
        if (messageTimer.current) clearTimeout(messageTimer.current);
        messageTimer.current = setTimeout(() => setMessage(""), 4000);
      } else {
        setError(res.data?.message || "Could not change the password.");
      }
    } catch {
      setError("No internet connection. Please try again.");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <Section title="Change your password" gap={14}>
      {error ? <Banner tone="danger" message={error} /> : null}
      {message ? <Banner tone="success" message={message} /> : null}
      <Input label="Current password" secure icon="lock" value={currentPassword} onChangeText={setCurrentPassword} placeholder="The one you log in with" autoCapitalize="none" autoComplete="current-password" />
      <Input label="New password" secure icon="key" value={newPassword} onChangeText={setNewPassword} placeholder="At least 6 characters" autoCapitalize="none" autoComplete="new-password" />
      <Input label="New password again" secure icon="key" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Type it once more" autoCapitalize="none" autoComplete="new-password" />
      <Button title={updating ? "Changing…" : "Change password"} size="lg" block loading={updating} disabled={!currentPassword || !newPassword} onPress={() => void update()} />
    </Section>
  );
}
