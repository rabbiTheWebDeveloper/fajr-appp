import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import { successFeedback } from "@/lib/device";
import { formatDate } from "@/lib/format";
import { capitalize, photoUrl, routineText, sendJson, type LookupReply } from "@/screens/teacher/students/shared";
import { Avatar, Banner, Button, InfoRow, Input, ListGroup, Row, Sheet, T } from "@/ui";

interface AssignStudentSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Called as soon as the student has been assigned to this teacher (reload the list) */
  onAssigned: () => void;
}

/** What the student's standing means for assigning them */
function standing(result: LookupReply): { tone: "success" | "danger" | "warning" | "info"; message: string } {
  if (result.isAlreadyAssigned) return { tone: "info", message: "This student is already on your list." };
  if (result.isAdmitted) return { tone: "success", message: "Admitted and active. You can add them to your list." };
  if (result.isSuspended) return { tone: "danger", message: "This student is suspended. Ask the office about them first." };
  return { tone: "warning", message: `Not active yet (${result.student?.status || "no status"}). The office has to approve them first.` };
}

/**
 * "Add a student": look a student up by their student ID, see whether they are admitted,
 * and assign them to yourself. Only an admitted, active student who is not already yours can be assigned.
 */
export function AssignStudentSheet({ visible, onClose, onAssigned }: AssignStudentSheetProps) {
  const [inputId, setInputId] = useState("");
  const [looking, setLooking] = useState(false);
  const [result, setResult] = useState<LookupReply | null>(null);
  const [lookErr, setLookErr] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [assignErr, setAssignErr] = useState("");
  const [assignOk, setAssignOk] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Every opening starts from an empty search
  useEffect(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (!visible) return;
    setInputId("");
    setLooking(false);
    setResult(null);
    setLookErr("");
    setAssigning(false);
    setAssignErr("");
    setAssignOk(false);
  }, [visible]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    []
  );

  const handleLookup = async () => {
    const id = inputId.trim().toUpperCase();
    if (!id) {
      setLookErr("Enter the student ID.");
      return;
    }
    setLooking(true);
    setLookErr("");
    setResult(null);
    setAssignErr("");
    setAssignOk(false);
    const reply = await sendJson<LookupReply>("POST", "/api/teacher-portal/students/lookup", { studentId: id }, "No student has this ID.");
    if (reply.ok) setResult(reply.data);
    else setLookErr(reply.message);
    setLooking(false);
  };

  const handleAssign = async () => {
    const studentId = result?.student?.studentId;
    if (!studentId) return;
    setAssigning(true);
    setAssignErr("");
    const reply = await sendJson("POST", "/api/teacher-portal/students/assign", { studentId }, "The student could not be added.");
    setAssigning(false);
    if (!reply.ok) {
      setAssignErr(reply.message);
      return;
    }
    successFeedback();
    setAssignOk(true);
    onAssigned();
    // Leave the success note on screen for a moment, then close
    closeTimer.current = setTimeout(onClose, 1200);
  };

  const stu = result?.student;
  const canAssign = !!stu && !result?.isAlreadyAssigned && !!result?.isAdmitted && !assignOk;
  const note = result && stu ? standing(result) : null;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Add a student"
      subtitle="Look them up by their student ID"
      footer={canAssign ? <Button title={assigning ? "Adding…" : "Add to my students"} size="lg" block loading={assigning} onPress={() => void handleAssign()} /> : undefined}
    >
      <Row gap={8} align="flex-end">
        <Input
          label="Student ID"
          value={inputId}
          onChangeText={(text) => {
            setInputId(text.toUpperCase());
            setLookErr("");
            setResult(null);
          }}
          placeholder="STUM08202600001"
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={() => void handleLookup()}
          containerStyle={{ flex: 1 }}
        />
        <Button title="Find" variant={stu ? "secondary" : "primary"} loading={looking} disabled={!inputId.trim()} onPress={() => void handleLookup()} />
      </Row>
      {lookErr ? <Banner tone="danger" message={lookErr} /> : null}

      {stu && result ? (
        <>
          <Row gap={14}>
            <Avatar uri={photoUrl(stu.avatar)} name={stu.fullName || "S"} size={56} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="title" numberOfLines={2}>
                {stu.fullName}
              </T>
              <T variant="small" color="muted" selectable>
                {stu.studentId}
              </T>
            </View>
          </Row>
          {note && !assignOk ? <Banner tone={note.tone} message={note.message} /> : null}
          <ListGroup inset={16}>
            <InfoRow label="Course" value={stu.course?.title || "Not set"} />
            <InfoRow label="Class days" value={routineText(result.schedule) || "Not set yet"} />
            {result.schedule?.duration ? <InfoRow label="Each class" value={`${result.schedule.duration} min`} /> : null}
            {result.schedule?.type ? <InfoRow label="Type" value={capitalize(result.schedule.type)} /> : null}
            {stu.gender ? <InfoRow label="Gender" value={capitalize(stu.gender)} /> : null}
            {stu.phone ? <InfoRow label="Phone" value={stu.phone} /> : null}
            {stu.admissionDate ? <InfoRow label="Admitted" value={formatDate(stu.admissionDate, "short")} /> : null}
          </ListGroup>
          {assignErr ? <Banner tone="danger" message={assignErr} /> : null}
          {assignOk ? <Banner tone="success" message="Added to your students" /> : null}
        </>
      ) : null}
    </Sheet>
  );
}
