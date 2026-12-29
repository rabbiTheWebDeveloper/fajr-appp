import { useCallback, useEffect, useRef, useState } from "react";
import * as Speech from "expo-speech";

import { toast } from "@/ui/toast";

/**
 * Reads Arabic text aloud with the phone's own text-to-speech voice: the app's version of the website's
 * du'a "Listen" button (same language and speed: Arabic, 0.85).
 *
 *   const { speaking, toggle, speak, stop } = useArabicSpeech();
 *   <Button title={speaking ? "Stop" : "Listen"} onPress={() => toggle(dua.arabic)} />
 *
 * speak() starts a new text even while another one is being read. Call stop() when the text on screen changes. Speech also stops when the screen is left.
 */
export function useArabicSpeech(): { speaking: boolean; toggle: (text: string) => void; speak: (text: string) => void; stop: () => void } {
  const [speaking, setSpeaking] = useState(false);
  const mounted = useRef(true);
  /** Which reading is the current one: the end of an earlier one must not switch the button of the next off */
  const reading = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      Speech.stop().catch(() => {});
    };
  }, []);

  const stop = useCallback(() => {
    reading.current += 1;
    Speech.stop().catch(() => {});
    if (mounted.current) setSpeaking(false);
  }, []);

  const speak = useCallback((text: string) => {
    if (!text.trim()) return;
    reading.current += 1;
    const mine = reading.current;
    const finished = () => {
      if (mounted.current && reading.current === mine) setSpeaking(false);
    };
    // Without this the phone would queue the new text behind the one it is reading
    Speech.stop().catch(() => {});
    setSpeaking(true);
    Speech.speak(text, {
      language: "ar-SA",
      rate: 0.85,
      onDone: finished,
      onStopped: finished,
      onError: () => {
        if (reading.current !== mine) return;
        finished();
        toast.error("This phone could not read the du'a aloud. An Arabic voice may need to be installed in the phone's text-to-speech settings.");
      },
    });
  }, []);

  const toggle = useCallback((text: string) => (speaking ? stop() : speak(text)), [speaking, speak, stop]);

  return { speaking, toggle, speak, stop };
}
