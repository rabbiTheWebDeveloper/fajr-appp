import React, { useMemo, useState } from "react";
import { Animated, FlatList, Platform, Pressable, View, type StyleProp, type TextInputProps, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Button, Divider, Row, T } from "@/ui/core";
import { Icon, type IconName } from "@/ui/icons";
import { FORWARD, PressScale, useGlide } from "@/ui/motion";
import { Sheet } from "@/ui/Sheet";
import { Text, TextInput, type TextInputRef } from "@/ui/text";

/* ───────────────────────── Field wrapper ───────────────────────── */

interface FieldProps {
  label?: string;
  required?: boolean;
  /** Help text under the field */
  hint?: string;
  /** Error text under the field (also paints the border red) */
  error?: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Field({ label, required, hint, error, children, style }: FieldProps) {
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? (
        <T variant="smallStrong" color="muted">
          {label}
          {required ? <T variant="smallStrong" color="danger">{" *"}</T> : null}
        </T>
      ) : null}
      {children}
      {error ? (
        <T variant="small" color="danger">
          {error}
        </T>
      ) : hint ? (
        <T variant="small" color="faint">
          {hint}
        </T>
      ) : null}
    </View>
  );
}

/* ───────────────────────── Text input ───────────────────────── */

export interface InputProps extends Omit<TextInputProps, "style"> {
  label?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  icon?: IconName;
  /** Password field with a show/hide eye */
  secure?: boolean;
  /** Something on the right inside the box (a unit, a button) */
  right?: React.ReactNode;
  disabled?: boolean;
  /** Large bold figures (an amount to pay) */
  big?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  /** To move on to this box from the one before it */
  ref?: React.Ref<TextInputRef>;
}

export function Input({ label, required, hint, error, icon, secure, right, disabled, big, containerStyle, multiline, ...rest }: InputProps) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  return (
    <Field label={label} required={required} hint={hint} error={error} style={containerStyle}>
      <View
        style={{
          flexDirection: "row",
          alignItems: multiline ? "flex-start" : "center",
          gap: 10,
          minHeight: 52,
          paddingHorizontal: 15,
          paddingVertical: multiline ? 12 : 0,
          borderRadius: radius.md,
          borderWidth: 1.5,
          borderColor: error ? c.danger : focused ? c.primary : c.border,
          backgroundColor: disabled ? c.surfaceAlt : c.inputBg,
          opacity: disabled ? 0.7 : 1,
        }}
      >
        {icon ? <Icon name={icon} size={20} color={c.textFaint} style={multiline ? { marginTop: 3 } : undefined} /> : null}
        <TextInput
          {...rest}
          multiline={multiline}
          editable={!disabled && rest.editable !== false}
          secureTextEntry={secure ? hidden : rest.secureTextEntry}
          placeholderTextColor={c.placeholder}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={{ flex: 1, color: c.text, fontSize: big ? 21 : 16, fontWeight: big ? "700" : undefined, lineHeight: multiline ? 25 : undefined, paddingVertical: multiline ? 0 : 8, minHeight: multiline ? 88 : undefined, textAlignVertical: multiline ? "top" : "center" }}
        />
        {secure ? (
          <Pressable onPress={() => setHidden((v) => !v)} hitSlop={10} accessibilityRole="button" accessibilityLabel={hidden ? "Show password" : "Hide password"}>
            <Icon name={hidden ? "eye" : "eye-off"} size={20} color={c.textFaint} />
          </Pressable>
        ) : null}
        {right}
      </View>
    </Field>
  );
}

/** Search box with a clear button */
export function SearchBar({ value, onChangeText, placeholder = "Search", style, onSubmit }: { value: string; onChangeText: (text: string) => void; placeholder?: string; style?: StyleProp<ViewStyle>; onSubmit?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 10, height: 50, paddingHorizontal: 15, borderRadius: radius.md, borderWidth: 1.5, borderColor: c.border, backgroundColor: c.inputBg }, style]}>
      <Icon name="search" size={20} color={c.textFaint} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.placeholder}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        autoCapitalize="none"
        autoCorrect={false}
        style={{ flex: 1, color: c.text, fontSize: 16, paddingVertical: 6 }}
      />
      {value ? (
        <Pressable onPress={() => onChangeText("")} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
          <Icon name="x-circle" size={20} color={c.textFaint} weight="fill" />
        </Pressable>
      ) : null}
    </View>
  );
}

/* ───────────────────────── Select ───────────────────────── */

export interface Option<V extends string | number = string> {
  value: V;
  label: string;
  /** A second, smaller line under the label */
  description?: string;
  disabled?: boolean;
}

interface SelectProps<V extends string | number> {
  label?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  value: V | null | undefined;
  options: Option<V>[];
  onChange: (value: V) => void;
  placeholder?: string;
  /** Title of the picker sheet; defaults to the label */
  title?: string;
  icon?: IconName;
  disabled?: boolean;
  /** Show a search box in the sheet (on by default above 8 options) */
  searchable?: boolean;
  /** Offer a "clear" choice that reports this value */
  clearValue?: V;
  containerStyle?: StyleProp<ViewStyle>;
  /** Compact pill style for filter bars */
  compact?: boolean;
}

const OptionLine = () => <Divider inset={16} />;

/** A dropdown: shows the chosen label and opens a sheet with the options */
export function Select<V extends string | number = string>({ label, required, hint, error, value, options, onChange, placeholder = "Select…", title, icon, disabled, searchable, clearValue, containerStyle, compact }: SelectProps<V>) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = options.find((o) => o.value === value);
  const canSearch = searchable ?? options.length > 8;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q) || o.description?.toLowerCase().includes(q));
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <Field label={label} required={required} hint={hint} error={error} style={containerStyle}>
      <Pressable
        onPress={disabled ? undefined : () => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label ?? title ?? "Select"}: ${selected?.label ?? placeholder}`}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: compact ? 6 : 10,
          minHeight: compact ? 38 : 52,
          paddingHorizontal: 15,
          borderRadius: compact ? radius.pill : radius.md,
          borderWidth: compact ? 0 : 1.5,
          borderColor: error ? c.danger : c.border,
          backgroundColor: disabled ? c.surfaceAlt : compact ? c.surface : c.inputBg,
          opacity: disabled ? 0.7 : 1,
        }}
      >
        {icon ? <Icon name={icon} size={compact ? 16 : 20} color={c.textFaint} /> : null}
        <Text numberOfLines={1} style={{ flex: 1, color: selected ? c.text : c.placeholder, fontSize: compact ? 14.5 : 16, fontWeight: compact ? "600" : "400" }}>
          {selected?.label ?? placeholder}
        </Text>
        <Icon name="chevron-down" size={compact ? 14 : 16} color={c.textFaint} />
      </Pressable>

      <Sheet visible={open} onClose={close} title={title ?? label ?? "Select"} scroll={false}>
        {canSearch ? (
          <View style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
            <SearchBar value={query} onChangeText={setQuery} />
          </View>
        ) : null}
        <FlatList
          data={visible}
          keyExtractor={(item) => String(item.value)}
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: 440, marginHorizontal: 20, borderRadius: radius.lg, backgroundColor: c.surface }}
          ItemSeparatorComponent={OptionLine}
          ListHeaderComponent={
            clearValue !== undefined && value !== clearValue && value !== null && value !== undefined ? (
              <Pressable
                onPress={() => {
                  onChange(clearValue);
                  close();
                }}
                style={{ paddingHorizontal: 16, paddingVertical: 13 }}
              >
                <T variant="bodyStrong" color="danger">
                  Clear selection
                </T>
              </Pressable>
            ) : undefined
          }
          ListEmptyComponent={
            <T color="muted" center style={{ padding: 24 }}>
              Nothing matches.
            </T>
          }
          renderItem={({ item }) => {
            const active = item.value === value;
            return (
              <Pressable
                onPress={
                  item.disabled
                    ? undefined
                    : () => {
                        onChange(item.value);
                        close();
                      }
                }
                accessibilityRole="button"
                accessibilityState={{ selected: active, disabled: !!item.disabled }}
                style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 13, opacity: item.disabled ? 0.45 : 1 }}
              >
                <View style={{ flex: 1 }}>
                  <T variant="bodyStrong" color={active ? "primary" : "text"}>
                    {item.label}
                  </T>
                  {item.description ? (
                    <T variant="small" color="muted">
                      {item.description}
                    </T>
                  ) : null}
                </View>
                {active ? <Icon name="check-circle" size={24} color={c.primary} weight="fill" /> : null}
              </Pressable>
            );
          }}
        />
      </Sheet>
    </Field>
  );
}

/* ───────────────────────── Choices ───────────────────────── */

interface ChoicesProps<V extends string | number> {
  value: V | null | undefined;
  options: { value: V; label: string; disabled?: boolean }[];
  onChange: (value: V) => void;
  /** Equal widths over the whole row, this many to a line */
  columns?: number;
  accessibilityLabel?: string;
}

/** A few answers side by side, all in sight: one tap chooses */
export function Choices<V extends string | number>({ value, options, onChange, columns, accessibilityLabel }: ChoicesProps<V>) {
  const { c } = useTheme();
  const choice = (option: ChoicesProps<V>["options"][number]) => {
    const on = option.value === value;
    return (
      <PressScale
        key={String(option.value)}
        disabled={option.disabled}
        onPress={() => onChange(option.value)}
        accessibilityRole="radio"
        accessibilityState={{ selected: on, disabled: !!option.disabled }}
        style={{ flex: columns ? 1 : undefined, minHeight: columns ? 50 : 44, paddingHorizontal: columns ? 8 : 15, borderRadius: radius.md, borderWidth: 1.5, borderColor: on ? c.primary : c.border, backgroundColor: on ? c.primarySoft : c.surface, alignItems: "center", justifyContent: "center", opacity: option.disabled ? 0.45 : 1 }}
      >
        <T variant="bodyStrong" color={on ? "primary" : columns ? "text" : "muted"} numberOfLines={1}>
          {option.label}
        </T>
      </PressScale>
    );
  };
  if (!columns) {
    return (
      <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {options.map(choice)}
      </View>
    );
  }
  const lines: ChoicesProps<V>["options"][] = [];
  for (let i = 0; i < options.length; i += columns) lines.push(options.slice(i, i + columns));
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={{ gap: 8 }}>
      {lines.map((line, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 8 }}>
          {line.map(choice)}
          {/* Keeps the last line's answers as wide as the others */}
          {Array.from({ length: columns - line.length }, (_, k) => (
            <View key={`rest-${k}`} style={{ flex: 1 }} />
          ))}
        </View>
      ))}
    </View>
  );
}

/* ───────────────────────── Segmented control & tabs ───────────────────────── */

interface SegmentedProps<V extends string> {
  value: V;
  onChange: (value: V) => void;
  options: { value: V; label: string; icon?: IconName; count?: number }[];
  style?: StyleProp<ViewStyle>;
}

/** The space around and between the options of a Segmented */
const TRACK_GAP = 3;

/**
 * The highlight of a row of equal options with a small gap around and between them. It lies under the chosen
 * option and slides when the choice changes. `index` is -1 while nothing is chosen.
 */
export function SlidingThumb({ index, count, trackWidth }: { index: number; count: number; trackWidth: number }) {
  const { c } = useTheme();
  const width = (trackWidth - TRACK_GAP * (count + 1)) / count;
  const place = useGlide(index);
  const translateX = useMemo(() => place.interpolate({ inputRange: [0, 1], outputRange: [0, FORWARD * (width + TRACK_GAP)] }), [place, width]);
  if (index < 0 || width <= 0) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: TRACK_GAP,
        bottom: TRACK_GAP,
        start: TRACK_GAP,
        width,
        borderRadius: radius.sm,
        backgroundColor: c.surface,
        transform: [{ translateX }],
      }}
    />
  );
}

/** Equal-width tabs in one rounded track: for 2–4 choices (page tabs, Light/Dark/Auto…). The highlight slides to the chosen one. */
export function Segmented<V extends string>({ value, onChange, options, style }: SegmentedProps<V>) {
  const { c } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  // Three or more names need the room more than their icons do
  const withIcons = options.length < 3;

  return (
    <View accessibilityRole="tablist" onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)} style={[{ flexDirection: "row", backgroundColor: c.surfaceAlt, borderRadius: 13, padding: TRACK_GAP, gap: TRACK_GAP }, style]}>
      <SlidingThumb index={options.findIndex((option) => option.value === value)} count={options.length} trackWidth={trackWidth} />
      {options.map((option) => {
        const active = option.value === value;
        const fg = active ? c.text : c.textMuted;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              minHeight: 38,
              paddingHorizontal: 4,
              borderRadius: radius.sm,
              // Until the track has been measured the chosen option carries the highlight itself
              backgroundColor: active && trackWidth === 0 ? c.surface : "transparent",
            }}
          >
            {option.icon && withIcons ? <Icon name={option.icon} size={17} color={fg} /> : null}
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: fg, fontSize: 14.5, fontWeight: "600", flexShrink: 1 }}>
              {option.label}
            </Text>
            {typeof option.count === "number" ? <Text style={{ color: fg, fontSize: 13.5, fontWeight: "600", opacity: 0.72 }}>{option.count}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/* ───────────────────────── Checkbox & toggle ───────────────────────── */

export function Checkbox({ checked, onChange, label, description, disabled, style }: { checked: boolean; onChange: (next: boolean) => void; label?: string; description?: string; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={disabled ? undefined : () => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
      style={[{ flexDirection: "row", alignItems: "flex-start", gap: 10, opacity: disabled ? 0.5 : 1, paddingVertical: 4 }, style]}
    >
      <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: checked ? c.primary : c.textFaint, backgroundColor: checked ? c.primary : "transparent", alignItems: "center", justifyContent: "center" }}>
        {checked ? <Icon name="check" size={15} color={c.onPrimary} /> : null}
      </View>
      {label ? (
        <View style={{ flex: 1 }}>
          <T variant="bodyStrong">{label}</T>
          {description ? (
            <T variant="small" color="muted">
              {description}
            </T>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const SWITCH_TRAVEL = 20;

/** An on/off switch: green on iPhone, the action colour on Android, as each phone's own */
export function Switch({ value, onChange, disabled, accessibilityLabel }: { value: boolean; onChange: (next: boolean) => void; disabled?: boolean; accessibilityLabel?: string }) {
  const { c } = useTheme();
  const place = useGlide(value ? 1 : 0);
  const translateX = useMemo(() => place.interpolate({ inputRange: [0, 1], outputRange: [0, FORWARD * SWITCH_TRAVEL] }), [place]);
  return (
    <Pressable
      onPress={disabled ? undefined : () => onChange(!value)}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      style={{ width: 50, height: 30, borderRadius: 15, padding: 3, backgroundColor: value ? (Platform.OS === "ios" ? c.success : c.primary) : c.textFaint, opacity: disabled ? 0.5 : 1 }}
    >
      <Animated.View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: "#FFFFFF", transform: [{ translateX }] }} />
    </Pressable>
  );
}

/** A labelled on/off switch row */
export function Toggle({ value, onChange, label, description, disabled, style }: { value: boolean; onChange: (next: boolean) => void; label: string; description?: string; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Row justify="space-between" gap={14} style={[{ paddingVertical: 6 }, style]}>
      <View style={{ flex: 1 }}>
        <T variant="bodyStrong">{label}</T>
        {description ? (
          <T variant="small" color="muted">
            {description}
          </T>
        ) : null}
      </View>
      <Switch value={value} onChange={onChange} disabled={disabled} accessibilityLabel={label} />
    </Row>
  );
}

/* ───────────────────────── Star rating ───────────────────────── */

export function StarRating({ value, onChange, size = 30, max = 5, readOnly }: { value: number; onChange?: (next: number) => void; size?: number; max?: number; readOnly?: boolean }) {
  const { c } = useTheme();
  return (
    <Row gap={size >= 28 ? 6 : 2}>
      {Array.from({ length: max }, (_, i) => i + 1).map((star) => (
        <Pressable key={star} disabled={readOnly || !onChange} onPress={() => onChange?.(star)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`${star} star${star === 1 ? "" : "s"}`}>
          <Icon name="star" size={size} color={star <= value ? c.gold : c.border} weight="fill" />
        </Pressable>
      ))}
    </Row>
  );
}

/* ───────────────────────── Pagination ───────────────────────── */

/** "‹ Page 2 of 7 ›" under a list */
export function Pagination({ page, totalPages, onChange, total, style }: { page: number; totalPages: number; onChange: (page: number) => void; total?: number; style?: StyleProp<ViewStyle> }) {
  if (totalPages <= 1) return null;
  return (
    <Row justify="space-between" style={style}>
      <Button title="Previous" icon="chevron-left" variant="secondary" size="sm" disabled={page <= 1} onPress={() => onChange(page - 1)} />
      <T variant="smallStrong" color="muted">
        Page {page} of {totalPages}
        {typeof total === "number" ? `, ${total} in all` : ""}
      </T>
      <Button title="Next" iconRight="chevron-right" variant="secondary" size="sm" disabled={page >= totalPages} onPress={() => onChange(page + 1)} />
    </Row>
  );
}
