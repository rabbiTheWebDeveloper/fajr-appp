import React from "react";
import { View } from "react-native";

import { formatDate, formatDateTime } from "@/lib/format";
import type { Tone } from "@/theme/palette";
import { Badge, Banner, Card, Sheet, T } from "@/ui";

export type CeoRequestType = "meeting_request" | "problem_report";

/** One request as GET /api/teacher-portal/ceo-requests returns it in `requests` */
export interface CeoRequest {
  _id: string;
  requestId: string;
  type: CeoRequestType;
  subject: string;
  message: string;
  status: "pending" | "seen" | "in-review" | "responded" | "closed";
  adminResponse?: string;
  respondedBy?: string;
  respondedAt?: string | null;
  createdAt: string;
}

const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "Sent", tone: "neutral" },
  seen: { label: "Seen", tone: "primary" },
  "in-review": { label: "In review", tone: "warning" },
  responded: { label: "Answered", tone: "success" },
  closed: { label: "Closed", tone: "neutral" },
};

export function RequestBadge({ status }: { status: string }) {
  const meta = STATUS_MAP[status] || STATUS_MAP.pending;
  return <Badge label={meta.label} tone={meta.tone} />;
}

/** "Meeting, 3 Dec 2026" */
export const requestLine = (request: CeoRequest) => `${request.type === "meeting_request" ? "Meeting" : "Problem"}, ${formatDate(request.createdAt, "short")}`;

/** A request in full: what was written, and the CEO's answer */
export function RequestSheet({ request, visible, onClose }: { request: CeoRequest | null; visible: boolean; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title={request?.subject} subtitle={request ? `${request.type === "meeting_request" ? "Meeting" : "Problem"}, ${request.requestId}` : undefined}>
      {request ? (
        <>
          <View style={{ alignSelf: "flex-start" }}>
            <RequestBadge status={request.status} />
          </View>
          <Card style={{ gap: 4 }}>
            <T variant="smallStrong" color="muted">
              What you wrote
            </T>
            <T selectable>{request.message}</T>
            <T variant="small" color="faint">
              {formatDateTime(request.createdAt)}
            </T>
          </Card>
          {request.adminResponse ? (
            <Card style={{ gap: 4 }}>
              <T variant="smallStrong" color="success">
                {request.respondedBy ? `Answer from ${request.respondedBy}` : "The CEO's answer"}
              </T>
              <T selectable>{request.adminResponse}</T>
              {request.respondedAt ? (
                <T variant="small" color="faint">
                  {formatDateTime(request.respondedAt)}
                </T>
              ) : null}
            </Card>
          ) : request.status === "closed" ? null : (
            <Banner tone="info" icon={request.status === "pending" ? "clock" : "eye"} message={request.status === "pending" ? "The CEO has not opened it yet." : "The CEO has seen it. The answer will show here."} />
          )}
        </>
      ) : null}
    </Sheet>
  );
}
