import React from "react";
import { Banner, SkeletonTiles, StatTile, TextLink, TileGrid } from "@/ui";
import type { Tone } from "@/theme/palette";

import type { ClassKpiStats } from "@/screens/teacher/classes/types";

type ItemKey = "totalClasses" | "inProgress" | "completed" | "teachingHours" | "totalPresent" | "totalAbsent";

const ITEMS: { key: ItemKey; label: string; tone?: Tone }[] = [
  { key: "totalClasses", label: "Classes" },
  { key: "completed", label: "Completed" },
  { key: "teachingHours", label: "Teaching time" },
  { key: "inProgress", label: "In progress" },
  { key: "totalPresent", label: "Present", tone: "success" },
  { key: "totalAbsent", label: "Absent", tone: "danger" },
];

function valueOf(stats: ClassKpiStats | null, key: ItemKey): string | number {
  if (!stats) return "—";
  if (key === "teachingHours") return stats.teachingHours ?? `${Math.round((stats.totalMins / 60) * 10) / 10}h`;
  return stats[key] ?? 0;
}

/** The six figures of the month */
export function KpiStrip({ stats, loading, error, onRetry }: { stats: ClassKpiStats | null; loading: boolean; error?: string; onRetry: () => void }) {
  if (loading) return <SkeletonTiles count={4} />;

  if (error && !stats) {
    return (
      <Banner tone="warning" title="Could not load the figures of the month" message={error}>
        <TextLink title="Try again" onPress={onRetry} />
      </Banner>
    );
  }

  return (
    <TileGrid columns={3}>
      {ITEMS.map((item) => (
        <StatTile key={item.key} label={item.label} value={valueOf(stats, item.key)} tone={item.tone && stats && Number(valueOf(stats, item.key)) > 0 ? item.tone : undefined} />
      ))}
    </TileGrid>
  );
}
