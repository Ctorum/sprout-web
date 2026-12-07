"use client";

import { useEffect } from "react";
import type { Locale } from "./dictionaries";
import { useToken } from "./store";

export function SessionGuard({ lang, children }: { lang: Locale; children: React.ReactNode }) {
  const token = useToken();

  useEffect(() => {
    if (token === null) window.location.replace(`/${lang}/login`);
  }, [token, lang]);

  return token === null ? null : children;
}
