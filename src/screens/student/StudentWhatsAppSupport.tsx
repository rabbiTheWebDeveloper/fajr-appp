import React, { useEffect, useState } from "react";
import { Keyboard, Pressable, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

import { callPhone, openWhatsApp, tapFeedback } from "@/lib/device";
import { useTheme } from "@/theme/ThemeContext";
import { Badge, Icon, IconButton, Row, Sheet, T } from "@/ui";

interface SupportContact {
  id: string;
  label: string;
  subtitle: string;
  display: string;
  /** Full international number without "+", for WhatsApp */
  waDigits: string;
  tel: string;
  recommended?: boolean;
}

// The same three desks as the website's student portal
const SUPPORT_CONTACTS: SupportContact[] = [
  { id: "support-1", label: "Primary Support Desk", subtitle: "General queries & instant assistance", display: "+880 1410-764581", waDigits: "8801410764581", tel: "+8801410764581", recommended: true },
  { id: "support-2", label: "Student Care & Classes", subtitle: "Class schedule, teacher & course help", display: "+880 1347-527536", waDigits: "8801347527536", tel: "+8801347527536" },
  { id: "support-3", label: "Accounts & Technical Help", subtitle: "Payments, login & portal support", display: "+880 1857-381244", waDigits: "8801857381244", tel: "+8801857381244" },
];

const WHATSAPP_GREEN = "#25D366";

/**
 * The round WhatsApp button that floats above the tab bar on every student tab, as on the website. It opens a sheet
 * with the academy's support desks: a WhatsApp chat (with the student's name and ID filled in) or a phone call.
 * It steps out of the way while the keyboard is open.
 */
export function StudentWhatsAppSupport({ studentName, studentId, bottom }: { studentName?: string; studentId?: string; bottom: number }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true));
    const hidden = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  const message = `Assalamu Alaikum Fajr Academy Support!${studentName ? ` I am ${studentName}${studentId ? ` (ID: ${studentId})` : ""}.` : ""} I need assistance with my student portal.`;

  return (
    <>
      {keyboardOpen ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open WhatsApp Support"
          onPress={() => {
            tapFeedback();
            setOpen(true);
          }}
          style={({ pressed }) => ({
            position: "absolute",
            right: 14,
            bottom,
            width: 52,
            height: 52,
            borderRadius: 26,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: pressed ? "#1EBE5D" : WHATSAPP_GREEN,
            elevation: 8,
            shadowColor: "#059669",
            shadowOpacity: 0.35,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
            transform: [{ scale: pressed ? 0.95 : 1 }],
          })}
        >
          <MaterialCommunityIcons name="whatsapp" size={28} color="#ffffff" />
        </Pressable>
      )}

      <Sheet visible={open} onClose={() => setOpen(false)} title="Student Support Desk" subtitle="Ask anything on WhatsApp — we're here to help">
        {SUPPORT_CONTACTS.map((contact) => (
          <View
            key={contact.id}
            style={{
              gap: 10,
              padding: 12,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: contact.recommended ? c.success : c.border,
              backgroundColor: contact.recommended ? c.successSoft : c.surfaceAlt,
            }}
          >
            <View style={{ gap: 2 }}>
              <Row gap={6} wrap>
                <T variant="bodyStrong">{contact.label}</T>
                {contact.recommended ? <Badge label="Best" tone="success" solid /> : null}
              </Row>
              <T variant="small" color="muted">
                {contact.subtitle}
              </T>
            </View>
            <Row gap={8}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`WhatsApp ${contact.label}, ${contact.display}`}
                onPress={() => {
                  tapFeedback();
                  void openWhatsApp(contact.waDigits, message);
                }}
                style={({ pressed }) => ({ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, height: 40, borderRadius: 10, backgroundColor: pressed ? "#1EBE5D" : WHATSAPP_GREEN })}
              >
                <MaterialCommunityIcons name="whatsapp" size={17} color="#ffffff" />
                <T variant="mono" color="#ffffff" weight="800">
                  {contact.display}
                </T>
                <Icon name="external-link" size={12} color="rgba(255,255,255,0.85)" />
              </Pressable>
              <IconButton
                icon="phone"
                accessibilityLabel={`Call ${contact.display}`}
                onPress={() => {
                  tapFeedback();
                  void callPhone(contact.tel);
                }}
                size={40}
                background={c.surface}
                color={c.text}
              />
            </Row>
          </View>
        ))}
        <T variant="caption" color="faint" center>
          Fajr Academy • Direct WhatsApp & Phone Support
        </T>
      </Sheet>
    </>
  );
}
