"use client";

import { useRef, useState, type ComponentProps, type ReactNode, type SVGProps } from "react";
import { Field } from "../../ui";

export function Panel({
  id,
  title,
  action,
  headingRef,
  className = "rounded-2xl border border-line bg-surface",
  children,
}: {
  id: string;
  title: string;
  action?: ReactNode;
  headingRef?: React.Ref<HTMLHeadingElement>;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={`p-5 sm:p-6 ${className}`}>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id={id} ref={headingRef} tabIndex={-1} className="text-base font-bold">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function useRemoval<T>() {
  const [target, setTarget] = useState<T>();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const removed = useRef(false);

  return {
    target,
    headingRef,
    ask: setTarget,
    confirm: async (remove: () => Promise<unknown>) => {
      await remove();
      removed.current = true;
    },
    close: () => {
      setTarget(undefined);
      if (!removed.current) return;
      removed.current = false;
      requestAnimationFrame(() => headingRef.current?.focus());
    },
  };
}

export function Amount(props: Omit<ComponentProps<typeof Field>, "type">) {
  return <Field type="number" step={1} min={0} max={999999999999} required {...props} />;
}

export function NameField(props: Omit<ComponentProps<typeof Field>, "type">) {
  return <Field type="text" required maxLength={60} pattern=".*\S.*" autoComplete="off" {...props} />;
}

export function IconButton({ label, children, ...props }: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-raised hover:text-fg"
      {...props}
    >
      {children}
    </button>
  );
}

function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const EditIcon = () => (
  <Icon>
    <path d="M4 20h4L19 9l-4-4L4 16z" />
    <path d="m13.500 6.500 4 4" />
  </Icon>
);

export const TrashIcon = () => (
  <Icon>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
  </Icon>
);

export const BankIcon = () => (
  <Icon>
    <path d="m3 9 9-5 9 5zM5 20h14M7 12v5M12 12v5M17 12v5" />
  </Icon>
);

export const SavingsIcon = () => (
  <Icon>
    <path d="M12 20v-8M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 12c0-4 3-6 7-6 0 4-3 6-7 6zM7 20h10" />
  </Icon>
);

export const CashIcon = () => (
  <Icon>
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <circle cx="12" cy="12" r="2.500" />
  </Icon>
);
