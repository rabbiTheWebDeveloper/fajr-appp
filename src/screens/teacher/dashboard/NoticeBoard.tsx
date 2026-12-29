import React from "react";

import { timeAgo } from "@/lib/format";
import { useNav } from "@/navigation/nav";
import { openUpdatesGroup } from "@/screens/teacher/dashboard/updates-group";
import { ListGroup, ListItem, Section, T } from "@/ui";

/** One active announcement for teachers, as GET /api/teacher-portal/announcements returns it in `announcements` */
export interface Announcement {
  _id: string;
  title: string;
  content: string;
  /** "Notice" | "Feature Update" | "System Update" | "Reminder" | "Important" | "Holiday" */
  tag?: string;
  createdAt?: string;
}

const PREVIEW = 3;

/** The academy's newest announcements and the way into the teachers' WhatsApp group */
export function NoticeBoard({ announcements }: { announcements: Announcement[] | null }) {
  const nav = useNav();
  const open = () => nav.go("TeacherAnnouncements");
  return (
    <Section title="Notice board" link="See all" onLink={open}>
      <ListGroup>
        {(announcements ?? []).slice(0, PREVIEW).map((item) => (
          <ListItem
            key={item._id}
            icon="megaphone"
            iconTone={item.tag === "Important" ? "danger" : "primary"}
            title={item.title}
            titleLines={2}
            subtitle={item.content}
            right={
              item.createdAt ? (
                <T variant="small" color="faint">
                  {timeAgo(item.createdAt)}
                </T>
              ) : undefined
            }
            onPress={open}
          />
        ))}
        <ListItem icon="whatsapp" iconTone="success" iconWeight="fill" title="IT and system updates group" subtitle="অ্যাপের আপডেট, সার্ভার মেইনটেন্যান্স ও জরুরি ঘোষণা" onPress={openUpdatesGroup} />
      </ListGroup>
    </Section>
  );
}
