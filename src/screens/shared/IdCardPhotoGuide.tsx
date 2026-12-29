import React, { useState } from "react";
import { View } from "react-native";

import { ID_CARD_PHOTO_GUIDE } from "@/lib/id-card-photo";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Icon, PressScale, Row, Sheet, T } from "@/ui";

/**
 * A small link next to a photo upload that opens the photo rules, as on the website.
 * `tone` matches the surface it sits on (dark for the navy profile header).
 */
export function IdCardPhotoGuide({ tone = "light" }: { tone?: "light" | "dark" }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const color = tone === "dark" ? c.onDark : c.primaryText;

  return (
    <>
      <PressScale
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="What makes a good ID photo"
        hitSlop={6}
        style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 4 }}
      >
        <Icon name="camera" size={16} color={color} />
        <T variant="smallStrong" color={color}>
          What makes a good ID photo
        </T>
      </PressScale>

      <Sheet visible={open} onClose={() => setOpen(false)} title="A good ID photo" subtitle="So that it fits the card well">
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
