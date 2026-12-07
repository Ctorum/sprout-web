"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../api";
import type { Holding, Scope } from "../../data";
import type { Dictionary, Locale } from "../../dictionaries";
import { createFormatters, fill, type Formatters } from "../../format";
import { ArrowDownIcon, ArrowUpIcon } from "../../Icons";
import { Button, ConfirmDelete, Field, FormDialog, FormError, LoadError, Notice, Skeleton } from "../../ui";
import { useScopeData } from "../../useResource";

type Action = { type: "create" | "edit" | "delete"; scope: Scope; holding?: Holding };

const columns =
  "@3xl:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_9rem_7rem_11rem] @3xl:items-center @3xl:gap-x-5";

export function Investments({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const text = dict.investmentsPage;
  const { scope, data, error, loading, reload } = useScopeData();
  const f = useMemo(() => createFormatters(lang), [lang]);
  const [action, setAction] = useState<Action>();
  const addButton = useRef<HTMLButtonElement>(null);
  const deletedId = useRef<string>(undefined);

  useEffect(() => {
    if (!data || !deletedId.current || data.holdings.some((h) => h.id === deletedId.current)) return;
    deletedId.current = undefined;
    addButton.current?.focus();
  }, [data]);

  const close = () => {
    setAction(undefined);
    reload();
  };

  const holdings = [...(data?.holdings ?? [])].sort((a, b) => b.value - a.value);
  const total = holdings.reduce((sum, h) => sum + h.value, 0);
  const base = `/scopes/${action?.scope}/holdings`;

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{text.title}</h1>
          {holdings.length > 0 && (
            <p className="mt-1 text-sm text-muted">
              {text.total}{" "}
              <span className="font-bold text-fg tabular-nums">{f.money(total)}</span>
            </p>
          )}
        </div>
        {data && (
          <Button ref={addButton} onClick={() => setAction({ type: "create", scope })}>
            {text.add}
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-6">
          <LoadError error={error} onRetry={reload} dict={dict} />
        </div>
      )}

      {loading && (
        <div role="status">
          <span className="sr-only">{dict.shell.loading}</span>
          <Skeleton className="h-64" />
        </div>
      )}

      {data && holdings.length === 0 && <Notice title={text.emptyTitle} body={text.emptyBody} />}

      {holdings.length > 0 && (
        <div className="@container rounded-2xl border border-line bg-surface">
          <p className="border-b border-line px-4 py-3 text-xs text-muted @3xl:hidden">{text.caption}</p>
          <div
            aria-hidden="true"
            className={`hidden border-b border-line px-5 py-3 text-xs font-semibold text-muted @3xl:grid ${columns}`}
          >
            <span>{text.name}</span>
            <span>{text.share}</span>
            <span className="text-right">{text.value}</span>
            <span className="text-right">{dict.investments.period}</span>
          </div>
          <ul aria-label={text.title} className="divide-y divide-line">
            {holdings.map((holding) => {
              const share = total > 0 ? holding.value / total : 0;
              return (
                <li
                  key={holding.id}
                  className={`grid grid-cols-[minmax(0,1fr)_8.5rem] items-center gap-x-4 gap-y-2 px-4 pt-4 pb-2 @3xl:px-5 @3xl:py-3 ${columns}`}
                >
                  <h2 className="text-sm font-bold wrap-anywhere">{holding.name}</h2>
                  <p className="flex items-center gap-3 @max-3xl:row-start-2">
                    <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                      <span
                        className="block h-full origin-left rounded-full bg-info transition-transform duration-300 ease-out"
                        style={{ transform: `scaleX(${share})` }}
                      />
                    </span>
                    <span className="sr-only">{text.share}: </span>
                    <span className="w-10 text-right text-sm font-semibold tabular-nums">{share > 0 && share < 0.005 ? `<${f.share(0.01)}` : f.share(share)}</span>
                  </p>
                  <p className="text-right text-sm font-bold tabular-nums @max-3xl:col-start-2 @max-3xl:row-start-1">
                    <span className="sr-only">{text.value}: </span>
                    {f.money(holding.value)}
                  </p>
                  <Change value={holding.change} dict={dict} f={f} />
                  <div className="col-span-2 -mr-2 flex justify-end gap-1 @3xl:col-span-1">
                    <RowButton
                      label={fill(text.editNamed, { name: holding.name })}
                      onClick={() => setAction({ type: "edit", scope, holding })}
                    >
                      {text.edit}
                    </RowButton>
                    <RowButton
                      label={fill(text.deleteNamed, { name: holding.name })}
                      onClick={() => setAction({ type: "delete", scope, holding })}
                    >
                      {dict.form.delete}
                    </RowButton>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <FormDialog
        open={action?.type === "create" || action?.type === "edit"}
        onClose={close}
        title={action?.holding ? fill(text.editNamed, { name: action.holding.name }) : text.add}
        dict={dict}
        onSubmit={async (form) => {
          const name = String(form.get("name")).trim();
          const change = String(form.get("change")).trim().replace("−", "-").replace(",", ".");
          if (!name) throw new FormError(text.nameRequired);
          if (!/^[+-]?\d{1,9}(\.\d+)?$/.test(change)) throw new FormError(text.changeInvalid);
          const body = { name, value: Number(form.get("value")), change: Number(change) };
          await (action?.holding
            ? api(`${base}/${action.holding.id}`, { method: "PATCH", body })
            : api(base, { method: "POST", body }));
          reload();
        }}
      >
        <Field label={text.name} name="name" defaultValue={action?.holding?.name} maxLength={80} required />
        <Field
          label={text.valueField}
          name="value"
          type="number"
          min={0}
          max={999999999999}
          step={1}
          inputMode="numeric"
          defaultValue={action?.holding?.value}
          required
        />
        <Field
          label={text.changeField}
          hint={text.changeHint}
          name="change"
          defaultValue={action?.holding && String(action.holding.change).replace(".", text.decimal)}
          autoComplete="off"
          required
        />
      </FormDialog>

      <ConfirmDelete
        open={action?.type === "delete"}
        onClose={close}
        name={action?.holding?.name ?? ""}
        dict={dict}
        onConfirm={async () => {
          await api(`${base}/${action?.holding?.id}`, { method: "DELETE" });
          deletedId.current = action?.holding?.id;
          reload();
        }}
      />
    </div>
  );
}

function Change({ value, dict, f }: { value: number; dict: Dictionary; f: Formatters }) {
  const rounded = Math.round(value * 10) / 10;
  const direction = rounded > 0 ? "up" : rounded < 0 ? "down" : "flat";
  const Icon = { up: ArrowUpIcon, down: ArrowDownIcon, flat: null }[direction];
  const label = direction === "flat" ? dict.investmentsPage.flat : dict.investments[direction];

  return (
    <p
      className={`flex items-center justify-end gap-1 text-sm font-semibold tabular-nums ${
        { up: "text-grow", down: "text-debt", flat: "text-muted" }[direction]
      }`}
    >
      {Icon && <Icon width={14} height={14} strokeWidth={2.5} />}
      <span className="sr-only">
        {dict.investments.period}, {label}:{" "}
      </span>
      {f.change(value)}
    </p>
  );
}

function RowButton({ label, onClick, children }: { label: string; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="min-h-11 rounded-lg px-3 text-sm font-semibold text-muted transition-colors duration-150 hover:bg-raised hover:text-fg"
    >
      {children}
    </button>
  );
}
