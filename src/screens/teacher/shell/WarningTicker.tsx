import React, { useState } from "react";
import { View } from "react-native";

import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Icon, type IconName, ListGroup, ListItem, PAGE, PressScale, Sheet, T } from "@/ui";

// "App-এ" stays in one piece (a word joiner after the hyphen), so it never breaks between the hyphen and the ending
const APP_E = "App-\u2060এ";

const HEADLINE = "সবাইকে নিয়ম মেনে App মেইনটেইন করতে হবে";
const CONSEQUENCE = "ক্লাস না নিলে বেতনের ওপর প্রভাব পড়বে";

/** The rules every teacher must follow */
const RULES: { icon: IconName; text: string }[] = [
  { icon: "clock", text: "নির্ধারিত সময়ে ক্লাস নিতে হবে" },
  { icon: "video", text: `${APP_E} সঠিকভাবে ক্লাস Create ও End করতে হবে` },
  { icon: "clipboard", text: `প্রতিটি ক্লাসের রিপোর্ট ${APP_E} দিতে হবে` },
];

/** The rules in short on every page of the teacher portal, as on the website. A tap shows them all. */
export const WarningTicker = React.memo(function WarningTicker({ inPage }: { inPage?: boolean }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <PressScale
        onPress={() => setOpen(true)}
        scaleTo={0.985}
        accessibilityRole="button"
        accessibilityLabel={`${HEADLINE}। ${CONSEQUENCE}। See the rules.`}
        style={[{ flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 11, paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: c.dangerSoft }, inPage ? null : { marginHorizontal: PAGE, marginTop: 2, marginBottom: 10 }]}
      >
        <Icon name="alert-triangle" size={20} color={c.dangerText} weight="fill" />
        <View style={{ flex: 1 }}>
          <T variant="smallStrong">{HEADLINE}</T>
          <T variant="small" color="muted">
            {CONSEQUENCE}
          </T>
        </View>
        <Icon name="chevron-right" size={16} color={c.textFaint} />
      </PressScale>
      <Sheet visible={open} onClose={() => setOpen(false)} title="শিক্ষকদের নিয়ম" subtitle={HEADLINE}>
        <ListGroup>
          {RULES.map((rule) => (
            <ListItem key={rule.icon} icon={rule.icon} title={rule.text} titleLines={3} />
          ))}
          <ListItem icon="wallet" iconTone="danger" title={CONSEQUENCE} titleLines={3} />
        </ListGroup>
      </Sheet>
    </>
  );
});
