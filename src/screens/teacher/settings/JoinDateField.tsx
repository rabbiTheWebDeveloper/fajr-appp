import React, { useState } from "react";

import { academyDateKey, formatDate, shiftMonthKey } from "@/lib/format";
import { Calendar, Field, IconButton, PickerBox, Row, Sheet, T } from "@/ui";

interface JoinDateFieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  /** "YYYY-MM-DD", or "" when no date is set */
  value: string;
  onChange: (dateKey: string) => void;
}

/**
 * The joining date. It is often years back, so on top of the kit's month calendar this sheet steps through the years
 * (the plain date field would need a tap for every month).
 */
export function JoinDateField({ label, required, hint, value, onChange }: JoinDateFieldProps) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => (value || academyDateKey()).slice(0, 7));

  return (
    <Field label={label} required={required} hint={hint}>
      <PickerBox
        text={value ? formatDate(value, "long") : ""}
        placeholder="Choose a date"
        icon="calendar"
        onPress={() => {
          setMonth((value || academyDateKey()).slice(0, 7));
          setOpen(true);
        }}
      />
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        <Row justify="space-between">
          <IconButton icon="chevrons-left" accessibilityLabel="Previous year" onPress={() => setMonth((m) => shiftMonthKey(m, -12))} />
          <T variant="title">{month.slice(0, 4)}</T>
          <IconButton icon="chevrons-right" accessibilityLabel="Next year" onPress={() => setMonth((m) => shiftMonthKey(m, 12))} />
        </Row>
        <Calendar
          value={value || null}
          month={month}
          onMonthChange={setMonth}
          onSelect={(key) => {
            onChange(key);
            setOpen(false);
          }}
        />
      </Sheet>
    </Field>
  );
}
