import React, { useRef, useState } from "react";
import { Pressable, View } from "react-native";

import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { T, TextInput, type TextInputRef } from "@/ui";

interface CodeInputProps {
  value: string;
  onChange: (code: string) => void;
  length: number;
  onDone?: () => void;
  disabled?: boolean;
  invalid?: boolean;
  accessibilityLabel: string;
}

/** The boxes for a code sent by email. One unseen field takes the typing, so pasting and the phone's own code suggestion work. */
export function CodeInput({ value, onChange, length, onDone, disabled, invalid, accessibilityLabel }: CodeInputProps) {
  const { c } = useTheme();
  const input = useRef<TextInputRef>(null);
  const [focused, setFocused] = useState(false);
  return (
    <Pressable onPress={() => input.current?.focus()} accessible={false}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: "row", gap: 8 }}>
        {Array.from({ length }, (_, i) => {
          const here = focused && i === Math.min(value.length, length - 1);
          return (
            <View key={i} style={{ flex: 1, height: 60, borderRadius: radius.md, borderWidth: 1.5, borderColor: invalid ? c.danger : here ? c.primary : c.border, backgroundColor: c.inputBg, alignItems: "center", justifyContent: "center" }}>
              <T variant="h1">{value[i] ?? ""}</T>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={input}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, "").slice(0, length))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        autoFocus
        caretHidden
        editable={!disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        returnKeyType="done"
        onSubmitEditing={onDone}
        accessibilityLabel={accessibilityLabel}
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, opacity: 0.02, color: "transparent" }}
      />
    </Pressable>
  );
}
