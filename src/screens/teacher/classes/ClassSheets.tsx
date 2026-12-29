import React, { useEffect, useRef, useState } from "react";

import { Button, Choices, Input, Sheet } from "@/ui";

import { useLast } from "@/screens/teacher/classes/parts";
import { CLASS_TYPES, classStudent, type ClassSession, type ClassType } from "@/screens/teacher/classes/types";

/* ───────────────────────── Meeting link editor ───────────────────────── */

interface MeetLinkSheetProps {
  cls: ClassSession | null;
  onClose: () => void;
  /** Saves the link; resolves "" when saved, or the message to show */
  onSave: (cls: ClassSession, meetLink: string) => Promise<string>;
}

/** Add or change the meeting link of a class (the website edits it inline on the card) */
export function MeetLinkSheet({ cls, onClose, onSave }: MeetLinkSheetProps) {
  const shown = useLast(cls);
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const openId = cls?._id ?? null;
  const openLink = useRef("");
  openLink.current = cls?.meetLink || "";
  useEffect(() => {
    if (!openId) return;
    setLink(openLink.current);
    setError("");
  }, [openId]);

  const save = async () => {
    if (!shown || saving) return;
    setSaving(true);
    setError("");
    try {
      setError(await onSave(shown, link));
    } finally {
      setSaving(false);
    }
  };

  const student = shown ? classStudent(shown) : null;

  return (
    <Sheet
      visible={!!cls}
      onClose={onClose}
      title={shown?.meetLink ? "Edit meeting link" : "Add meeting link"}
      subtitle={shown ? [student?.fullName, shown.classId].filter(Boolean).join(", ") : undefined}
      footer={
        <Button title="Save link" size="lg" block loading={saving} disabled={!link.trim()} onPress={() => void save()} />
      }
    >
      <Input
        label="Meeting link"
        required
        icon="video"
        value={link}
        onChangeText={setLink}
        placeholder="https://meet.google.com/xxx-xxxx-xxx"
        hint="Paste your Google Meet, Zoom or other video call link."
        error={error || undefined}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => void save()}
      />
    </Sheet>
  );
}

/* ───────────────────────── Class type picker ───────────────────────── */

interface ClassTypeSheetProps {
  cls: ClassSession | null;
  onClose: () => void;
  onPick: (cls: ClassSession, classType: ClassType) => void;
}

/** Regular / Retake / Make-up: can be changed until the class starts */
export function ClassTypeSheet({ cls, onClose, onPick }: ClassTypeSheetProps) {
  const shown = useLast(cls);
  const current = shown?.classType || "regular";

  return (
    <Sheet visible={!!cls} onClose={onClose} title="Class type" subtitle="It can be changed until the class starts.">
      <Choices<ClassType>
        columns={3}
        accessibilityLabel="Class type"
        value={current as ClassType}
        options={CLASS_TYPES}
        onChange={(classType) => {
          if (shown) onPick(shown, classType);
        }}
      />
    </Sheet>
  );
}
