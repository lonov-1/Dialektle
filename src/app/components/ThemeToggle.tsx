"use client";

import { useState, useSyncExternalStore } from "react";

function subscribe() {
  return () => {};
}

export default function ThemeToggle() {
  const [, setVersion] = useState(0);
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme === "dark",
    () => false,
  );

  const toggle = () => {
    const next = !dark;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem("dialektle-theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
    setVersion((v) => v + 1);
  };

  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-label={dark ? "Helles Design" : "Dunkles Design"}>
      {dark ? "☀️ Hell" : "🌙 Dunkel"}
    </button>
  );
}
