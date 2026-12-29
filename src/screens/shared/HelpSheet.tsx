import React from "react";

import { callPhone, openWhatsApp, tapFeedback } from "@/lib/device";
import { useTheme } from "@/theme/ThemeContext";
import { IconButton, ListGroup, ListItem, Sheet } from "@/ui";

export interface HelpDesk {
  title: string;
  text: string;
  /** Full international number without "+", for WhatsApp */
  whatsapp: string;
  /** The number to call, when it is another one */
  phone?: string;
}

interface HelpSheetProps {
  visible: boolean;
  onClose: () => void;
  desks: HelpDesk[];
  /** The first line of the chat, already filled in */
  message: string;
}

/** The academy's help desks: a tap opens a WhatsApp chat, the round button starts a call */
export function HelpSheet({ visible, onClose, desks, message }: HelpSheetProps) {
  const { c } = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose} title="How can we help?" subtitle="Real people answer, usually within minutes.">
      <ListGroup>
        {desks.map((desk) => (
          <ListItem
            key={desk.title}
            icon="whatsapp"
            iconTone="success"
            iconWeight="fill"
            title={desk.title}
            subtitle={desk.text}
            accessibilityLabel={`${desk.title}, WhatsApp`}
            onPress={() => {
              tapFeedback();
              void openWhatsApp(desk.whatsapp, message);
            }}
            right={<IconButton icon="phone" weight="fill" size={42} background={c.surfaceAlt} color={c.text} accessibilityLabel={`Call: ${desk.title}`} onPress={() => void callPhone(desk.phone ?? `+${desk.whatsapp}`)} />}
          />
        ))}
      </ListGroup>
    </Sheet>
  );
}
