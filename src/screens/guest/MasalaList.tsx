import React, { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { tapFeedback } from "@/lib/device";
import { MASALA, MASALA_CATEGORIES, type MasalaCategory } from "@/lib/masala-data";
import { useGuestLang } from "@/screens/guest/GuestLang";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, Card, Chip, Icon, Row, SwitchView, T } from "@/ui";

/** Everyday questions and rulings by topic; tap a question to read its answer */
export default function MasalaList() {
  const { c } = useTheme();
  const { lang, tr } = useGuestLang();
  const [category, setCategory] = useState<MasalaCategory | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const items = category === "all" ? MASALA : MASALA.filter((m) => m.category === category);

  return (
    <View style={{ gap: 14 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        <Chip label={tr("সব", "All")} selected={category === "all"} onPress={() => setCategory("all")} style={{ height: 40 }} />
        {MASALA_CATEGORIES.map((item) => (
          <Chip key={item.key} label={item[lang]} selected={category === item.key} onPress={() => setCategory(item.key)} style={{ height: 40 }} />
        ))}
      </ScrollView>

      {/* "All" comes first, then the topics in the order of the chips (-1 + 1) */}
      <SwitchView index={MASALA_CATEGORIES.findIndex((item) => item.key === category) + 1}>
        <Card padding={0}>
          {items.map((item, i) => {
            const open = item.id === openId;
            return (
              <View key={item.id} style={i ? { borderTopWidth: 1, borderTopColor: c.border } : undefined}>
                <Pressable
                  onPress={() => {
                    tapFeedback();
                    setOpenId(open ? null : item.id);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open }}
                  android_ripple={{ color: c.border }}
                  style={{ padding: 16 }}
                >
                  <Row gap={12}>
                    <T variant="bodyStrong" style={{ flex: 1, lineHeight: 23 }}>
                      {item.question[lang]}
                    </T>
                    <Icon name={open ? "chevron-up" : "chevron-down"} size={18} color={c.textFaint} />
                  </Row>
                </Pressable>
                {open ? (
                  <View style={{ gap: 8, paddingHorizontal: 16, paddingBottom: 16 }}>
                    <T selectable style={{ lineHeight: 24 }}>
                      {item.answer[lang]}
                    </T>
                    <T variant="smallStrong" color="success" style={{ lineHeight: 20 }}>
                      {tr("সূত্র", "Source")}: {item.source[lang]}
                    </T>
                  </View>
                ) : null}
              </View>
            );
          })}
        </Card>
      </SwitchView>

      <Banner
        tone="info"
        message={tr(
          "এখানে সাধারণ মাসলাগুলো সংক্ষেপে দেওয়া হয়েছে; মতভেদ থাকলে হানাফি মাযহাব অনুযায়ী। নিজের বিশেষ পরিস্থিতির জন্য একজন আলেমের কাছে জেনে নিন।",
          "These are short answers to common questions, following the Hanafi school where scholars differ. For your own situation, please ask a scholar."
        )}
      />
    </View>
  );
}
