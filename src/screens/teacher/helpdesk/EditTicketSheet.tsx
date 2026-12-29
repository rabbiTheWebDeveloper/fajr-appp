import React, { useState } from "react";

import { CATEGORIES, resolveCategory, ticketMutation, type TicketItem } from "@/screens/teacher/helpdesk/helpdesk-utils";
import { Banner, Button, Input, Select, Sheet } from "@/ui";

const TOPIC_OPTIONS = CATEGORIES.map((cat) => ({ value: cat.label, label: cat.short, description: cat.desc }));

interface Props {
  visible: boolean;
  onClose: () => void;
  ticket: TicketItem;
  /** Saved: the updated ticket goes back to every place it is shown */
  onSaved: (ticket: TicketItem) => void;
}

/** Edit an open ticket (topic, subject, description). The server refuses once a coordinator has started on it. */
export function EditTicketSheet({ visible, onClose, ticket, onSaved }: Props) {
  const [category, setCategory] = useState(() => {
    const cat = resolveCategory(ticket);
    // A ticket whose topic is not one of the listed ones falls back to "General Feedback & Other"
    return CATEGORIES.some((item) => item.label === cat.label) ? cat.label : CATEGORIES[CATEGORIES.length - 1].label;
  });
  const [title, setTitle] = useState(ticket.title || "");
  const [description, setDescription] = useState(ticket.description || "");
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    setError("");
    if (!description.trim()) {
      setError("Write what happened.");
      return;
    }
    setUpdating(true);
    const nextTitle = title.trim() || category;
    const result = await ticketMutation("PUT", { ticketId: ticket._id, category, title: nextTitle, description: description.trim() }, "The ticket could not be saved.");
    setUpdating(false);
    if (result.data) {
      onSaved(result.data.ticket ?? { ...ticket, title: nextTitle, description: description.trim(), tags: [category] });
      onClose();
    } else {
      setError(result.error || "The ticket could not be saved.");
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Edit ticket"
      subtitle="You can change it until a coordinator starts on it"
      footer={<Button title={updating ? "Saving…" : "Save ticket"} size="lg" block loading={updating} onPress={() => void save()} />}
    >
      {error ? <Banner tone="danger" message={error} /> : null}
      <Select label="What is it about?" value={category} options={TOPIC_OPTIONS} onChange={setCategory} searchable={false} />
      <Input label="Subject" value={title} onChangeText={setTitle} maxLength={120} />
      <Input label="What happened?" value={description} onChangeText={setDescription} maxLength={2000} multiline />
    </Sheet>
  );
}
