import React from "react";
import { View } from "react-native";

import { tapFeedback } from "@/lib/device";
import { useTheme, type ThemeMode } from "@/theme/ThemeContext";
import { Icon, type IconName, ListGroup, ListItem, Sheet } from "@/ui";

const OPTIONS: { value: ThemeMode; label: string; text?: string; icon: IconName }[] = [
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
  { value: "system", label: "Auto", text: "Follows the phone's own setting", icon: "smartphone" },
];

export const themeModeLabel = (mode: ThemeMode) => OPTIONS.find((option) => option.value === mode)?.label ?? "";

export function AppearanceSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { c, mode, setMode } = useTheme();
  return (
    <Sheet visible={visible} onClose={onClose} title="Appearance">
      <ListGroup>
        {OPTIONS.map((option) => (
          <ListItem
            key={option.value}
            icon={option.icon}
            title={option.label}
            subtitle={option.text}
            accessibilityLabel={`${option.label}${option.value === mode ? ", chosen" : ""}`}
            onPress={() => {
              tapFeedback();
              setMode(option.value);
              onClose();
            }}
            right={option.value === mode ? <Icon name="check" size={20} color={c.primary} /> : <View style={{ width: 20 }} />}
          />
        ))}
      </ListGroup>
    </Sheet>
  );
}
