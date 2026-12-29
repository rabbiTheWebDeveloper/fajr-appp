import React from "react";
import { View } from "react-native";

import { formatDate, formatMoney } from "@/lib/format";
import { gatewayMethod, type GatewayPayment, type PaymentRecord } from "@/screens/student/payments/types";
import { useTheme } from "@/theme/ThemeContext";
import { Button, Icon, InfoRow, ListGroup, Sheet, T } from "@/ui";

interface PaymentReceivedProps {
  /** The payment that has just arrived; null keeps the page closed */
  payment: GatewayPayment | null;
  /** The same payment in the history, once the academy's books have it: that is what the receipt is made from */
  record: PaymentRecord | null;
  downloading: boolean;
  onReceipt: (record: PaymentRecord) => void;
  onClose: () => void;
}

/** Shown when the payer comes back from the gateway and the money has arrived */
export function PaymentReceived({ payment, record, downloading, onReceipt, onClose }: PaymentReceivedProps) {
  const { c } = useTheme();
  const rows: [string, string][] = payment
    ? [
        ["Amount", formatMoney(payment.amount || 0)],
        ["For", record?.month || payment.purpose || "Tuition fee"],
        ["Paid with", gatewayMethod(payment)],
        ["Date", formatDate(payment.paidAt || payment.createdAt, "short")],
        ["Transaction", payment.transactionId],
      ].filter((row): row is [string, string] => !!row[1])
    : [];
  return (
    <Sheet visible={!!payment} onClose={onClose} full footer={<Button title="Done" size="lg" block onPress={onClose} />}>
      <View style={{ alignItems: "center", gap: 6, paddingTop: 36, paddingBottom: 14 }}>
        <Icon name="check-circle" weight="fill" size={84} color={c.success} />
        <T variant="display" center style={{ marginTop: 6 }}>
          Payment received
        </T>
        <T color="muted" center>
          JazakAllahu khairan. Your payment is in the academy's books.
        </T>
      </View>
      <ListGroup inset={16}>
        {rows.map(([label, value]) => (
          <InfoRow key={label} label={label} value={value} color="text" />
        ))}
      </ListGroup>
      {record ? <Button title={downloading ? "Preparing the receipt…" : "Download receipt"} icon="file-pdf" variant="soft" block loading={downloading} onPress={() => onReceipt(record)} /> : null}
    </Sheet>
  );
}
