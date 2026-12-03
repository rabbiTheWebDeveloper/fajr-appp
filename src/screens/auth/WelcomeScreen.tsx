import React, { useEffect, useRef, useState } from "react";
import { Animated, FlatList, Image, Pressable, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import Constants from "expo-constants";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Rect, Stop } from "react-native-svg";

const GREEN = "#1FA85A";
const NAVY = "#0B1A45";
const GOLD = "#DFB76C";
const AUTO_MS = 4500;

type Lang = "bn" | "en";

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
    tint: "#0C4A2B",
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
    tint: "#0B2A5B",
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

const COPY: Record<Lang, { login: string; version: string }> = {
  bn: { login: "লগইন করুন", version: "ভার্সন" },
  en: { login: "Sign In to Fajr Academy", version: "Version" },
};

/** Full-bleed Islamic arch, lanterns, crescent and open Qur'an on a Rehal for Slide 3 */
function IslamicStudiesArtwork({ width, height }: { width: number; height: number }) {
  return (
    <View style={{ width, height, overflow: "hidden" }}>
      <Svg width={width} height={height} viewBox="0 0 390 560" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="glow" cx="50%" cy="46%" r="48%">
            <Stop offset="0%" stopColor="#DFB76C" stopOpacity="0.34" />
            <Stop offset="55%" stopColor="#1A3A7A" stopOpacity="0.22" />
            <Stop offset="100%" stopColor="#050B1C" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="lanternGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FDE68A" stopOpacity="0.7" />
            <Stop offset="100%" stopColor="#DFB76C" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {/* Deep royal navy sky */}
        <Rect x="0" y="0" width="390" height="560" fill="#071230" />
        <Circle cx="195" cy="260" r="190" fill="url(#glow)" />

        {/* Subtle geometric stars */}
        <Circle cx="58" cy="112" r="1.6" fill="#FDE68A" opacity="0.65" />
        <Circle cx="332" cy="126" r="1.8" fill="#FDE68A" opacity="0.7" />
        <Circle cx="86" cy="186" r="1.2" fill="#FFFFFF" opacity="0.5" />
        <Circle cx="304" cy="198" r="1.4" fill="#FFFFFF" opacity="0.5" />
        <Circle cx="144" cy="118" r="1.2" fill="#DFB76C" opacity="0.6" />
        <Circle cx="256" cy="108" r="1.3" fill="#DFB76C" opacity="0.6" />

        {/* Ornate pointed Islamic arch */}
        <Path
          d="M 52 520 L 52 248 Q 52 136 195 88 Q 338 136 338 248 L 338 520"
          fill="none"
          stroke="#DFB76C"
          strokeOpacity="0.38"
          strokeWidth="1.8"
        />
        <Path
          d="M 66 520 L 66 254 Q 66 152 195 106 Q 324 152 324 254 L 324 520"
          fill="#0B1A45"
          fillOpacity="0.45"
          stroke="#DFB76C"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />

        {/* Crescent moon & star inside arch */}
        <G transform="translate(195, 162)">
          <Path
            d="M 10 -22 A 24 24 0 1 0 10 22 A 19 19 0 1 1 10 -22 Z"
            fill="#F3D38C"
          />
          <Path
            d="M 16 -6 L 18.5 -1 L 24 0 L 18.5 1.5 L 16 7 L 13.5 1.5 L 8 0 L 13.5 -1 Z"
            fill="#FDE68A"
          />
        </G>

        {/* Hanging fanoos lanterns */}
        <G>
          <Line x1="112" y1="92" x2="112" y2="210" stroke="#DFB76C" strokeWidth="1.2" strokeOpacity="0.65" />
          <Circle cx="112" cy="232" r="24" fill="url(#lanternGlow)" />
          <Path d="M 105 212 L 119 212 L 122 224 L 118 244 L 106 244 L 102 224 Z" fill="#13295E" stroke="#DFB76C" strokeWidth="1.4" />
          <Path d="M 108 222 L 116 222 L 115 238 L 109 238 Z" fill="#FDE68A" opacity="0.85" />
          <Path d="M 109 244 L 115 244 L 112 252 Z" fill="#DFB76C" />
        </G>
        <G>
          <Line x1="278" y1="92" x2="278" y2="210" stroke="#DFB76C" strokeWidth="1.2" strokeOpacity="0.65" />
          <Circle cx="278" cy="232" r="24" fill="url(#lanternGlow)" />
          <Path d="M 271 212 L 285 212 L 288 224 L 284 244 L 272 244 L 268 224 Z" fill="#13295E" stroke="#DFB76C" strokeWidth="1.4" />
          <Path d="M 274 222 L 282 222 L 281 238 L 275 238 Z" fill="#FDE68A" opacity="0.85" />
          <Path d="M 275 244 L 281 244 L 278 252 Z" fill="#DFB76C" />
        </G>

        {/* Open Qur'an on a Rehal (wooden stand) */}
        <G transform="translate(195, 318)">
          {/* Rehal base */}
          <Path d="M -52 54 L 0 18 L 52 54 L 40 54 L 0 28 L -40 54 Z" fill="#A67C37" stroke="#DFB76C" strokeWidth="1.2" />
          {/* Left & right open pages */}
          <Path d="M -76 -16 Q -38 -28 0 -6 L 0 24 Q -38 4 -72 16 Z" fill="#FFFDF7" stroke="#DFB76C" strokeWidth="1.6" />
          <Path d="M 76 -16 Q 38 -28 0 -6 L 0 24 Q 38 4 72 16 Z" fill="#F8F3E6" stroke="#DFB76C" strokeWidth="1.6" />
          {/* Decorative calligraphy lines on pages */}
          <Line x1="-60" y1="-6" x2="-14" y2="2" stroke="#C59B49" strokeWidth="1.4" strokeOpacity="0.65" />
          <Line x1="-58" y1="2" x2="-14" y2="9" stroke="#C59B49" strokeWidth="1.4" strokeOpacity="0.5" />
          <Line x1="14" y1="2" x2="60" y2="-6" stroke="#C59B49" strokeWidth="1.4" strokeOpacity="0.65" />
          <Line x1="14" y1="9" x2="58" y2="2" stroke="#C59B49" strokeWidth="1.4" strokeOpacity="0.5" />
        </G>
      </Svg>

      {/* Smooth fade to solid black at bottom */}
      <LinearGradient
        colors={["rgba(0,0,0,0.28)", "transparent", "rgba(0,0,0,0.88)", "#000000"]}
        locations={[0, 0.25, 0.76, 1]}
        style={{ position: "absolute", left: 0, right: 0, top: 0, height }}
      />
    </View>
  );
}

/**
 * First landing experience for signed-out visitors: full-bleed Fajr Academy showcase slider
 * with the official Fajr Academy logo, Bangla/English toggle, smooth indicators, and Sign In CTA.
 */
export default function WelcomeScreen({ onLogin }: { onLogin: () => void }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [lang, setLang] = useState<Lang>("bn");
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList<Slide>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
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

  const onEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    idle.current = Date.now();
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  const version = Constants.expoConfig?.version ?? "2.0.0";
  const t = COPY[lang];
  const imageHeight = height * 0.66;

  return (
    <View style={{ flex: 1, backgroundColor: "#000000" }}>
      <Animated.FlatList
        ref={listRef as never}
        data={SLIDES}
        keyExtractor={(_, i) => String(i)}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: false })}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => (idle.current = Date.now())}
        onMomentumScrollEnd={onEnd}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => {
          const [line1, line2] = item.title[lang];
          return (
            <View style={{ width, height, backgroundColor: "#000000" }}>
              <LinearGradient colors={[item.tint, "#050B1C", "#000000"]} locations={[0, 0.55, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: height * 0.72 }} />

              {item.kind === "photo" && item.image ? (
                <>
                  <Image source={item.image} resizeMode="cover" style={{ width, height: imageHeight }} />
                  <LinearGradient
                    colors={["rgba(0,0,0,0.45)", "transparent", "rgba(0,0,0,0.88)", "#000000"]}
                    locations={[0, 0.28, 0.78, 1]}
                    style={{ position: "absolute", left: 0, right: 0, top: 0, height: imageHeight + 12 }}
                  />
                </>
              ) : (
                <IslamicStudiesArtwork width={width} height={imageHeight + 12} />
              )}

              {/* Headline & subtitle */}
              <View style={{ position: "absolute", left: 24, right: 24, top: height * 0.54, alignItems: "center" }}>
                <View style={{ paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.16)", marginBottom: 12 }}>
                  <Text style={{ color: item.accent, fontSize: 12, fontWeight: "700", letterSpacing: 0.4 }}>{item.badge[lang]}</Text>
                </View>
                <Text style={{ color: "#FFFFFF", fontSize: 27, fontWeight: "800", textAlign: "center", lineHeight: 36 }}>{line1}</Text>
                <Text style={{ color: item.accent, fontSize: 27, fontWeight: "800", textAlign: "center", lineHeight: 36 }}>{line2}</Text>
                <Text style={{ color: "rgba(255,255,255,0.82)", fontSize: 14.5, textAlign: "center", lineHeight: 22, marginTop: 10 }}>{item.body[lang]}</Text>
              </View>
            </View>
          );
        }}
      />

      {/* Official Fajr Academy logo & language switch */}
      <Animated.View style={{ position: "absolute", top: insets.top + 12, left: 20, right: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between", opacity: fade }}>
        <View
          style={{
            width: 54,
            height: 54,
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
          <Image source={require("../../../assets/logo.png")} resizeMode="cover" style={{ width: 54, height: 54 }} />
        </View>

        <View style={{ flexDirection: "row", backgroundColor: "rgba(255,255,255,0.16)", borderRadius: 22, padding: 3 }}>
          {(["bn", "en"] as Lang[]).map((l) => (
            <Pressable
              key={l}
              onPress={() => setLang(l)}
              accessibilityRole="button"
              style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 18, backgroundColor: lang === l ? "#FFFFFF" : "transparent" }}
            >
              <Text style={{ color: lang === l ? NAVY : "#FFFFFF", fontWeight: "700", fontSize: 13 }}>{l === "bn" ? "বাংলা" : "English"}</Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>

      {/* Dots, Sign In button & version */}
      <Animated.View style={{ position: "absolute", left: 0, right: 0, bottom: Math.max(insets.bottom, 16), alignItems: "center", opacity: fade }}>
        <View style={{ flexDirection: "row", gap: 6, marginBottom: 22 }}>
          {SLIDES.map((_, i) => {
            const input = [(i - 1) * width, i * width, (i + 1) * width];
            return (
              <Animated.View
                key={i}
                style={{
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: "#FFFFFF",
                  width: scrollX.interpolate({ inputRange: input, outputRange: [8, 28, 8], extrapolate: "clamp" }),
                  opacity: scrollX.interpolate({ inputRange: input, outputRange: [0.35, 1, 0.35], extrapolate: "clamp" }),
                }}
              />
            );
          })}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onLogin}
          style={({ pressed }) => ({
            width: width - 40,
            height: 56,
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
        <Text style={{ color: "rgba(255,255,255,0.78)", fontSize: 13.5, marginTop: 14 }}>
          {t.version}: <Text style={{ fontWeight: "700", color: "#FFFFFF" }}>{version}</Text>
        </Text>
      </Animated.View>
    </View>
  );
}
