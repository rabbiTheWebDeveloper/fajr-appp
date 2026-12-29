import React from "react";

import { RemindersCard } from "@/notifications/RemindersCard";
import { loadStudentReminderPlan } from "@/screens/student/settings/reminder-slots";
import { ListGroup, ListItem, Section } from "@/ui";

/** The class reminders this phone gives, and what comes to the bell at the top of the app */
export function NotificationsTab() {
  return (
    <>
      <RemindersCard loadPlan={loadStudentReminderPlan} role="student" />
      <Section title="In the bell at the top of the app">
        <ListGroup>
          <ListItem icon="video" title="Your teacher started the class" subtitle="Tap it to open your classes and join" />
          <ListItem icon="megaphone" title="Notices from the academy" />
        </ListGroup>
      </Section>
    </>
  );
}
