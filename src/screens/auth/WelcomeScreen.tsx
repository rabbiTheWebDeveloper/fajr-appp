import React, { useEffect, useRef, useState } from "react";
import { Animated, FlatList, Image, View, useWindowDimensions, type ImageSourcePropType, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import { LangSwitch } from "@/navigation/GuestHeader";
import type { GuestLang as Lang } from "@/screens/guest/GuestLang";
import { LightStatusBar } from "@/sky/PageStatusBar";
import { SKIES } from "@/theme/sky";
import { Button, isReduceMotion, PAGE, Row, T } from "@/ui";

const NIGHT = "#0B1A45";
const GOLD = "#DFB76C";
const AUTO_MS = 5000;
/** The photos are 768 x 1376 */
const PHOTO_RATIO = 1376 / 768;

interface Slide {
  photo?: ImageSourcePropType;
  /** The colour of the photo's own top edge, behind the clock */
  top: string;
  title: Record<Lang, string>;
  body: Record<Lang, string>;
}

const SLIDES: Slide[] = [
  {
    photo: require("../../../assets/welcome/slide1.jpg"),
    top: "#040B0D",
    title: { bn: "ঘরে বসে ওয়ান-টু-ওয়ান\nকুরআন শিক্ষা", en: "One-to-one Qur'an\nclasses at home" },
    body: { bn: "নাজেরা, হিফজুল কুরআন এবং ইংলিশ-মিডিয়াম শিক্ষার্থীদের জন্য আলাদা ক্লাস।", en: "Nazira, Hifzul Qur'an, and separate classes for English-medium students." },
  },
  {
    photo: require("../../../assets/welcome/slide2.jpg"),
    top: "#040B14",
    title: { bn: "সহীহ তাজবিদ ও\nপ্র্যাকটিক্যাল আরবি", en: "Correct Tajweed and\nArabic you can use" },
    body: { bn: "পুরুষ ও মহিলা অভিজ্ঞ উস্তাদদের কাছে, আপনার সুবিধামতো সময়ে।", en: "With experienced male and female teachers, at a time that suits you." },
  },
  {
    top: SKIES.fajr.colors[0],
    title: { bn: "সঠিক জ্ঞানে\nসুন্দর জীবনের প্রস্তুতি", en: "Sound knowledge\nfor a good life" },
    body: { bn: "বয়স অনুযায়ী গোছানো কারিকুলামে প্রয়োজনীয় দ্বীনি শিক্ষা। লাইফস্প্রিং কনসালটেন্সি লিমিটেডের সিস্টার কনসার্ন।", en: "Essential Islamic learning, arranged by age. A sister concern of LifeSpring Consultancy Limited." },
  },
];

const COPY: Record<Lang, { trial: string; login: string; explore: string }> = {
  bn: { trial: "ফ্রি ট্রায়াল বুক করুন", login: "লগইন করুন", explore: "ঘুরে দেখুন" },
  en: { trial: "Book a free trial", login: "Log in", explore: "Look around" },
};

/** Dawn behind a masjid: the last slide, which has no photo */
function Dawn({ width }: { width: number }) {
  return (
    <LinearGradient colors={SKIES.fajr.colors} locations={SKIES.fajr.stops} style={{ flex: 1, justifyContent: "flex-end", overflow: "hidden" }}>
      <Svg width={width} height={(width * 320) / 412} viewBox="0 150 412 320">
        <Circle cx="118" cy="388" r="104" fill="#FFD48A" fillOpacity="0.16" />
        <Circle cx="118" cy="388" r="70" fill="#FFD48A" fillOpacity="0.28" />
        <Circle cx="118" cy="388" r="40" fill="#FFE1A8" />
        <Circle cx="70" cy="190" r="1.8" fill="#FFFFFF" fillOpacity="0.8" />
        <Circle cx="150" cy="232" r="1.4" fill="#FFFFFF" fillOpacity="0.6" />
        <Circle cx="290" cy="160" r="1.8" fill="#FFFFFF" fillOpacity="0.8" />
        <Circle cx="210" cy="186" r="1.3" fill="#FFFFFF" fillOpacity="0.6" />
        <Circle cx="36" cy="262" r="1.3" fill="#FFFFFF" fillOpacity="0.5" />
        <Path d="M0 470V432H196V380C196 380 204 338 250 312C260 306 265 296 267 284C269 296 274 306 284 312C330 338 338 380 338 380V432H352V318L361 288L370 318V432H412V470H0Z" fill={NIGHT} />
        <Path
          d="M250 432V398C250 385 267 374 267 374C267 374 284 385 284 398V432H250ZM214 432V404C214 395 224 388 224 388C224 388 234 395 234 404V432H214ZM300 432V404C300 395 310 388 310 388C310 388 320 395 320 404V432H300Z"
          fill="#F3BE93"
          fillOpacity="0.8"
        />
      </Svg>
    </LinearGradient>
  );
}

interface WelcomeProps {
  lang: Lang;
  onLogin: () => void;
  onTrial: () => void;
  onExplore: () => void;
}

/** The first page for people who are not signed in: three slides, and the three ways on (free trial, log in, look around) */
export default function WelcomeScreen({ lang, onLogin, onTrial, onExplore }: WelcomeProps) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [footerHeight, setFooterHeight] = useState(196);
  const listRef = useRef<FlatList<Slide>>(null);
  const [fade] = useState(() => new Animated.Value(0));
  const touched = useRef(Date.now());
  const t = COPY[lang];

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, [fade]);

  // The slides go on by themselves, unless someone just swiped or the phone is set to less motion
  useEffect(() => {
    const timer = setInterval(() => {
      if (isReduceMotion() || Date.now() - touched.current < AUTO_MS) return;
      const next = (index + 1) % SLIDES.length;
      listRef.current?.scrollToOffset({ offset: next * width, animated: true });
      setIndex(next);
    }, AUTO_MS);
    return () => clearInterval(timer);
  }, [index, width]);

  const pageOf = (event: NativeSyntheticEvent<NativeScrollEvent>) => Math.min(SLIDES.length - 1, Math.max(0, Math.round(event.nativeEvent.contentOffset.x / width)));

  return (
    <View style={{ flex: 1, backgroundColor: NIGHT }}>
      <LightStatusBar />
      <FlatList
        ref={listRef}
        data={SLIDES}
        extraData={[lang, footerHeight]}
        keyExtractor={(_, i) => String(i)}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => (touched.current = Date.now())}
        onMomentumScrollEnd={(event) => {
          touched.current = Date.now();
          setIndex(pageOf(event));
        }}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <View style={{ width, height, backgroundColor: item.photo ? item.top : NIGHT }}>
            {item.photo ? (
              <>
                <Image source={item.photo} resizeMode="cover" accessibilityIgnoresInvertColors style={{ position: "absolute", top: Math.max(0, insets.top - 12), left: 0, width, height: width * PHOTO_RATIO }} />
                <LinearGradient colors={[item.top, item.top, "rgba(4,11,13,0)"]} locations={[0, 0.3, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top + 84 }} />
              </>
            ) : null}
            <View style={{ flex: 1 }}>
              {item.photo ? <LinearGradient colors={["rgba(11,26,69,0)", "rgba(11,26,69,0.9)", NIGHT]} locations={[0, 0.72, 1]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: Math.min(240, height * 0.28) }} /> : <Dawn width={width} />}
            </View>
            <View style={{ backgroundColor: NIGHT, paddingHorizontal: PAGE, paddingBottom: footerHeight, gap: 12 }}>
              <T variant="display" color="onDark" accessibilityRole="header" adjustsFontSizeToFit numberOfLines={3}>
                {item.title[lang]}
              </T>
              <T color="onDarkMuted">{item.body[lang]}</T>
            </View>
          </View>
        )}
      />

      <Animated.View style={{ position: "absolute", top: insets.top + 8, left: PAGE, right: PAGE, flexDirection: "row", alignItems: "center", justifyContent: "space-between", opacity: fade }}>
        <Image source={require("../../../assets/logo-white.png")} resizeMode="contain" accessibilityLabel="Fajr Academy" style={{ width: 96, height: 44 }} />
        <LangSwitch onSky />
      </Animated.View>

      <Animated.View onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)} style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: PAGE, paddingTop: 18, paddingBottom: Math.max(insets.bottom, 12) + 12, gap: 12, opacity: fade }}>
        <Row gap={6} accessibilityLabel={`${index + 1} / ${SLIDES.length}`} style={{ paddingBottom: 8 }}>
          {SLIDES.map((_, i) => (
            <View key={i} style={{ width: i === index ? 26 : 8, height: 8, borderRadius: 4, backgroundColor: i === index ? GOLD : "rgba(255,255,255,0.34)" }} />
          ))}
        </Row>
        <Button title={t.trial} variant="gold" size="lg" block onPress={onTrial} />
        <Row gap={10}>
          <Button title={t.login} variant="glass" size="lg" block style={{ flex: 1 }} onPress={onLogin} />
          <Button title={t.explore} variant="glass" size="lg" block style={{ flex: 1 }} onPress={onExplore} />
        </Row>
      </Animated.View>
    </View>
  );
}
