import { useSyncExternalStore } from "react";
import { scopes, type Scope } from "./data";

const changed = "sprout:store";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(changed, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(changed, onChange);
  };
}

export function readStored(key: "token" | "scope") {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key: "token" | "scope", value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
  window.dispatchEvent(new Event(changed));
}

export function useToken() {
  return useSyncExternalStore(
    subscribe,
    () => readStored("token"),
    () => undefined,
  );
}

const toScope = (value: string | null): Scope =>
  scopes.find((s) => s === value) ?? "personal";

export function useScope() {
  return useSyncExternalStore(
    subscribe,
    () => toScope(readStored("scope")),
    () => toScope(null),
  );
}
