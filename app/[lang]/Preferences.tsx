"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import type { Dictionary, Locale } from "./dictionaries";
import { MoonIcon, SunIcon } from "./Icons";

const languages: { code: Locale; label: string; name: string }[] = [
  { code: "en", label: "EN", name: "English" },
  { code: "pt", label: "PT", name: "Português" },
];

export function Preferences({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const rest = usePathname().slice(lang.length + 1);

  return (
    <div className="flex items-center gap-1">
      <ul className="flex gap-1" aria-label={dict.shell.languageLabel}>
        {languages.map((l) => (
          <li key={l.code}>
            <a
              href={`/${l.code}${rest}`}
              hrefLang={l.code}
              lang={l.code}
              title={l.name}
              aria-current={l.code === lang ? "true" : undefined}
              className="flex min-h-10 min-w-10 items-center justify-center rounded-lg px-2 text-sm font-semibold text-muted transition-colors duration-150 hover:bg-surface aria-[current=true]:bg-info-soft aria-[current=true]:text-info"
            >
              {l.label}
            </a>
          </li>
        ))}
      </ul>
      <ThemeToggle label={dict.shell.theme} />
    </div>
  );
}

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}

function ThemeToggle({ label }: { label: string }) {
  const dark = useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.dataset.theme === "dark",
    () => false,
  );

  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={dark}
      onClick={toggle}
      className="flex min-h-10 min-w-10 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-surface hover:text-fg"
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

export function Brand({ className = "" }: { className?: string }) {
  return (
    <span className={`text-xl font-extrabold tracking-tight ${className}`}>
      Sprout<span className="text-grow">.</span>
    </span>
  );
}
