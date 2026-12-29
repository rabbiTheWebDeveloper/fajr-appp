import React, { useState } from "react";
import { View } from "react-native";

import { MAX_OPEN_TRIALS, type TrialSessionRow } from "@/lib/trial-config";
import { useNav } from "@/navigation/nav";
import { TrialCard } from "@/screens/trial/TrialCard";
import { useTrial } from "@/screens/trial/TrialContext";
import { RequestTrialSheet, ReviewSheet } from "@/screens/trial/TrialSheets";
import { HomeActions, SkyScreen } from "@/sky/SkyScreen";
import { Button, Card, ErrorState, ListGroup, ListItem, Section, Skeleton, SkeletonList, T, toast } from "@/ui";

/** The trial portal's home: the sky, the next trial, a nudge to review, the way to admission and why Fajr */
export default function TrialHomeScreen() {
  const nav = useNav();
  const { me, loading, error, reloadMe } = useTrial();
  const [requestOpen, setRequestOpen] = useState(false);
  const [reviewing, setReviewing] = useState<TrialSessionRow | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const changed = (message: string) => {
    toast.success(message);
    void reloadMe();
  };

  const refresh = async () => {
    setRefreshing(true);
    await reloadMe();
    setRefreshing(false);
  };

  const sky = { greeting: "Assalamu alaikum", actions: <HomeActions profile="TrialProfile" />, onRefresh: refresh, refreshing };

  if (!me) {
    return (
      <SkyScreen {...sky} title="Welcome" lead={loading ? <Skeleton height={210} rounded={24} /> : undefined}>
        {loading ? <SkeletonList count={2} /> : <ErrorState message={error || "Could not load your trial portal."} onRetry={() => void reloadMe()} />}
      </SkyScreen>
    );
  }

  const { profile, next, counts } = me;
  const canRequest = counts.requested + counts.scheduled < MAX_OPEN_TRIALS;
  const waiting = counts.requested > 0;

  return (
    <SkyScreen
      {...sky}
      title={profile.fullName}
      lead={
        next ? (
          <TrialCard session={next} lead onReview={setReviewing} onChanged={changed} />
        ) : (
          <Card padding={20} style={{ borderRadius: 24, gap: 14 }}>
            <View style={{ gap: 4 }}>
              <T variant="h2">{waiting ? "Your request is with our team" : "Take your free trial class"}</T>
              <T color="muted">{waiting ? "We will confirm your teacher and time soon, and let you know here." : "Choose a day and time, and we will arrange a teacher for you."}</T>
            </View>
            {waiting ? (
              <Button title="See my request" variant="soft" block onPress={() => nav.go("TrialTrials", { tab: "upcoming", at: Date.now() })} />
            ) : canRequest ? (
              <Button title="Request a trial" size="lg" block onPress={() => setRequestOpen(true)} />
            ) : null}
          </Card>
        )
      }
    >
      {counts.toReview > 0 ? (
        <ListGroup>
          <ListItem icon="star" iconTone="gold" iconWeight="fill" title="How was your trial?" subtitle="Rate it in a minute and help other families decide" onPress={() => nav.go("TrialTrials", { tab: "history", at: Date.now() })} />
        </ListGroup>
      ) : null}

      <Section title="Take admission">
        <ListGroup>
          <ListItem icon="graduation-cap" title="Become a student" subtitle="Same phone and password, nothing to fill in again" onPress={() => nav.go("TrialAdmission")} />
        </ListGroup>
      </Section>

      <Section title="Why families choose Fajr" link="Reviews" onLink={() => nav.go("TrialReviews")}>
        <ListGroup>
          <ListItem icon="seal-check" title="Qualified teachers" subtitle="Everyone passes our training and review before teaching" />
          <ListItem icon="users" title="One-to-one live classes" subtitle="Full attention, at a time that suits your family" />
          <ListItem icon="trending-up" title="Clear progress" subtitle="Monthly reports and certificates" />
        </ListGroup>
      </Section>

      <RequestTrialSheet visible={requestOpen} onClose={() => setRequestOpen(false)} onSent={changed} defaultCourseId={profile.preferredCourse?._id} />
      <ReviewSheet session={reviewing} onClose={() => setReviewing(null)} onSaved={changed} />
    </SkyScreen>
  );
}
