import React, { useCallback, useEffect, useState } from "react";
import { Animated, View } from "react-native";
import { StackActions, useNavigation } from "@react-navigation/native";

import { ApiError, apiRaw } from "@/api/client";
import { openWhatsApp } from "@/lib/device";
import { banglaDigits } from "@/lib/format";
import { GuestHeader } from "@/navigation/GuestHeader";
import { useNav, useRouteParams, useStepBack } from "@/navigation/nav";
import { CodeInput } from "@/screens/auth/CodeInput";
import { useGuestLang } from "@/screens/guest/GuestLang";
import { Banner, Button, Input, Row, Screen, StepBar, T, TextLink, useSlideIn } from "@/ui";

const SUPPORT_WHATSAPP = "8801641028312";
const OTP_LENGTH = 6;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_BYTES = 72;

type Step = "email" | "code" | "password";
const STEPS: Step[] = ["email", "code", "password"];

interface ApiReply {
  success?: boolean;
  message?: string;
  retryAfterSeconds?: number;
  data?: { resendAfterSeconds?: number; resetToken?: string };
}

async function post(path: string, body: unknown): Promise<{ status: number; reply: ApiReply }> {
  const result = await apiRaw<ApiReply>(path, { method: "POST", body, keepSessionOn401: true });
  return { status: result.status, reply: result.data ?? {} };
}

/** UTF-8 length, which is what the server's 72-byte limit counts */
function byteLength(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i++;
    } else bytes += 3;
  }
  return bytes;
}

/** Forgot password: email, then the 6-digit code, then a new password (the same three steps as the website) */
export default function PasswordResetScreen() {
  const nav = useNav();
  const navigation = useNavigation();
  const { tr, lang } = useGuestLang();
  const { email: typedEmail } = useRouteParams<{ email: string }>();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(typedEmail ?? "");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const index = STEPS.indexOf(step);
  const slide = useSlideIn(index);

  const startOver = useCallback(() => {
    setError("");
    setOtp("");
    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");
    setResendIn(0);
    setStep("email");
  }, []);
  useStepBack(step !== "email", startOver);

  /** One request at a time; anything but an answer from the server becomes a message */
  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : tr("সংযোগ পাওয়া যাচ্ছে না। ইন্টারনেট দেখে আবার চেষ্টা করুন।", "Could not connect. Check your internet and try again."));
    } finally {
      setBusy(false);
    }
  };

  /** Sends (or re-sends) the code. From the email step it also moves on to the code step. */
  const sendCode = () =>
    run(async () => {
      if (!email.trim()) return;
      const { status, reply } = await post("/api/auth/password-reset/send-otp", { email: email.trim() });
      if (reply.success) {
        setStep("code");
        setOtp("");
        setResendIn(reply.data?.resendAfterSeconds ?? 60);
        return;
      }
      // 429: a code went out a moment ago, so let them enter it instead of leaving them stuck
      if (status === 429 && reply.retryAfterSeconds) {
        setStep("code");
        setResendIn(reply.retryAfterSeconds);
      }
      setError(reply.message || tr("কোড পাঠানো যায়নি।", "Could not send the code."));
    });

  const verifyCode = () =>
    run(async () => {
      if (otp.length !== OTP_LENGTH) return;
      const { reply } = await post("/api/auth/password-reset/verify-otp", { email: email.trim(), otp });
      if (reply.success && reply.data?.resetToken) {
        setResetToken(reply.data.resetToken);
        setStep("password");
      } else {
        setError(reply.message || tr("কোডটি যাচাই করা যায়নি।", "Could not check the code."));
        setOtp("");
      }
    });

  const resetPassword = () => {
    if (newPassword.length < MIN_PASSWORD_LENGTH) return setError(tr("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।", "Use at least 6 characters."));
    if (byteLength(newPassword) > MAX_PASSWORD_BYTES) return setError(tr("পাসওয়ার্ডটি বেশি লম্বা। ছোট করুন।", "This password is too long. Make it shorter."));
    if (newPassword !== confirmPassword) return setError(tr("দুইবার একই পাসওয়ার্ড লেখা হয়নি।", "The two passwords are not the same."));
    void run(async () => {
      const { status, reply } = await post("/api/auth/password-reset/reset", { resetToken, newPassword });
      if (reply.success) {
        navigation.dispatch(StackActions.popTo("GuestLogin", { email: email.trim(), passwordChanged: true }));
        return;
      }
      // The 10 minutes ran out, or the code was already used: the only way forward is a new code
      if (status === 401) startOver();
      setError(reply.message || tr("পাসওয়ার্ড বদলানো যায়নি।", "Could not change the password."));
    });
  };

  const wait = lang === "bn" ? banglaDigits(resendIn) : String(resendIn);
  const action = {
    email: { title: busy ? tr("কোড পাঠানো হচ্ছে…", "Sending the code…") : tr("কোড পাঠান", "Send the code"), ready: !!email.trim(), press: () => void sendCode() },
    code: { title: busy ? tr("যাচাই হচ্ছে…", "Checking…") : tr("কোড যাচাই করুন", "Check the code"), ready: otp.length === OTP_LENGTH, press: () => void verifyCode() },
    password: { title: busy ? tr("সেভ হচ্ছে…", "Saving…") : tr("নতুন পাসওয়ার্ড সেভ করুন", "Save the new password"), ready: !!newPassword && !!confirmPassword, press: resetPassword },
  }[step];

  return (
    <Screen
      header={<GuestHeader title={tr("নতুন পাসওয়ার্ড", "New password")} canGoBack onBack={step === "email" ? nav.back : startOver} />}
      footer={<Button title={action.title} size="lg" block loading={busy} disabled={!action.ready} onPress={action.press} />}
    >
      <StepBar step={index + 1} count={STEPS.length} />
      <Animated.View style={[{ gap: 20 }, slide]}>
        {step === "email" ? (
          <>
            <View style={{ gap: 3 }}>
              <T variant="h2">{tr("আপনার ইমেইল লিখুন", "Enter your email")}</T>
              <T color="muted">{tr("একাডেমিতে যে ইমেইল দেওয়া আছে, সেখানে ৬ সংখ্যার একটি কোড পাঠাব।", "We will send a 6-digit code to the email address the academy has for you.")}</T>
            </View>
            <Input label={tr("ইমেইল", "Email")} icon="mail" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" autoFocus disabled={busy} returnKeyType="send" onSubmitEditing={() => void sendCode()} />
          </>
        ) : step === "code" ? (
          <>
            <View style={{ gap: 3 }}>
              <T variant="h2">{tr("ইমেইলের কোডটি লিখুন", "Enter the code from the email")}</T>
              <T color="muted">
                {tr(`${email.trim()} ঠিকানায় ৬ সংখ্যার কোড পাঠিয়েছি। কোডটি ১০ মিনিট চলবে।`, `We sent a 6-digit code to ${email.trim()}. It works for 10 minutes.`)}
              </T>
            </View>
            <CodeInput value={otp} onChange={setOtp} length={OTP_LENGTH} onDone={() => void verifyCode()} disabled={busy} invalid={!!error && !otp} accessibilityLabel={tr("৬ সংখ্যার কোড", "The 6-digit code")} />
            <Row justify="space-between" gap={12}>
              <T color="muted" style={{ flex: 1 }}>
                {tr("কোড আসেনি? স্প্যাম ফোল্ডারও দেখুন।", "No code yet? Look in the spam folder too.")}
              </T>
              {resendIn > 0 ? (
                <T variant="smallStrong" color="faint">
                  {tr(`আবার পাঠান (${wait})`, `Send again (${wait})`)}
                </T>
              ) : (
                <TextLink title={tr("আবার পাঠান", "Send again")} onPress={() => void sendCode()} />
              )}
            </Row>
          </>
        ) : (
          <>
            <View style={{ gap: 3 }}>
              <T variant="h2">{tr("নতুন পাসওয়ার্ড দিন", "Choose a new password")}</T>
              <T color="muted">{tr("কমপক্ষে ৬ অক্ষর। এরপর থেকে এটি দিয়ে লগইন করবেন।", "At least 6 characters. You will log in with it from now on.")}</T>
            </View>
            <Input label={tr("নতুন পাসওয়ার্ড", "New password")} icon="lock" secure value={newPassword} onChangeText={setNewPassword} autoComplete="new-password" autoCapitalize="none" autoFocus disabled={busy} />
            <Input label={tr("আবার লিখুন", "Type it again")} icon="lock" secure value={confirmPassword} onChangeText={setConfirmPassword} autoComplete="new-password" autoCapitalize="none" disabled={busy} returnKeyType="done" onSubmitEditing={resetPassword} />
          </>
        )}
      </Animated.View>
      {error ? <Banner tone="danger" message={error} /> : null}
      <TextLink title={tr("হোয়াটসঅ্যাপে সাহায্য নিন", "Get help on WhatsApp")} onPress={() => void openWhatsApp(SUPPORT_WHATSAPP, "Hello Fajr Academy Support, I need help resetting my password.")} style={{ alignSelf: "center" }} />
    </Screen>
  );
}
