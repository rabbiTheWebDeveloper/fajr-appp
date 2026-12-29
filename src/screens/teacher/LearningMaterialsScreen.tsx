import React from "react";

import { openExternal } from "@/lib/device";
import { useNav } from "@/navigation/nav";
import { useTheme } from "@/theme/ThemeContext";
import { Icon, type IconName, ListGroup, ListItem, Screen, Section, T } from "@/ui";

// The academy's shared folder with every course resource
const DRIVE_LINK = "https://drive.google.com/drive/folders/15fPg2qct0QVO6LP4bE_SsTb6RzWMy3CJ?usp=sharing";

const KINDS: { icon: IconName; title: string }[] = [
  { icon: "file-pdf", title: "Course PDFs" },
  { icon: "video", title: "Video lessons" },
  { icon: "book-open", title: "Study guides" },
  { icon: "folder", title: "Shared resources" },
];

/** The way into the academy's shared Google Drive folder of PDFs, videos and study guides */
export default function TeacherLearningMaterialsScreen() {
  const { c } = useTheme();
  const nav = useNav();

  return (
    <Screen>
      <ListGroup>
        {KINDS.map(({ icon, title }) => (
          <ListItem key={title} icon={icon} title={title} subtitle="Opens in Google Drive" right={<Icon name="external-link" size={20} color={c.textFaint} />} onPress={() => void openExternal(DRIVE_LINK)} />
        ))}
      </ListGroup>
      <T variant="small" color="muted">
        All of it is in one folder, which the academy keeps up to date.
      </T>

      <Section title="Cannot open a file?">
        <ListGroup>
          <ListItem icon="user-circle" title="Use your Fajr Academy Google account" subtitle="The folder is shared with that one" />
          <ListItem icon="download" title="Save files for offline in the Drive app" />
          <ListItem icon="life-buoy" title="Ask the helpdesk for access" onPress={() => nav.go("TeacherHelpdesk")} />
        </ListGroup>
      </Section>
    </Screen>
  );
}
