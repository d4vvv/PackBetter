import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { Appearance } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "@byarcadia-app/aether";

type ThemeScheme = "light" | "dark" | "system";

type ThemeContextValue = {
  theme: ThemeScheme;
  isDark: boolean;
  setTheme: (scheme: ThemeScheme) => void;
  toggle: () => void;
  isReady: boolean;
};

const STORAGE_KEY = "@theme-preference";

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { setColorScheme, isDarkTheme } = useColorScheme();
  const [theme, setThemeState] = useState<ThemeScheme>("dark");
  const [isReady, setIsReady] = useState(false);
  const initialised = useRef(false);

  useEffect(() => {
    if (initialised.current) return;
    initialised.current = true;

    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      const scheme = (stored as ThemeScheme) || "dark";
      setThemeState(scheme);
      applyScheme(scheme);
      setIsReady(true);
    });
  }, []);

  function applyScheme(scheme: ThemeScheme) {
    const resolved = scheme === "system" ? undefined : scheme;
    Appearance.setColorScheme(resolved ?? null);
    setColorScheme(scheme);
  }

  function setTheme(scheme: ThemeScheme) {
    setThemeState(scheme);
    applyScheme(scheme);
    void AsyncStorage.setItem(STORAGE_KEY, scheme);
  }

  function toggle() {
    const next = isDarkTheme ? "light" : "dark";
    setTheme(next);
  }

  return (
    <ThemeContext.Provider
      value={{ theme, isDark: isDarkTheme, setTheme, toggle, isReady }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return value;
}
