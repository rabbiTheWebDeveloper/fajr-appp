import React from "react";

import type { TeacherPortalCheckItem, TeacherPortalCompletionResult } from "@/lib/teacher-profile-helper";
import { useTheme } from "@/theme/ThemeContext";
import { Icon, ListGroup, ListItem, Section, Sheet, T } from "@/ui";

const TITLES = { personal: "Personal and contact", portfolio: "Portfolio and career", payment: "Salary payment" } as const;

interface ChecklistSheetProps {
  visible: boolean;
  completion: TeacherPortalCompletionResult;
  onClose: () => void;
  /** Opens the place where that step is filled in */
  onOpen: (item: TeacherPortalCheckItem) => void;
}

/** Every step of a complete profile, done or not */
export function ChecklistSheet({ visible, completion, onClose, onOpen }: ChecklistSheetProps) {
  const { c } = useTheme();
  const { modes, done, total, overallPct } = completion;
  return (
    <Sheet visible={visible} onClose={onClose} title={`Profile ${overallPct}% complete`} subtitle={`${done} of ${total} steps done`} full>
      {([modes.personal, modes.portfolio, modes.payment] as const).map((stats) => (
        <Section
          key={stats.mode}
          title={TITLES[stats.mode]}
          gap={10}
          action={
            <T variant="small" color="muted">
              {stats.done} of {stats.total}
            </T>
          }
        >
          <ListGroup>
            {stats.checks.map((item) => (
              <ListItem
                key={item.key}
                left={<Icon name={item.done ? "check-circle" : "circle"} size={22} weight={item.done ? "fill" : "regular"} color={item.done ? c.success : c.textFaint} />}
                title={item.label}
                accessibilityLabel={`${item.label}, ${item.done ? "done" : "still to add"}`}
                chevron={!item.done}
                onPress={() => onOpen(item)}
              />
            ))}
          </ListGroup>
        </Section>
      ))}
    </Sheet>
  );
}
