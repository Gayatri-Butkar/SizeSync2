import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

type ThemeMode = "light" | "dark";
type ThemeContextValue = { mode: ThemeMode; isDark: boolean; toggle: () => void };
const ThemeContext = createContext<ThemeContextValue>({ mode: "light", isDark: false, toggle: () => {} });
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("light");
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const saved = Platform.OS === "web" ? localStorage.getItem("sizesync_theme") : await SecureStore.getItemAsync("sizesync_theme");
        if (active && saved === "dark") setMode("dark");
      } catch {}
    })();
    return () => { active = false; };
  }, []);
  async function toggle() {
    const next: ThemeMode = mode === "dark" ? "light" : "dark";
    setMode(next);
    try {
      if (Platform.OS === "web") localStorage.setItem("sizesync_theme", next);
      else await SecureStore.setItemAsync("sizesync_theme", next);
    } catch {}
  }
  return <ThemeContext.Provider value={{ mode, isDark: mode === "dark", toggle }}>{children}</ThemeContext.Provider>;
}
export function useAppTheme() { return useContext(ThemeContext); }
