import React from "react";
import { View } from "react-native";

import { IT_UPDATES_WHATSAPP_GROUP_URL } from "@/config/community-links";
import { openExternal } from "@/lib/device";
import { useTheme } from "@/theme/ThemeContext";
import { Button, Card, MIcon, Row, T } from "@/ui";

/** Opens the invitation to the IT & System Updates group: in WhatsApp when it is on the phone, otherwise in the browser */
export const openUpdatesGroup = () => void openExternal(IT_UPDATES_WHATSAPP_GROUP_URL);

/** The dashboard's invitation to the IT & System Updates WhatsApp group */
export function WhatsAppGroupCard() {
  const { c, isDark } = useTheme();
  return (
    <Card style={{ gap: 14, borderColor: isDark ? "rgba(16,185,129,0.28)" : "#a7f3d0", backgroundColor: isDark ? c.surface : "#f3fdf8" }}>
      <Row gap={12} align="flex-start">
        <View style={{ width: 44, height: 44, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "#059669" }}>
          <MIcon name="whatsapp" size={25} color="#ffffff" />
          <View style={{ position: "absolute", top: -3, right: -3, width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: isDark ? c.surface : "#f3fdf8", backgroundColor: "#f59e0b" }} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <T variant="bodyStrong" weight="700" accessibilityRole="header">
            FAJR Academy | IT & System Updates
          </T>
          <T variant="small" color="muted" style={{ lineHeight: 20 }}>
            ERP ও অ্যাপের নতুন আপডেট, সার্ভার মেইনটেন্যান্স ও জরুরি ঘোষণা পেতে আমাদের হোয়াটসঅ্যাপ গ্রুপে যুক্ত হোন।
          </T>
        </View>
      </Row>
      <Button title="Join WhatsApp Group" icon="message-circle" iconRight="external-link" variant="success" block onPress={openUpdatesGroup} />
    </Card>
  );
}
