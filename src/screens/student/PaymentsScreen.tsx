import React, { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";

import { api } from "@/api/client";
import { useAuth } from "@/auth/AuthContext";
import { tapFeedback } from "@/lib/device";
import { formatDate, formatMoney } from "@/lib/format";
import { useFetch } from "@/lib/hooks";
import { AccountsSheet } from "@/screens/student/payments/AccountsReference";
import { SlipSheet } from "@/screens/student/payments/ManualPaymentForm";
import { OnlinePaymentSheet } from "@/screens/student/payments/OnlinePaymentForm";
import { PaymentDetailSheet, PaymentRow } from "@/screens/student/payments/PaymentCard";
import { PaymentReceived } from "@/screens/student/payments/PaymentReceived";
import { loadReceiptSchedule, shareReceipt, type ReceiptSchedule } from "@/screens/student/payments/receipt";
import { PAYMENTS_PATH, VERIFY_PATH, defaultPayAmount, type GatewayPayment, type PaymentRecord, type PaymentsReply } from "@/screens/student/payments/types";
import { Banner, Button, Card, EmptyState, ErrorState, GradientCard, InfoRow, ListGroup, ListItem, Screen, Section, Skeleton, SkeletonList, T, toast } from "@/ui";

/** What opens over the page */
type Open = "pay" | "slip" | "accounts" | null;

/**
 * Student > Payments: what is due and one button to pay it through SSLCommerz, the payments made with their
 * receipts, and the other way round: the academy's own accounts and a slip to send.
 */
export default function StudentPaymentsScreen() {
  const { user } = useAuth();
  const { data, loading, refreshing, error, refresh, reload, retry, setData } = useFetch<PaymentsReply>(PAYMENTS_PATH, undefined, { cache: false });

  const [open, setOpen] = useState<Open>(null);
  const [sslAmount, setSslAmount] = useState("");
  const [received, setReceived] = useState<GatewayPayment | null>(null);
  // Back from the gateway without a confirmed payment: said once, at the top of the page
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [detail, setDetail] = useState<PaymentRecord | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const amountSeeded = useRef(false);
  // The class schedule only feeds the teacher / routine lines of a receipt, so once loaded it serves every receipt
  const schedule = useRef<ReceiptSchedule | null>(null);

  const info = data?.studentInfo ?? null;
  const payments = data?.payments ?? [];
  const courses = data?.enrolledCourses ?? [];
  const monthlyFee = info?.monthlyFee || 0;
  const monthlyDue = info?.monthlyDue || 0;

  // The online form starts with what is due (or the monthly fee when nothing is due)
  useEffect(() => {
    if (amountSeeded.current || !data?.success) return;
    amountSeeded.current = true;
    const amount = defaultPayAmount(data.studentInfo);
    if (amount > 0) setSslAmount(String(amount));
  }, [data]);

  const startPaying = () => {
    tapFeedback();
    setUnconfirmed(false);
    setOpen("pay");
  };

  // Back from the gateway page: ask the gateway's record of this attempt and reload the history, side by side
  const onGatewayClosed = useCallback(
    async (transactionId: string) => {
      const [verified, fresh] = await Promise.all([
        // "Not found" is the ordinary answer for a cancelled payment
        transactionId ? api.get<{ data?: GatewayPayment }>(VERIFY_PATH, { tran_id: transactionId }).then((reply) => reply.data ?? null, () => null) : null,
        api.get<PaymentsReply>(PAYMENTS_PATH).catch(() => null),
      ]);
      if (fresh?.success) {
        setData(fresh);
        const amount = defaultPayAmount(fresh.studentInfo);
        if (amount > 0) setSslAmount(String(amount));
      }
      // A successful gateway payment is saved under the transaction id the init call returned
      const record = transactionId ? fresh?.payments?.find((payment) => payment.transactionId === transactionId) : undefined;
      setOpen(null);
      if (verified || record) {
        setReceived(verified ?? { transactionId, amount: record?.amount, purpose: record?.month, cardType: record?.paymentMethodDetails, paidAt: record?.paidAt, createdAt: record?.createdAt });
      } else {
        setUnconfirmed(true);
      }
    },
    [setData]
  );

  const downloadInvoice = useCallback(
    async (payment: PaymentRecord) => {
      if (downloadingId) return;
      setDownloadingId(payment._id);
      try {
        const studentRef = typeof payment.student === "string" ? payment.student : payment.student?._id;
        if (!schedule.current) schedule.current = await loadReceiptSchedule(studentRef || user?._id);
        await shareReceipt(payment, info, schedule.current);
      } catch {
        toast.error("Could not generate invoice. Please try again.");
      } finally {
        setDownloadingId(null);
      }
    },
    [downloadingId, info, user?._id]
  );

  if (loading) {
    return (
      <Screen>
        <Skeleton height={188} rounded={24} />
        <Skeleton height={122} rounded={18} />
        <SkeletonList count={3} lines={2} />
      </Screen>
    );
  }

  if (!data?.success) {
    return (
      <Screen onRefresh={refresh} refreshing={refreshing}>
        <ErrorState title="Could not load your payments" message={error || data?.message} onRetry={retry} />
      </Screen>
    );
  }

  const slipsWaiting = payments.some((payment) => payment.status === "pending");

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      {unconfirmed ? (
        <Banner
          tone="info"
          title="No payment has arrived yet"
          message="If you did pay, it shows below in a few minutes: pull down to refresh. A cancelled payment is not recorded, and you can try again."
          onClose={() => setUnconfirmed(false)}
        />
      ) : null}
      {error ? <Banner tone="warning" title="Could not refresh" message={`${error} Showing what was loaded last.`} /> : null}

      <GradientCard gradient="navy" style={{ gap: 16 }}>
        <View>
          <T color="onDarkMuted">{monthlyDue > 0 ? "Due now" : "Nothing is due"}</T>
          <T color="onDark" weight="700" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 42, lineHeight: 50 }}>
            {formatMoney(monthlyDue)}
          </T>
        </View>
        <Button title={monthlyDue > 0 ? "Pay now" : "Pay ahead"} variant="gold" size="lg" block onPress={startPaying} />
        <T variant="small" color="onDarkMuted" center>
          bKash, Nagad, Rocket, Upay, card and bank
        </T>
      </GradientCard>

      <ListGroup inset={16}>
        <InfoRow label="Monthly fee" sub={info?.course || undefined} value={formatMoney(monthlyFee)} />
        <InfoRow label="Classes started" value={info?.joinDate ? formatDate(info.joinDate, "short") : "—"} />
      </ListGroup>

      <Section title={slipsWaiting ? "Payments" : "Paid"}>
        {payments.length === 0 ? (
          <Card padding={0}>
            <EmptyState icon="receipt" title="No payments yet" message="Your payments and their receipts are kept here." compact />
          </Card>
        ) : (
          <ListGroup>
            {payments.map((payment) => (
              <PaymentRow key={payment._id} payment={payment} fallbackCourse={info?.course} downloading={downloadingId === payment._id} onOpen={() => setDetail(payment)} onInvoice={() => void downloadInvoice(payment)} />
            ))}
          </ListGroup>
        )}
      </Section>

      <Section title="Paid another way?">
        <ListGroup>
          <ListItem icon="receipt" title="Send a bank or bKash slip" subtitle="We check it within 24 hours" onPress={() => setOpen("slip")} />
          <ListItem icon="bank" title="Our account numbers" onPress={() => setOpen("accounts")} />
        </ListGroup>
      </Section>

      <OnlinePaymentSheet visible={open === "pay"} onClose={() => setOpen(null)} info={info} courses={courses} amount={sslAmount} onAmountChange={setSslAmount} onGatewayClosed={onGatewayClosed} />
      <SlipSheet visible={open === "slip"} onClose={() => setOpen(null)} courses={courses} onSubmitted={reload} />
      <AccountsSheet visible={open === "accounts"} onClose={() => setOpen(null)} />
      <PaymentReceived
        payment={received}
        record={(received && payments.find((payment) => payment.transactionId === received.transactionId)) || null}
        downloading={downloadingId !== null}
        onReceipt={(payment) => void downloadInvoice(payment)}
        onClose={() => setReceived(null)}
      />
      <PaymentDetailSheet payment={detail} fallbackCourse={info?.course} downloading={!!detail && downloadingId === detail._id} onClose={() => setDetail(null)} onInvoice={(payment) => void downloadInvoice(payment)} />
    </Screen>
  );
}
