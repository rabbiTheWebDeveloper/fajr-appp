import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import { banglaDigits, formatDate, formatMoney, formatMonthKey } from "@/lib/format";
import { useFetch, useNow } from "@/lib/hooks";
import { SALARY_LOCK_MESSAGE, SALARY_LOCK_THRESHOLD } from "@/lib/teacher-salary-lock";
import PaymentInfoSheet from "@/screens/teacher/salary/PaymentInfoSheet";
import { paymentWindowText } from "@/screens/teacher/salary/parts";
import {
  BANK_ACCOUNT_TYPE_OPTIONS,
  EMPTY_PAYMENT_FORM,
  MAX_PAYMENT_UPDATES,
  METHOD_OPTIONS,
  MFS_ACCOUNT_TYPE_OPTIONS,
  formFromSaved,
  isMobileWallet,
  isOtherBank,
  paymentCompletion,
  paymentWindowStatus,
  type PaymentForm,
  type SavedPaymentInfo,
} from "@/screens/teacher/salary/payment-info";
import { useTeacher } from "@/screens/teacher/TeacherContext";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Badge, Banner, Button, Card, EmptyState, ErrorState, Icon, ListGroup, ListItem, type Option, ProgressBar, Row, Screen, Section, Skeleton, SkeletonList, T, TextLink, toast } from "@/ui";

/** One TeacherSalary document, as far as the salary page shows it */
interface SalaryRecord {
  _id: string;
  /** "YYYY-MM" */
  month: string;
  calculatedAmount: number;
  status: "pending" | "paid";
  createdAt?: string;
  /** Whole percent of the month's routine classes done; null when there is no routine to measure against */
  classPercentage?: number | null;
  /** Under the class-percentage threshold and not yet released by the office (the invoice stays hidden) */
  locked?: boolean;
}

interface SalaryReply {
  success?: boolean;
  salaries?: SalaryRecord[];
  message?: string;
}

interface ProfileReply {
  success?: boolean;
  teacher?: { paymentInfo?: SavedPaymentInfo };
}

const labelOf = (options: Option[], value: string) => options.find((o) => o.value === value)?.label ?? value;
const percentOf = (record: SalaryRecord) => (typeof record.classPercentage === "number" ? record.classPercentage : null);

/** The newest month on night blue: how much, how many of the classes were done, and whether it is paid */
function LatestSalary({ record }: { record: SalaryRecord }) {
  const { c } = useTheme();
  const pct = percentOf(record);
  const state = record.locked ? { icon: "lock" as const, text: "Locked" } : record.status === "paid" ? { icon: "check-circle" as const, text: "Paid" } : { icon: "clock" as const, text: "Not paid yet" };
  return (
    <View style={{ gap: 14, padding: 20, borderRadius: radius.xl, backgroundColor: c.navy }}>
      <View>
        <Row justify="space-between" gap={12}>
          <T color="onDarkMuted" style={{ flex: 1 }}>
            {formatMonthKey(record.month)}
          </T>
          <Icon name={state.icon} size={18} weight="fill" color={record.locked ? c.gold : c.onDark} />
          <T variant="smallStrong" color="onDark">
            {state.text}
          </T>
        </Row>
        <T variant="display" color="onDark" selectable style={{ fontSize: 40, lineHeight: 50 }}>
          {formatMoney(record.calculatedAmount)}
        </T>
      </View>
      {pct !== null ? (
        <View style={{ gap: 8 }}>
          <ProgressBar value={pct} color={c.gold} trackColor="rgba(255,255,255,0.2)" />
          <T variant="small" color="onDarkMuted">
            {pct}% of your routine classes done
          </T>
        </View>
      ) : null}
    </View>
  );
}

/** Where the salary is sent, in one line and a second one */
function accountText(form: PaymentForm): { title: string; subtitle: string } {
  const wallet = isMobileWallet(form.method);
  const bank = (form.bankName === "Other" ? form.customBankName : form.bankName) || labelOf(METHOD_OPTIONS, form.method);
  const type = wallet ? labelOf(MFS_ACCOUNT_TYPE_OPTIONS, form.accountType || "Personal") : isOtherBank(form) ? labelOf(BANK_ACCOUNT_TYPE_OPTIONS, form.accountType || "Savings") : "";
  return {
    title: [bank, type.toLowerCase()].filter(Boolean).join(", "),
    subtitle: [form.accountNumber, form.accountName, isOtherBank(form) ? form.branchName : "", form.routingNumber ? `routing ${form.routingNumber}` : ""].filter(Boolean).join(", "),
  };
}

export default function TeacherSalaryScreen() {
  const { refreshProfile, refreshSalaryLocks } = useTeacher();
  const salary = useFetch<SalaryReply>("/api/teacher-portal/salary");
  // The payout details are read once (and on pull-to-refresh), so a quiet reload never changes them under the teacher
  const profile = useFetch<ProfileReply>("/api/teacher-portal/profile", undefined, { refetchOnFocus: false });

  const [form, setForm] = useState<PaymentForm>(EMPTY_PAYMENT_FORM);
  const [hasSaved, setHasSaved] = useState(false);
  const [updateCount, setUpdateCount] = useState(0);
  const [editing, setEditing] = useState(false);
  const syncFromServer = useRef(true);

  useEffect(() => {
    const data = profile.data;
    if (!data || !syncFromServer.current) return;
    syncFromServer.current = false;
    const saved = data.success ? data.teacher?.paymentInfo : undefined;
    setForm(saved ? formFromSaved(saved) : EMPTY_PAYMENT_FORM);
    setHasSaved(!!saved);
    setUpdateCount(saved?.updateCount || 0);
  }, [profile.data]);

  const payWindow = paymentWindowStatus(useNow(30000));
  const left = Math.max(0, MAX_PAYMENT_UPDATES - updateCount);
  const canEdit = payWindow.isOpen && left > 0;

  const onRefresh = async () => {
    syncFromServer.current = true;
    await Promise.all([salary.refresh(), profile.refresh(), refreshSalaryLocks()]);
  };

  const salaries = salary.data?.success && Array.isArray(salary.data.salaries) ? salary.data.salaries : [];
  const [latest, ...past] = salaries;
  const locked = salaries.filter((record) => record.locked);
  const account = accountText(form);
  const incomplete = hasSaved && paymentCompletion(form).pct < 100;

  return (
    <Screen onRefresh={onRefresh} refreshing={salary.refreshing || profile.refreshing}>
      {salary.loading ? (
        <Skeleton height={168} rounded={24} />
      ) : !salary.data?.success ? (
        <Card padding={0}>
          <ErrorState title="We could not load your salary" message={salary.error || salary.data?.message} onRetry={salary.retry} />
        </Card>
      ) : latest ? (
        <LatestSalary record={latest} />
      ) : (
        <Card padding={0}>
          <EmptyState icon="money" title="No salary yet" message="Your salary shows here once the office has worked it out." />
        </Card>
      )}

      {/* Months whose class percentage is under the threshold stay locked until the office releases them */}
      {locked.length > 0 ? (
        <Banner
          tone="danger"
          icon="lock"
          title={`${locked.map((record) => `${formatMonthKey(record.month)} (${record.classPercentage ?? "—"}%)`).join(", ")}`}
          message={`ক্লাস ${banglaDigits(SALARY_LOCK_THRESHOLD)}%-এর নিচে, তাই ইনভয়েস লক করা হয়েছে। ${SALARY_LOCK_MESSAGE}`}
        />
      ) : null}

      <Section title="Where we send it" gap={10}>
        {profile.loading ? (
          <Skeleton height={74} rounded={18} />
        ) : !profile.data ? (
          <Card padding={0}>
            <ErrorState compact title="We could not load your account" message={profile.error} onRetry={profile.retry} />
          </Card>
        ) : hasSaved ? (
          <ListGroup>
            <ListItem icon={isMobileWallet(form.method) ? "smartphone" : "bank"} title={account.title} titleLines={2} subtitle={account.subtitle} subtitleLines={4} right={canEdit ? <TextLink title="Edit" onPress={() => setEditing(true)} style={{ paddingVertical: 4 }} /> : <Icon name="lock" size={17} />} />
          </ListGroup>
        ) : (
          <Card style={{ gap: 14 }}>
            <T color="muted">Add the bank account or mobile wallet your salary should go to.</T>
            <Button title="Add your account" variant="soft" block disabled={!canEdit} onPress={() => setEditing(true)} />
          </Card>
        )}
        {incomplete ? <Banner tone="warning" message="Some of the account details are missing. Without them your salary may be late." /> : null}
        {profile.data ? (
          <Banner tone={payWindow.isOpen && left > 0 ? "success" : "warning"} icon={canEdit ? "unlock" : "lock"} message={left > 0 ? `${paymentWindowText(payWindow)} ${banglaDigits(MAX_PAYMENT_UPDATES)} বারের মধ্যে আর ${banglaDigits(left)} বার বদলাতে পারবেন।` : `${banglaDigits(MAX_PAYMENT_UPDATES)} বার বদলানোর সুযোগ শেষ। আরও বদলাতে চাইলে অফিসে জানান।`} />
        ) : null}
      </Section>

      {salary.loading ? (
        <SkeletonList count={3} />
      ) : past.length ? (
        <Section title="Past months">
          <ListGroup inset={16}>
            {past.map((record) => {
              const pct = percentOf(record);
              return (
                <Row key={record._id} gap={12} style={{ paddingVertical: 13, paddingHorizontal: 16 }}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <T variant="bodyStrong">{formatMonthKey(record.month)}</T>
                    <T variant="small" color={pct !== null && pct < SALARY_LOCK_THRESHOLD ? "danger" : "muted"}>
                      {pct === null ? formatDate(record.createdAt, "short", "") : `${pct}% of classes`}
                    </T>
                  </View>
                  <T variant="bodyStrong" selectable>
                    {formatMoney(record.calculatedAmount)}
                  </T>
                  <Badge label={record.locked ? "Locked" : record.status === "paid" ? "Paid" : "Not paid yet"} tone={record.locked ? "danger" : record.status === "paid" ? "success" : "warning"} />
                </Row>
              );
            })}
          </ListGroup>
        </Section>
      ) : null}

      <PaymentInfoSheet
        visible={editing}
        onClose={() => setEditing(false)}
        initial={form}
        updateCount={updateCount}
        onSaved={(saved, serverCount) => {
          setForm(saved);
          setHasSaved(true);
          setUpdateCount((prev) => serverCount ?? prev + 1);
          toast.success("Account saved");
          void refreshProfile();
        }}
      />
    </Screen>
  );
}
