import React from "react";
import { Image, View } from "react-native";
import Constants from "expo-constants";

import { openWhatsApp } from "@/lib/device";
import { banglaDigits } from "@/lib/format";
import { useFetch } from "@/lib/hooks";
import { useNav } from "@/navigation/nav";
import { useGuestLang } from "@/screens/guest/GuestLang";
import { TRIAL_WHATSAPP, openCourses, type PublicCourse } from "@/screens/guest/trial-signup";
import { SkyScreen } from "@/sky/SkyScreen";
import { Button, Card, ErrorState, ListGroup, ListItem, Section, SkeletonList, T } from "@/ui";

const LEVELS: Record<string, [bn: string, en: string]> = {
  beginner: ["নতুনদের জন্য", "For beginners"],
  intermediate: ["যাঁরা কিছুটা জানেন", "For those who know the basics"],
  advanced: ["যাঁরা আরও এগোতে চান", "For advanced learners"],
};

/** The first page for visitors: the sky and the next prayer, a free trial class, the daily tools and the courses */
export default function GuestHomeScreen() {
  const nav = useNav();
  const { tr, lang } = useGuestLang();
  const { data, loading, error, refreshing, refresh, retry } = useFetch<{ courses?: PublicCourse[] }>("/api/courses", { limit: 50 }, { refetchOnFocus: false });
  const courses = openCourses(data?.courses);
  const version = Constants.expoConfig?.version ?? "";

  return (
    <SkyScreen
      bangla={lang === "bn"}
      onRefresh={refresh}
      refreshing={refreshing}
      heading={
        <View style={{ flex: 1 }}>
          <Image source={require("../../../assets/logo-white.png")} resizeMode="contain" accessibilityLabel="Fajr Academy" style={{ width: 96, height: 44 }} />
        </View>
      }
      actions={<Button title={tr("লগইন", "Log in")} variant="glass" size="sm" onPress={() => nav.go("GuestLogin")} />}
      lead={
        <Card padding={20} style={{ borderRadius: 24, gap: 14 }}>
          <View style={{ gap: 4 }}>
            <T variant="h2">{tr("একটি ফ্রি ট্রায়াল ক্লাস নিন", "Take a free trial class")}</T>
            <T color="muted">{tr("অভিজ্ঞ শিক্ষকের সঙ্গে ওয়ান-টু-ওয়ান। কোনো পেমেন্ট লাগবে না।", "One-to-one with an experienced teacher. No payment needed.")}</T>
          </View>
          <Button title={tr("ফ্রি ট্রায়াল বুক করুন", "Book a free trial")} size="lg" block onPress={() => nav.go("GuestTrial", { mode: "book" })} />
        </Card>
      }
    >
      <Section title={tr("প্রতিদিনের আমল", "Every day")}>
        <ListGroup>
          <ListItem icon="book-open" title={tr("কুরআন তেলাওয়াত", "Qur'an recitation")} subtitle={tr("আয়াত ধরে শুনুন ও মিলিয়ে পড়ুন", "Listen ayah by ayah and recite along")} onPress={() => nav.go("GuestQuran")} />
          <ListItem icon="hands-praying" title={tr("দৈনন্দিন দোয়া", "Daily du'as")} subtitle={tr("উচ্চারণ ও অর্থসহ", "With recitation and meaning")} onPress={() => nav.go("GuestDuas", { tab: "duas" })} />
          <ListItem icon="chats" title={tr("মাসলা-মাসায়েল", "Masala")} subtitle={tr("সূত্রসহ সংক্ষিপ্ত উত্তর", "Short answers with their sources")} onPress={() => nav.go("GuestDuas", { tab: "masala" })} />
        </ListGroup>
      </Section>

      {!data && loading ? (
        <Section title={tr("আমাদের কোর্স", "Our courses")}>
          <SkeletonList count={3} lines={1} />
        </Section>
      ) : !data && error ? (
        <Section title={tr("আমাদের কোর্স", "Our courses")}>
          <ErrorState compact title={tr("কোর্সের তালিকা আনা যায়নি", "Could not load the courses")} message={error} onRetry={retry} />
        </Section>
      ) : courses.length ? (
        <Section title={tr("আমাদের কোর্স", "Our courses")}>
          <ListGroup inset={16}>
            {courses.map((course) => {
              const level = course.level ? LEVELS[course.level] : undefined;
              return <ListItem key={course._id} title={course.title} titleLines={2} subtitle={level ? tr(level[0], level[1]) : undefined} onPress={() => nav.go("GuestTrial", { mode: "book", courseId: course._id })} />;
            })}
          </ListGroup>
        </Section>
      ) : null}

      <ListGroup>
        <ListItem icon="teacher" title={tr("আমাদের শিক্ষক", "Our teachers")} subtitle={tr("কারা পড়ান, কী তাঁদের যোগ্যতা", "Who teaches here, and their background")} onPress={() => nav.go("GuestTeachers")} />
        <ListItem
          icon="whatsapp"
          iconTone="success"
          iconWeight="fill"
          title={tr("কোনো প্রশ্ন আছে?", "Any questions?")}
          subtitle={tr("হোয়াটসঅ্যাপে আমাদের সঙ্গে কথা বলুন", "Talk to us on WhatsApp")}
          onPress={() => void openWhatsApp(TRIAL_WHATSAPP, "Assalamu Alaikum, I would like to know more about Fajr Academy.")}
        />
      </ListGroup>
      <T variant="small" color="faint" center>
        {tr(`ফজর একাডেমি ${banglaDigits(version)}`, `Fajr Academy ${version}`)}
      </T>
    </SkyScreen>
  );
}
