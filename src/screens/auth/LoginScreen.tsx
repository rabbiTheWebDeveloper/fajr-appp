import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import { Session } from "@/api/session";
import { useAuth } from "@/auth/AuthContext";
import { callPhone, openWhatsApp } from "@/lib/device";
import { BACK_ICON } from "@/navigation/AppHeader";
import { LangSwitch } from "@/navigation/GuestHeader";
import { useGuestLang } from "@/screens/guest/GuestLang";
import { SkyPage } from "@/sky/SkyPage";
import { SkyButton } from "@/sky/SkyScreen";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, Button, Card, IconButton, Input, ListGroup, ListItem, PAGE, Row, T, type TextInputRef, TextLink } from "@/ui";

const SUPPORT_WHATSAPP = "8801641028312";
const SUPPORT_PHONE = "01857381244";

/** How far the form reaches up over the horizon */
const OVERLAP = 60;

interface LoginProps {
  onBack: () => void;
  onSignUp: () => void;
  /** With what was typed so far, when it is an email address */
  onForgot: (email: string) => void;
  onVerify: () => void;
  /** Set after the password was changed: the email address it belongs to */
  newPasswordFor?: string;
}

/** Sign-in for students, teachers and trial students */
export default function LoginScreen({ onBack, onSignUp, onForgot, onVerify, newPasswordFor }: LoginProps) {
  const { c } = useTheme();
  const { tr, lang } = useGuestLang();
  const { signIn, endedNotice, clearEndedNotice } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [changed, setChanged] = useState(false);
  const passwordRef = useRef<TextInputRef>(null);

  // Pre-fill the ID used last time
  useEffect(() => {
    Session.lastIdentifier()
      .then((saved) => {
        if (saved) setIdentifier((current) => current || saved);
      })
      .catch(() => {});
  }, []);

  // Back from choosing a new password
  useEffect(() => {
    if (newPasswordFor === undefined) return;
    if (newPasswordFor) setIdentifier(newPasswordFor);
    setPassword("");
    setError("");
    setChanged(true);
  }, [newPasswordFor]);

  const submit = async () => {
    if (busy) return;
    if (!identifier.trim() || !password) {
      setError(tr("ইমেইল বা আইডি এবং পাসওয়ার্ড লিখুন।", "Enter your email or ID and your password."));
      return;
    }
    setError("");
    setChanged(false);
    clearEndedNotice();
    setBusy(true);
    try {
      await signIn(identifier, password);
      // On success the app switches to the portal; this screen goes away
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : tr("লগইন হয়নি। আবার চেষ্টা করুন।", "Could not log in. Please try again."));
      setBusy(false);
    }
  };

  return (
    <SkyPage
      sky="fajr"
      overlap={OVERLAP}
      gap={20}
      bangla={lang === "bn"}
      header={
        <View style={{ paddingHorizontal: PAGE, paddingBottom: 26 }}>
          <Row justify="space-between">
            <SkyButton icon={BACK_ICON} label={tr("ফিরে যান", "Back")} onPress={onBack} />
            <LangSwitch onSky />
          </Row>
          <T variant="display" color="onDark" accessibilityRole="header" style={{ marginTop: 20 }}>
            {tr("লগইন করুন", "Log in")}
          </T>
          <T color="onDarkMuted">{tr("শিক্ষার্থী, শিক্ষক ও ট্রায়াল, সবার জন্য", "For students, teachers and trial students")}</T>
        </View>
      }
    >
      <Card padding={20} style={{ borderRadius: 24, gap: 16 }}>
        {changed ? <Banner tone="success" message={tr("পাসওয়ার্ড বদলানো হয়েছে। নতুন পাসওয়ার্ড দিয়ে লগইন করুন।", "Your password is changed. Log in with the new one.")} /> : endedNotice ? <Banner tone="warning" message={endedNotice} /> : null}
        {error ? <Banner tone="danger" message={error} /> : null}
        <Input
          label={tr("ইমেইল বা আইডি", "Email or ID")}
          icon="id-card"
          value={identifier}
          onChangeText={setIdentifier}
          placeholder={tr("ইমেইল, আইডি বা ফোন নম্বর", "Email, ID or phone number")}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          keyboardType="email-address"
          returnKeyType="next"
          editable={!busy}
          onSubmitEditing={() => passwordRef.current?.focus()}
          accessibilityLabel={tr("ইমেইল, স্টুডেন্ট আইডি বা ট্রায়াল আইডি", "Email, Student ID or Trial ID")}
        />
        <View style={{ gap: 4 }}>
          <Input
            ref={passwordRef}
            label={tr("পাসওয়ার্ড", "Password")}
            icon="lock"
            secure
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            returnKeyType="go"
            editable={!busy}
            onSubmitEditing={() => void submit()}
            accessibilityLabel={tr("পাসওয়ার্ড", "Password")}
          />
          <TextLink title={tr("পাসওয়ার্ড ভুলে গেছেন?", "Forgot your password?")} onPress={() => onForgot(identifier.includes("@") ? identifier.trim() : "")} style={{ alignSelf: "flex-end" }} />
        </View>
        <Button title={busy ? tr("যাচাই হচ্ছে…", "Checking…") : tr("লগইন করুন", "Log in")} size="lg" block loading={busy} onPress={() => void submit()} />
      </Card>

      <ListGroup>
        <ListItem icon="sun-horizon" title={tr("নতুন এসেছেন?", "New here?")} subtitle={tr("ফ্রি ট্রায়াল ক্লাস বুক করুন", "Book a free trial class")} onPress={busy ? undefined : onSignUp} />
        <ListItem
          icon="whatsapp"
          iconTone="success"
          iconWeight="fill"
          title={tr("লগইনে সমস্যা হচ্ছে?", "Trouble logging in?")}
          subtitle={tr("হোয়াটসঅ্যাপে সাহায্য নিন", "Get help on WhatsApp")}
          onPress={() => void openWhatsApp(SUPPORT_WHATSAPP, "Hello Fajr Academy Support, I need assistance with my account login.")}
          right={<IconButton icon="phone" weight="fill" background={c.surfaceAlt} color={c.text} accessibilityLabel={tr("ফোন করুন", "Call support")} onPress={() => void callPhone(SUPPORT_PHONE)} />}
        />
        <ListItem icon="seal-check" title={tr("আইডি যাচাই করুন", "Check an ID")} subtitle={tr("শিক্ষার্থী বা শিক্ষকের আইডি আসল কি না", "Is a student's or teacher's ID genuine?")} onPress={onVerify} />
      </ListGroup>
      <T variant="small" color="faint" center>
        {tr("শিক্ষার্থী ও শিক্ষকের অ্যাকাউন্ট একাডেমি থেকে দেওয়া হয়। স্টাফ ও অ্যাডমিন ওয়েবসাইটে লগইন করবেন।", "Student and teacher accounts come from the academy. Staff and admins log in on the website.")}
      </T>
    </SkyPage>
  );
}
