import React, { useState } from "react";

import { successFeedback } from "@/lib/device";
import { CATEGORIES, PRIORITIES, priorityMeta, ticketMutation, type Priority, type TicketItem } from "@/screens/teacher/helpdesk/helpdesk-utils";
import { Banner, Button, Choices, Field, Input, Select, Sheet, T } from "@/ui";

interface Props {
  visible: boolean;
  onClose: () => void;
  /** The topic tapped under "Start a request", or "" */
  initialCategory: string;
  /** The ticket was created: the list refreshes, and the conversation opens */
  onCreated: (ticket: TicketItem | null) => void;
}

/**
 * A new ticket: topic, subject, how pressing it is, and what happened.
 * The parent gives it a new `key` each time it opens, so the form always starts clean.
 */
export function CreateTicketSheet({ visible, onClose, initialCategory, onCreated }: Props) {
  const [category, setCategory] = useState(initialCategory);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const submit = async () => {
    setFormError("");
    if (!category) {
      setFormError("Choose what it is about.");
      return;
    }
    if (description.trim().length < 10) {
      setFormError("Write a little more about what happened.");
      return;
    }
    setSubmitting(true);
    const result = await ticketMutation("POST", { category, title: title.trim() || category, description: description.trim(), priority }, "The ticket could not be sent.");
    setSubmitting(false);
    if (result.data) {
      successFeedback();
      onClose();
      onCreated(result.data.ticket ?? null);
    } else {
      setFormError(result.error || "The ticket could not be sent.");
    }
  };

  return (
    <Sheet
      visible={visible}
      full
      onClose={submitting ? () => {} : onClose}
      title="New ticket"
      footer={
        <>
          {formError ? <Banner tone="danger" message={formError} /> : null}
          <Button title={submitting ? "Sending…" : "Send"} size="lg" block loading={submitting} onPress={() => void submit()} />
        </>
      }
    >
      <Select label="What is it about?" value={category} options={CATEGORIES.map((cat) => ({ value: cat.label, label: cat.short, description: cat.desc }))} onChange={setCategory} searchable={false} placeholder="Choose a topic" />
      <Input label="Subject" value={title} onChangeText={setTitle} maxLength={120} placeholder="Class missing from my count" />
      <Field label="How pressing is it?" hint={priorityMeta(priority).description}>
        <Choices<Priority> columns={4} accessibilityLabel="How pressing is it?" value={priority} options={PRIORITIES} onChange={setPriority} />
      </Field>
      <Input label="What happened?" value={description} onChangeText={setDescription} maxLength={2000} multiline placeholder="What, when and with whom" />
      <T variant="small" color="muted">
        It helps to name the student and course, the date and time of the class, and what you have already tried.
      </T>
    </Sheet>
  );
}
