import React, { useMemo, useState } from "react";

import { apiRaw } from "@/api/client";
import { successFeedback } from "@/lib/device";
import { PAYMENTS_PATH, cleanAmountInput, currentMonthLabel, monthOptions, type PaymentCourse } from "@/screens/student/payments/types";
import { Banner, Button, Input, Select, Sheet, T, toast, useSheetPresence } from "@/ui";

/** The payment methods the Payment model accepts, with the website's labels */
const CHANNELS = [
  { value: "bank-transfer", label: "Bank transfer (Islami Bank)" },
  { value: "mobile-banking", label: "Mobile banking (bKash, Nagad, Rocket)" },
  { value: "credit-card", label: "Credit or debit card" },
  { value: "cash", label: "Cash at the office" },
  { value: "other", label: "Other" },
];

interface Props {
  courses: PaymentCourse[];
  /** Called after the slip is saved so the screen can reload the history */
  onSubmitted: () => void;
}

/**
 * "Send a slip": the payer already paid outside the gateway (bank deposit, personal transfer, cash) and sends the
 * transaction details for the admin to check. The payment is saved as "pending" until it is verified.
 */
export function SlipSheet({ visible, onClose, ...props }: Props & { visible: boolean; onClose: () => void }) {
  const present = useSheetPresence(visible);
  return present ? <SlipForm visible={visible} onClose={onClose} {...props} /> : null;
}

function SlipForm({ courses, onSubmitted, visible, onClose }: Props & { visible: boolean; onClose: () => void }) {
  const months = useMemo(() => monthOptions().map((m) => ({ value: m, label: m })), []);
  const [course, setCourse] = useState(courses[0]?._id ?? "");
  const [month, setMonth] = useState(currentMonthLabel);
  const [paymentMethod, setPaymentMethod] = useState("bank-transfer");
  const [amount, setAmount] = useState("");
  const [details, setDetails] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const hasCourses = courses.length > 0;
  // The chosen course can leave the list after a reload; fall back to the first one, as the website does
  const selectedCourse = courses.some((item) => item._id === course) ? course : (courses[0]?._id ?? "");

  const submit = async () => {
    if (!amount || !(Number(amount) >= 1)) {
      setError("Please enter a valid amount.");
      return;
    }
    if (!details.trim()) {
      setError("Please enter the transaction details.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const reply = await apiRaw<{ success?: boolean; message?: string }>(PAYMENTS_PATH, {
        method: "POST",
        body: { amount: Number(amount), course: selectedCourse, paymentMethod, paymentMethodDetails: details, notes, month },
      });
      if (reply.data?.success) {
        successFeedback();
        toast.success("Slip sent. We check it within 24 hours.");
        onSubmitted();
        onClose();
      } else {
        setError(reply.data?.message || "Failed to submit.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      full
      title="Send a slip"
      subtitle="Paid by bank, bKash or cash? We check it within 24 hours."
      footer={
        <>
          {error ? <Banner tone="danger" message={error} /> : null}
          <Button title="Send slip" icon="send" size="lg" block loading={submitting} disabled={!hasCourses} onPress={submit} />
        </>
      }
    >
      <Select
        label="Course"
        value={hasCourses ? selectedCourse : null}
        options={courses.map((item) => ({ value: item._id, label: item.title }))}
        onChange={setCourse}
        placeholder="No enrolled courses"
        disabled={!hasCourses}
        icon="book-open"
      />

      <Select label="For month" value={month} options={months} onChange={setMonth} searchable={false} icon="calendar" />

      <Select label="How did you pay?" value={paymentMethod} options={CHANNELS} onChange={setPaymentMethod} icon="credit-card" />

      <Input
        label="Amount"
        required
        placeholder="e.g. 3000"
        keyboardType="numeric"
        value={amount}
        onChangeText={(text) => setAmount(cleanAmountInput(text))}
        right={
          <T variant="bodyStrong" color="faint">
            ৳
          </T>
        }
      />

      <Input label="Transaction details" required multiline placeholder="Transaction ID, the number you sent from, or the bank branch" value={details} onChangeText={setDetails} />

      <Input label="Anything else? (optional)" placeholder="A note for the accounts team" value={notes} onChangeText={setNotes} />
    </Sheet>
  );
}
