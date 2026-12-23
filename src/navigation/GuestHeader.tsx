import React from "react";
import { Image, Pressable, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HEADER_NAVY, OfflineBar } from "@/navigation/AppHeader";
import { useNav } from "@/navigation/nav";
import { useGuestLang } from "@/screens/guest/GuestLang";

/** The app bar for visitors who are not signed in: page title, language switch and a Sign in button */
export function GuestHeader({ title, canGoBack }: { title: string; canGoBack?: boolean }) {
  const insets = useSafeAreaInsets();
  const nav = useNav();
  const { lang, setLang, tr } = useGuestLang();

  return (
    <View style={{ backgroundColor: HEADER_NAVY, paddingTop: insets.top, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.10)" }}>
      <View style={{ height: 56, flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 10 }}>
        {canGoBack ? (
          <Pressable onPress={nav.back} hitSlop={10} accessibilityRole="button" accessibilityLabel={tr("ফিরে যান", "Back")} style={{ width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.10)" }}>
            <Feather name="arrow-left" size={20} color="#ffffff" />
          </Pressable>
        ) : (
          <Image source={require("../../assets/icon-192.png")} style={{ width: 36, height: 36, borderRadius: 11, borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" }} />
        )}

        <Text numberOfLines={1} accessibilityRole="header" style={{ flex: 1, color: "#ffffff", fontSize: 17, fontWeight: "700" }}>
          {title}
        </Text>

        <Pressable
          onPress={() => setLang(lang === "bn" ? "en" : "bn")}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={lang === "bn" ? "Switch to English" : "বাংলায় দেখুন"}
          style={{ height: 36, paddingHorizontal: 12, borderRadius: 18, justifyContent: "center", backgroundColor: "rgba(255,255,255,0.10)" }}
        >
          <Text style={{ color: "#ffffff", fontSize: 12.5, fontWeight: "700" }}>{lang === "bn" ? "EN" : "বাংলা"}</Text>
        </Pressable>
        <Pressable onPress={() => nav.go("GuestLogin")} hitSlop={6} accessibilityRole="button" style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#DFB76C" }}>
          <Feather name="log-in" size={14} color={HEADER_NAVY} />
          <Text style={{ color: HEADER_NAVY, fontSize: 12.5, fontWeight: "800" }}>{tr("লগইন", "Sign in")}</Text>
        </Pressable>
      </View>
      <OfflineBar />
    </View>
  );
}
