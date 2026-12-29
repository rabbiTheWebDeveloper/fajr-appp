import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, View } from "react-native";
import { useNavigation } from "@react-navigation/native";

import { ApiError, api, apiRaw, errorMessage, readAuthCookie, withSessionEndHeld } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { openExternal, openInApp, successFeedback } from "@/lib/device";
import { useAppForeground, useFetch } from "@/lib/hooks";
import { PAYMENT_REASON_TEXT, admissionWhatsAppLink, formatTaka, relativeFromNow, type AdmissionOffer, type TrialConversionStatus, type TrialPaymentStatus } from "@/lib/trial-config";
import { useRouteParams } from "@/navigation/nav";
import { useTrial } from "@/screens/trial/TrialContext";
import { useTheme } from "@/theme/ThemeContext";
import { toneColors, type Tone } from "@/theme/palette";
import { Banner, Button, ErrorState, Icon, type IconName, InfoRow, ListGroup, ListItem, Screen, Section, Sheet, Skeleton, T, TextLink, toast } from "@/ui";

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

function Summary({ p }: { p: PaymentState }) {
  return (
    <ListGroup inset={16}>
      {p.courseTitle ? <InfoRow label="Course" value={p.courseTitle} /> : null}
      <InfoRow label="Admission fee" value={formatTaka(p.fees.admissionFee)} />
      <InfoRow label="First month" value={formatTaka(p.fees.monthlyFee)} />
      <InfoRow label="Total" value={formatTaka(p.fees.total)} strong />
      {p.studentId ? <InfoRow label="Your Student ID" value={p.studentId} color="success" /> : null}
      <InfoRow label="Reference" value={p.transactionId} />
    </ListGroup>
  );
}

function TalkToUs({ reference }: { reference?: string }) {
  const message = `Assalamu Alaikum. I need help with my admission payment${reference ? ` (Ref: ${reference})` : ""}.`;
  return <Button title="Talk to us on WhatsApp" icon="whatsapp" iconWeight="fill" variant="secondary" block onPress={() => void openExternal(admissionWhatsAppLink(message))} />;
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
        {view === "processing" ? <ActivityIndicator size="large" color={c.primary} style={{ height: 76 }} /> : <Icon name={meta.icon} size={76} weight="fill" color={toneColors(c, meta.tone).fg} />}
        <T variant="h2" center>
          {problem?.kind === "sign-in" ? "Please sign in again" : meta.title}
        </T>
        <T color="muted" center>
          {subtitle}
        </T>
      </View>

      {payment ? <Summary p={payment} /> : null}
      {!payment && tranId ? (
        <T variant="small" color="faint" center selectable>
          Reference: {tranId}
        </T>
      ) : null}

      {view === "success" && admitted ? (
        <>
          <Button title="Open the student portal" size="lg" block loading={switching} onPress={() => void goToStudentPortal()} />
        </>
      ) : null}

      {problem && problem.kind !== "unknown" ? <Button title="Try again" size="lg" block onPress={retry} /> : null}
      {stillWaiting ? <Button title="Check again" size="lg" block onPress={retry} /> : null}
      {payment && (view === "failed" || view === "cancelled") ? (
        <Button title={payment.status === "rejected" ? "Back to my portal" : "Try again"} size="lg" block onPress={onClose} />
      ) : null}
      {view === "received" || view === "review" ? <Banner tone="success" icon="clock" message="Keep the reference above. Our team will contact you, and you can also reach us below." /> : null}
      {view !== "success" ? <TalkToUs reference={tranId ?? undefined} /> : null}
    </Sheet>
  );
}

/** The last attempt, when it needs a word: still processing (check its status), failed or cancelled */
function LastAttempt({ offer, onCheck }: { offer: AdmissionOffer; onCheck: (transactionId: string) => void }) {
  const last = offer.lastPayment;
  if (!last) return null;
  if (last.status === "pending") {
    return (
      <Banner tone="info" icon="clock" message={`You started a payment ${relativeFromNow(last.createdAt)}. If you finished it, check how it went before paying again.`}>
        <TextLink title="Check the payment" onPress={() => onCheck(last.transactionId)} />
      </Banner>
    );
  }
  if (last.status === "failed" || last.status === "cancelled") {
    const text = last.status === "cancelled" ? PAYMENT_REASON_TEXT.cancelled : (PAYMENT_REASON_TEXT[last.failureReason] ?? PAYMENT_REASON_TEXT.failed);
    return <Banner tone="warning" message={`Your last payment did not go through. ${text} You can try again.`} />;
  }
  return null;
}

/**
 * Take admission: the admission fee and first month's fee the office set for this person, the total, and Pay
 * (SSLCommerz in an in-app browser tab). The amounts come from the server; the app never sends one. Opened from a
 * payment link (/payment/admission?tran_id=…) it first shows how that payment went.
 */
export default function AdmissionScreen() {
  const navigation = useNavigation();
  const { me } = useTrial();
  const { tran_id: checkPayment } = useRouteParams<{ tran_id: string }>();
  const { data, error, loading, refreshing, refresh, reload, retry } = useFetch<{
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
    navigation.setParams({ tran_id: undefined } as never);
  }, [checkPayment, showStatus, navigation]);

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
      <Screen onRefresh={refresh} refreshing={refreshing}>
        {!data && loading ? (
          <>
            <Skeleton height={210} rounded={18} />
            <Skeleton height={160} rounded={18} />
          </>
        ) : (
          <ErrorState message={error || "Could not load your admission details."} onRetry={retry} />
        )}
        {statusSheet}
      </Screen>
    );
  }

  const offer = data.data;
  const last = offer.lastPayment;
  const received = offer.reason === "in-progress" || offer.reason === "under-review";
  const who = me ? `I am ${me.profile.fullName} (${me.profile.trialUserId}). ` : "";
  const talk = admissionWhatsAppLink(`Assalamu Alaikum. ${who}I took a trial class and would like to take admission.`);

  return (
    <Screen
      onRefresh={refresh}
      refreshing={refreshing}
      footer={
        offer.fees && !received ? (
          <Button title={starting ? "Opening the payment page…" : `Pay ${formatTaka(offer.fees.total)}`} icon="lock" iconWeight="fill" size="lg" block loading={starting} disabled={!offer.eligible} onPress={() => void payNow()} />
        ) : undefined
      }
    >
      <T color="muted">Pay once. Your account becomes a student account straight away.</T>

      {received && last ? (
        <Banner tone="success" message={offer.message}>
          <TextLink title="See the payment" onPress={() => showStatus(last.transactionId)} />
        </Banner>
      ) : (
        <LastAttempt offer={offer} onCheck={showStatus} />
      )}
      {startError ? <Banner tone="danger" message={startError} /> : null}

      {offer.fees ? (
        <ListGroup inset={16}>
          {offer.courseTitle ? <InfoRow label="Course" value={offer.courseTitle} color="text" /> : null}
          <InfoRow label="Admission fee" value={formatTaka(offer.fees.admissionFee)} />
          <InfoRow label="First month" value={formatTaka(offer.fees.monthlyFee)} />
          <InfoRow label="Total" value={formatTaka(offer.fees.total)} strong />
        </ListGroup>
      ) : null}
      {!received && offer.message && (!offer.fees || !offer.eligible) ? <Banner tone="warning" icon="clock" message={offer.message} /> : null}

      <Section title="What happens next">
        <ListGroup>
          <ListItem icon="credit-card" title="Pay with bKash, Nagad, Rocket or card" titleLines={2} />
          <ListItem icon="id-card" title="You get a Student ID" titleLines={2} />
          <ListItem icon="teacher" title="Your teacher and weekly times are set" titleLines={2} />
        </ListGroup>
      </Section>
      <Banner tone="success" icon="shield" message="Payment is handled by SSLCommerz. We never see your card or wallet PIN." />
      <ListGroup>
        <ListItem icon="whatsapp" iconTone="success" iconWeight="fill" title="Questions about admission?" subtitle="Talk to us on WhatsApp" onPress={() => void openExternal(talk)} />
      </ListGroup>
      {statusSheet}
    </Screen>
  );
}
