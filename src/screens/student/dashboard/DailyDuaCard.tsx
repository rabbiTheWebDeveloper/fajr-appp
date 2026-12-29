import React, { useState } from "react";
import { View } from "react-native";

import { useArabicSpeech } from "@/lib/speech";
import { useNav } from "@/navigation/nav";
import { duaOfDay } from "@/screens/student/tools/DuaList";
import { useTheme } from "@/theme/ThemeContext";
import { Card, IconButton, PressScale, Row, Section, T } from "@/ui";

/** `dayIndex` changes every day, so the du'a shown is the du'a of the day. The Ibadah page has all of them. */
export default function DailyDuaCard({ dayIndex = 0 }: { dayIndex?: number }) {
  const { c } = useTheme();
  const nav = useNav();
  const dua = duaOfDay(dayIndex);
  const [open, setOpen] = useState(false);
  const { speaking, toggle } = useArabicSpeech();

  return (
    <Section title="Du'a for today" link="More" onLink={() => nav.go("StudentDuas")}>
      <Card style={{ gap: 8 }}>
        <Row gap={10} justify="space-between">
          <View style={{ flex: 1 }}>
            <T variant="bodyStrong">{dua.title}</T>
            <T variant="small" color="faint">
              {dua.source}
            </T>
          </View>
          <IconButton icon={speaking ? "pause" : "play"} weight="fill" accessibilityLabel={speaking ? "Stop reading the du'a" : "Listen to the du'a"} background={speaking ? c.primary : c.primarySoft} color={speaking ? c.onPrimary : c.primary} size={40} onPress={() => toggle(dua.arabic)} />
        </Row>
        <T center style={{ fontSize: 25, lineHeight: 48, writingDirection: "rtl" }}>
          {dua.arabic}
        </T>
        <T center>{dua.english}</T>
        {open ? (
          <View style={{ gap: 6, marginTop: 4 }}>
            <T variant="small" color="muted" center>
              {dua.transliteration}
            </T>
            <T variant="small" color="muted" center>
              {dua.benefit}
            </T>
          </View>
        ) : null}
        <PressScale onPress={() => setOpen((value) => !value)} hitSlop={6} accessibilityRole="button" style={{ alignSelf: "center", paddingVertical: 8, paddingHorizontal: 12 }}>
          <T variant="smallStrong" color="primary">
            {open ? "Show less" : "How to say it, and its virtue"}
          </T>
        </PressScale>
      </Card>
    </Section>
  );
}
