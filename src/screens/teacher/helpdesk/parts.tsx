import React from "react";
import { View } from "react-native";

import { timeAgo } from "@/lib/format";
import { hasNewStaffReply, isFinalStatus, isOwnMessage, lastActivity, resolveCategory, statusMeta, visibleMessages, type TicketItem } from "@/screens/teacher/helpdesk/helpdesk-utils";
import { Badge, Card, ListItem, ProgressBar, Row, T } from "@/ui";

/** Where a ticket stands, or that there is something new to read in it */
export function TicketBadge({ ticket }: { ticket: TicketItem }) {
  if (hasNewStaffReply(ticket)) return <Badge label="New reply" tone="primary" solid />;
  const meta = statusMeta(ticket.status);
  return <Badge label={meta.label} tone={meta.tone} />;
}

/** Sent, in review, resolved: how far the ticket has come */
export function TicketProgress({ ticket }: { ticket: TicketItem }) {
  const final = isFinalStatus(ticket.status);
  const step = final ? 2 : ticket.status === "open" ? 0 : 1;
  const steps = ["Sent", ticket.status === "on-hold" ? "On hold" : "In review", ticket.status === "closed" ? "Closed" : "Resolved"];
  return (
    <View accessible accessibilityLabel={`Progress: ${steps[step]}`} style={{ gap: 8 }}>
      <ProgressBar value={[8, 50, 100][step]} tone={final ? "success" : "primary"} />
      <Row justify="space-between">
        {steps.map((label, i) => (
          <T key={label} variant={i === step ? "smallStrong" : "small"} color={i === step ? (final ? "success" : "primary") : "faint"}>
            {label}
          </T>
        ))}
      </Row>
    </View>
  );
}

/** What was written last, by whom */
function lastLine(ticket: TicketItem): string {
  const last = visibleMessages(ticket).slice(-1)[0];
  if (!last) return ticket.description;
  return `${isOwnMessage(last) ? "You" : last.senderName || "Support"}: ${last.content}`;
}

/** The ticket that is still open, first on the page */
export function OpenTicketCard({ ticket, onPress }: { ticket: TicketItem; onPress: () => void }) {
  const category = resolveCategory(ticket);
  return (
    <Card onPress={onPress} style={{ gap: 12 }}>
      <Row gap={12} align="flex-start">
        <T variant="title" numberOfLines={2} style={{ flex: 1 }}>
          {ticket.title || category.short}
        </T>
        <TicketBadge ticket={ticket} />
      </Row>
      <View>
        <T variant="small" color="muted" numberOfLines={2}>
          {lastLine(ticket)}
        </T>
        <T variant="small" color="faint">
          {category.short}, {timeAgo(lastActivity(ticket))}
        </T>
      </View>
      <TicketProgress ticket={ticket} />
    </Card>
  );
}

/** One ticket in the list of all of them */
export function TicketRow({ ticket, onPress }: { ticket: TicketItem; onPress: () => void }) {
  const category = resolveCategory(ticket);
  return <ListItem icon={category.icon} title={ticket.title || category.short} subtitle={`${category.short}, ${timeAgo(lastActivity(ticket))}`} right={<TicketBadge ticket={ticket} />} onPress={onPress} accessibilityLabel={`${ticket.title || category.short}, ${statusMeta(ticket.status).label}`} />;
}
