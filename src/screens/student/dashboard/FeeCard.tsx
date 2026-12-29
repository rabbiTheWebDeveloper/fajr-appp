import React from "react";

import type { FeeSummary } from "@/lib/student-dashboard-shared";
import { useNav } from "@/navigation/nav";
import { academyMonthDay, taka } from "@/screens/student/dashboard/utils";
import { Badge, Button, ListGroup, ListItem } from "@/ui";

/** Whether the fee needs the student's attention (a balance is due, or a payment is waiting to be confirmed). */
export const feeNeedsAttention = (fee: FeeSummary) => fee.monthlyDue > 0 || fee.underReview !== null;

/**
 * The fee status, taken from the same figure the Payments page shows ("current balance due"),
 * not guessed from the calendar: a student who owes nothing is never told to pay.
 */
export default function FeeCard({ fee }: { fee: FeeSummary }) {
  const nav = useNav();
  const open = () => nav.go("StudentPayments");

  if (fee.underReview) {
    return (
      <ListGroup>
        <ListItem
          icon="hourglass"
          iconTone="warning"
          title={`${taka(fee.underReview.amount)} is being checked`}
          titleLines={2}
          subtitle={`${fee.underReview.month ? `For ${fee.underReview.month}. ` : ""}The academy will confirm it soon.`}
          onPress={open}
          chevron
        />
      </ListGroup>
    );
  }

  if (fee.monthlyDue > 0) {
    return (
      <ListGroup>
        <ListItem
          icon="wallet"
          iconTone="warning"
          title={`Fee due, ${taka(fee.monthlyDue)}`}
          titleLines={2}
          subtitle={fee.monthlyFee > 0 && fee.monthlyFee !== fee.monthlyDue ? `Your monthly fee is ${taka(fee.monthlyFee)}` : "bKash, Nagad, card and more"}
          right={<Button title="Pay" size="sm" variant="navy" onPress={open} accessibilityLabel={`Pay ${taka(fee.monthlyDue)}`} />}
        />
      </ListGroup>
    );
  }

  const paidOn = fee.lastPaid ? academyMonthDay(fee.lastPaid.at) : null;
  return (
    <ListGroup>
      <ListItem
        icon="wallet"
        iconTone="success"
        title="Nothing is due"
        subtitle={fee.lastPaid ? `Last payment ${taka(fee.lastPaid.amount)}${paidOn ? `, ${paidOn.day} ${paidOn.month}` : ""}` : "Alhamdulillah"}
        right={<Badge tone="success" icon="check" label="Paid" />}
        onPress={open}
        chevron
      />
    </ListGroup>
  );
}
