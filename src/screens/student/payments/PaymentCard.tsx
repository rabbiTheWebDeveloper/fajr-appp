import React from "react";
import { ActivityIndicator } from "react-native";

import { formatDate, formatMoney } from "@/lib/format";
import { channelLabel, statusTone, type PaymentRecord } from "@/screens/student/payments/types";
import { useTheme } from "@/theme/ThemeContext";
import { toneColors } from "@/theme/palette";
import { Badge, Button, Card, Icon, type IconName, type IconWeight, KeyValue, ListItem, PressScale, Row, Sheet, T } from "@/ui";

/** The day the payment was made, or recorded when it has no paid date */
function dateLabel(payment: PaymentRecord): string {
  return formatDate(payment.paidAt || payment.createdAt, "short");
}

/** Online gateway payments carry a FAJR- transaction id */
function isGatewayPayment(payment: PaymentRecord): boolean {
  return !!payment.transactionId?.startsWith("FAJR-");
}

interface RowProps {
  payment: PaymentRecord;
  /** The course shown when the payment itself has none */
  fallbackCourse?: string;
  downloading: boolean;
  onOpen: () => void;
  onInvoice: () => void;
}

const LOOK: Record<string, { icon: IconName; weight: IconWeight }> = {
  completed: { icon: "check-circle", weight: "fill" },
  pending: { icon: "hourglass", weight: "regular" },
  failed: { icon: "x-circle", weight: "fill" },
};

/** One payment in the history: the month it was for, when and how it was paid, the amount and its receipt */
export function PaymentRow({ payment, fallbackCourse, downloading, onOpen, onInvoice }: RowProps) {
  const { c } = useTheme();
  const tone = statusTone(payment.status);
  const look = LOOK[payment.status ?? ""] ?? { icon: "receipt" as IconName, weight: "regular" as IconWeight };
  const done = payment.status === "completed";
  return (
    <ListItem
      left={<Icon name={look.icon} weight={look.weight} size={22} color={toneColors(c, tone).fg} />}
      title={payment.month || payment.course?.title || fallbackCourse || "Tuition"}
      subtitle={`${dateLabel(payment)}, ${channelLabel(payment)}${done ? "" : `. ${statusLabel(payment.status)}`}`}
      onPress={onOpen}
      right={
        <Row gap={4}>
          <T variant="bodyStrong">{formatMoney(Number(payment.amount || 0))}</T>
          <PressScale onPress={downloading ? undefined : onInvoice} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Download the receipt for ${payment.month || dateLabel(payment)}`} style={{ width: 40, height: 40, marginRight: -8, alignItems: "center", justifyContent: "center" }}>
            {downloading ? <ActivityIndicator size="small" color={c.primary} /> : <Icon name="download" size={20} color={c.primary} weight="bold" />}
          </PressScale>
        </Row>
      }
    />
  );
}

const statusLabel = (status?: string) => (status === "pending" ? "Being checked" : status ? status.charAt(0).toUpperCase() + status.slice(1) : "");

interface SheetProps {
  payment: PaymentRecord | null;
  fallbackCourse?: string;
  downloading: boolean;
  onClose: () => void;
  onInvoice: (payment: PaymentRecord) => void;
}

/** Everything on record about one payment */
export function PaymentDetailSheet({ payment, fallbackCourse, downloading, onClose, onInvoice }: SheetProps) {
  return (
    <Sheet
      visible={!!payment}
      onClose={onClose}
      title={payment ? formatMoney(Number(payment.amount || 0)) : ""}
      subtitle={payment ? `${payment.month || payment.course?.title || fallbackCourse || "Tuition"}` : undefined}
      footer={payment ? <Button title="Download receipt" icon="file-pdf" block loading={downloading} onPress={() => onInvoice(payment)} /> : undefined}
    >
      {payment ? (
        <Card style={{ paddingVertical: 8 }}>
          <KeyValue label="Transaction" value={payment.transactionId || "—"} mono />
          {payment.month ? <KeyValue label="Month" value={payment.month} /> : null}
          <KeyValue label="Course" value={payment.course?.title || fallbackCourse || "Tuition"} />
          <KeyValue label="Paid with" value={channelLabel(payment)} />
          <KeyValue label="Date" value={dateLabel(payment)} />
          <KeyValue label="Status" value={<Badge label={statusLabel(payment.status)} tone={statusTone(payment.status)} style={{ alignSelf: "flex-end" }} />} />
          {isGatewayPayment(payment) ? <KeyValue label="Gateway" value="SSLCommerz" /> : null}
        </Card>
      ) : null}
    </Sheet>
  );
}
