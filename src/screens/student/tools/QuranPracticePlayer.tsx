import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";

import { tapFeedback } from "@/lib/device";
import { PRACTICE_SURAHS, type QuranSurah, type QuranVerse } from "@/lib/islamic-data";
import { arabicText } from "@/screens/student/tools/arabic";
import { useTheme } from "@/theme/ThemeContext";
import { Icon, type IconName, ListGroup, ListItem, PAGE, PressScale, Sheet, T, Text, toast, useInTabs } from "@/ui";

type RepeatMode = "none" | "verse" | "surah";

const SPEEDS = [0.75, 1.0, 1.25];
/** The player bar floats over the page; the last ayah must be able to scroll clear of it */
const PLAYER_ROOM = 120;

/** Ayah numbers as a mushaf writes them: ﴿٢﴾ */
const ayahMark = (n: number) => `﴿${String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)])}﴾`;

const WORDS = {
  en: { ayah: (i: number, n: number) => `Ayah ${i} of ${n}`, choose: "Choose a surah", ayahs: (n: number) => `${n} ayahs`, hide: "Hide the meaning", show: "Show the meaning", loading: "Loading…" },
  bn: { ayah: (i: number, n: number) => `আয়াত ${i} / ${n}`, choose: "সূরা বেছে নিন", ayahs: (n: number) => `${n} আয়াত`, hide: "অর্থ লুকান", show: "অর্থ দেখান", loading: "লোড হচ্ছে…" },
};

const REPEAT: Record<RepeatMode, { icon: IconName; en: string; bn: string }> = {
  none: { icon: "repeat", en: "Repeat is off", bn: "রিপিট বন্ধ" },
  verse: { icon: "repeat-once", en: "Repeating this ayah", bn: "এই আয়াত বারবার" },
  surah: { icon: "repeat", en: "Repeating the surah", bn: "পুরো সূরা বারবার" },
};

/** A small control on the night-blue player bar */
function BarButton({ icon, text, onPress, disabled, on, label }: { icon?: IconName; text?: string; onPress: () => void; disabled?: boolean; on?: boolean; label: string }) {
  const { c } = useTheme();
  const color = on ? c.gold : c.onDark;
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={{ top: 8, bottom: 8 }} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} style={({ pressed }) => ({ minWidth: 36, height: 44, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.35 : pressed ? 0.6 : 1 })}>
      {icon ? <Icon name={icon} size={22} color={color} weight={icon.startsWith("skip") ? "fill" : "regular"} /> : null}
      {text ? (
        <T variant="smallStrong" color={color}>
          {text}
        </T>
      ) : null}
    </Pressable>
  );
}

/**
 * Qur'an practice, a whole page: pick a surah, tap an ayah to hear it, and let it run on ayah by ayah.
 * One native player is kept for the whole station and each ayah is loaded into it, like the website's single <audio> element.
 */
export default function QuranPracticePlayer({ lang = "en", surahNumber }: { lang?: "en" | "bn"; surahNumber?: number }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const inTabs = useInTabs();
  const words = WORDS[lang];
  const [choosing, setChoosing] = useState(false);
  const [selectedSurahIndex, setSelectedSurahIndex] = useState(() => Math.max(0, PRACTICE_SURAHS.findIndex((s) => s.number === surahNumber)));
  const [activeAyahIndex, setActiveAyahIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("none");
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [showTranslation, setShowTranslation] = useState(true);

  const surah: QuranSurah = PRACTICE_SURAHS[selectedSurahIndex];
  const activeVerse: QuranVerse = surah.verses[activeAyahIndex] || surah.verses[0];

  const player = useAudioPlayer(null, { updateInterval: 500 });
  /** The ayah the native player holds right now (null after a failed load, so the next try loads it again) */
  const loadedUrl = useRef<string | null>(null);
  /** The loaded ayah played to its end: it has to be rewound before it can play again */
  const finished = useRef(false);
  /** What the "ayah ended" handler needs, without re-subscribing to the player on every change */
  const latest = useRef({ verses: surah.verses, index: activeAyahIndex, repeatMode, playbackSpeed });
  latest.current = { verses: surah.verses, index: activeAyahIndex, repeatMode, playbackSpeed };

  // Recitation must be heard with the phone on silent, takes over from other apps' audio, and never plays on in the background
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: "doNotMix" }).catch(() => {});
  }, []);

  const stop = useCallback(() => {
    try {
      player.pause();
    } catch {
      // The player was already released (the screen is closing)
    }
    setIsPlaying(false);
    setIsBuffering(false);
  }, [player]);

  /** Plays the given ayah audio. `restart` starts it from the beginning even when it is the one already loaded. */
  const startAudio = useCallback(
    (url: string, restart: boolean) => {
      try {
        if (loadedUrl.current !== url) {
          player.replace(url);
          loadedUrl.current = url;
          setIsBuffering(true);
        } else if (restart || finished.current) {
          player.seekTo(0).catch(() => {});
        }
        finished.current = false;
        player.setPlaybackRate(latest.current.playbackSpeed);
        player.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
        setIsBuffering(false);
      }
    },
    [player]
  );

  const playAyah = useCallback(
    (index: number) => {
      const verse = latest.current.verses[index];
      if (!verse) return;
      latest.current.index = index;
      setActiveAyahIndex(index);
      startAudio(verse.audioUrl, true);
    },
    [startAudio]
  );

  /** What happens when an ayah finishes: repeat it, move to the next one, start the surah again, or stop */
  const handleAudioEnded = useCallback(() => {
    const { verses, index, repeatMode: repeat } = latest.current;
    finished.current = true;
    if (repeat === "verse" && verses[index]) {
      startAudio(verses[index].audioUrl, true);
    } else if (index < verses.length - 1) {
      playAyah(index + 1);
    } else if (repeat === "surah") {
      playAyah(0);
    } else {
      stop();
    }
  }, [playAyah, startAudio, stop]);

  useEffect(() => {
    const subscription = player.addListener("playbackStatusUpdate", (status) => {
      if (status.error) {
        loadedUrl.current = null;
        setIsPlaying(false);
        setIsBuffering(false);
        toast.error(lang === "bn" ? "আয়াতটি চালানো গেল না। ইন্টারনেট দেখে আবার চেষ্টা করুন।" : "Could not play this ayah. Check your internet connection and try again.");
        return;
      }
      if (status.didJustFinish) {
        handleAudioEnded();
        return;
      }
      setIsBuffering(status.isBuffering);
      // Follows pauses the app did not ask for (a phone call, another app taking the sound).
      // Only a settled player is trusted: while an ayah is still loading "playing" says little.
      if (status.playbackState === "ready") setIsPlaying(status.playing);
    });
    return () => {
      try {
        subscription.remove();
      } catch {
        // The player went away first
      }
    };
  }, [player, handleAudioEnded, lang]);

  // Leaving the screen (another tab, a pushed page) stops the recitation
  useFocusEffect(
    useCallback(() => {
      return () => stop();
    }, [stop])
  );

  const togglePlayPause = () => {
    tapFeedback();
    if (isPlaying) stop();
    else startAudio(activeVerse.audioUrl, false);
  };

  const handleSurahChange = (index: number) => {
    tapFeedback();
    stop();
    setSelectedSurahIndex(index);
    setActiveAyahIndex(0);
  };

  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(playbackSpeed) + 1) % SPEEDS.length];
    tapFeedback();
    setPlaybackSpeed(next);
    latest.current.playbackSpeed = next;
    try {
      player.setPlaybackRate(next);
    } catch {
      // Applied again when the next ayah starts
    }
  };

  const cycleRepeat = () => {
    tapFeedback();
    setRepeatMode((mode) => (mode === "none" ? "verse" : mode === "verse" ? "surah" : "none"));
  };

  const repeat = REPEAT[repeatMode];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: PAGE, paddingTop: 6, paddingBottom: PLAYER_ROOM + (inTabs ? 0 : insets.bottom), gap: 10 }}>
        {/* The surah: a tap opens the list */}
        <PressScale
          onPress={() => setChoosing(true)}
          scaleTo={0.985}
          accessibilityRole="button"
          accessibilityLabel={`${surah.nameEnglish}, ${words.ayahs(surah.versesCount)}. ${words.choose}`}
          style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 18, backgroundColor: c.surface }}
        >
          <View style={{ flex: 1 }}>
            <T variant="h2">{surah.nameEnglish}</T>
            <T variant="small" color="muted">
              {surah.meaning}, {words.ayahs(surah.versesCount)}
            </T>
          </View>
          <Text style={{ fontSize: 28, lineHeight: 50, color: c.text }}>{surah.nameArabic}</Text>
          <Icon name="chevron-down" size={18} color={c.textFaint} />
        </PressScale>

        <PressScale onPress={() => setShowTranslation((show) => !show)} hitSlop={8} accessibilityRole="button" style={{ alignSelf: "flex-end", paddingVertical: 6, paddingHorizontal: 2 }}>
          <T variant="smallStrong" color="primary">
            {showTranslation ? words.hide : words.show}
          </T>
        </PressScale>

        {surah.verses.map((verse, idx) => {
          const isActive = idx === activeAyahIndex;
          return (
            <PressScale
              key={verse.ayahNumber}
              onPress={() => playAyah(idx)}
              scaleTo={0.985}
              accessibilityRole="button"
              accessibilityLabel={`${words.ayah(verse.ayahNumber, surah.versesCount)}. ${verse.english}`}
              accessibilityState={{ selected: isActive }}
              style={{ gap: 4, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1.5, borderColor: isActive ? c.primary : c.surface, backgroundColor: isActive ? c.primarySoft : c.surface }}
            >
              <Text style={[arabicText, { color: c.text }]}>
                {verse.arabic} {ayahMark(verse.ayahNumber)}
              </Text>
              {showTranslation ? (
                <>
                  <T variant="small" color={isActive ? "text" : "muted"}>
                    {verse.transliteration}
                  </T>
                  <T variant="small" color="muted">
                    {verse.english}
                  </T>
                </>
              ) : null}
            </PressScale>
          );
        })}
      </ScrollView>

      {/* The player */}
      <View style={{ position: "absolute", left: 12, right: 12, bottom: 12 + (inTabs ? 0 : insets.bottom), flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 12, paddingLeft: 16, paddingRight: 12, borderRadius: 22, backgroundColor: c.navy, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="bodyStrong" color="onDark" numberOfLines={1}>
            {words.ayah(activeVerse.ayahNumber, surah.versesCount)}
          </T>
          <T variant="small" color="onDarkMuted" numberOfLines={1}>
            {isPlaying && isBuffering ? words.loading : repeatMode === "none" ? surah.reciter : repeat[lang]}
          </T>
        </View>
        <BarButton icon={repeat.icon} on={repeatMode !== "none"} onPress={cycleRepeat} label={repeat[lang]} />
        <BarButton text={`${playbackSpeed}x`} on={playbackSpeed !== 1} onPress={cycleSpeed} label={lang === "bn" ? `গতি ${playbackSpeed}` : `Speed ${playbackSpeed}`} />
        <BarButton icon="skip-back" disabled={activeAyahIndex === 0} onPress={() => playAyah(activeAyahIndex - 1)} label={lang === "bn" ? "আগের আয়াত" : "Previous ayah"} />
        <PressScale onPress={togglePlayPause} accessibilityRole="button" accessibilityLabel={isPlaying ? (lang === "bn" ? "থামান" : "Pause") : lang === "bn" ? "শুনুন" : "Play"} style={{ width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", backgroundColor: c.gold }}>
          {isPlaying && isBuffering ? <ActivityIndicator color={c.navy} /> : <Icon name={isPlaying ? "pause" : "play"} size={22} weight="fill" color={c.navy} />}
        </PressScale>
        <BarButton icon="skip-forward" disabled={activeAyahIndex >= surah.verses.length - 1} onPress={() => playAyah(activeAyahIndex + 1)} label={lang === "bn" ? "পরের আয়াত" : "Next ayah"} />
      </View>

      <Sheet visible={choosing} onClose={() => setChoosing(false)} title={words.choose}>
        <ListGroup inset={16}>
          {PRACTICE_SURAHS.map((s, idx) => (
            <ListItem
              key={s.number}
              title={s.nameEnglish}
              subtitle={`${s.meaning}, ${words.ayahs(s.versesCount)}`}
              onPress={() => {
                setChoosing(false);
                if (idx !== selectedSurahIndex) handleSurahChange(idx);
              }}
              right={
                <>
                  <Text style={{ fontSize: 22, lineHeight: 40, color: c.text }}>{s.nameArabic}</Text>
                  {idx === selectedSurahIndex ? <Icon name="check" size={20} color={c.primary} /> : <View style={{ width: 20 }} />}
                </>
              }
            />
          ))}
        </ListGroup>
      </Sheet>
    </View>
  );
}
