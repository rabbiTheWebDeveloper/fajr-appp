import React from "react";
import { copyText } from "@/lib/device";
import { ListGroup, ListItem, IconButton, type IconName, Section, Sheet, T } from "@/ui";

interface Account {
  icon: IconName;
  title: string;
  /** Lines of "label: value" above the copyable number */
  lines?: { label: string; value: string }[];
  numberLabel: string;
  number: string;
  /** What goes on the clipboard (the number without spaces or dashes) */
  copyValue: string;
  note: string;
}

/** The academy's own accounts, for people who pay outside the SSLCommerz gateway and then send a slip */
const ACCOUNTS: Account[] = [
  {
    icon: "bank",
    title: "Islami Bank Bangladesh Limited",
    lines: [{ label: "Account name", value: "Fajr Academy" }],
    numberLabel: "Account number",
    number: "20502900100141913",
    copyValue: "20502900100141913",
    note: "Panthapath branch, routing number 125263614",
  },
  {
    icon: "wallet",
    title: "bKash payment",
    numberLabel: "Merchant number",
    number: "01410764581",
    copyValue: "01410764581",
    note: 'Choose "Make Payment" in the bKash app and write your Student ID as the reference.',
  },
  {
    icon: "smartphone",
    title: "bKash send money",
    numberLabel: "Personal number",
    number: "+880 1634-813888",
    copyValue: "+8801634813888",
    note: 'Choose "Send Money" in the bKash app and write your name or Student ID as the reference.',
  },
];

export function AccountsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title="Our account numbers" subtitle="After you pay, send us a slip so we can match it">
      {ACCOUNTS.map((account) => (
        <Section key={account.title} title={account.title}>
          <ListGroup>
            {account.lines?.map((line) => <ListItem key={line.label} icon="user" title={line.value} subtitle={line.label} />)}
            <ListItem icon={account.icon} title={account.number} subtitle={account.numberLabel} right={<IconButton icon="copy" size={40} accessibilityLabel={`Copy ${account.numberLabel} ${account.number}`} onPress={() => void copyText(account.copyValue, "Number copied")} />} />
          </ListGroup>
          <T variant="small" color="faint" style={{ marginLeft: 2 }}>
            {account.note}
          </T>
        </Section>
      ))}
    </Sheet>
  );
}
