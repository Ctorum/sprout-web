"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { scopes } from "./data";
import type { Dictionary, Locale } from "./dictionaries";
import { CardIcon, HomeIcon, LogoutIcon, TargetIcon, TrendIcon, WalletIcon } from "./Icons";
import { Brand, Preferences } from "./Preferences";
import { useScope, useToken, writeStored } from "./store";

const navItems = [
  { id: "overview", path: "", Icon: HomeIcon },
  { id: "goals", path: "/goals", Icon: TargetIcon },
  { id: "accounts", path: "/accounts", Icon: WalletIcon },
  { id: "investments", path: "/investments", Icon: TrendIcon },
  { id: "debts", path: "/debts", Icon: CardIcon },
] as const;

export function Shell({
  lang,
  dict,
  children,
}: {
  lang: Locale;
  dict: Dictionary;
  children: React.ReactNode;
}) {
  const scope = useScope();
  const token = useToken();
  const rest = usePathname().slice(lang.length + 1);

  const links = (layout: "side" | "bottom") =>
    navItems.map(({ id, path, Icon }) => (
      <li key={id}>
        <Link
          href={`/${lang}${path}`}
          aria-current={rest === path ? "page" : undefined}
          className={`flex items-center font-semibold text-muted transition-colors duration-150 hover:bg-raised hover:text-fg aria-[current=page]:bg-grow-soft aria-[current=page]:text-grow ${
            layout === "side"
              ? "min-h-11 gap-3 rounded-lg px-3 text-sm"
              : "min-h-16 flex-col justify-center gap-1 px-1 text-xs"
          }`}
        >
          <Icon />
          {dict.nav[id]}
        </Link>
      </li>
    ));

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-10 border-r border-line bg-rail px-4 py-7 lg:flex">
        <Brand className="px-3" />
        <nav aria-label={dict.shell.mainNav}>
          <ul className="flex flex-col gap-1">{links("side")}</ul>
        </nav>
      </aside>

      <div className="min-w-0 pb-24 lg:pb-0">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6">
          <Brand className="lg:hidden" />
          <div
            role="group"
            aria-label={dict.shell.scopeLabel}
            className="order-last grid w-full grid-cols-3 gap-1 rounded-xl bg-surface p-1 lg:order-none lg:inline-grid lg:w-auto lg:min-w-80"
          >
            {scopes.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={scope === s}
                onClick={() => writeStored("scope", s)}
                className="min-h-10 rounded-lg px-4 text-sm font-semibold text-muted transition-colors duration-150 hover:text-fg aria-pressed:bg-grow aria-pressed:text-bg"
              >
                {dict.scopes[s]}
              </button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-1">
            <Preferences lang={lang} dict={dict} />
            {token && (
              <button
                type="button"
                aria-label={dict.shell.logout}
                title={dict.shell.logout}
                onClick={() => writeStored("token", null)}
                className="flex min-h-10 min-w-10 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-surface hover:text-fg"
              >
                <LogoutIcon />
              </button>
            )}
          </div>
        </header>

        <main id="main" className="px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <nav
        aria-label={dict.shell.mainNav}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-rail lg:hidden"
      >
        <ul className="grid grid-cols-5">{links("bottom")}</ul>
      </nav>
    </div>
  );
}
