import React, { useRef, useState } from "react";
import { Image, View } from "react-native";

import { useAuth } from "@/auth/AuthContext";
import { SkyPage } from "@/sky/SkyPage";
import { Banner, Button, Card, Input, PAGE, T, type TextInputRef } from "@/ui";

/**
 * Shown instead of the portal to a student who signed in with the shared default password.
 * Saving a new password turns the default off for them and opens the portal.
 */
export default function ChangeDefaultPasswordScreen() {
  const { user, changeDefaultPassword, signOut } = useAuth();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const confirmRef = useRef<TextInputRef>(null);

  const submit = async () => {
    if (busy) return;
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The two passwords do not match.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await changeDefaultPassword(newPassword, confirmPassword);
      // On success the app switches to the portal; this screen goes away
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not update the password. Please try again.");
      setBusy(false);
    }
  };

  return (
    <SkyPage
      sky="fajr"
      overlap={60}
      header={
        <View style={{ paddingHorizontal: PAGE, paddingBottom: 26 }}>
          <Image source={require("../../../assets/logo-white.png")} resizeMode="contain" accessibilityLabel="Fajr Academy" style={{ width: 96, height: 44 }} />
          <T variant="display" color="onDark" accessibilityRole="header" style={{ marginTop: 20 }}>
            Choose your password
          </T>
          <T color="onDarkMuted">{user?.fullName ? `Assalamu alaikum, ${user.fullName}. ` : ""}You logged in with the academy&apos;s first password. Choose your own to go on.</T>
        </View>
      }
    >
      <Card padding={20} style={{ borderRadius: 24, gap: 16 }}>
        {error ? <Banner tone="danger" message={error} /> : null}
        <Input
          label="New password"
          icon="lock"
          secure
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="At least 6 characters"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          returnKeyType="next"
          editable={!busy}
          onSubmitEditing={() => confirmRef.current?.focus()}
        />
        <Input
          ref={confirmRef}
          label="Type it again"
          icon="lock"
          secure
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          returnKeyType="go"
          editable={!busy}
          onSubmitEditing={() => void submit()}
        />
        <Button title={busy ? "Saving…" : "Save and continue"} size="lg" block loading={busy} onPress={() => void submit()} />
      </Card>
      <Button title="Log out" variant="ghost" block disabled={busy} onPress={() => void signOut()} />
    </SkyPage>
  );
}
