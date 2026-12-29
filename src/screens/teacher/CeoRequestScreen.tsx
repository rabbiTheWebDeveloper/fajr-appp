import React, { useRef, useState } from "react";
import { View } from "react-native";

import { ApiError, apiRaw } from "@/api/client";
import { successFeedback, tapFeedback } from "@/lib/device";
import { formatNumber } from "@/lib/format";
import { CEO_MEETING_GEMS } from "@/lib/gem-rules";
import { useFetch } from "@/lib/hooks";
import { useTeacher } from "@/screens/teacher/TeacherContext";
import { RequestBadge, RequestSheet, requestLine, type CeoRequest, type CeoRequestType } from "@/screens/teacher/ceo/RequestItem";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, Button, Card, EmptyState, ErrorState, Field, Icon, type IconName, Input, ListGroup, ListItem, Screen, type ScrollViewRef, Section, SkeletonList, T } from "@/ui";

const REQUESTS_PATH = "/api/teacher-portal/ceo-requests";
/** The server refuses a 4th problem report in one (Bangladesh-time) month */
const MONTHLY_PROBLEM_LIMIT = 3;

/** GET /api/teacher-portal/ceo-requests */
interface RequestsReply {
  success?: boolean;
  message?: string;
  requests?: CeoRequest[];
  total?: number;
  page?: number;
  totalPages?: number;
  monthlyProblemCount?: number;
}

/** Ask the CEO for a meeting or report a problem to them, and read the answers (the website's /teacher/ceo-request) */
export default function TeacherCeoRequestScreen() {
  const { c } = useTheme();
  const { gems, refreshGems } = useTeacher();

  const [type, setType] = useState<CeoRequestType | "">("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Kept after closing so the sheet does not empty while it slides away
  const [openRequest, setOpenRequest] = useState<CeoRequest | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const scrollRef = useRef<ScrollViewRef>(null);

  const { data, loading, refreshing, error, refresh, reload, retry } = useFetch<RequestsReply>(REQUESTS_PATH, { limit: 20 });
  const requests = data?.requests ?? [];
  const problems = data?.monthlyProblemCount || 0;
  const problemLimitReached = problems >= MONTHLY_PROBLEM_LIMIT;

  const submit = async () => {
    setErrorMsg("");
    if (!type) {
      setErrorMsg("Choose what it is about.");
      return;
    }
    if (!subject.trim() || !message.trim()) {
      setErrorMsg(subject.trim() ? "Write your message." : "Write a subject.");
      return;
    }
    setSubmitting(true);
    setSent(false);
    try {
      const reply = await apiRaw<{ success?: boolean; message?: string }>(REQUESTS_PATH, { method: "POST", body: { type, subject, message } });
      if (reply.data?.success) {
        successFeedback();
        setSent(true);
        // A meeting costs gems: bring the balance up to date
        if (type === "meeting_request") void refreshGems();
        setType("");
        setSubject("");
        setMessage("");
        scrollRef.current?.scrollTo({ y: 0, animated: true });
        void reload();
      } else {
        setErrorMsg(reply.data?.message || "It could not be sent.");
      }
    } catch (e) {
      setErrorMsg(e instanceof ApiError && e.message ? e.message : "No internet connection. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const choice = (value: CeoRequestType, icon: IconName, title: string, subtitle: string, disabled = false) => {
    const on = type === value;
    return (
      <ListItem
        key={value}
        icon={icon}
        title={title}
        subtitle={subtitle}
        subtitleLines={2}
        right={<Icon name={on ? "check-circle" : "circle"} size={26} color={on ? c.primary : c.borderStrong} weight={on ? "fill" : "regular"} />}
        accessibilityLabel={`${title}, ${subtitle}${on ? ", chosen" : ""}`}
        onPress={
          disabled
            ? undefined
            : () => {
                tapFeedback();
                setType(value);
              }
        }
      />
    );
  };

  return (
    <Screen
      onRefresh={refresh}
      refreshing={refreshing}
      scrollRef={scrollRef}
      footer={
        <>
          {errorMsg ? <Banner tone="danger" message={errorMsg} onClose={() => setErrorMsg("")} /> : null}
          <Button title={submitting ? "Sending…" : "Send to the CEO"} size="lg" block loading={submitting} onPress={() => void submit()} />
        </>
      }
    >
      {sent ? <Banner tone="success" title="Sent to the CEO" message="The answer will show under your requests." onClose={() => setSent(false)} /> : null}

      <Field label="What is it about?">
        <ListGroup>
          {choice("meeting_request", "calendar", "Ask for a meeting", `Costs ${CEO_MEETING_GEMS} gems${gems ? `, you have ${formatNumber(gems.totalGems)}` : ""}`)}
          {choice("problem_report", "alert-triangle", "Report a problem", problemLimitReached ? `All ${MONTHLY_PROBLEM_LIMIT} used this month. You can report again next month.` : `${problems} of ${MONTHLY_PROBLEM_LIMIT} used this month`, problemLimitReached)}
        </ListGroup>
      </Field>
      <View style={{ gap: 16 }}>
        <Input label="Subject" value={subject} onChangeText={setSubject} maxLength={150} placeholder="In a few words" />
        <Input label="Message" value={message} onChangeText={setMessage} maxLength={1000} multiline placeholder="Tell the CEO what they need to know" />
        <T variant="small" color="muted">
          It goes to the CEO, not to the helpdesk.
        </T>
      </View>

      <Section title="Your requests">
        {loading ? (
          <SkeletonList count={2} />
        ) : error && !data ? (
          <Card padding={0}>
            <ErrorState compact message={error} onRetry={retry} />
          </Card>
        ) : requests.length === 0 ? (
          <Card padding={0}>
            <EmptyState compact icon="inbox" title="No requests yet" />
          </Card>
        ) : (
          <ListGroup inset={16}>
            {requests.map((request) => (
              <ListItem
                key={request._id}
                title={request.subject}
                subtitle={requestLine(request)}
                right={<RequestBadge status={request.status} />}
                onPress={() => {
                  setOpenRequest(request);
                  setSheetOpen(true);
                }}
              />
            ))}
          </ListGroup>
        )}
      </Section>

      <RequestSheet request={openRequest} visible={sheetOpen} onClose={() => setSheetOpen(false)} />
    </Screen>
  );
}
