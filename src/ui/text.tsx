import React, { createContext, useContext, useMemo } from "react";
import { Text as NativeText, TextInput as NativeTextInput, StyleSheet, type TextInputProps, type TextProps, type TextStyle } from "react-native";

import { FONT, fontForWeight } from "@/theme/fonts";

/* ───────────────────────── Scripts ───────────────────────── */

/** The words of a Text, also those of Text nested in it */
function wordsOf(node: React.ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(wordsOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return wordsOf(node.props.children);
  return "";
}

const BANGLA = /[\u0980-\u09FF]/;
const ARABIC = /[\u0621-\u06D3]/g;
const OTHER_LETTERS = /[A-Za-z\u0980-\u09FF]/g;

type Script = "latin" | "bangla" | "arabic";

function scriptOf(words: string): Script {
  const arabic = words.match(ARABIC)?.length ?? 0;
  if (arabic > 0 && arabic > (words.match(OTHER_LETTERS)?.length ?? 0)) return "arabic";
  return BANGLA.test(words) ? "bangla" : "latin";
}

/** Bangla letters carry signs above and below the line, and Arabic many more: both need taller lines than English */
function lineHeightFor(script: Script, size: number, given: number | undefined): number {
  const least = script === "arabic" ? size * 1.9 : script === "bangla" ? size * (size >= 24 ? 1.42 : size >= 18 ? 1.48 : 1.6) : 0;
  return Math.round(Math.max(given ?? size * 1.4, least));
}

/* ───────────────────────── Text ───────────────────────── */

/** Set inside a Text whose children are Text too: those take over the font and line of the outer one, as they always did */
const InsideText = createContext(false);

/**
 * The app's Text: React Native's, set in the app's fonts. `fontWeight` chooses the font file, Arabic is set in Amiri,
 * and Bangla and Arabic get the line height they need. A style that names its own `fontFamily` is left alone.
 */
export function Text({ style, children, ...rest }: TextProps) {
  const nested = useContext(InsideText);
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  const simple = typeof children === "string" || typeof children === "number";
  const words = simple ? String(children) : wordsOf(children);

  const own = useMemo<TextStyle | null>(() => {
    if (flat?.fontFamily) return null;
    const script = scriptOf(words);
    if (nested) {
      if (script === "arabic") return { fontFamily: FONT.arabic, fontWeight: "normal" };
      return flat?.fontWeight ? { fontFamily: fontForWeight(flat.fontWeight), fontWeight: "normal" } : null;
    }
    return {
      fontFamily: script === "arabic" ? FONT.arabic : fontForWeight(flat?.fontWeight),
      fontWeight: "normal",
      lineHeight: lineHeightFor(script, flat?.fontSize ?? 14, flat?.lineHeight),
    };
  }, [flat?.fontFamily, flat?.fontWeight, flat?.fontSize, flat?.lineHeight, nested, words]);

  return (
    <NativeText {...rest} style={own ? [style, own] : style}>
      {simple || nested ? children : <InsideText.Provider value={true}>{children}</InsideText.Provider>}
    </NativeText>
  );
}

/** React Native's TextInput in the app's font */
export function TextInput({ style, ref, ...rest }: TextInputProps & { ref?: React.Ref<TextInputRef> }) {
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  return <NativeTextInput {...rest} ref={ref} style={[style, { fontFamily: fontForWeight(flat?.fontWeight), fontWeight: "normal" }]} />;
}

/** The type of a ref to a TextInput */
export type TextInputRef = React.ComponentRef<typeof NativeTextInput>;
