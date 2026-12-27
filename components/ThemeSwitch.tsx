"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

function subscribe(update: () => void) {
  window.addEventListener("themechange", update);
  return () => window.removeEventListener("themechange", update);
}

export function useDarkMode() {
  return useSyncExternalStore(
    subscribe,
    () =>
      typeof document !== "undefined" &&
      document.documentElement.dataset.theme === "dark",
    () => false,
  );
}

export default function ThemeSwitch() {
  const dark = useDarkMode();

  function toggle() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("room-theme", theme);
    } catch {}
    window.dispatchEvent(new Event("themechange"));
  }

  return (
    <button
      type="button"
      aria-label={dark ? "Use light theme" : "Use dark theme"}
      onClick={toggle}
      className="theme-switch"
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
