import React, { useState } from "react";
import { Pressable, View } from "react-native";

import { ID_CARD_PHOTO_GUIDE } from "@/lib/id-card-photo";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Icon, Row, Sheet, T } from "@/ui";

/**
 * "ID Card Photo Guide": a small button next to a photo upload that opens the photo rules, as on the website.
 * `tone` matches the surface it sits on (dark for the navy profile header).
 */
export function IdCardPhotoGuide({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { c, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const onDark = tone === "dark";
  const fg = onDark ? "#c7d2fe" : isDark ? "#a5b4fc" : "#4338ca";

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="ID Card Photo Guide"
        hitSlop={6}
        style={({ pressed }) => ({
          alignSelf: "flex-start",
          flexDirection: "row",
          alignItems: "center",
          gap: 5,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: onDark ? "rgba(255,255,255,0.2)" : isDark ? "rgba(99,102,241,0.35)" : "#c7d2fe",
          backgroundColor: onDark ? "rgba(255,255,255,0.1)" : isDark ? "rgba(49,46,129,0.35)" : "#eef2ff",
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Icon name="info" size={13} color={fg} />
        <T variant="caption" color={fg} weight="700">
          ID Card Photo Guide
        </T>
      </Pressable>

      <Sheet visible={open} onClose={() => setOpen(false)} title="ID Card Photo Guide" subtitle="A photo that fits the ID card well">
        <View style={{ gap: 10 }}>
          {ID_CARD_PHOTO_GUIDE.map((item) => (
            <Row key={item.label} gap={10} align="flex-start">
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.warning, marginTop: 7 }} />
              <T variant="body" style={{ flex: 1 }}>
                <T variant="bodyStrong">{item.label}:</T> {item.text}
              </T>
            </Row>
          ))}
        </View>
        <Row gap={8} style={{ padding: 12, borderRadius: radius.md, backgroundColor: c.successSoft }}>
          <Icon name="check-circle" size={15} color={c.successText} />
          <T variant="small" color="success" style={{ flex: 1 }}>
            The card centres the photo on your face automatically.
          </T>
        </Row>
      </Sheet>
    </>
  );
}
