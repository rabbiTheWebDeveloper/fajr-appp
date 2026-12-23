import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

/** The language of the pages shown before sign-in. The signed-in portals are in English, like the website. */
export type GuestLang = "bn" | "en";

const STORAGE_KEY = "fajr.guest_lang";

interface GuestLangValue {
  lang: GuestLang;
  setLang: (lang: GuestLang) => void;
  /** tr("বাংলা", "English") → the text in the chosen language */
  tr: (bn: string, en: string) => string;
}

const GuestLangContext = createContext<GuestLangValue | null>(null);

export function GuestLangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<GuestLang>("bn");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === "en" || saved === "bn") setLangState(saved);
      })
      .catch(() => {});
  }, []);

  const setLang = useCallback((next: GuestLang) => {
    setLangState(next);
    // When this fails the choice just is not remembered
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  const value = useMemo<GuestLangValue>(() => ({ lang, setLang, tr: (bn, en) => (lang === "bn" ? bn : en) }), [lang, setLang]);
  return <GuestLangContext.Provider value={value}>{children}</GuestLangContext.Provider>;
}

export function useGuestLang(): GuestLangValue {
  const value = useContext(GuestLangContext);
  if (!value) throw new Error("useGuestLang must be used inside GuestLangProvider");
  return value;
}
