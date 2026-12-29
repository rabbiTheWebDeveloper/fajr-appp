import React, { useCallback, useState } from "react";
import { Image, Pressable, View } from "react-native";

import { isOpenDuringOnboarding, youtubeWatchUrl } from "@/config/teacher-onboarding";
import { openExternal } from "@/lib/device";
import { formatDate } from "@/lib/format";
import { useNav } from "@/navigation/nav";
import type { OnboardingStepState, TeacherOnboardingController } from "@/screens/teacher/shell/onboarding";
import { radius } from "@/theme/palette";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, Button, Card, Divider, Icon, PressScale, ProgressBar, Row, Sheet, Skeleton, T, TextLink } from "@/ui";

/** "5 Nov", or nothing for a missing date */
const shortDate = (value: string | null) => formatDate(value, "dayMonth", "");

/* ───────────────────────── Tutorial player ───────────────────────── */

interface VideoSheetProps {
  step: OnboardingStepState | undefined;
  busy: boolean;
  error: string;
  onClose: () => void;
  onMarkWatched: () => void;
}

/** The tutorial video: a preview card that plays the video in YouTube, and the "I have watched this" action */
function VideoSheet({ step, busy, error, onClose, onMarkWatched }: VideoSheetProps) {
  const { c } = useTheme();
  const video = step?.video;

  return (
    <Sheet
      visible={!!step && !!video}
      onClose={onClose}
      title={step?.title}
      footer={
        step?.done ? (
          <Row gap={6} justify="center" style={{ minHeight: 44 }}>
            <Icon name="check-circle" size={16} color={c.success} />
            <T variant="bodyStrong" color="success">
              Marked as watched
            </T>
          </Row>
        ) : (
          <Button title="I have watched this" icon="check-circle" variant="success" block loading={busy} onPress={onMarkWatched} />
        )
      }
    >
      {video ? <T variant="title">{video.title}</T> : null}

      {video ? (
        <PressScale onPress={() => void openExternal(youtubeWatchUrl(video.id))} accessibilityRole="button" accessibilityLabel="Play the video" style={{ width: "100%", aspectRatio: 16 / 9, borderRadius: radius.lg, overflow: "hidden", backgroundColor: c.navy, alignItems: "center", justifyContent: "center" }}>
          <Image source={{ uri: `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg` }} resizeMode="cover" style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, opacity: 0.85 }} accessibilityIgnoresInvertColors />
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.gold, alignItems: "center", justifyContent: "center" }}>
            <Icon name="play" size={30} color="#0E1B42" weight="fill" style={{ marginLeft: 3 }} />
          </View>
        </PressScale>
      ) : null}

      {video ? (
        <Pressable onPress={() => void openExternal(youtubeWatchUrl(video.id))} accessibilityRole="link" style={{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 40 }}>
          <Icon name="external-link" size={14} color={c.primaryText} />
          <T variant="smallStrong" color="primary">
            View full video on YouTube
          </T>
        </Pressable>
      ) : null}

      {error ? (
        <T variant="small" color="danger" accessibilityRole="alert">
          {error}
        </T>
      ) : null}
    </Sheet>
  );
}

/* ───────────────────────── Checklist ───────────────────────── */

/**
 * The first-week "Get Started" checklist of a new teacher. Tutorial steps are marked by the teacher; every
 * other step completes by itself once the task is done (the server checks the real data). When everything is
 * finished it becomes the "all set" panel, which the teacher can hide for good.
 */
export function TeacherOnboarding({ onboarding }: { onboarding: TeacherOnboardingController }) {
  const { c } = useTheme();
  const nav = useNav();
  const { state, loadError, busyKey, actionError, retry, clearActionError, markWatched, dismiss } = onboarding;
  const [watching, setWatching] = useState<string | null>(null);

  const closeVideo = useCallback(() => {
    setWatching(null);
    clearActionError();
  }, [clearActionError]);

  // ── Loading and error ──
  if (!state) {
    if (loadError) {
      return (
        <Banner tone="warning" title="Could not load your checklist" message={loadError}>
          <TextLink title="Try again" onPress={retry} />
        </Banner>
      );
    }
    return (
      <Card padding={18} style={{ borderRadius: radius.xl }}>
        <View accessibilityLabel="Loading your getting-started checklist" style={{ gap: 14 }}>
          <Skeleton width="60%" height={22} />
          <Skeleton height={8} />
          {[0, 1, 2].map((row) => (
            <Row key={row} gap={12}>
              <Skeleton width={26} height={26} rounded={13} />
              <Skeleton width="70%" height={16} />
            </Row>
          ))}
        </View>
      </Card>
    );
  }

  const watchingStep = watching ? state.steps.find((step) => step.key === watching) : undefined;
  const videoSheet = (
    <VideoSheet
      step={watchingStep}
      busy={!!watchingStep && busyKey === watchingStep.key}
      error={actionError}
      onClose={closeVideo}
      onMarkWatched={() => {
        if (watchingStep) void markWatched(watchingStep.key).then((ok) => ok && closeVideo());
      }}
    />
  );

  // ── Everything done ──
  if (state.allDone) {
    if (state.dismissed) return null;
    return (
      <>
        <Card padding={18} style={{ gap: 14, borderRadius: radius.xl }}>
          <Row gap={12}>
            <Icon name="confetti" size={32} color={c.gold} weight="fill" />
            <View style={{ flex: 1 }}>
              <T variant="h2" accessibilityRole="header">
                You are all set
              </T>
              <T color="muted">
                All {state.total} steps done{state.completedAt ? ` on ${shortDate(state.completedAt)}` : ""}. You are ready to teach.
              </T>
            </View>
          </Row>
          {state.steps.some((step) => step.video) ? (
            <View>
              {state.steps.map((step) => (step.video ? <TextLink key={step.key} title={`Watch again: ${step.title}`} onPress={() => setWatching(step.key)} /> : null))}
            </View>
          ) : null}
          <Row gap={10}>
            <Button title="My classes" block style={{ flex: 1 }} onPress={() => nav.go("TeacherClasses")} />
            <Button title="Hide this" variant="secondary" block style={{ flex: 1 }} loading={busyKey === "dismiss"} onPress={() => void dismiss()} />
          </Row>
          {actionError && !watching ? <Banner tone="danger" message={actionError} /> : null}
        </Card>
        {videoSheet}
      </>
    );
  }

  // ── In progress ──
  const nextKey = state.steps.find((step) => !step.done)?.key;
  const stepsToUnlock = state.steps.filter((step) => step.blocksDashboard && !step.done).length;

  return (
    <>
      <Card padding={0} style={{ borderRadius: radius.xl }}>
        <View style={{ padding: 18, paddingBottom: 14, gap: 12 }}>
          <Row gap={12} align="flex-start">
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <T variant="h2" accessibilityRole="header">
                Get started
              </T>
              <T color="muted">{state.unlocked ? "Finish the last steps to set up your account." : `${stepsToUnlock} more ${stepsToUnlock === 1 ? "step opens" : "steps open"} the rest of the app.`}</T>
            </View>
            <T variant="title" color="primary">
              {state.completedCount} of {state.total}
            </T>
          </Row>
          <ProgressBar value={state.completedCount} max={state.total} />
        </View>

        {state.steps.map((step, index) => {
          const isNext = step.key === nextKey;
          const pageLocked = !step.done && !state.unlocked && !isOpenDuringOnboarding(step.href);
          return (
            <View key={step.key}>
              <Divider inset={index === 0 ? 0 : 56} />
              <Row gap={14} align="flex-start" style={{ paddingVertical: 14, paddingHorizontal: 16 }}>
                {step.done ? (
                  <Icon name="check-circle" size={26} color={c.success} weight="fill" />
                ) : (
                  <View accessibilityLabel="Not done yet" style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: isNext ? c.primary : c.borderStrong, alignItems: "center", justifyContent: "center" }}>
                    <T variant="caption" color={isNext ? "primary" : "faint"} weight="700">
                      {index + 1}
                    </T>
                  </View>
                )}
                <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
                  <View style={{ gap: 1, paddingTop: 2 }}>
                    <T variant="bodyStrong" color={step.done ? "muted" : "text"}>
                      {step.title}
                    </T>
                    <T variant="small" color="muted">
                      {step.done ? (step.completedAt ? `Done on ${shortDate(step.completedAt)}` : "Done") : step.description}
                    </T>
                    {!step.done && !state.unlocked && !step.blocksDashboard ? (
                      <T variant="small" color="faint">
                        You can do this later.
                      </T>
                    ) : null}
                  </View>
                  {step.hint ? <Banner tone="warning" icon="info" message={step.hint} /> : null}
                  {step.video && !step.done ? (
                    <Row gap={8} wrap>
                      <Button title="Watch" icon="play" iconWeight="fill" size="sm" variant={isNext ? "primary" : "soft"} onPress={() => setWatching(step.key)} />
                      <Button title="I have watched it" size="sm" variant="secondary" loading={busyKey === step.key} onPress={() => void markWatched(step.key)} />
                    </Row>
                  ) : step.video ? (
                    <TextLink title="Watch again" onPress={() => setWatching(step.key)} style={{ alignSelf: "flex-start", paddingVertical: 0 }} />
                  ) : pageLocked ? (
                    // The page for this step is itself locked until the dashboard unlocks
                    <Row gap={6}>
                      <Icon name="lock" size={15} color={c.textFaint} />
                      <T variant="small" color="faint" style={{ flex: 1 }}>
                        Opens when the steps above are done
                      </T>
                    </Row>
                  ) : !step.done ? (
                    <Button title={step.actionLabel} size="sm" variant={isNext ? "primary" : "soft"} onPress={() => nav.openPath(step.href)} />
                  ) : null}
                </View>
              </Row>
            </View>
          );
        })}

        {actionError && !watching ? <Banner tone="danger" message={actionError} style={{ margin: 16, marginTop: 0 }} /> : null}
      </Card>
      {videoSheet}
    </>
  );
}
