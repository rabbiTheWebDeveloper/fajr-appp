import React, { useEffect, useState } from "react";

import { apiRaw } from "@/api/client";
import { warningFeedback } from "@/lib/device";
import { formatDate } from "@/lib/format";
import { CodeInput } from "@/screens/auth/CodeInput";
import { Badge, Banner, Button, ListGroup, ListItem, Section, T, TextLink } from "@/ui";

const OTP_LENGTH = 6;

interface EmailVerificationProps {
  email?: string;
  verified: boolean;
  verifiedAt?: string | null;
  /** Called once the server confirmed the code, so the screen can update its copy of the profile */
  onVerified: (verifiedAt: string) => void;
}

interface OtpReply {
  success?: boolean;
  message?: string;
  retryAfterSeconds?: number;
  attemptsLeft?: number;
  data?: { resendAfterSeconds?: number; verifiedAt?: string };
}

/** POST that hands back the status too: a 429 here is an answer ("a code went out recently"), not a failure to hide */
async function post(path: string, body?: unknown): Promise<{ status: number; reply: OtpReply }> {
  const res = await apiRaw<OtpReply>(path, { method: "POST", body });
  return { status: res.status, reply: res.data ?? {} };
}

/**
 * The account's email. A 6-digit code is emailed to the address on file (one per minute, five per hour), valid for
 * 10 minutes; five wrong guesses burn it. The address itself is only changed by the administration.
 */
export function EmailVerification({ email, verified, verifiedAt, onVerified }: EmailVerificationProps) {
  const [entering, setEntering] = useState(false);
  const [otp, setOtp] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setTimeout(() => setResendIn((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const sendCode = async () => {
    setSending(true);
    setError("");
    setNotice("");
    try {
      const { status, reply } = await post("/api/teacher-portal/profile/email/send-otp");
      if (reply.success) {
        setEntering(true);
        setOtp("");
        setNotice(reply.message || "We sent you a code.");
        setResendIn(reply.data?.resendAfterSeconds ?? 60);
      } else {
        // 429 means a code went out recently, so let the teacher enter it instead of leaving them stuck
        if (status === 429) {
          setEntering(true);
          setResendIn(reply.retryAfterSeconds ?? 60);
        }
        setError(reply.message || "Could not send the code.");
      }
    } catch {
      setError("No internet connection. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const verifyCode = async () => {
    if (otp.length !== OTP_LENGTH || verifying) return;
    setVerifying(true);
    setError("");
    setNotice("");
    try {
      const { reply } = await post("/api/teacher-portal/profile/email/verify-otp", { otp });
      if (reply.success) {
        onVerified(reply.data?.verifiedAt ?? new Date().toISOString());
      } else {
        setError(reply.message || "This code is not right.");
        setOtp("");
        warningFeedback();
      }
    } catch {
      setError("No internet connection. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  const since = formatDate(verifiedAt, "long", "");

  return (
    <Section title="Your email" gap={12}>
      <ListGroup>
        <ListItem
          icon="mail"
          title={email || "No email on file"}
          titleLines={2}
          subtitle={email ? (verified ? (since ? `Verified on ${since}` : undefined) : undefined) : "Ask the office to add one, then verify it here."}
          right={email ? <Badge label={verified ? "Verified" : "Not verified"} tone={verified ? "success" : "warning"} /> : undefined}
        />
      </ListGroup>

      {email && !verified ? (
        <>
          {error ? <Banner tone="danger" message={error} /> : null}
          {notice ? <Banner tone="success" message={`${notice} It works for 10 minutes.`} /> : null}
          {entering ? (
            <>
              <CodeInput value={otp} onChange={setOtp} length={OTP_LENGTH} onDone={() => void verifyCode()} disabled={verifying} invalid={!!error && !otp} accessibilityLabel="The 6-digit code from the email" />
              <Button title="Verify" block loading={verifying} disabled={otp.length !== OTP_LENGTH} onPress={() => void verifyCode()} />
              <Button title={resendIn > 0 ? `Send again in ${resendIn} s` : "Send a new code"} variant="ghost" block loading={sending} disabled={verifying || resendIn > 0} onPress={() => void sendCode()} />
            </>
          ) : (
            <>
              <T color="muted" style={{ marginHorizontal: 2 }}>
                We email you a {OTP_LENGTH}-digit code. Type it here to show that the address is yours.
              </T>
              <Button title="Send me a code" variant="soft" block loading={sending} onPress={() => void sendCode()} />
              <TextLink title="I already have a code" onPress={() => setEntering(true)} style={{ alignSelf: "center" }} />
            </>
          )}
        </>
      ) : null}
    </Section>
  );
}
