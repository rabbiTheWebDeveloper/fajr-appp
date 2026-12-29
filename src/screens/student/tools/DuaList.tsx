import React, { useMemo, useState } from "react";
import { Share, View } from "react-native";

import { copyText, tapFeedback } from "@/lib/device";
import { DAILY_DUAS, type DuaItem } from "@/lib/islamic-data";
import { useArabicSpeech } from "@/lib/speech";
import { arabicText } from "@/screens/student/tools/arabic";
import { DUA_BANGLA } from "@/screens/student/tools/dua-bangla";
import { useTheme } from "@/theme/ThemeContext";
import { Card, Icon, IconButton, PressScale, Row, T, Text, toast } from "@/ui";

/** The words of a du'a in the reader's language */
function wordsOf(dua: DuaItem, bangla: boolean) {
  const bn = bangla ? DUA_BANGLA[dua.id] : undefined;
  return { title: bn?.title ?? dua.title, meaning: bn?.meaning ?? dua.english, source: bn?.source ?? dua.source, note: bn ? null : dua.benefit };
}

/** What Copy and Share pass on */
function duaAsText(dua: DuaItem, bangla: boolean): string {
  const words = wordsOf(dua, bangla);
  return bangla ? `${words.title}\n\n${dua.arabic}\n\nউচ্চারণ: ${dua.transliteration}\n\nঅর্থ: ${words.meaning}\n\nসূত্র: ${words.source}` : `${dua.title}\n\n${dua.arabic}\n\nTransliteration: ${dua.transliteration}\n\nTranslation: ${dua.english}\n\nReference: ${dua.source}`;
}

interface DuaCardProps {
  dua: DuaItem;
  bangla: boolean;
  today: boolean;
  playing: boolean;
  onPlay: () => void;
}

function DuaCard({ dua, bangla, today, playing, onPlay }: DuaCardProps) {
  const { c } = useTheme();
  const words = wordsOf(dua, bangla);

  const share = async () => {
    try {
      await Share.share({ message: duaAsText(dua, bangla) });
    } catch {
      toast.error(bangla ? "এই ফোনে শেয়ার করা গেল না।" : "Could not open sharing on this phone.");
    }
  };

  return (
    <Card style={{ gap: 8 }}>
      <Row gap={12}>
        <View style={{ flex: 1 }}>
          {today ? (
            <T variant="smallStrong" color="primary">
              {bangla ? "আজকের দোয়া" : "Du'a for today"}
            </T>
          ) : null}
          <T variant="title">{words.title}</T>
        </View>
        <PressScale
          onPress={onPlay}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={bangla ? `${words.title}, ${playing ? "থামান" : "শুনুন"}` : `${playing ? "Stop" : "Listen to"} ${words.title}`}
          style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: playing ? c.primary : c.primarySoft }}
        >
          <Icon name={playing ? "pause" : "play"} size={19} weight="fill" color={playing ? c.onPrimary : c.primary} />
        </PressScale>
      </Row>
      <Text selectable style={[arabicText, { color: c.text, textAlign: "center", paddingVertical: 4 }]}>
        {dua.arabic}
      </Text>
      <T selectable>{words.meaning}</T>
      <T variant="small" color="muted" selectable>
        {dua.transliteration}
      </T>
      {words.note ? (
        <T variant="small" color="muted">
          {words.note}
        </T>
      ) : null}
      <Row gap={4} style={{ marginRight: -8, marginBottom: -6 }}>
        <T variant="small" color="faint" style={{ flex: 1 }}>
          {words.source}
        </T>
        <IconButton icon="copy" size={40} background="transparent" color={c.textMuted} accessibilityLabel={bangla ? "দোয়াটি কপি করুন" : "Copy du'a"} onPress={() => void copyText(duaAsText(dua, bangla), bangla ? "কপি হয়েছে" : "Du'a copied")} />
        <IconButton icon="share-2" size={40} background="transparent" color={c.textMuted} accessibilityLabel={bangla ? "দোয়াটি শেয়ার করুন" : "Share du'a"} onPress={() => void share()} />
      </Row>
    </Card>
  );
}

/** The daily du'as as cards: the du'a of the day first, or the one that was asked for. One is read aloud at a time. */
export function DuaList({ dayIndex, openId, bangla = false }: { dayIndex: number; openId?: string; bangla?: boolean }) {
  const { speaking, speak, stop } = useArabicSpeech();
  const [playingId, setPlayingId] = useState<string | null>(null);
  const todayId = duaOfDay(dayIndex).id;

  const duas = useMemo(() => {
    const first = Math.max(0, DAILY_DUAS.findIndex((dua) => dua.id === (openId ?? todayId)));
    return [...DAILY_DUAS.slice(first), ...DAILY_DUAS.slice(0, first)];
  }, [openId, todayId]);

  const play = (dua: DuaItem) => {
    tapFeedback();
    if (speaking && playingId === dua.id) {
      stop();
      return;
    }
    setPlayingId(dua.id);
    speak(dua.arabic);
  };

  return (
    <View style={{ gap: 12 }}>
      {duas.map((dua) => (
        <DuaCard key={dua.id} dua={dua} bangla={bangla} today={dua.id === todayId} playing={speaking && playingId === dua.id} onPlay={() => play(dua)} />
      ))}
    </View>
  );
}

/** Another du'a each day, in turn */
export function duaOfDay(dayIndex: number): DuaItem {
  return DAILY_DUAS[((Math.floor(dayIndex) % DAILY_DUAS.length) + DAILY_DUAS.length) % DAILY_DUAS.length];
}
