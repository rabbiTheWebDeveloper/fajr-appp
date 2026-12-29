import React, { useState } from "react";

import { formatDateTime } from "@/lib/format";
import { useFetch } from "@/lib/hooks";
import { Badge, Card, ErrorState, Icon, ListGroup, ListItem, Section, Skeleton, T, TextLink } from "@/ui";
import { useTheme } from "@/theme/ThemeContext";

interface LoginRecord {
  _id: string;
  action: string;
  ip?: string;
  userAgent?: string;
  browser?: string;
  os?: string;
  deviceType?: string;
  isMobile?: boolean;
  status?: string;
  createdAt?: string;
}

/** GET /api/auth/sessions: the last logins and logouts of this account, newest first */
interface SessionsReply {
  success?: boolean;
  message?: string;
  sessions?: LoginRecord[];
}

const FIRST = 4;

/** The server names browsers. This app is not one: it is known by the phone's own way of talking to a server. */
function deviceOf(record: LoginRecord): { name: string; phone: boolean } {
  const agent = record.userAgent ?? "";
  if (/okhttp/i.test(agent)) return { name: "Fajr Academy app, Android", phone: true };
  if (/cfnetwork|darwin/i.test(agent)) return { name: "Fajr Academy app, iPhone", phone: true };
  const known = (value?: string) => (value && !/^unknown/i.test(value) ? value : "");
  const name = [known(record.browser), known(record.os)].filter(Boolean).join(" on ");
  return { name: name || "Unknown device", phone: !!record.isMobile };
}

/** Where and when this account was logged in to, so that someone else's login is noticed */
export function RecentLogins() {
  const { c } = useTheme();
  const { data, loading, error, retry } = useFetch<SessionsReply>("/api/auth/sessions", undefined, { cache: false });
  const [all, setAll] = useState(false);
  const logins = data?.success ? (data.sessions ?? []).filter((record) => record.action === "LOGIN") : [];
  const shown = all ? logins : logins.slice(0, FIRST);

  return (
    <Section title="Recent logins" gap={10}>
      {loading ? (
        <Skeleton height={150} rounded={18} />
      ) : !data?.success ? (
        <Card padding={0}>
          <ErrorState compact title="We could not load your logins" message={error || data?.message} onRetry={retry} />
        </Card>
      ) : logins.length === 0 ? (
        <Card>
          <T color="muted">No logins recorded yet.</T>
        </Card>
      ) : (
        <>
          <ListGroup>
            {shown.map((record) => {
              const device = deviceOf(record);
              const failed = !!record.status && record.status !== "success";
              return (
                <ListItem
                  key={record._id}
                  left={<Icon name={device.phone ? "smartphone" : "monitor"} size={22} color={failed ? c.dangerText : c.primaryText} />}
                  title={device.name}
                  titleLines={2}
                  subtitle={[record.createdAt ? formatDateTime(record.createdAt) : "", record.ip && !/^unknown/i.test(record.ip) ? record.ip : ""].filter(Boolean).join(", ")}
                  right={failed ? <Badge label="Failed" tone="danger" /> : undefined}
                />
              );
            })}
          </ListGroup>
          {logins.length > FIRST ? <TextLink title={all ? "Show fewer" : `Show all ${logins.length}`} onPress={() => setAll((v) => !v)} style={{ alignSelf: "center" }} /> : null}
          <T variant="small" color="muted" style={{ marginHorizontal: 2 }}>
            If you do not know one of these, change your password and tell the office.
          </T>
        </>
      )}
    </Section>
  );
}
