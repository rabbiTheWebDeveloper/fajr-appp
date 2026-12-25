import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Pressable, View } from "react-native";

import { ApiError, api, apiRaw, errorMessage, readAuthCookie, withSessionEndHeld } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { openExternal, openInApp, successFeedback } from "@/lib/device";
import { useAppForeground, useFetch } from "@/lib/hooks";
import { PAYMENT_REASON_TEXT, admissionWhatsAppLink, formatTaka, relativeFromNow, type AdmissionOffer, type TrialConversionStatus, type TrialPaymentStatus } from "@/lib/trial-config";
import { useTheme } from "@/theme/ThemeContext";
import { radius, type Tone } from "@/theme/palette";
import { Banner, Button, Card, ErrorState, GradientCard, Icon, IconChip, MIcon, Row, Sheet, Skeleton, T, toast, type IconName } from "@/ui";

/** GET /api/payment/admission/verify → data */
interface PaymentState {
  transactionId: string;
  status: TrialPaymentStatus;
  conversionStatus: TrialConversionStatus;
  fees: { admissionFee: number; monthlyFee: number; total: number };
  courseTitle: string;
  paidAt: string | null;
  studentId: string;
  message: string;
  redirectTo: string | null;
}

type ResultView = "processing" | "success" | "received" | "review" | "failed" | "cancelled";

/** Ask every 3 seconds for up to 3 minutes while the payment or the admission is still in progress, like the website */
const POLL_MS = 3000;
const MAX_POLLS = 60;
/** How long "Payment successful" stays on screen before the student portal opens */
const SWITCH_AFTER_MS = 2500;

function viewOf(p: PaymentState): ResultView {
  if (p.status === "success") {
    if (p.conversionStatus === "converted") return "success";
    if (p.conversionStatus === "failed" || p.conversionStatus === "duplicate") return "received";
    return "processing";
  }
  if (p.status === "on-hold") return "review";
  if (p.status === "failed" || p.status === "rejected") return "failed";
  if (p.status === "cancelled") return "cancelled";
  return "processing";
}

const VIEW_META: Record<ResultView, { title: string; tone: Tone; icon: IconName }> = {
  processing: { title: "Payment processing", tone: "info", icon: "loader" },
  success: {
    title: "Payment successful",
    tone: "success",
    icon: "check-circle",
  },
  received: {
    title: "Payment received",
    tone: "success",
    icon: "check-circle",
  },
  review: { title: "Payment under review", tone: "warning", icon: "shield" },
  failed: { title: "Payment failed", tone: "danger", icon: "alert-circle" },
  cancelled: { title: "Payment cancelled", tone: "warning", icon: "slash" },
};

function FeeRow({ label, amount, strong = false }: { label: string; amount: number; strong?: boolean }) {
  return (
    <Row justify="space-between" gap={12}>
      <T variant={strong ? "bodyStrong" : "body"} color={strong ? undefined : "muted"}>
        {label}
      </T>
      <T variant={strong ? "h2" : "body"} color={strong ? "success" : "muted"} style={{ fontVariant: ["tabular-nums"] }}>
        {formatTaka(amount)}
      </T>
    </Row>
  );
}

function SummaryRow({ label, value, mono, strong }: { label: string; value: string; mono?: boolean; strong?: boolean }) {
  return (
    <Row justify="space-between" gap={12} align="flex-start">
      <T variant="small" color="muted">
        {label}
      </T>
      <T variant={mono ? "mono" : strong ? "bodyStrong" : "small"} style={{ flexShrink: 1, textAlign: "right" }}>
        {value}
      </T>
    </Row>
  );
}

function Summary({ p }: { p: PaymentState }) {
  const { c } = useTheme();
  return (
    <View
      style={{
        gap: 8,
        padding: 14,
        borderRadius: radius.lg,
        backgroundColor: c.surfaceAlt,
      }}
    >
      {p.courseTitle ? <SummaryRow label="Course" value={p.courseTitle} strong /> : null}
      <SummaryRow label="Admission fee" value={formatTaka(p.fees.admissionFee)} />
      <SummaryRow label="First month fee" value={formatTaka(p.fees.monthlyFee)} />
      <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: 8 }}>
        <SummaryRow label="Total" value={formatTaka(p.fees.total)} strong />
      </View>
      {p.studentId ? (
        <Row justify="space-between" gap={12}>
          <T variant="small" color="muted">
            Your Student ID
          </T>
          <T variant="mono" color="success">
            {p.studentId}
          </T>
        </Row>
      ) : null}
      <Row justify="space-between" gap={12}>
        <T variant="caption" color="faint">
          Reference
        </T>
        <T variant="caption" color="muted" style={{ fontFamily: "monospace", flexShrink: 1, textAlign: "right" }} selectable>
          {p.transactionId}
        </T>
      </Row>
    </View>
  );
}

function TalkToUs({ reference }: { reference?: string }) {
  const message = `Assalamu Alaikum. I need help with my admission payment${reference ? ` (Ref: ${reference})` : ""}.`;
  return <Button title="Talk to us on WhatsApp" icon="message-circle" variant="secondary" block onPress={() => void openExternal(admissionWhatsAppLink(message))} />;
}

/**
 * What happened to an admission payment, checked with the server (which asks SSLCommerz itself) until it settles.
 * Once the student account exists the server answers with a student session: the app switches to it, so the new
 * student lands in the student portal with nothing to fill in or sign in to.
 */
function PaymentStatusSheet({ tranId, onClose }: { tranId: string | null; onClose: () => void }) {
  const { c } = useTheme();
  const { switchSession } = useAuth();
  const [payment, setPayment] = useState<PaymentState | null>(null);
  const [problem, setProblem] = useState<{
    kind: "unknown" | "sign-in" | "error";
    message: string;
  } | null>(null);
  const [polls, setPolls] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [switching, setSwitching] = useState(false);
  const [admitted, setAdmitted] = useState(false);
  // The student session handed back with "converted", until the app has switched to it
  const handover = useRef<{ token: string | null; studentId: string } | null>(null);
  const switched = useRef(false);

  // A different payment (or a fresh open): start over
  useEffect(() => {
    setPayment(null);
    setProblem(null);
    setPolls(0);
    setSwitching(false);
    setAdmitted(false);
    handover.current = null;
    switched.current = false;
  }, [tranId]);

  const goToStudentPortal = useCallback(async () => {
    const pending = handover.current;
    if (!pending || switched.current) return;
    switched.current = true;
    setSwitching(true);
    const notice = `Your admission is complete. Please sign in with your Student ID${pending.studentId ? ` ${pending.studentId}` : ""} and the same password.`;
    const ok = await switchSession(pending.token, notice);
    // On success the whole app re-opens as the student portal; this sheet goes with it
    if (ok) toast.success("Welcome to Fajr Academy! You are now a student.");
  }, [switchSession]);

  // Ask until the payment and the admission are settled
  useEffect(() => {
    if (!tranId) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let count = 0;
    const check = async () => {
      try {
        const reply = await apiRaw<{
          success?: boolean;
          message?: string;
          data?: PaymentState;
        }>("/api/payment/admission/verify", {
          params: { tran_id: tranId },
          keepSessionOn401: true,
        });
        if (!live) return;
        const body = reply.data;
        if (reply.status === 401)
          return setProblem({
            kind: "sign-in",
            message: body?.message || "Please sign in again to see this payment.",
          });
        if (reply.status === 404)
          return setProblem({
            kind: "unknown",
            message: "We could not find this payment for your account.",
          });
        if (!reply.ok || !body?.success || !body.data) throw new Error(body?.message || "Could not check the payment.");
        const next = body.data;
        setProblem(null);
        setPayment(next);
        count += 1;
        setPolls(count);
        const view = viewOf(next);
        if (view === "success" && next.redirectTo === "/student") {
          // The new student session comes with this very reply
          handover.current = {
            token: readAuthCookie(reply.headers),
            studentId: next.studentId,
          };
          setAdmitted(true);
          successFeedback();
          timer = setTimeout(() => void goToStudentPortal(), SWITCH_AFTER_MS);
          return;
        }
        if (view === "processing" && count < MAX_POLLS) timer = setTimeout(() => void check(), POLL_MS);
      } catch (cause) {
        if (live)
          setProblem({
            kind: "error",
            message: errorMessage(cause, "Could not check the payment."),
          });
      }
    };
    void check();
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
    };
  }, [tranId, attempt, goToStudentPortal]);

  const close = () => {
    // Admitted already: closing goes on to the student portal instead of back to the trial account
    if (handover.current) {
      void goToStudentPortal();
      return;
    }
    onClose();
  };
  const retry = () => {
    setProblem(null);
    setAttempt((n) => n + 1);
  };

  const view: ResultView = payment ? viewOf(payment) : problem ? "failed" : "processing";
  const meta = VIEW_META[view];
  const stillWaiting = payment !== null && view === "processing" && polls >= MAX_POLLS;
  const subtitle = problem
    ? problem.message
    : !payment
      ? "Checking your payment with the payment gateway…"
      : stillWaiting
        ? "This is taking longer than usual. If money was taken, it will be confirmed shortly; check again in a minute."
        : payment.message;

  return (
    <Sheet visible={Boolean(tranId)} onClose={close} title="Admission payment">
      <View style={{ alignItems: "center", gap: 10, paddingVertical: 6 }} accessibilityLiveRegion="polite">
        <IconChip icon={meta.icon} tone={meta.tone} size={64} />
        <T variant="h2" center>
          {problem?.kind === "sign-in" ? "Please sign in again" : meta.title}
        </T>
        <T variant="small" color="muted" center>
          {subtitle}
        </T>
      </View>

      {payment ? <Summary p={payment} /> : null}
      {!payment && tranId ? (
        <T variant="caption" color="faint" center style={{ fontFamily: "monospace" }}>
          Ref: {tranId}
        </T>
      ) : null}

      {view === "success" && admitted ? (
        <>
          <Row gap={8} justify="center">
            <Icon name="loader" size={15} color={c.successText} />
            <T variant="smallStrong" color="success">
              Opening your Student Dashboard…
            </T>
          </Row>
          <Button title="Go to Student Dashboard" iconRight="arrow-right" variant="success" block loading={switching} onPress={() => void goToStudentPortal()} />
        </>
      ) : null}

      {problem && problem.kind !== "unknown" ? <Button title="Try again" icon="rotate-ccw" variant="navy" block onPress={retry} /> : null}
      {stillWaiting ? <Button title="Check again" icon="rotate-ccw" variant="secondary" block onPress={retry} /> : null}
      {payment && (view === "failed" || view === "cancelled") ? (
        <Button title={payment.status === "rejected" ? "Back to my portal" : "Try again"} icon="rotate-ccw" variant="navy" block onPress={onClose} />
      ) : null}
      {view === "received" || view === "review" ? <Banner tone="success" icon="clock" message="Keep the reference above. Our team will contact you, and you can also reach us below." /> : null}
      {view !== "success" ? <TalkToUs reference={tranId ?? undefined} /> : null}
    </Sheet>
  );
}

/** The last attempt, when it needs a word: still processing (check its status), failed or cancelled */
function LastAttempt({ offer, onCheck }: { offer: AdmissionOffer; onCheck: (transactionId: string) => void }) {
  const { c } = useTheme();
  const last = offer.lastPayment;
  if (!last) return null;
  if (last.status === "pending") {
    return (
      <View
        style={{
          gap: 8,
          padding: 12,
          borderRadius: radius.md,
          backgroundColor: c.infoSoft,
        }}
      >
        <Row gap={8} align="flex-start">
          <Icon name="clock" size={15} color={c.infoText} style={{ marginTop: 2 }} />
          <T variant="small" color="info" style={{ flex: 1 }}>
            You started a payment {relativeFromNow(last.createdAt)}. If you completed it, check its status before paying again.
          </T>
        </Row>
        <Pressable onPress={() => onCheck(last.transactionId)} hitSlop={6} accessibilityRole="button" style={{ alignSelf: "flex-start", marginLeft: 23 }}>
          <T variant="smallStrong" color="info" style={{ textDecorationLine: "underline" }}>
            Check status
          </T>
        </Pressable>
      </View>
    );
  }
  if (last.status === "failed" || last.status === "cancelled") {
    const text = last.status === "cancelled" ? PAYMENT_REASON_TEXT.cancelled : (PAYMENT_REASON_TEXT[last.failureReason] ?? PAYMENT_REASON_TEXT.failed);
    return <Banner tone="warning" icon={last.status === "cancelled" ? "slash" : "alert-circle"} message={`Your last attempt did not complete. ${text} You can try again below.`} />;
  }
  return null;
}

/**
 * "Become a student" on the trial home screen: the admission fee and first month's fee the office set for this
 * person, the total, and Pay Now (SSLCommerz in an in-app browser tab). The amounts come from the server; the app
 * never sends one. `refreshKey` changing (pull to refresh) loads the offer again. `checkPayment` (a payment
 * reference from a link) opens that payment's status; `onPaymentChecked` says it was taken.
 */
export function AdmissionCard({
  whatsappLink,
  refreshKey,
  checkPayment,
  onPaymentChecked,
}: {
  whatsappLink: string;
  refreshKey?: number;
  checkPayment?: string | null;
  onPaymentChecked?: () => void;
}) {
  const { c } = useTheme();
  const { data, error, loading, reload, retry } = useFetch<{
    success?: boolean;
    data?: AdmissionOffer;
  }>("/api/trial-portal/admission", undefined, { cache: false });
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");
  const [statusOf, setStatusOf] = useState<string | null>(null);

  // While a payment is under way the trial account may close at any moment (the student account replaces it).
  // Its "signed out" replies are held back until the payment's result is known, so the app can switch over.
  const release = useRef<(() => void) | null>(null);
  const holdSessionEnd = useCallback(() => {
    if (release.current) return;
    void withSessionEndHeld(() => new Promise<void>((resolve) => (release.current = resolve)));
  }, []);
  const releaseSessionEnd = useCallback(() => {
    const done = release.current;
    release.current = null;
    done?.();
  }, []);
  useEffect(() => releaseSessionEnd, [releaseSessionEnd]);

  const firstRefresh = useRef(true);
  useEffect(() => {
    if (firstRefresh.current) {
      firstRefresh.current = false;
      return;
    }
    void reload();
  }, [refreshKey, reload]);

  // The gateway tab that is open right now: returning to the app shows how the payment went
  const gateway = useRef<{ tranId: string } | null>(null);
  const gatewayClosed = useCallback(() => {
    const open = gateway.current;
    if (!open) return;
    gateway.current = null;
    if (open.tranId) {
      setStatusOf(open.tranId);
    } else {
      // No reference to check: let the trial account's own replies count again, and show the card's latest state
      releaseSessionEnd();
      void reload();
    }
  }, [releaseSessionEnd, reload]);
  // On Android the browser tab opens over the app and its promise settles at once: coming back is the sign
  useAppForeground(gatewayClosed);

  const showStatus = useCallback(
    (tranId: string) => {
      holdSessionEnd();
      setStatusOf(tranId);
    },
    [holdSessionEnd],
  );

  useEffect(() => {
    if (!checkPayment) return;
    showStatus(checkPayment);
    onPaymentChecked?.();
  }, [checkPayment, showStatus, onPaymentChecked]);

  const closeStatus = () => {
    setStatusOf(null);
    releaseSessionEnd();
    void reload();
  };

  const payNow = async () => {
    setStartError("");
    setStarting(true);
    holdSessionEnd();
    try {
      const reply = await api.post<{
        data?: { url?: string; transactionId?: string };
      }>("/api/payment/admission/initiate");
      const url = reply.data?.url;
      if (!url) throw new Error("The payment page could not be opened. Please try again in a few minutes.");
      gateway.current = { tranId: reply.data?.transactionId || "" };
      const openedAt = Date.now();
      // SSLCommerz's own checkout page: the card / bKash / Nagad details are entered there, never in the app
      await openInApp(url);
      if (AppState.currentState === "active" && Date.now() - openedAt > 1500) gatewayClosed();
    } catch (cause) {
      gateway.current = null;
      // A payment was already started: show how that one went instead of starting another
      const earlier = cause instanceof ApiError ? (cause.data as { transactionId?: unknown } | null)?.transactionId : undefined;
      if (typeof earlier === "string" && earlier) {
        setStatusOf(earlier);
      } else {
        releaseSessionEnd();
        setStartError(errorMessage(cause, "Could not open the payment page."));
        void reload();
      }
    } finally {
      setStarting(false);
    }
  };

  // The status sheet stays put while the offer loads (a payment's status can be asked for from a link first)
  const statusSheet = <PaymentStatusSheet tranId={statusOf} onClose={closeStatus} />;

  if (!data?.data) {
    return (
      <>
        {!data && loading ? (
          <View accessibilityLabel="Loading admission details">
            <Skeleton height={240} rounded={20} />
          </View>
        ) : (
          <ErrorState compact message={error || "Could not load your admission details."} onRetry={retry} />
        )}
        {statusSheet}
      </>
    );
  }

  const offer = data.data;
  const last = offer.lastPayment;
  const received = offer.reason === "in-progress" || offer.reason === "under-review";

  return (
    <>
      <Card padding={0} style={{ overflow: "hidden", borderColor: c.success }}>
        <GradientCard gradient={["#059669", "#0f766e"]} padding={18} style={{ borderRadius: 0 }}>
          <MIcon name="school" size={34} color="#d1fae5" />
          <T variant="h2" color="onDark" style={{ marginTop: 8 }}>
            Purchase Course / Become a Student
          </T>
          <T variant="small" color="#ecfdf5" style={{ marginTop: 4, opacity: 0.92 }}>
            Pay once to take admission. Your account becomes a student account straight away. Same phone and password, nothing to fill in again.
          </T>
          {offer.courseTitle ? (
            <View
              style={{
                alignSelf: "flex-start",
                marginTop: 12,
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: radius.pill,
                backgroundColor: "rgba(255,255,255,0.16)",
              }}
            >
              <T variant="caption" color="onDark">
                Course: {offer.courseTitle}
              </T>
            </View>
          ) : null}
          <Pressable
            onPress={() => void openExternal(whatsappLink)}
            hitSlop={6}
            accessibilityRole="link"
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              marginTop: 14,
              alignSelf: "flex-start",
            }}
          >
            <Icon name="message-circle" size={15} color="#ffffff" />
            <T variant="smallStrong" color="onDark">
              Questions? Talk to us
            </T>
          </Pressable>
        </GradientCard>

        <View style={{ padding: 16, gap: 14 }}>
          {offer.fees ? (
            <View
              style={{
                borderWidth: 1,
                borderColor: c.border,
                borderRadius: radius.lg,
                padding: 14,
                gap: 8,
              }}
            >
              <FeeRow label="Admission fee" amount={offer.fees.admissionFee} />
              <FeeRow label="First month fee" amount={offer.fees.monthlyFee} />
              <View
                style={{
                  borderTopWidth: 1,
                  borderTopColor: c.border,
                  paddingTop: 10,
                }}
              >
                <FeeRow label="Total payable" amount={offer.fees.total} strong />
              </View>
            </View>
          ) : (
            <View
              style={{
                borderWidth: 1,
                borderStyle: "dashed",
                borderColor: c.borderStrong,
                borderRadius: radius.lg,
                padding: 14,
              }}
            >
              <T variant="body" color="muted">
                {offer.message}
              </T>
            </View>
          )}

          <LastAttempt offer={offer} onCheck={showStatus} />

          {received && last ? (
            <View
              style={{
                gap: 8,
                padding: 12,
                borderRadius: radius.md,
                backgroundColor: c.successSoft,
              }}
            >
              <Row gap={8} align="flex-start">
                <Icon name="shield" size={15} color={c.successText} style={{ marginTop: 2 }} />
                <T variant="small" color="success" style={{ flex: 1 }}>
                  {offer.message}
                </T>
              </Row>
              <Pressable
                onPress={() => showStatus(last.transactionId)}
                hitSlop={6}
                accessibilityRole="button"
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  alignSelf: "flex-start",
                  marginLeft: 23,
                }}
              >
                <T variant="smallStrong" color="success" style={{ textDecorationLine: "underline" }}>
                  View status
                </T>
                <Icon name="arrow-right" size={13} color={c.successText} />
              </Pressable>
            </View>
          ) : offer.fees ? (
            <>
              {!offer.eligible && offer.message ? (
                <Row gap={8} align="flex-start">
                  <Icon name="clock" size={15} color={c.warning} style={{ marginTop: 2 }} />
                  <T variant="small" color="muted" style={{ flex: 1 }}>
                    {offer.message}
                  </T>
                </Row>
              ) : null}
              {startError ? <Banner tone="danger" message={startError} /> : null}
              <Button
                title={starting ? "Opening secure payment…" : `Pay Now ${formatTaka(offer.fees.total)}`}
                variant="success"
                size="lg"
                block
                loading={starting}
                disabled={!offer.eligible}
                onPress={() => void payNow()}
              />
              <Row gap={6} justify="center">
                <Icon name="lock" size={12} color={c.textFaint} />
                <T variant="caption" color="faint" center>
                  Secure payment by SSLCommerz: bKash, Nagad, Rocket and cards
                </T>
              </Row>
            </>
          ) : null}
        </View>
      </Card>
      {statusSheet}
    </>
  );
}
