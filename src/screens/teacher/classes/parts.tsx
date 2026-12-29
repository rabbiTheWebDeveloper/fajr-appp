import React, { useRef } from "react";
import { View } from "react-native";

import { academyMonthKey } from "@/lib/format";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Badge, Button, MonthPicker, Row, T, toast } from "@/ui";

import { CLASS_TYPE_LABELS } from "@/screens/teacher/classes/types";

/** Present / Absent / Not Marked pill of a finished class */
export function AttendanceBadge({ status }: { status?: string }) {
  if (status === "present") return <Badge label="Present" tone="success" icon="check" />;
  if (status === "absent") return <Badge label="Absent" tone="danger" icon="x" />;
  return <Badge label="Not marked" tone="neutral" />;
}

/** Make-up and retake classes are marked; a regular class is not */
export function ClassTypeBadge({ type }: { type?: string | null }) {
  if (!type || CLASS_TYPE_LABELS[type] === CLASS_TYPE_LABELS.regular) return null;
  return <Badge label={CLASS_TYPE_LABELS[type] || String(type)} tone="violet" />;
}

/** The month filter of the page: a month stepper, or every month at once */
export function MonthFilter({ value, onChange }: { value: string; onChange: (monthKey: string) => void }) {
  const { c } = useTheme();
  return (
    <Row gap={8} accessibilityLabel="Month filter">
      {value ? (
        <>
          <MonthPicker value={value} onChange={onChange} style={{ flex: 1 }} />
          <Button title="All months" variant="secondary" onPress={() => onChange("")} />
        </>
      ) : (
        <>
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", height: 48, borderRadius: radius.md, backgroundColor: c.surface }}>
            <T variant="bodyStrong">All months</T>
          </View>
          <Button title="This month" variant="secondary" onPress={() => onChange(academyMonthKey())} />
        </>
      )}
    </Row>
  );
}

/**
 * A toast for an action that also closes a bottom sheet. An open sheet carries its own toast host, which
 * goes away with the sheet, so the message waits until the sheet has slid off and the page shows it.
 */
export function toastAfterSheet(kind: "success" | "info" | "error", message: string): void {
  setTimeout(() => toast[kind](message), 320);
}

/** Remembers the last non-null value, so a sheet keeps its content while it slides away */
export function useLast<V>(value: V | null): V | null {
  const last = useRef<V | null>(value);
  if (value !== null) last.current = value;
  return last.current;
}
