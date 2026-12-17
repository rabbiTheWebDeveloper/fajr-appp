import React from "react";
import { Pressable, Text, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";

import { tapFeedback } from "@/lib/device";
import { SCALE_LABELS } from "@/lib/student-feedback";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { T } from "@/ui";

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

/** One 1–5 rating, chosen by tapping, with the meaning of the chosen score beside it ("Very good") */
export function ScoreButtons({ label, value, onChange, disabled, invalid, stars }: ScoreButtonsProps) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: "row", gap: stars ? 4 : 7 }}>
        {SCORES.map((score) => {
          const filled = score <= value;
          return (
            <Pressable
              key={score}
              disabled={disabled}
              onPress={() => {
                tapFeedback();
                onChange(score);
              }}
              hitSlop={stars ? 4 : 0}
              accessibilityRole="radio"
              accessibilityLabel={`${label}: ${score}, ${SCALE_LABELS[score]}`}
              accessibilityState={{ selected: score === value, disabled: !!disabled }}
              style={({ pressed }) =>
                stars
                  ? { padding: 1, opacity: pressed ? 0.7 : 1 }
                  : {
                      width: 40,
                      height: 40,
                      borderRadius: radius.md,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: filled ? c.primary : c.surface,
                      borderWidth: 1,
                      borderColor: filled ? c.primary : invalid ? c.danger : c.borderStrong,
                      opacity: pressed ? 0.8 : 1,
                    }
              }
            >
              {stars ? (
                <MaterialCommunityIcons name={filled ? "star" : "star-outline"} size={32} color={filled ? "#fbbf24" : invalid ? c.danger : c.textFaint} />
              ) : (
                <Text style={{ color: filled ? "#ffffff" : c.textMuted, fontSize: 14, fontWeight: "700" }}>{score}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
      <T variant="caption" color={value ? "muted" : "faint"} weight="700" style={{ flexShrink: 1 }} accessibilityLiveRegion="polite">
        {value ? SCALE_LABELS[value] : "Not rated"}
      </T>
    </View>
  );
}
