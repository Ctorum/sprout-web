"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "../../api";
import type { Contribution, Goal } from "../../data";
import type { Dictionary } from "../../dictionaries";
import { fill, monthDate, type Formatters } from "../../format";
import { Button, ConfirmDelete, errorText, Field, FormDialog, Skeleton } from "../../ui";
import { useResource } from "../../useResource";
import { amountInput } from "./GoalFields";
import { quiet } from "./styles";

type Action = { kind: "edit" | "delete"; item: Contribution };

export function Contributions({
  scope,
  goal,
  onChange,
  dict,
  f,
}: {
  scope: string;
  goal: Goal;
  onChange: (message: string) => void;
  dict: Dictionary;
  f: Formatters;
}) {
  const text = dict.goalsPage;
  const path = `/scopes/${scope}/goals/${goal.id}/contributions`;
  const { data, error, loading, reload } = useResource<Contribution[]>(path, goal);
  const [action, setAction] = useState<Action>();
  const region = useRef<HTMLDivElement>(null);
  const removed = useRef<string>(undefined);

  useEffect(() => {
    if (!data || !removed.current || data.some((c) => c.month === removed.current)) return;
    removed.current = undefined;
    region.current?.focus();
  }, [data]);

  const month = (value: string) => f.monthYear(monthDate(value));
  const item = action?.item;
  const itemMonth = item ? month(item.month) : "";
  const close = () => setAction(undefined);

  return (
    <div
      ref={region}
      tabIndex={-1}
      role="group"
      aria-label={fill(text.contributionsOf, { name: goal.name })}
      className="mt-3 max-w-xl border-t border-line pt-1"
    >
      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-3 py-2 text-sm font-semibold text-debt">
          <p>{errorText(error, dict)}</p>
          <Button variant="secondary" onClick={reload}>
            {dict.errors.retry}
          </Button>
        </div>
      )}
      {loading && (
        <div role="status" className="py-2">
          <span className="sr-only">{dict.shell.loading}</span>
          <Skeleton className="h-11" />
        </div>
      )}
      {data?.length === 0 && <p className="py-3 text-sm text-muted">{text.noContributions}</p>}
      {!!data?.length && (
        <ul className="divide-y divide-line">
          {data.map((c) => (
            <li key={c.month} className="flex flex-wrap items-center gap-x-4 py-1">
              <span className="min-w-32 flex-1 text-sm">{month(c.month)}</span>
              <span className="text-sm font-bold tabular-nums">{f.money(c.amount)}</span>
              <span className="ml-auto flex gap-1">
                <button
                  type="button"
                  className={quiet}
                  aria-label={`${text.edit}: ${month(c.month)}`}
                  onClick={() => setAction({ kind: "edit", item: c })}
                >
                  {text.edit}
                </button>
                <button
                  type="button"
                  className={quiet}
                  aria-label={`${dict.form.delete}: ${month(c.month)}`}
                  onClick={() => setAction({ kind: "delete", item: c })}
                >
                  {dict.form.delete}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <FormDialog
        open={action?.kind === "edit"}
        onClose={close}
        title={fill(text.editContributionTitle, { month: itemMonth, name: goal.name })}
        dict={dict}
        onSubmit={async (form) => {
          await api(`${path}/${item?.month}`, { method: "PUT", body: { amount: Number(form.get("amount")) } });
          onChange(text.contributionSaved);
        }}
      >
        <Field label={text.amount} name="amount" defaultValue={item?.amount} {...amountInput} />
      </FormDialog>

      <ConfirmDelete
        open={action?.kind === "delete"}
        onClose={close}
        name={fill(text.contributionName, { month: itemMonth, amount: f.money(item?.amount ?? 0) })}
        dict={dict}
        onConfirm={async () => {
          await api(`${path}/${item?.month}`, { method: "DELETE" });
          removed.current = item?.month;
          onChange(text.contributionDeleted);
        }}
      />
    </div>
  );
}
