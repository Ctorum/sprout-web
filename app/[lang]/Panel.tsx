"use client";

import { useId, type ReactNode } from "react";
import type { Dictionary } from "./dictionaries";
import { Button, errorText, Skeleton } from "./ui";
import type { useResource } from "./useResource";

export function Panel<T>({
  title,
  resource: { data, error, reload },
  dict,
  children,
}: {
  title: string;
  resource: ReturnType<typeof useResource<T>>;
  dict: Dictionary;
  children: (data: T) => ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h2 id={id} className="text-base font-bold">
        {title}
      </h2>
      {data ? (
        children(data)
      ) : error ? (
        <div role="alert" className="mt-2">
          <p className="mb-3 text-sm text-muted">{errorText(error, dict)}</p>
          <Button variant="secondary" onClick={reload}>
            {dict.errors.retry}
          </Button>
        </div>
      ) : (
        <div role="status" className="mt-3">
          <span className="sr-only">{dict.shell.loading}</span>
          <Skeleton className="h-40" />
        </div>
      )}
    </section>
  );
}
