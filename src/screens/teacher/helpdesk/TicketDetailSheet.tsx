import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, Pressable, ScrollView, View } from "react-native";

import { copyText, openExternal, successFeedback } from "@/lib/device";
import { formatDate } from "@/lib/format";
import { EditTicketSheet } from "@/screens/teacher/helpdesk/EditTicketSheet";
import {
  QUICK_REPLIES,
  RATING_LABELS,
  assigneeName,
  dayLabel,
  formatTicketTime,
  isActiveStatus,
  isFinalStatus,
  isOwnMessage,
  resolveCategory,
  priorityMeta,
  statusMeta,
  ticketCode,
  ticketMutation,
  visibleMessages,
  type TicketItem,
  type TicketMessage,
} from "@/screens/teacher/helpdesk/helpdesk-utils";
import { TicketProgress } from "@/screens/teacher/helpdesk/parts";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Badge, Banner, Button, Card, Icon, Input, ListGroup, ListItem, PressScale, Row, type ScrollViewRef, Section, Sheet, StarRating, T, TextInput, TextLink } from "@/ui";

export interface SheetNotice {
  id: number;
  type: "success" | "error";
  text: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  ticket: TicketItem | null;
  /** Messages for the teacher while the sheet is open (the app's toasts sit behind an open sheet) */
  notice: SheetNotice | null;
  onDismissNotice: () => void;
  notify: (type: "success" | "error", text: string) => void;
  /** Push an updated ticket into every place it is displayed */
  onSync: (ticket: TicketItem) => void;
  /** Quietly reload the list and its status counts */
  onReload: () => void;
}

/** The ticket with its conversation: a chat with the reply box pinned at the bottom. */
export function TicketDetailSheet(props: Props) {
  if (!props.ticket) return null;
  return <DetailSheet {...props} ticket={props.ticket} />;
}

function DetailSheet({ visible, onClose, ticket, notice, onDismissNotice, notify, onSync, onReload }: Props & { ticket: TicketItem }) {
  const { c } = useTheme();
  const [replyContent, setReplyContent] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState("");
  const [closing, setClosing] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(ticket.feedback?.rating ?? 0);
  const [feedbackComment, setFeedbackComment] = useState(ticket.feedback?.comment ?? "");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editSeq, setEditSeq] = useState(0);

  const scrollRef = useRef<ScrollViewRef>(null);
  const replyRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const cat = resolveCategory(ticket);
  const staff = assigneeName(ticket);
  const active = isActiveStatus(ticket.status);
  const final = isFinalStatus(ticket.status);
  const messages = visibleMessages(ticket);
  const feedbackDone = !!ticket.feedback?.submittedAt;
  const meta = statusMeta(ticket.status);
  const pressing = ticket.priority === "high" || ticket.priority === "urgent";

  // Keep the conversation pinned to the latest message: on opening, and whenever a message arrives
  const messageCount = messages.length;
  useEffect(() => {
    if (!visible) return undefined;
    const toEnd = () => scrollRef.current?.scrollToEnd({ animated: true });
    // Twice: once early, once after the sheet has finished sliding up and laid out
    const timers = [setTimeout(toEnd, 120), setTimeout(toEnd, 450)];
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, [visible, messageCount]);

  // ...and when the keyboard opens over it
  useEffect(() => {
    if (!visible) return undefined;
    const subscription = Keyboard.addListener("keyboardDidShow", () => scrollRef.current?.scrollToEnd({ animated: true }));
    return () => subscription.remove();
  }, [visible]);

  const sendReply = async () => {
    const content = replyContent.trim();
    if (!content || sendingReply) return;
    setSendingReply(true);
    setReplyError("");
    const result = await ticketMutation("POST", { action: "reply", ticketId: ticket._id, content }, "The reply could not be sent.");
    setSendingReply(false);
    if (result.data?.ticket) {
      setReplyContent("");
      onSync(result.data.ticket);
      onReload();
    } else {
      setReplyError(result.error || "The reply could not be sent.");
    }
  };

  const closeTicket = async () => {
    setClosing(true);
    const result = await ticketMutation("PATCH", { ticketId: ticket._id, status: "closed" }, "The ticket could not be closed.");
    setClosing(false);
    if (result.data) {
      successFeedback();
      onSync(result.data.ticket ?? { ...ticket, status: "closed" });
      setConfirmClose(false);
      notify("success", "Ticket closed. You can now rate the help you got.");
      onReload();
    } else {
      notify("error", result.error || "The ticket could not be closed.");
    }
  };

  const submitFeedback = async () => {
    if (feedbackRating === 0 || submittingFeedback) return;
    setSubmittingFeedback(true);
    const result = await ticketMutation("POST", { action: "feedback", ticketId: ticket._id, rating: feedbackRating, comment: feedbackComment.trim() }, "The rating could not be sent.");
    setSubmittingFeedback(false);
    if (result.data?.ticket) {
      successFeedback();
      onSync(result.data.ticket);
      notify("success", "Thank you, your rating is sent.");
    } else {
      notify("error", result.error || "The rating could not be sent.");
    }
  };

  const openEdit = () => {
    setEditSeq((n) => n + 1);
    setEditOpen(true);
  };

  let lastDay = "";

  const composer = active ? (
    <>
      {confirmClose ? (
        <Banner tone="danger" title="Close this ticket?" message="It cannot be opened again.">
          <Row gap={8} style={{ marginTop: 10 }}>
            <Button title="Keep open" variant="secondary" size="sm" style={{ flex: 1 }} block onPress={() => setConfirmClose(false)} />
            <Button title="Close ticket" variant="danger" size="sm" style={{ flex: 1 }} block loading={closing} onPress={() => void closeTicket()} />
          </Row>
        </Banner>
      ) : null}
      {replyError ? <Banner tone="danger" message={replyError} /> : null}

      {replyContent ? null : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
          {QUICK_REPLIES.map((quick) => (
            <Pressable
              key={quick}
              onPress={() => {
                setReplyContent(quick);
                replyRef.current?.focus();
              }}
              accessibilityRole="button"
              style={{ height: 38, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: c.surfaceAlt, justifyContent: "center" }}
            >
              <T variant="small" color="muted">
                {quick}
              </T>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <Row gap={10} align="flex-end">
        <TextInput
          ref={replyRef}
          value={replyContent}
          onChangeText={setReplyContent}
          multiline
          maxLength={2000}
          placeholder="Write a reply"
          placeholderTextColor={c.placeholder}
          accessibilityLabel="Write a reply"
          style={{ flex: 1, minHeight: 48, maxHeight: 130, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 24, backgroundColor: c.surfaceAlt, color: c.text, fontSize: 16, textAlignVertical: "center" }}
        />
        <PressScale
          onPress={() => void sendReply()}
          disabled={!replyContent.trim() || sendingReply}
          accessibilityRole="button"
          accessibilityLabel="Send reply"
          style={{ width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: c.primary, opacity: !replyContent.trim() || sendingReply ? 0.4 : 1 }}
        >
          {sendingReply ? <ActivityIndicator size="small" color={c.onPrimary} /> : <Icon name="send" size={22} color={c.onPrimary} weight="fill" />}
        </PressScale>
      </Row>
    </>
  ) : undefined;

  return (
    <Sheet visible={visible} onClose={onClose} title={ticket.title || cat.short} full scroll={false} footer={composer}>
      {notice ? (
        <View style={{ paddingHorizontal: 20, paddingTop: 6 }}>
          <Banner key={notice.id} tone={notice.type === "success" ? "success" : "danger"} message={notice.text} onClose={onDismissNotice} />
        </View>
      ) : null}

      <ScrollView ref={scrollRef} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 24, gap: 20 }}>
        <Row gap={8} wrap>
          <Badge label={meta.label} tone={meta.tone} />
          <Badge label={cat.short} />
          {pressing ? <Badge label={priorityMeta(ticket.priority).label} tone="danger" /> : null}
        </Row>
        <TicketProgress ticket={ticket} />
        <T variant="small" color="muted">
          Sent {formatDate(ticket.createdAt, "short")}. {staff ? `${staff} is looking after it.` : active ? "Waiting for a coordinator." : ""}
        </T>

        {/* Only a ticket no coordinator has picked up yet can be edited */}
        <Card style={{ gap: 4 }}>
          <Row justify="space-between" gap={12}>
            <T variant="smallStrong" color="muted">
              What you wrote
            </T>
            {ticket.status === "open" ? <TextLink title="Edit" onPress={openEdit} style={{ paddingVertical: 2 }} /> : null}
          </Row>
          <T selectable>{ticket.description}</T>
        </Card>

        {ticket.resolutionNote ? <Banner tone="success" icon="seal-check" title="How it was solved" message={ticket.resolutionNote} /> : null}

        <View style={{ gap: 14 }}>
          {messages.length === 0 ? (
            <T color="muted" center style={{ paddingVertical: 12 }}>
              {active ? "Replies show here. You can add details below at any time." : "Nobody wrote in this ticket."}
            </T>
          ) : (
            messages.map((message, index) => {
              const day = dayLabel(message.sentAt);
              const showDay = day !== lastDay;
              lastDay = day;
              return (
                <View key={message._id || index} style={{ gap: 14 }}>
                  {showDay && day ? (
                    <T variant="small" color="faint" center>
                      {day}
                    </T>
                  ) : null}
                  <MessageBubble message={message} />
                </View>
              );
            })
          )}
        </View>

        {/* Feedback: once the ticket is resolved or closed */}
        {final ? (
          <Section title={feedbackDone ? "Your rating" : "How was the help?"}>
            <Card style={{ gap: 14 }}>
              <Row gap={12}>
                <StarRating value={feedbackDone ? (ticket.feedback?.rating ?? 0) : feedbackRating} onChange={feedbackDone ? undefined : setFeedbackRating} readOnly={feedbackDone} size={feedbackDone ? 22 : 32} />
                <T variant="bodyStrong" color="muted">
                  {RATING_LABELS[feedbackDone ? (ticket.feedback?.rating ?? 0) : feedbackRating] ?? ""}
                </T>
              </Row>
              {feedbackDone ? (
                ticket.feedback?.comment ? (
                  <T color="muted">“{ticket.feedback.comment}”</T>
                ) : null
              ) : (
                <>
                  <Input value={feedbackComment} onChangeText={setFeedbackComment} multiline maxLength={500} accessibilityLabel="What could be better?" placeholder="What could be better?" />
                  <Button title="Send rating" block disabled={feedbackRating === 0} loading={submittingFeedback} onPress={() => void submitFeedback()} />
                </>
              )}
            </Card>
          </Section>
        ) : null}

        <ListGroup>
          <ListItem icon="copy" title="Copy ticket number" subtitle={ticketCode(ticket)} chevron={false} onPress={() => void copyText(ticketCode(ticket), "Ticket number copied")} />
          {active ? <ListItem icon="check-circle" title="My problem is solved" subtitle="Close this ticket" chevron={false} onPress={() => setConfirmClose(true)} /> : null}
        </ListGroup>
        {final ? (
          <T variant="small" color="muted" center>
            This ticket is finished. For something new, start a new one.
          </T>
        ) : null}
      </ScrollView>

      {/* Rendered inside this sheet so it opens on top of it */}
      <EditTicketSheet
        key={editSeq}
        visible={editOpen}
        onClose={() => setEditOpen(false)}
        ticket={ticket}
        onSaved={(updated) => {
          onSync(updated);
          notify("success", "Ticket saved");
        }}
      />
    </Sheet>
  );
}

/** Own words on the right in the app's colour, the coordinator's on the left */
function MessageBubble({ message }: { message: TicketMessage }) {
  const { c } = useTheme();
  const own = isOwnMessage(message);
  const files = (message.attachments || []).filter((file) => !!file.url);
  const color = own ? c.onPrimary : c.text;

  return (
    <View style={{ alignSelf: own ? "flex-end" : "flex-start", alignItems: own ? "flex-end" : "flex-start", maxWidth: "84%", gap: 4 }}>
      <View style={{ paddingHorizontal: 15, paddingVertical: 11, borderRadius: 20, borderBottomRightRadius: own ? 6 : 20, borderBottomLeftRadius: own ? 20 : 6, backgroundColor: own ? c.primary : c.surface, gap: 6 }}>
        <T selectable color={color}>
          {message.content}
        </T>
        {files.map((file, index) => (
          <Pressable key={file._id || index} onPress={() => void openExternal(file.url)} accessibilityRole="link" hitSlop={6} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 4 }}>
            <Icon name="paperclip" size={17} color={color} />
            <T variant="smallStrong" color={color} numberOfLines={1} style={{ textDecorationLine: "underline", flexShrink: 1 }}>
              {file.title || "Attachment"}
            </T>
          </Pressable>
        ))}
      </View>
      <T variant="small" color="faint" style={{ paddingHorizontal: 4 }}>
        {own ? "" : `${message.senderName || "Coordinator"}, `}
        {formatTicketTime(message.sentAt)}
      </T>
    </View>
  );
}
