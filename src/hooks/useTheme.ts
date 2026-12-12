import { useCallback, useEffect, useState } from "react";

export type Theme = "dark" | "light";

const THEME_STORAGE_KEY = "veloxy-theme";

const getStoredTheme = (): Theme => {
  return localStorage.getItem(THEME_STORAGE_KEY) === "light" ? "light" : "dark";
};

const applyTheme = (theme: Theme) => {
  document.documentElement.classList.toggle("light", theme === "light");
  document.documentElement.classList.toggle("dark", theme === "dark");
  localStorage.setItem(THEME_STORAGE_KEY, theme);
};

const playThemeTransition = () => {
  const root = document.documentElement;
  root.classList.remove("theme-transitioning", "theme-to-light", "theme-to-dark");
  window.requestAnimationFrame(() => {
    root.classList.add("theme-transitioning");
    window.setTimeout(() => {
      root.classList.remove("theme-transitioning", "theme-to-light", "theme-to-dark");
    }, 440);
  });
};

// Tema claro/escuro salvo no aparelho, com a animação de transição.
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getStoredTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const changeTheme = useCallback((nextTheme: Theme) => {
    if (nextTheme === theme) return;
    playThemeTransition();
    setTheme(nextTheme);
  }, [theme]);

  return { theme, changeTheme };
}
