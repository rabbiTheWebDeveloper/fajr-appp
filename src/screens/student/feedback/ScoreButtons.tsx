import React from "react";
import { View } from "react-native";

import { tapFeedback } from "@/lib/device";
import { SCALE_LABELS } from "@/lib/student-feedback";
import { useTheme } from "@/theme/ThemeContext";
import { Icon, PressScale, T } from "@/ui";

const SCORES = [1, 2, 3, 4, 5];

interface ScoreButtonsProps {
  label: string;
  value: number;
  onChange: (next: number) => void;
  disabled?: boolean;
  /** Red outline when the student tried to submit without choosing a score */
  invalid?: boolean;
  /** Stars instead of numbered boxes, for the overall score */
  stars?: boolean;
}

/** One rating from 1 to 5, chosen by tapping a figure (stars for the overall score) */
export function ScoreButtons({ label, value, onChange, disabled, invalid, stars }: ScoreButtonsProps) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: "row", gap: 7 }}>
      {SCORES.map((score) => {
        const on = stars ? score <= value : score === value;
        return (
          <PressScale
            key={score}
            disabled={disabled}
            scaleTo={0.94}
            onPress={() => {
              tapFeedback();
              onChange(score);
            }}
            accessibilityRole="radio"
            accessibilityLabel={`${label}: ${score}, ${SCALE_LABELS[score]}`}
            accessibilityState={{ selected: score === value, disabled: !!disabled }}
            style={{ flex: 1, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: stars ? "transparent" : on ? c.primary : c.surfaceAlt, borderWidth: invalid ? 1.5 : 0, borderColor: c.danger }}
          >
            {stars ? (
              <Icon name="star" size={34} weight="fill" color={on ? c.gold : c.border} />
            ) : (
              <T variant="bodyStrong" color={on ? "onPrimary" : "muted"}>
                {score}
              </T>
            )}
          </PressScale>
        );
      })}
    </View>
  );
}
