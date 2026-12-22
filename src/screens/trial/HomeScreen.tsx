import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { useNavigation } from "@react-navigation/native";

import { useNav, useRouteParams } from "@/navigation/nav";
import { MAX_OPEN_TRIALS, admissionWhatsAppLink, type TrialSessionRow } from "@/lib/trial-config";
import { AdmissionCard } from "@/screens/trial/AdmissionCard";
import { TrialCard } from "@/screens/trial/TrialCard";
import { useTrial } from "@/screens/trial/TrialContext";
import { RequestTrialSheet, ReviewSheet } from "@/screens/trial/TrialSheets";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Button, Card, EmptyState, ErrorState, GradientCard, Icon, IconChip, Row, Screen, SectionHeader, Skeleton, SkeletonList, StatTile, T, TileGrid, toast, type IconName } from "@/ui";

const WHY: { icon: IconName; title: string; text: string }[] = [
  { icon: "shield", title: "Qualified, vetted teachers", text: "Every teacher passes our training and review before teaching." },
  { icon: "users", title: "One-to-one live classes", text: "Full attention for the learner, at a time that suits your family." },
  { icon: "award", title: "Clear progress", text: "Monthly reports, certificates and a teacher who knows the learner." },
];

/** The trial portal's home: welcome, counts, the next trial, a nudge to review, admission (Pay Now) and why Fajr */
export default function TrialHomeScreen() {
  const { c } = useTheme();
  const nav = useNav();
  const navigation = useNavigation();
  const { me, loading, error, reloadMe } = useTrial();
  const { tran_id: tranId } = useRouteParams<{ tran_id?: string }>();
  const [requestOpen, setRequestOpen] = useState(false);
  const [reviewing, setReviewing] = useState<TrialSessionRow | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [checkPayment, setCheckPayment] = useState<string | null>(null);

  // Opened from a payment link (/payment/admission?tran_id=…): show how that payment went, once
  useEffect(() => {
    if (!tranId) return;
    setCheckPayment(tranId);
    navigation.setParams({ tran_id: undefined } as never);
  }, [tranId, navigation]);

  const changed = (message: string) => {
    toast.success(message);
    reloadMe();
  };

  const refresh = async () => {
    setRefreshing(true);
    setRefreshKey((n) => n + 1);
    await reloadMe();
    setRefreshing(false);
  };

  if (loading && !me) {
    return (
      <Screen>
        <Skeleton height={190} rounded={24} />
        <SkeletonList count={2} />
      </Screen>
    );
  }
  if (!me) {
    return (
      <Screen onRefresh={refresh} refreshing={refreshing}>
        <ErrorState message={error || "Could not load your trial portal."} onRetry={() => void reloadMe()} />
      </Screen>
    );
  }

  const { profile, next, counts } = me;
  const firstName = profile.fullName.split(/\s+/)[0] || profile.fullName;
  const open = counts.requested + counts.scheduled;
  const canRequest = open < MAX_OPEN_TRIALS;
  const admissionLink = admissionWhatsAppLink(`Assalamu Alaikum. I am ${profile.fullName} (${profile.trialUserId}). I took a trial class and would like to take admission.`);

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      {/* Welcome */}
      <GradientCard gradient={["#060d20", "#1e3a8a"]} padding={20} style={{ borderRadius: 24 }}>
        <View style={{ position: "absolute", right: -50, top: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: "rgba(223,183,108,0.16)" }} />
        <View
          style={{
            alignSelf: "flex-start",
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: "rgba(223,183,108,0.3)",
            backgroundColor: "rgba(223,183,108,0.15)",
          }}
        >
          <Icon name="star" size={12} color={c.gold} />
          <T variant="caption" color="gold">
            Free trial
          </T>
        </View>
        <T variant="h1" color="onDark" style={{ marginTop: 12 }}>
          Assalamu Alaikum, {firstName}!
        </T>
        <T variant="body" color="onDarkMuted" style={{ marginTop: 6 }}>
          Welcome to Fajr Academy. Here you can follow your trial classes, meet your teacher, explore our courses and see what other families say.
        </T>
        <Row gap={10} wrap style={{ marginTop: 16 }}>
          {canRequest ? <Button title="Request a trial" icon="calendar" variant="gold" onPress={() => setRequestOpen(true)} /> : null}
          <Pressable
            onPress={() => nav.go("TrialCourses")}
            accessibilityRole="button"
            style={({ pressed }) => ({
              height: 44,
              paddingHorizontal: 16,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.22)",
              backgroundColor: pressed ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.08)",
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
            })}
          >
            <Icon name="book-open" size={16} color="#ffffff" />
            <T variant="bodyStrong" color="onDark">
              Explore courses
            </T>
          </Pressable>
        </Row>
      </GradientCard>

      {/* Counts */}
      <TileGrid>
        <StatTile label="Completed" value={counts.completed} icon="check-circle" gradient="emerald" onPress={() => nav.go("TrialTrials", { tab: "history", at: Date.now() })} />
        <StatTile label="Upcoming" value={counts.scheduled} icon="calendar" gradient="blue" onPress={() => nav.go("TrialTrials", { tab: "upcoming", at: Date.now() })} />
        <StatTile label="Requested" value={counts.requested} icon="clock" gradient="amber" onPress={() => nav.go("TrialTrials", { tab: "upcoming", at: Date.now() })} />
        <StatTile label="To review" value={counts.toReview} icon="star" gradient="violet" onPress={() => nav.go("TrialTrials", { tab: "history", at: Date.now() })} />
      </TileGrid>

      {/* Next trial */}
      <View style={{ gap: 10 }}>
        <SectionHeader
          title="Your next trial"
          action={
            <Pressable onPress={() => nav.go("TrialTrials")} hitSlop={8} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <T variant="smallStrong" color="primary">
                All trials
              </T>
              <Icon name="arrow-right" size={14} color={c.primaryText} />
            </Pressable>
          }
        />
        {next ? (
          <TrialCard session={next} highlight onReview={setReviewing} onChanged={changed} />
        ) : (
          <Card>
            <EmptyState
              compact
              icon="calendar"
              title={counts.requested > 0 ? "Your request is with our team" : "No trial scheduled right now"}
              message={counts.requested > 0 ? "We will confirm your teacher and time soon. You will get a notification." : "Request a trial class and we will arrange a teacher for you."}
              actionLabel={canRequest && counts.requested === 0 ? "Request a trial" : undefined}
              onAction={canRequest && counts.requested === 0 ? () => setRequestOpen(true) : undefined}
            />
          </Card>
        )}
      </View>

      {counts.toReview > 0 ? (
        <Card tone="warning" onPress={() => nav.go("TrialTrials", { tab: "history", at: Date.now() })}>
          <Row gap={12}>
            <Icon name="star" size={24} color={c.warning} />
            <T variant="small" style={{ flex: 1 }}>
              <T variant="smallStrong">How was your trial?</T> Rate it in a minute and help other families decide.
            </T>
            <Icon name="arrow-right" size={16} color={c.warningText} />
          </Row>
        </Card>
      ) : null}

      {/* Admission: the fees the office set, and Pay Now */}
      <AdmissionCard whatsappLink={admissionLink} refreshKey={refreshKey} checkPayment={checkPayment} onPaymentChecked={() => setCheckPayment(null)} />

      {/* Why Fajr */}
      <Card>
        <View style={{ gap: 14 }}>
          <T variant="title">Why families choose Fajr Academy</T>
          {WHY.map((item) => (
            <Row key={item.title} gap={12} align="flex-start">
              <IconChip icon={item.icon} tone="primary" size={36} />
              <View style={{ flex: 1, gap: 2 }}>
                <T variant="bodyStrong">{item.title}</T>
                <T variant="small" color="muted">
                  {item.text}
                </T>
              </View>
            </Row>
          ))}
          <Pressable onPress={() => nav.go("TrialReviews")} hitSlop={6} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" }}>
            <T variant="smallStrong" color="primary">
              Read what learners say
            </T>
            <Icon name="arrow-right" size={14} color={c.primaryText} />
          </Pressable>
        </View>
      </Card>

      <RequestTrialSheet visible={requestOpen} onClose={() => setRequestOpen(false)} onSent={changed} defaultCourseId={profile.preferredCourse?._id} />
      <ReviewSheet session={reviewing} onClose={() => setReviewing(null)} onSaved={changed} />
    </Screen>
  );
}
