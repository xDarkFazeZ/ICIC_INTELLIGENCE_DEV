"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const KEY = "icic-tema", CHANGED = "icic-tema-cambio";
// Si el navegador bloquea el almacenamiento, la elección dura mientras la página esté abierta.
let unsaved: boolean | null = null;

function isDark() {
  if (unsaved !== null) return unsaved;
  try {
    return localStorage.getItem(KEY) === "oscuro";
  } catch {
    return false;
  }
}
function setDark(dark: boolean) {
  try {
    localStorage.setItem(KEY, dark ? "oscuro" : "claro");
  } catch {
    unsaved = dark;
  }
  window.dispatchEvent(new Event(CHANGED));
}
function subscribe(notify: () => void) {
  window.addEventListener(CHANGED, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(CHANGED, notify);
    window.removeEventListener("storage", notify);
  };
}
export const useDarkMode = () => useSyncExternalStore(subscribe, isDark, () => false);

/** Aplica el tema en <html>, para incluir menús y diálogos, y lo retira al salir del panel. */
export function AdminTheme() {
  const dark = useDarkMode();
  useLayoutEffect(() => {
    // Se lee otra vez: durante la hidratación el valor todavía es el del servidor.
    if (isDark()) document.documentElement.dataset.theme = "dark";
    return () => {
      delete document.documentElement.dataset.theme;
    };
  }, [dark]);
  return null;
}

export function ThemeSwitch() {
  const dark = useDarkMode();
  return (
    <button type="button" role="switch" aria-checked={dark} title="Modo oscuro"
      className="theme-switch" onClick={() => setDark(!dark)}>
      <span className="theme-label">Modo oscuro</span>
      <span className="theme-track" aria-hidden="true"><Sun /><Moon /></span>
    </button>
  );
}
