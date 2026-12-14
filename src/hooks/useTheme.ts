import { useCallback, useEffect, useState } from "react";
import { type Theme, applyTheme, getStoredTheme, playThemeTransition } from "@/pages/app/profile/theme";

// Tema claro/escuro salvo no aparelho, com a animação de troca.
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getStoredTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const changeTheme = useCallback((nextTheme: Theme) => {
    if (nextTheme === theme) return;
    playThemeTransition(nextTheme);
    setTheme(nextTheme);
  }, [theme]);

  return { theme, changeTheme };
}
