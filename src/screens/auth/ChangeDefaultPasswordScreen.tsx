import React, { useRef, useState } from "react";
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/auth/AuthContext";
import { Button } from "@/ui";

const NAVY = "#0B1A45";

/**
 * Shown instead of the portal to a student who signed in with the shared default password.
 * Saving a new password turns the default off for them and opens the portal.
 * Navy in both themes, like the login screen.
 */
export default function ChangeDefaultPasswordScreen() {
  const insets = useSafeAreaInsets();
  const { user, changeDefaultPassword, signOut } = useAuth();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const confirmRef = useRef<React.ComponentRef<typeof TextInput>>(null);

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

  const inputBox = { flexDirection: "row" as const, alignItems: "center" as const, gap: 10, height: 50, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: "#cbd5e1", backgroundColor: "#ffffff" };
  const inputText = { flex: 1, color: "#0f172a", fontSize: 14.5, paddingVertical: 10 };

  return (
    <LinearGradient colors={["#060d20", NAVY, "#162C65"]} style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === "web" ? undefined : "padding"} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 20, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}>
          <View style={{ alignItems: "center", marginBottom: 22 }}>
            <Image source={require("../../../assets/logo.png")} style={{ width: 72, height: 72, borderRadius: 18, borderWidth: 1, borderColor: "rgba(223,183,108,0.4)" }} />
          </View>

          <View style={{ backgroundColor: "#ffffff", borderRadius: 22, padding: 20, gap: 14, shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 10 }}>
            <View style={{ alignItems: "center", gap: 8 }}>
              <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: "#fef3c7", alignItems: "center", justifyContent: "center" }}>
                <Feather name="key" size={22} color="#b45309" />
              </View>
              <Text accessibilityRole="header" style={{ color: "#0f172a", fontSize: 22, fontWeight: "800", letterSpacing: -0.4, textAlign: "center" }}>
                Set Your Own Password
              </Text>
              <Text style={{ color: "#475569", fontSize: 13.5, textAlign: "center", lineHeight: 19 }}>
                {user?.fullName ? `Assalamu Alaikum, ${user.fullName}. ` : ""}You signed in with the default password. Choose a new password to continue.
              </Text>
            </View>

            {error ? (
              <View accessibilityRole="alert" style={{ flexDirection: "row", gap: 10, padding: 12, borderRadius: 12, backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fecaca" }}>
                <Feather name="alert-circle" size={18} color="#dc2626" style={{ marginTop: 1 }} />
                <Text style={{ flex: 1, color: "#7f1d1d", fontSize: 13, fontWeight: "500", lineHeight: 18 }}>{error}</Text>
              </View>
            ) : null}

            <View style={{ gap: 6 }}>
              <Text style={{ color: "#334155", fontSize: 13, fontWeight: "600" }}>New Password</Text>
              <View style={inputBox}>
                <Feather name="lock" size={18} color="#64748b" />
                <TextInput
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="At least 6 characters"
                  placeholderTextColor="#94a3b8"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  returnKeyType="next"
                  editable={!busy}
                  onSubmitEditing={() => confirmRef.current?.focus()}
                  accessibilityLabel="New password"
                  style={inputText}
                />
                <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={10} accessibilityRole="button" accessibilityLabel={showPassword ? "Hide password" : "Show password"}>
                  <Feather name={showPassword ? "eye-off" : "eye"} size={18} color="#64748b" />
                </Pressable>
              </View>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={{ color: "#334155", fontSize: 13, fontWeight: "600" }}>Confirm New Password</Text>
              <View style={inputBox}>
                <Feather name="lock" size={18} color="#64748b" />
                <TextInput
                  ref={confirmRef}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Type it again"
                  placeholderTextColor="#94a3b8"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  returnKeyType="go"
                  editable={!busy}
                  onSubmitEditing={() => void submit()}
                  accessibilityLabel="Confirm new password"
                  style={inputText}
                />
              </View>
            </View>

            <Button title={busy ? "Saving…" : "Save Password & Continue"} icon="check" variant="navy" size="lg" block loading={busy} onPress={() => void submit()} />

            <Pressable
              onPress={() => void signOut()}
              disabled={busy}
              accessibilityRole="button"
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: "#e2e8f0" }}
            >
              <Feather name="log-out" size={14} color="#475569" />
              <Text style={{ color: "#475569", fontSize: 13, fontWeight: "700" }}>Log out</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}
