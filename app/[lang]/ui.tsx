"use client";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from "react";
import { ApiError } from "./api";
import type { Dictionary } from "./dictionaries";
import { fill } from "./format";

const variants = {
  primary: "bg-grow text-bg hover:bg-grow/85",
  secondary: "bg-raised text-fg hover:bg-line",
  danger: "bg-debt text-bg hover:bg-debt/85",
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: keyof typeof variants }) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-bold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

const control =
  "min-h-11 w-full rounded-lg border border-muted/70 bg-surface px-3 text-base text-fg transition-colors duration-150 hover:border-fg disabled:opacity-60 sm:text-sm";

export function Field({ label, hint, ...props }: ComponentProps<"input"> & { label: string; hint?: string }) {
  const id = useId();

  if (props.type === "checkbox") {
    return (
      <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
        <input {...props} className="size-5 accent-grow" />
        {label}
      </label>
    );
  }

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <input id={id} aria-describedby={hint ? `${id}-hint` : undefined} className={control} {...props} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Select({ label, ...props }: ComponentProps<"select"> & { label: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <select id={id} className={control} {...props} />
    </div>
  );
}

export class FormError extends Error {}

export type ErrorOverrides = Partial<Record<number, string>>;

export function errorText(error: unknown, dict: Dictionary, overrides?: ErrorOverrides) {
  if (error instanceof FormError) return error.message;
  if (!(error instanceof ApiError)) return dict.errors.generic;
  const known: ErrorOverrides = {
    0: dict.errors.network,
    400: dict.errors.invalid,
    404: dict.errors.notFound,
    409: dict.errors.conflict,
    ...overrides,
  };
  return known[error.status] ?? dict.errors.generic;
}

type FormProps = {
  dict: Dictionary;
  submitLabel?: string;
  onSubmit: (data: FormData) => Promise<unknown>;
  onDone?: () => void;
  onCancel?: () => void;
  errors?: ErrorOverrides;
  danger?: boolean;
  children?: ReactNode;
};

export function Form({
  dict,
  submitLabel = dict.form.save,
  onSubmit,
  onDone,
  onCancel,
  errors,
  danger,
  children,
}: FormProps) {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ error: unknown }>();

  useLayoutEffect(() => () => setFailure(undefined), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setFailure(undefined);
    try {
      await onSubmit(data);
      if (form.isConnected) onDone?.();
    } catch (error) {
      setFailure({ error });
    }
    setPending(false);
  }

  return (
    <form method="post" onSubmit={submit} className="flex flex-col gap-4">
      {children}
      {failure && (
        <p role="alert" className="rounded-lg bg-debt-soft px-3 py-2.5 text-sm font-semibold text-debt">
          {errorText(failure.error, dict, errors)}
        </p>
      )}
      <div className="mt-2 flex justify-end gap-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={pending}>
            {dict.form.cancel}
          </Button>
        )}
        <Button
          type="submit"
          variant={danger ? "danger" : "primary"}
          disabled={pending}
          className={onCancel ? "" : "w-full"}
        >
          {pending ? dict.form.pending : submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => {
        if (!ref.current?.open) onClose();
      }}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl border border-line bg-surface p-5 text-fg shadow-xl backdrop:bg-scrim sm:p-6"
    >
      {open && (
        <>
          <h2 id={titleId} className="mb-4 text-lg font-bold text-balance">
            {title}
          </h2>
          {children}
        </>
      )}
    </dialog>
  );
}

export function FormDialog({
  open,
  onClose,
  title,
  ...form
}: Omit<FormProps, "onDone" | "onCancel"> & { open: boolean; onClose: () => void; title: string }) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <Form {...form} onDone={onClose} onCancel={onClose} />
    </Dialog>
  );
}

export function ConfirmDelete({
  open,
  onClose,
  name,
  onConfirm,
  dict,
  errors,
}: {
  open: boolean;
  onClose: () => void;
  name: string;
  onConfirm: () => Promise<unknown>;
  dict: Dictionary;
  errors?: ErrorOverrides;
}) {
  return (
    <FormDialog
      open={open}
      onClose={onClose}
      title={fill(dict.form.deleteTitle, { name })}
      submitLabel={dict.form.delete}
      onSubmit={onConfirm}
      dict={dict}
      errors={errors}
      danger
    >
      <p className="text-sm text-muted">{dict.form.deleteBody}</p>
    </FormDialog>
  );
}

export function Notice({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-2 max-w-[60ch] text-sm text-muted">{body}</p>
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

export function LoadError({ error, onRetry, dict }: { error: ApiError; onRetry: () => void; dict: Dictionary }) {
  return (
    <div role="alert">
      <Notice title={dict.errors.loadTitle} body={errorText(error, dict)}>
        <Button onClick={onRetry}>{dict.errors.retry}</Button>
      </Notice>
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rounded-2xl bg-raised motion-safe:animate-pulse ${className}`} />;
}
