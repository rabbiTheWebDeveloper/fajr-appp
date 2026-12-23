import React, { useEffect, useRef, useState } from "react";
import { Animated, FlatList, Image, Pressable, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Constants from "expo-constants";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Rect, Stop } from "react-native-svg";

import type { GuestLang as Lang } from "@/screens/guest/GuestLang";

const GREEN = "#1FA85A";
const NAVY = "#0B1A45";
const GOLD = "#DFB76C";
const AUTO_MS = 4500;
const PHOTO_ASPECT = 1376 / 768; // Native 9:16 portrait aspect ratio of slide1 & slide2

interface Slide {
  kind: "photo" | "islamicArt";
  image?: number;
  tint: string;
  accent: string;
  badge: Record<Lang, string>;
  title: Record<Lang, [string, string]>;
  body: Record<Lang, string>;
}

const SLIDES: Slide[] = [
  {
    kind: "photo",
    image: require("../../../assets/welcome/slide1.jpg"),
    tint: "#051113",
    accent: "#5EEAD4",
    badge: { bn: "কুরআন স্টাডিজ", en: "Qur'an Studies" },
    title: {
      bn: ["শিশু ও বড়দের জন্য", "ওয়ান-টু-ওয়ান কুরআন শিক্ষা"],
      en: ["One-to-One Live", "Qur'an Studies"],
    },
    body: {
      bn: "নাজেরা, হিফজুল কুরআন এবং ইংলিশ-মিডিয়াম শিক্ষার্থীদের জন্য অনলাইন ও ইন-পার্সন ক্লাস।",
      en: "Nazira, Hifzul Qur'an, and specialized tracks for kids, adults, and English-medium students.",
    },
  },
  {
    kind: "photo",
    image: require("../../../assets/welcome/slide2.jpg"),
    tint: "#071422",
    accent: "#60A5FA",
    badge: { bn: "তাজবিদ ও আরবি", en: "Tajweed & Arabic" },
    title: {
      bn: ["সহীহ তাজবিদ ও", "প্র্যাকটিক্যাল আরবি ভাষা"],
      en: ["Master Tajweed &", "Practical Arabic"],
    },
    body: {
      bn: "পুরুষ ও মহিলা অভিজ্ঞ উস্তাদদের তত্ত্বাবধানে আপনার সুবিধামতো সময়ে শুদ্ধ উচ্চারণ ও আরবি শিখুন।",
      en: "Proper pronunciation rules and Arabic foundations with dedicated male & female instructors.",
    },
  },
  {
    kind: "islamicArt",
    tint: "#0B1A45",
    accent: GOLD,
    badge: { bn: "ইসলামিক স্টাডিজ", en: "Islamic Studies" },
    title: {
      bn: ["সঠিক ইসলামিক জ্ঞানে", "সুন্দর জীবনের প্রস্তুতি"],
      en: ["Structured & Practical", "Islamic Studies"],
    },
    body: {
      bn: "বয়সভিত্তিক গোছানো কারিকুলামে প্রয়োজনীয় দ্বীনি শিক্ষা—লাইফস্প্রিং কনসালটেন্সি লিমিটেড-এর সিস্টার কনসার্ন।",
      en: "Age-appropriate essential Islamic knowledge tailored to your schedule—a sister concern of LifeSpring.",
    },
  },
];

const COPY: Record<Lang, { login: string; trial: string; explore: string; version: string }> = {
  bn: { login: "লগইন করুন", trial: "ফ্রি ট্রায়াল", explore: "লগইন ছাড়াই দেখুন", version: "ভার্সন" },
  en: { login: "Sign In to Fajr Academy", trial: "Free Trial", explore: "Explore the App", version: "Version" },
};

/** Full-bleed Islamic arch, lanterns, crescent and open Qur'an on a Rehal for Slide 3 */
function IslamicStudiesArtwork({ width, height }: { width: number; height: number }) {
  return (
    <View style={{ width, height, overflow: "hidden" }}>
      <Svg width={width} height={height} viewBox="0 0 390 480" preserveAspectRatio="xMidYMid meet">
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="48%" r="48%">
            <Stop offset="0%" stopColor="#DFB76C" stopOpacity="0.34" />
            <Stop offset="55%" stopColor="#1A3A7A" stopOpacity="0.22" />
            <Stop offset="100%" stopColor="#050B1C" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="lanternGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FDE68A" stopOpacity="0.7" />
            <Stop offset="100%" stopColor="#DFB76C" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Circle cx="195" cy="240" r="185" fill="url(#glow)" />

        {/* Subtle geometric stars */}
        <Circle cx="58" cy="82" r="1.6" fill="#FDE68A" opacity="0.65" />
        <Circle cx="332" cy="96" r="1.8" fill="#FDE68A" opacity="0.7" />
        <Circle cx="86" cy="156" r="1.2" fill="#FFFFFF" opacity="0.5" />
        <Circle cx="304" cy="168" r="1.4" fill="#FFFFFF" opacity="0.5" />
        <Circle cx="144" cy="88" r="1.2" fill="#DFB76C" opacity="0.6" />
        <Circle cx="256" cy="78" r="1.3" fill="#DFB76C" opacity="0.6" />

        {/* Ornate pointed Islamic arch */}
        <Path
          d="M 52 460 L 52 218 Q 52 106 195 58 Q 338 106 338 218 L 338 460"
          fill="none"
          stroke="#DFB76C"
          strokeOpacity="0.38"
          strokeWidth="1.8"
        />
        <Path
          d="M 66 460 L 66 224 Q 66 122 195 76 Q 324 122 324 224 L 324 460"
          fill="#0B1A45"
          fillOpacity="0.45"
          stroke="#DFB76C"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />

        {/* Crescent moon & star inside arch */}
        <G transform="translate(195, 134)">
          <Path d="M 10 -22 A 24 24 0 1 0 10 22 A 19 19 0 1 1 10 -22 Z" fill="#F3D38C" />
          <Path d="M 16 -6 L 18.5 -1 L 24 0 L 18.5 1.5 L 16 7 L 13.5 1.5 L 8 0 L 13.5 -1 Z" fill="#FDE68A" />
        </G>

        {/* Hanging fanoos lanterns */}
        <G>
          <Line x1="112" y1="62" x2="112" y2="180" stroke="#DFB76C" strokeWidth="1.2" strokeOpacity="0.65" />
          <Circle cx="112" cy="202" r="24" fill="url(#lanternGlow)" />
          <Path d="M 105 182 L 119 182 L 122 194 L 118 214 L 106 214 L 102 194 Z" fill="#13295E" stroke="#DFB76C" strokeWidth="1.4" />
          <Path d="M 108 192 L 116 192 L 115 208 L 109 208 Z" fill="#FDE68A" opacity="0.85" />
          <Path d="M 109 214 L 115 214 L 112 222 Z" fill="#DFB76C" />
        </G>
        <G>
          <Line x1="278" y1="62" x2="278" y2="180" stroke="#DFB76C" strokeWidth="1.2" strokeOpacity="0.65" />
          <Circle cx="278" cy="202" r="24" fill="url(#lanternGlow)" />
          <Path d="M 271 182 L 285 182 L 288 194 L 284 214 L 272 214 L 268 194 Z" fill="#13295E" stroke="#DFB76C" strokeWidth="1.4" />
          <Path d="M 274 192 L 282 192 L 281 208 L 275 208 Z" fill="#FDE68A" opacity="0.85" />
          <Path d="M 275 214 L 281 214 L 278 222 Z" fill="#DFB76C" />
        </G>

        {/* Open Qur'an on a Rehal (wooden stand) */}
        <G transform="translate(195, 294)">
          <Path d="M -52 54 L 0 18 L 52 54 L 40 54 L 0 28 L -40 54 Z" fill="#A67C37" stroke="#DFB76C" strokeWidth="1.2" />
          <Path d="M -76 -16 Q -38 -28 0 -6 L 0 24 Q -38 4 -72 16 Z" fill="#FFFDF7" stroke="#DFB76C" strokeWidth="1.6" />
          <Path d="M 76 -16 Q 38 -28 0 -6 L 0 24 Q 38 4 72 16 Z" fill="#F8F3E6" stroke="#DFB76C" strokeWidth="1.6" />
          <Line x1="-60" y1="-6" x2="-14" y2="2" stroke="#C59B49" strokeWidth="1.4" strokeOpacity="0.65" />
          <Line x1="-58" y1="2" x2="-14" y2="9" stroke="#C59B49" strokeWidth="1.4" strokeOpacity="0.5" />
          <Line x1="14" y1="2" x2="60" y2="-6" stroke="#C59B49" strokeWidth="1.4" strokeOpacity="0.65" />
          <Line x1="14" y1="9" x2="58" y2="2" stroke="#C59B49" strokeWidth="1.4" strokeOpacity="0.5" />
        </G>
      </Svg>
    </View>
  );
}

interface WelcomeProps {
  lang: Lang;
  onLang: (lang: Lang) => void;
  onLogin: () => void;
  onTrial: () => void;
  onExplore: () => void;
}

/**
 * First landing experience for signed-out visitors: responsive full-bleed Fajr Academy slider
 * with top-anchored portrait framing (no cropped heads on any screen size), official logo,
 * Bangla/English switch, smooth dot indicators, and the three ways on: sign in, book a free trial,
 * or look around without an account.
 */
export default function WelcomeScreen({ lang, onLang, onLogin, onTrial, onExplore }: WelcomeProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList<Slide>>(null);
  const fade = useRef(new Animated.Value(0)).current;
  const idle = useRef(Date.now());

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 650, useNativeDriver: true }).start();
  }, [fade]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (Date.now() - idle.current < AUTO_MS) return;
      const next = (index + 1) % SLIDES.length;
      listRef.current?.scrollToOffset({ offset: next * width, animated: true });
      setIndex(next);
    }, AUTO_MS);
    return () => clearInterval(timer);
  }, [index, width]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index && next >= 0 && next < SLIDES.length) setIndex(next);
  };

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    idle.current = Date.now();
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  const version = Constants.expoConfig?.version ?? "2.0.0";
  const t = COPY[lang];

  // Responsive dimensions so heads are never clipped and text never overlaps the footer
  const compact = height < 720 || width < 365;
  const headerTop = insets.top + 10;
  const headerBottom = headerTop + 56;
  const footerBottom = Math.max(insets.bottom, 14);
  const footerHeight = footerBottom + (compact ? 172 : 186);
  const heroHeight = Math.round(height * (compact ? 0.52 : 0.58));
  // Full-bleed edge-to-edge width on phones; keep natural 9:16 portrait height anchored at top (no gaps, no head cropping)
  const photoWidth = width;
  const photoHeight = Math.max(heroHeight, Math.round(photoWidth * PHOTO_ASPECT));
  const artWidth = Math.min(width, Math.round(height * 0.56));
  const titleSize = compact ? 23 : 26;
  const titleLine = compact ? 31 : 35;

  return (
    <View style={{ flex: 1, backgroundColor: "#000000" }}>
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(_, i) => String(i)}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={32}
        onScrollBeginDrag={() => (idle.current = Date.now())}
        onMomentumScrollEnd={onEnd}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => {
          const [line1, line2] = item.title[lang];
          return (
            <View style={{ width, height, backgroundColor: "#000000" }}>
              {/* Full-bleed themed backdrop */}
              <LinearGradient
                colors={[item.tint, "#050B1C", "#000000"]}
                locations={[0, 0.55, 1]}
                style={{ position: "absolute", top: 0, left: 0, right: 0, height: heroHeight + 60 }}
              />

              {/* Top-anchored full-bleed hero media: zero top/side gaps and heads stay cleanly visible */}
              <View style={{ width, height: heroHeight, overflow: "hidden", alignItems: "center", backgroundColor: item.tint }}>
                {item.kind === "photo" && item.image ? (
                  <Image
                    source={item.image}
                    resizeMode="cover"
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: photoWidth,
                      height: photoHeight,
                    }}
                  />
                ) : (
                  <View style={{ marginTop: headerBottom - 10, width: artWidth, height: heroHeight - (headerBottom - 10) }}>
                    <IslamicStudiesArtwork width={artWidth} height={heroHeight - (headerBottom - 10)} />
                  </View>
                )}

                {/* Subtle top vignette for header legibility + smooth fade to solid black at bottom */}
                <LinearGradient
                  colors={["rgba(0,0,0,0.32)", "transparent", "rgba(0,0,0,0.78)", "#000000"]}
                  locations={[0, 0.18, 0.76, 1]}
                  style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
                />
              </View>

              {/* Responsive copy block anchored cleanly above the fixed CTA footer */}
              <View style={{ flex: 1, justifyContent: "flex-end", alignItems: "center", paddingHorizontal: 24, paddingBottom: footerHeight + (compact ? 8 : 16) }}>
                <View style={{ paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.16)", marginBottom: compact ? 8 : 10 }}>
                  <Text style={{ color: item.accent, fontSize: 12, fontWeight: "700", letterSpacing: 0.4 }}>{item.badge[lang]}</Text>
                </View>
                <Text style={{ color: "#FFFFFF", fontSize: titleSize, fontWeight: "800", textAlign: "center", lineHeight: titleLine }}>{line1}</Text>
                <Text style={{ color: item.accent, fontSize: titleSize, fontWeight: "800", textAlign: "center", lineHeight: titleLine }}>{line2}</Text>
                <Text style={{ color: "rgba(255,255,255,0.82)", fontSize: compact ? 13.5 : 14.5, textAlign: "center", lineHeight: compact ? 20 : 22, marginTop: 8 }}>{item.body[lang]}</Text>
              </View>
            </View>
          );
        }}
      />

      {/* Official Fajr Academy logo & language switch */}
      <Animated.View style={{ position: "absolute", top: headerTop, left: 20, right: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between", opacity: fade }}>
        <View
          style={{
            width: 50,
            height: 50,
            borderRadius: 14,
            backgroundColor: NAVY,
            borderWidth: 1.2,
            borderColor: "rgba(223,183,108,0.5)",
            overflow: "hidden",
            shadowColor: "#000000",
            shadowOpacity: 0.4,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 3 },
            elevation: 6,
          }}
        >
          <Image source={require("../../../assets/logo.png")} resizeMode="cover" style={{ width: 50, height: 50 }} />
        </View>

        <View style={{ flexDirection: "row", backgroundColor: "rgba(255,255,255,0.16)", borderRadius: 22, padding: 3 }}>
          {(["bn", "en"] as Lang[]).map((l) => (
            <Pressable
              key={l}
              onPress={() => onLang(l)}
              accessibilityRole="button"
              style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 18, backgroundColor: lang === l ? "#FFFFFF" : "transparent" }}
            >
              <Text style={{ color: lang === l ? NAVY : "#FFFFFF", fontWeight: "700", fontSize: 13 }}>{l === "bn" ? "বাংলা" : "English"}</Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>

      {/* Dots, Sign In button & version */}
      <Animated.View style={{ position: "absolute", left: 0, right: 0, bottom: footerBottom, alignItems: "center", opacity: fade }}>
        <View style={{ flexDirection: "row", gap: 6, marginBottom: compact ? 14 : 18 }}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={{
                height: 8,
                width: i === index ? 28 : 8,
                borderRadius: 4,
                backgroundColor: "#FFFFFF",
                opacity: i === index ? 1 : 0.35,
              }}
            />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onLogin}
          style={({ pressed }) => ({
            width: Math.min(width - 40, 420),
            height: compact ? 52 : 56,
            borderRadius: 28,
            backgroundColor: GREEN,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed ? 0.88 : 1,
            shadowColor: GREEN,
            shadowOpacity: 0.45,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          })}
        >
          <Text style={{ color: "#FFFFFF", fontSize: 16.5, fontWeight: "700" }}>{t.login}</Text>
        </Pressable>
        <View style={{ flexDirection: "row", gap: 10, width: Math.min(width - 40, 420), marginTop: 10 }}>
          {[
            { label: t.trial, onPress: onTrial, color: GOLD, flex: 2 },
            { label: t.explore, onPress: onExplore, color: "#FFFFFF", flex: 3 },
          ].map((action) => (
            <Pressable
              key={action.label}
              accessibilityRole="button"
              onPress={action.onPress}
              style={({ pressed }) => ({
                flex: action.flex,
                height: compact ? 46 : 50,
                paddingHorizontal: 8,
                borderRadius: 25,
                borderWidth: 1.2,
                borderColor: action.color === GOLD ? GOLD : "rgba(255,255,255,0.45)",
                backgroundColor: "rgba(0,0,0,0.35)",
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: action.color, fontSize: 14.5, fontWeight: "700" }}>
                {action.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={{ color: "rgba(255,255,255,0.78)", fontSize: 13, marginTop: 12 }}>
          {t.version}: <Text style={{ fontWeight: "700", color: "#FFFFFF" }}>{version}</Text>
        </Text>
      </Animated.View>
    </View>
  );
}
