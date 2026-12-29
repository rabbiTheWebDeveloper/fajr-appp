import { useSyncExternalStore } from "react";

import { POPULAR_CITIES, type CityPreset } from "@/lib/islamic-data";
import { loadSavedCity, saveCity } from "@/screens/student/tools/prayer";

/** The city prayer times are worked out for, shared by every page that shows them */
let city: CityPreset = POPULAR_CITIES[0];
let asked = false;
let chosen = false;
const listeners = new Set<() => void>();

function set(next: CityPreset) {
  city = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!asked) {
    asked = true;
    // A city picked before the saved one was read wins
    void loadSavedCity().then((saved) => {
      if (!chosen && saved.name !== city.name) set(saved);
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

export function choosePrayerCity(next: CityPreset): void {
  chosen = true;
  set(next);
  saveCity(next);
}

export function usePrayerCity(): CityPreset {
  return useSyncExternalStore(subscribe, () => city);
}
