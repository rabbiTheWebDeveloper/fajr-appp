import React from "react";
import { View } from "react-native";

import { Card, ErrorState, Skeleton } from "@/ui";

/** What shows while the home page loads: the same shapes the real sections will take, so nothing jumps. */
export function DashboardSkeleton() {
  return (
    <View accessibilityLabel="Loading your home page" style={{ gap: 24 }}>
      <View style={{ gap: 14 }}>
        <Skeleton height={18} width={110} />
        <Skeleton height={114} rounded={18} />
      </View>
      <View style={{ gap: 14 }}>
        <Skeleton height={18} width={150} />
        <Skeleton height={92} rounded={18} />
        <Skeleton height={68} rounded={18} />
      </View>
      <Skeleton height={68} rounded={18} />
      <Skeleton height={150} rounded={18} />
    </View>
  );
}

/** What shows when the home page could not be loaded, with a way to try again. */
export function DashboardError({ message, onRetry }: { message?: string; onRetry: () => void }) {
  return (
    <Card padding={0} style={{ borderRadius: 24 }}>
      <ErrorState title="We could not load your page" message={message || "Please check your internet connection and try again."} onRetry={onRetry} />
    </Card>
  );
}
