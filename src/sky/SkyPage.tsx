import React, { useState } from "react";
import { Animated, KeyboardAvoidingView, Platform, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { OfflineBar } from "@/navigation/OfflineBar";
import { LightStatusBar } from "@/sky/PageStatusBar";
import { SkyGround } from "@/sky/SkyGround";
import { SKIES, type SkyName } from "@/theme/sky";
import { useTheme } from "@/theme/ThemeContext";
import { PAGE, useInTabs } from "@/ui";

interface SkyPageProps {
  sky: SkyName;
  /** What stands on the sky, from just under the status bar */
  header: React.ReactNode;
  /** How far the first card reaches up over the horizon (0: the page starts below it) */
  overlap?: number;
  gap?: number;
  bangla?: boolean;
  onRefresh?: () => void | Promise<void>;
  refreshing?: boolean;
  /** Floats over the page: a sheet, a player */
  over?: React.ReactNode;
  children?: React.ReactNode;
}

/** A page that opens with the sky behind the status bar and goes on, below the horizon, on the plain page colour */
export function SkyPage({ sky, header, overlap = 0, gap = 24, bangla, onRefresh, refreshing = false, over, children }: SkyPageProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const inTabs = useInTabs();
  const [skyHeight, setSkyHeight] = useState(360);
  // Once the page has scrolled past the sky, the clock at the top sits on the page colour
  const [past, setPast] = useState(false);
  const [scroll] = useState(() => new Animated.Value(0));
  const edge = Math.max(1, skyHeight - insets.top - overlap);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "web" ? undefined : "padding"} style={{ flex: 1, backgroundColor: c.bg }}>
      <LightStatusBar when={!past} />
      <Animated.ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scroll } } }], {
          useNativeDriver: true,
          listener: (event: { nativeEvent: { contentOffset: { y: number } } }) => {
            const next = event.nativeEvent.contentOffset.y > edge;
            if (next !== past) setPast(next);
          },
        })}
        contentContainerStyle={{ paddingBottom: 40 + (inTabs ? 0 : insets.bottom) }}
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} colors={[c.primary]} tintColor="#FFFFFF" progressBackgroundColor={c.surface} progressViewOffset={insets.top} /> : undefined}
      >
        {/* Pulling the page down on an iPhone shows more sky, not the page colour */}
        <View style={{ position: "absolute", top: -800, left: 0, right: 0, height: 802, backgroundColor: SKIES[sky].colors[0] }} />
        <View onLayout={(event) => setSkyHeight(event.nativeEvent.layout.height)}>
          <SkyGround sky={sky} style={{ paddingTop: insets.top + 6, paddingBottom: overlap ? overlap + 8 : 24 }}>
            <OfflineBar bangla={bangla} floating />
            {header}
          </SkyGround>
        </View>
        <View style={{ paddingHorizontal: PAGE, gap, marginTop: overlap ? -overlap : 20 }}>{children}</View>
      </Animated.ScrollView>
      {/* Keeps the clock readable once cards slide under it */}
      <Animated.View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top, backgroundColor: c.bg, opacity: scroll.interpolate({ inputRange: [edge - 1, edge], outputRange: [0, 1], extrapolate: "clamp" }) }} />
      {over}
    </KeyboardAvoidingView>
  );
}
