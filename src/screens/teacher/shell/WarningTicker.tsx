import React from "react";
import { Text, View } from "react-native";

import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Icon, type IconName } from "@/ui";

// "App-এ" stays in one piece (a word joiner after the hyphen), so it never breaks between the hyphen and the ending
const APP_E = "App-\u2060এ";

const HEADLINE = "সবাইকে নিয়ম মেনে App মেইনটেইন করতে হবে";
const CONSEQUENCE = "ক্লাস না নিলে বেতনের ওপর প্রভাব পড়বে";

/** The rules every instructor must follow */
const RULES: { icon: IconName; text: string }[] = [
  { icon: "clock", text: "নির্ধারিত সময়ে ক্লাস নিতে হবে" },
  { icon: "video", text: `${APP_E} সঠিকভাবে ক্লাস Create ও End করতে হবে` },
  { icon: "clipboard", text: `প্রতিটি ক্লাসের রিপোর্ট ${APP_E} দিতে হবে` },
];

/**
 * A compact warning card on every page of the instructor portal, as on the website: the headline, the three rules
 * and what happens when a class is missed. It stands still, so it costs the page under it nothing while scrolling.
 */
export const WarningTicker = React.memo(function WarningTicker() {
  const { c, isDark } = useTheme();
  const red = isDark ? c.dangerText : "#b91c1c";
  return (
    <View
      accessible
      accessibilityLabel={`Warning. ${HEADLINE}। ${RULES.map((rule) => rule.text).join("। ")}। ${CONSEQUENCE}।`}
      style={{ marginHorizontal: 12, marginTop: 8, flexDirection: "row", borderRadius: radius.md, borderWidth: 1, borderColor: isDark ? "rgba(244,63,94,0.30)" : "#fecaca", backgroundColor: isDark ? c.surface : "#fff7f7", overflow: "hidden" }}
    >
      <View style={{ width: 5, backgroundColor: "#dc2626" }} />
      <View style={{ flex: 1, paddingLeft: 10, paddingRight: 10, paddingVertical: 7, gap: 4 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Icon name="alert-triangle" size={14} color={red} />
          <Text style={{ flex: 1, color: red, fontSize: 13, lineHeight: 19, fontWeight: "800" }}>{HEADLINE}</Text>
        </View>
        {RULES.map((rule) => (
          <View key={rule.icon} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Icon name={rule.icon} size={12} color={red} style={{ width: 14, textAlign: "center" }} />
            <Text style={{ flex: 1, color: c.text, fontSize: 11.5, lineHeight: 17, fontWeight: "600" }}>{rule.text}</Text>
          </View>
        ))}
        <View style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 5, marginTop: 1, paddingHorizontal: 9, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: "#dc2626" }}>
          <Icon name="credit-card" size={11} color="#ffffff" />
          <Text style={{ flexShrink: 1, color: "#ffffff", fontSize: 11, lineHeight: 17, fontWeight: "700" }}>{CONSEQUENCE}</Text>
        </View>
      </View>
    </View>
  );
});
