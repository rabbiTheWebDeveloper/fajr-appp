import React, { useState } from "react";
import { FlatList, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { absoluteUrl } from "@/api/client";
import { useDebounced, useFetch } from "@/lib/hooks";
import type { TrialTeacherProfile } from "@/lib/trial-config";
import { useNav } from "@/navigation/nav";
import { useGuestLang } from "@/screens/guest/GuestLang";
import { TeacherPortfolio } from "@/screens/trial/parts";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Avatar, Button, Choices, Divider, EmptyState, ErrorState, ListItem, PAGE, SearchBar, Sheet, SkeletonList, useSheetPresence } from "@/ui";

/** GET /api/public/teachers → teachers (a woman's photo is never in the reply) */
interface PublicTeacher extends Omit<TrialTeacherProfile, "category" | "headline" | "totalRatings"> {
  designation: string;
  category: { _id: string; name: string } | null;
  version: string[];
  portfolioHeadline: string;
}

type Who = "" | "female" | "male";

/** The academy's teachers, for visitors: who they are, what they teach and their background */
export default function TeachersScreen() {
  const { c } = useTheme();
  const nav = useNav();
  const { tr, lang } = useGuestLang();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [who, setWho] = useState<Who>("");
  const [open, setOpen] = useState<PublicTeacher | null>(null);
  const present = useSheetPresence(open !== null);
  const [shown, setShown] = useState<PublicTeacher | null>(null);
  if (open && open !== shown) setShown(open);
  const search = useDebounced(query.trim());
  const { data, loading, refreshing, error, refresh, retry } = useFetch<{ teachers?: PublicTeacher[] }>("/api/public/teachers", { limit: 100, gender: who || undefined, search: search || undefined }, { refetchOnFocus: false });
  const teachers = data?.teachers ?? [];

  const lineOf = (teacher: PublicTeacher) => [teacher.designation || teacher.category?.name, teacher.version.length ? teacher.version.join(", ") : ""].filter(Boolean).join(", ");

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <FlatList
        data={teachers}
        keyExtractor={(teacher) => teacher._id}
        keyboardShouldPersistTaps="handled"
        refreshing={refreshing}
        onRefresh={() => void refresh()}
        contentContainerStyle={{ paddingHorizontal: PAGE, paddingTop: 6, paddingBottom: insets.bottom + 24 }}
        ListHeaderComponent={
          <View style={{ gap: 12, paddingBottom: 16 }}>
            <SearchBar value={query} onChangeText={setQuery} placeholder={tr("নাম বা বিষয় দিয়ে খুঁজুন", "Search by name or subject")} />
            <Choices<Who>
              value={who}
              onChange={setWho}
              options={[
                { value: "", label: tr("সবাই", "All") },
                { value: "female", label: tr("মহিলা শিক্ষক", "Female") },
                { value: "male", label: tr("পুরুষ শিক্ষক", "Male") },
              ]}
            />
          </View>
        }
        renderItem={({ item, index }) => {
          const top = index === 0 ? radius.lg : 0;
          const bottom = index === teachers.length - 1 ? radius.lg : 0;
          return (
            <View style={{ backgroundColor: c.surface, borderTopLeftRadius: top, borderTopRightRadius: top, borderBottomLeftRadius: bottom, borderBottomRightRadius: bottom }}>
              {index > 0 ? <Divider inset={76} /> : null}
              <ListItem left={<Avatar uri={item.avatar ? absoluteUrl(item.avatar) : null} name={item.fullName} size={46} />} title={item.fullName} subtitle={lineOf(item)} onPress={() => setOpen(item)} />
            </View>
          );
        }}
        ListEmptyComponent={
          loading && !data ? (
            <SkeletonList count={6} lines={1} />
          ) : error && !data ? (
            <ErrorState title={tr("তালিকা আনা যায়নি", "Could not load the teachers")} message={error} onRetry={retry} />
          ) : (
            <EmptyState compact icon="search" title={tr("কাউকে পাওয়া যায়নি", "No teacher found")} message={tr("অন্য নাম বা বিষয় দিয়ে খুঁজে দেখুন।", "Try another name or subject.")} />
          )
        }
      />
      <Sheet
        visible={open !== null}
        onClose={() => setOpen(null)}
        full
        title={tr("শিক্ষকের পরিচিতি", "About the teacher")}
        footer={
          <Button
            title={tr("ফ্রি ট্রায়াল বুক করুন", "Book a free trial")}
            size="lg"
            block
            onPress={() => {
              setOpen(null);
              nav.go("GuestTrial", { mode: "book" });
            }}
          />
        }
      >
        {present && shown ? <TeacherPortfolio bangla={lang === "bn"} teacher={{ ...shown, avatar: shown.avatar ? absoluteUrl(shown.avatar) : "", category: shown.designation || shown.category?.name || "", headline: shown.portfolioHeadline, rating: 0, totalRatings: 0 }} /> : null}
      </Sheet>
    </View>
  );
}
