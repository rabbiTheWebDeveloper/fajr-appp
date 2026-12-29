import React from "react";
import { View } from "react-native";
import { useNetworkState } from "expo-network";

import { useTheme } from "@/theme/ThemeContext";
import { Icon, PAGE, T } from "@/ui";

/** The strip under a page's title while the phone has no internet. `floating`: on the sky, in glass. */
export function OfflineBar({ bangla, floating }: { bangla?: boolean; floating?: boolean }) {
  const { c } = useTheme();
  const network = useNetworkState();
  // Only a definite "not connected" counts: the state is unknown for a moment at start-up
  if (network.isConnected !== false && network.isInternetReachable !== false) return null;
  const fg = floating ? "#FFFFFF" : c.warningText;
  return (
    <View accessibilityRole="alert" style={{ flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: PAGE, marginBottom: 10, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: floating ? "rgba(255,255,255,0.16)" : c.warningSoft }}>
      <Icon name="wifi-off" size={17} color={fg} />
      <T variant="small" color={fg} style={{ flex: 1 }}>
        {bangla ? "ইন্টারনেট নেই। আগে যা লোড হয়েছিল তা দেখানো হচ্ছে।" : "No internet. Showing what was loaded before."}
      </T>
    </View>
  );
}
