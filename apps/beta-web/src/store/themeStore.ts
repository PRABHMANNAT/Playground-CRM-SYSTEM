import { create } from "zustand";
import { rememberLocalTheme } from "../features/accounts/localAccounts";

export type ThemeMode = "light" | "dark" | "auto";
export type ResolvedTheme = "light" | "dark";

type ThemeStore = {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
  cycleMode: () => void;
};

function applyLightTheme() {
  document.documentElement.setAttribute("data-theme", "light");
  document.documentElement.style.colorScheme = "light";
  try { localStorage.setItem("orchestra-theme", "light"); } catch { /* Light mode also works without browser storage. */ }
}

export const useThemeStore = create<ThemeStore>((set, get) => ({
  mode: "light",
  resolved: "light",

  // Older profile records may still contain dark/auto. Always normalize them.
  setMode: () => {
    rememberLocalTheme("light");
    applyLightTheme();
    set({ mode: "light", resolved: "light" });
  },

  cycleMode: () => {
    get().setMode("light");
  },
}));

/** Apply the fixed light appearance before the first React render. */
export function initializeTheme() {
  applyLightTheme();
  useThemeStore.setState({ mode: "light", resolved: "light" });
}
