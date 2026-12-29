import React from "react";
import { View } from "react-native";

import { BACK_ICON, HeaderButton, TitleFrame } from "@/navigation/AppHeader";
import { useNav } from "@/navigation/nav";
import { useGuestLang } from "@/screens/guest/GuestLang";
import { useTheme } from "@/theme/ThemeContext";
import { Button, PressScale, T } from "@/ui";

/** বাংলা | English: both are always in sight, the one in use is filled. `onSky`: in glass, for the pages with a sky. */
export function LangSwitch({ onSky }: { onSky?: boolean }) {
  const { c } = useTheme();
  const { lang, setLang } = useGuestLang();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: "row", padding: 3, borderRadius: 19, backgroundColor: onSky ? "rgba(255,255,255,0.16)" : c.surfaceAlt }}>
      {(["bn", "en"] as const).map((key) => {
        const on = key === lang;
        return (
          <PressScale
            key={key}
            onPress={() => setLang(key)}
            hitSlop={{ top: 8, bottom: 8 }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={key === "bn" ? "বাংলা" : "English"}
            style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: on ? (onSky ? "#FFFFFF" : c.surface) : "transparent" }}
          >
            <T variant="smallStrong" color={onSky ? (on ? c.navy : "#FFFFFF") : on ? "text" : "muted"}>
              {key === "bn" ? "বাংলা" : "English"}
            </T>
          </PressScale>
        );
      })}
    </View>
  );
}

/** The title of the pages for visitors who are not signed in */
export function GuestHeader({ title, canGoBack, onBack }: { title: string; canGoBack?: boolean; onBack?: () => void }) {
  const nav = useNav();
  const { lang, tr } = useGuestLang();
  return (
    <TitleFrame bangla={lang === "bn"}>
      {canGoBack ? <HeaderButton icon={BACK_ICON} label={tr("ফিরে যান", "Back")} onPress={onBack ?? nav.back} /> : null}
      <T variant={canGoBack ? "h2" : "h1"} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </T>
      {canGoBack ? <LangSwitch /> : <Button title={tr("লগইন", "Log in")} variant="soft" size="sm" onPress={() => nav.go("GuestLogin")} />}
    </TitleFrame>
  );
}
