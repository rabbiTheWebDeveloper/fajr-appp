import React, { useCallback, useMemo, useRef, useState } from "react";
import { AppState, View } from "react-native";

import { apiRaw, errorMessage } from "@/api/client";
import { openInApp } from "@/lib/device";
import { formatNumber } from "@/lib/format";
import { useAppForeground } from "@/lib/hooks";
import { cleanAmountInput, currentMonthLabel, monthOptions, type PaymentCourse, type StudentPaymentInfo } from "@/screens/student/payments/types";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, Button, Chip, Icon, Input, ListGroup, ListItem, Row, Section, Select, Sheet, T, useSheetPresence } from "@/ui";

interface InitReply {
  success?: boolean;
  message?: string;
  transactionId?: string;
  /** The SSLCommerz gateway page to send the payer to */
  url?: string;
}

interface Props {
  info: StudentPaymentInfo | null;
  courses: PaymentCourse[];
  /** The amount box is owned by the screen, which fills it with what is due */
  amount: string;
  onAmountChange: (value: string) => void;
  /** Called once the payer is back from the gateway page, with the transaction id of that attempt */
  onGatewayClosed: (transactionId: string) => void;
}

const QUICK_AMOUNTS = [1000, 2000, 3000, 5000];

/** Pay the tuition fee online through the SSLCommerz gateway (bKash, Nagad, Rocket, cards…), in a sheet of its own */
export function OnlinePaymentSheet({ visible, onClose, ...props }: Props & { visible: boolean; onClose: () => void }) {
  const present = useSheetPresence(visible);
  return present ? <PayForm visible={visible} onClose={onClose} {...props} /> : null;
}

function PayForm({ info, courses, amount, onAmountChange, onGatewayClosed, visible, onClose }: Props & { visible: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const months = useMemo(() => monthOptions().map((m) => ({ value: m, label: m })), []);
  const [month, setMonth] = useState(currentMonthLabel);
  const [course, setCourse] = useState(courses[0]?._id ?? "");
  const [phone, setPhone] = useState(info?.phone ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const monthlyFee = info?.monthlyFee || 0;
  const monthlyDue = info?.monthlyDue || 0;

  // The attempt whose gateway page is open right now
  const attempt = useRef<{ transactionId: string } | null>(null);
  const finishAttempt = useCallback(() => {
    const open = attempt.current;
    if (!open) return;
    attempt.current = null;
    onGatewayClosed(open.transactionId);
  }, [onGatewayClosed]);

  // On Android the browser tab opens over the app and the "opened" promise settles at once,
  // so returning to the app is the dependable sign that the payer has left the gateway page.
  useAppForeground(finishAttempt);

  const pay = async () => {
    setError("");

    const numAmount = Number(amount);
    if (!numAmount || Number.isNaN(numAmount) || numAmount < 10) {
      setError("Please enter a valid amount (minimum ৳10 BDT).");
      return;
    }

    const cleanPhone = phone.trim().replace(/[\s-]/g, "");
    if (!cleanPhone || cleanPhone.length < 8) {
      setError("Please provide a valid phone number for SMS receipt.");
      return;
    }

    const courseTitle = courses.find((item) => item._id === course)?.title || info?.course || "Educational Fee";
    const purpose = `Tuition Fee - ${month} (${courseTitle})`;

    setLoading(true);
    try {
      const reply = await apiRaw<InitReply>("/api/payment/sslcommerz/init", {
        method: "POST",
        body: {
          name: (info?.fullName || "Student").trim(),
          amount: numAmount,
          phone: cleanPhone,
          // The gateway hands this id back so the paid amount is booked against the right student
          studentId: info?.studentId || "",
          purpose,
          email: info?.email || undefined,
        },
      });
      const data = reply.data;
      if (!data) throw new Error("Invalid response received from server. Please try again.");

      if (reply.ok && data.success && data.url) {
        attempt.current = { transactionId: data.transactionId || "" };
        const openedAt = Date.now();
        await openInApp(data.url);
        // Still in front after a real wait: the tab was closed (or never left the app), so check now.
        // Otherwise the return-to-app handler above does it.
        if (AppState.currentState === "active" && Date.now() - openedAt > 1500) finishAttempt();
      } else {
        setError(data.message || "Failed to initialize SSLCommerz gateway. Please try again.");
      }
    } catch (e) {
      setError(errorMessage(e, "Network error. Please check your connection and try again."));
    } finally {
      setLoading(false);
    }
  };

  const payLabel = amount && Number(amount) > 0 ? formatNumber(Number(amount)) : "0";

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      full
      title="Pay tuition"
      subtitle={[info?.fullName || "Student", info?.studentId].filter(Boolean).join(", ")}
      footer={
        <>
          {error ? <Banner tone="danger" message={error} /> : null}
          <Button title={loading ? "Opening the payment page…" : `Pay ৳${payLabel}`} icon="lock" iconWeight="fill" size="lg" block loading={loading} onPress={pay} />
        </>
      }
    >
      <Select label="For month" value={month} options={months} onChange={setMonth} searchable={false} icon="calendar" />

      {courses.length > 1 ? <Select label="Course" value={course} options={courses.map((item) => ({ value: item._id, label: item.title }))} onChange={setCourse} icon="book-open" /> : null}

      <View style={{ gap: 10 }}>
        <Input
          label="Amount"
          required
          hint="৳10 or more"
          placeholder="3000"
          keyboardType="numeric"
          value={amount}
          onChangeText={(text) => onAmountChange(cleanAmountInput(text))}
          big
          right={
            <T variant="title" color="faint">
              ৳
            </T>
          }
        />
        <Row gap={8} wrap>
          {monthlyDue > 0 && monthlyDue !== monthlyFee ? <Chip label={`All due, ৳${formatNumber(monthlyDue)}`} selected={Number(amount) === monthlyDue} onPress={() => onAmountChange(String(monthlyDue))} /> : null}
          {monthlyFee > 0 ? <Chip label={`Monthly, ৳${formatNumber(monthlyFee)}`} selected={Number(amount) === monthlyFee} onPress={() => onAmountChange(String(monthlyFee))} /> : null}
          {QUICK_AMOUNTS.filter((preset) => preset !== monthlyFee && preset !== monthlyDue).map((preset) => (
            <Chip key={preset} label={`৳${formatNumber(preset)}`} selected={Number(amount) === preset} onPress={() => onAmountChange(String(preset))} />
          ))}
        </Row>
      </View>

      <Input label="Phone for the receipt" required icon="phone" placeholder="017XXXXXXXX" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />

      <Section title="How you can pay">
        <ListGroup>
          <ListItem icon="smartphone" title="Mobile wallet" subtitle="bKash, Nagad, Rocket or Upay" />
          <ListItem icon="credit-card" title="Card" subtitle="Visa or MasterCard" />
          <ListItem icon="bank" title="Bank" subtitle="Islami Bank and others" />
        </ListGroup>
      </Section>
      <Row gap={10} align="flex-start">
        <Icon name="shield" size={19} color={c.successText} />
        <T variant="small" color="muted" style={{ flex: 1 }}>
          You choose the wallet or card on the next page, which belongs to SSLCommerz. We never see your card or wallet PIN.
        </T>
      </Row>
    </Sheet>
  );
}
