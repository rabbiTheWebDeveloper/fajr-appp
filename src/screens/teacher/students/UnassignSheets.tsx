import React, { useEffect, useMemo, useRef, useState } from "react";

import { copyText, openWhatsApp } from "@/lib/device";
import { Button, Card, Input, Row, Sheet, T } from "@/ui";

import { buildUnassignMessage, useLast, type UnassignStatement, type UnassignTarget } from "@/screens/teacher/students/shared";

interface ConfirmUnassignSheetProps {
  /** The student about to be unassigned; null keeps the sheet closed */
  student: UnassignTarget | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: (note: string) => void;
}

/** Asks for an optional reason before the student is removed from the teacher's list */
export function ConfirmUnassignSheet({ student, loading, onCancel, onConfirm }: ConfirmUnassignSheetProps) {
  const [note, setNote] = useState("");
  const shown = useLast(student);

  useEffect(() => {
    if (student) setNote("");
  }, [student]);

  // While the request is in flight the sheet cannot be dismissed, as the web disables Cancel
  const close = loading ? () => {} : onCancel;

  return (
    <Sheet
      visible={!!student}
      onClose={close}
      title={`Unassign ${shown?.fullName || "student"}?`}
      subtitle="They leave your list, and the date is kept in History."
      footer={
        <Row gap={10}>
          <Button title="Keep" variant="secondary" block style={{ flex: 1 }} disabled={loading} onPress={onCancel} />
          <Button title={loading ? "Unassigning…" : "Unassign"} variant="danger" block style={{ flex: 1 }} loading={loading} onPress={() => onConfirm(note)} />
        </Row>
      }
    >
      <Input label="Reason" value={note} onChangeText={setNote} placeholder="Course finished, moved to another teacher" multiline editable={!loading} />
    </Sheet>
  );
}

interface UnassignStatementSheetProps {
  /** What the statement is about; null keeps the sheet closed */
  data: UnassignStatement | null;
  onClose: () => void;
}

/** After an unassign: the official statement, ready to send to the student on WhatsApp or to copy */
export function UnassignStatementSheet({ data, onClose }: UnassignStatementSheetProps) {
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Keep the text on screen while the sheet slides away
  const shown = useLast(data);
  const message = useMemo(() => (shown ? buildUnassignMessage(shown) : ""), [shown]);
  const phone = shown?.student.phone || "";

  useEffect(() => {
    setCopied(false);
    return () => {
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
    };
  }, [data]);

  const handleCopy = async () => {
    await copyText(message, "Message copied");
    setCopied(true);
    if (copiedTimer.current) clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Sheet
      visible={!!data}
      onClose={onClose}
      title="Let them know"
      subtitle={phone ? `A message to send to ${shown?.student.fullName || "the student"} on ${phone}` : "A message to send to the student"}
      footer={
        <>
          {/* With no phone on file WhatsApp opens its own contact picker with the text filled in */}
          <Button title="Send on WhatsApp" icon="whatsapp" block onPress={() => void openWhatsApp(phone, message)} />
          <Row gap={10}>
            <Button title={copied ? "Copied" : "Copy"} icon={copied ? "check" : "copy"} variant="secondary" block style={{ flex: 1 }} onPress={() => void handleCopy()} />
            <Button title="Done" variant="ghost" block style={{ flex: 1 }} onPress={onClose} />
          </Row>
        </>
      }
    >
      <Card>
        <T variant="small" selectable>
          {message}
        </T>
      </Card>
    </Sheet>
  );
}
