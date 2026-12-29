import React, { useState } from "react";

import { api, errorMessage } from "@/api/client";
import { successFeedback } from "@/lib/device";
import {
  BANK_ACCOUNT_TYPE_OPTIONS,
  DEFAULT_BANK,
  MAX_PAYMENT_UPDATES,
  METHOD_OPTIONS,
  MFS_ACCOUNT_TYPE_OPTIONS,
  PROVIDER_OPTIONS,
  accountNumberLabel,
  applyMethodChange,
  applyProviderChange,
  isMobileWallet,
  isOtherBank,
  paymentPayload,
  paymentWindowStatus,
  type PaymentForm,
  type SavedPaymentInfo,
} from "@/screens/teacher/salary/payment-info";
import { banglaDigits } from "@/lib/format";
import { Banner, Button, Choices, Field, Input, Select, Sheet, useSheetPresence } from "@/ui";

interface PaymentInfoSheetProps {
  visible: boolean;
  onClose: () => void;
  /** The saved details the form starts from */
  initial: PaymentForm;
  updateCount: number;
  /** Called with the saved form and the server's new update count (undefined when it sent none) */
  onSaved: (form: PaymentForm, updateCount: number | undefined) => void;
}

type FieldErrors = Partial<Record<"customBankName" | "accountName" | "accountNumber" | "branchName" | "routingNumber", string>>;

const REQUIRED = "Please fill this in.";

/** The payout account form: bank or mobile wallet details the salary is sent to */
export default function PaymentInfoSheet(props: PaymentInfoSheetProps) {
  // Mounted only while open (or still sliding off), so each opening starts from the saved details
  if (!useSheetPresence(props.visible)) return null;
  return <PaymentInfoForm {...props} />;
}

function PaymentInfoForm({ visible, onClose, initial, updateCount, onSaved }: PaymentInfoSheetProps) {
  const [form, setForm] = useState<PaymentForm>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const set = (patch: Partial<PaymentForm>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setErrors({});
    setMessage("");
  };

  const wallet = isMobileWallet(form.method);
  const otherBank = isOtherBank(form);
  const defaultBank = form.method === "Bank_Transfer" && form.bankName === DEFAULT_BANK;

  const handleSave = async () => {
    // The window can close, and the limit can be reached, while the form is open
    if (!paymentWindowStatus().isOpen) {
      setMessage("পেমেন্ট তথ্য শুধু প্রতি মাসের ১৫ থেকে ০২ তারিখ রাত ১১:৫৯ পর্যন্ত বদলানো যায়।");
      return;
    }
    if (updateCount >= MAX_PAYMENT_UPDATES) {
      setMessage(`${banglaDigits(MAX_PAYMENT_UPDATES)} বার বদলানোর সুযোগ শেষ।`);
      return;
    }

    const found: FieldErrors = {};
    if (form.bankName === "Other" && !form.customBankName.trim()) found.customBankName = REQUIRED;
    if (!form.accountName.trim()) found.accountName = REQUIRED;
    if (!form.accountNumber.trim()) found.accountNumber = REQUIRED;
    if (otherBank && !form.branchName.trim()) found.branchName = REQUIRED;
    if (otherBank && !form.routingNumber.trim()) found.routingNumber = REQUIRED;
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      const data = await api.put<{ success?: boolean; message?: string; teacher?: { paymentInfo?: SavedPaymentInfo } }>("/api/teacher-portal/profile", { paymentInfo: paymentPayload(form) });
      if (!data.success) {
        setMessage(data.message || "Could not save your account.");
        return;
      }
      successFeedback();
      onSaved(form, data.teacher?.paymentInfo?.updateCount);
      onClose();
    } catch (err) {
      setMessage(errorMessage(err, "No internet connection. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      full
      onClose={saving ? () => {} : onClose}
      title="Where we send your salary"
      footer={
        <>
          {message ? <Banner tone="danger" message={message} /> : null}
          <Button title={saving ? "Saving…" : "Save account"} size="lg" loading={saving} block onPress={() => void handleSave()} />
        </>
      }
    >
      <Banner tone="warning" message={`সেভ করার আগে নাম ও নম্বর মিলিয়ে নিন। মোট ${banglaDigits(MAX_PAYMENT_UPDATES)} বার বদলানো যায়, আপনি বদলেছেন ${banglaDigits(updateCount)} বার।`} />

      <Field label="How" required>
        <Choices columns={2} accessibilityLabel="How" value={form.method} options={METHOD_OPTIONS} onChange={(method) => set(applyMethodChange(form, method))} />
      </Field>

      <Select label="Bank or wallet" required value={form.bankName || DEFAULT_BANK} options={PROVIDER_OPTIONS} onChange={(provider) => set(applyProviderChange(form, provider))} searchable />

      {form.bankName === "Other" ? (
        <Input
          label="Its name"
          required
          value={form.customBankName}
          onChangeText={(customBankName) => set({ customBankName })}
          placeholder="Name of the bank or wallet"
          error={errors.customBankName}
        />
      ) : null}

      <Input
        label="Name on the account"
        required
        value={form.accountName}
        onChangeText={(accountName) => set({ accountName })}
        placeholder="As the bank or wallet has it"
        autoCapitalize="words"
        error={errors.accountName}
      />

      <Input
        label={accountNumberLabel(form.method)}
        required
        value={form.accountNumber}
        onChangeText={(accountNumber) => set({ accountNumber })}
        placeholder={wallet ? "01800 000000" : "Account number"}
        keyboardType={wallet ? "phone-pad" : "default"}
        autoCapitalize="none"
        autoCorrect={false}
        error={errors.accountNumber}
      />

      {/* Other banks: account type, branch and routing number are all needed */}
      {otherBank ? (
        <>
          <Field label="Account type" required>
            <Choices columns={2} accessibilityLabel="Account type" value={form.accountType || "Savings"} options={BANK_ACCOUNT_TYPE_OPTIONS} onChange={(accountType) => set({ accountType })} />
          </Field>
          <Input
            label="Branch"
            required
            value={form.branchName}
            onChangeText={(branchName) => set({ branchName })}
            placeholder="Dhanmondi"
            error={errors.branchName}
          />
          <Input
            label="Routing number"
            required
            value={form.routingNumber}
            onChangeText={(routingNumber) => set({ routingNumber })}
            placeholder="9 digits"
            autoCapitalize="none"
            autoCorrect={false}
            error={errors.routingNumber}
          />
        </>
      ) : null}

      {/* The default bank only asks for routing or branch details as an extra */}
      {defaultBank ? (
        <Input
          label="Routing number or branch"
          value={form.routingNumber}
          onChangeText={(routingNumber) => set({ routingNumber })}
          placeholder="You can leave this empty"
          autoCapitalize="none"
          autoCorrect={false}
        />
      ) : null}

      {wallet ? (
        <Field label="Account type">
          <Choices columns={3} accessibilityLabel="Account type" value={form.accountType || "Personal"} options={MFS_ACCOUNT_TYPE_OPTIONS} onChange={(accountType) => set({ accountType })} />
        </Field>
      ) : null}
    </Sheet>
  );
}
