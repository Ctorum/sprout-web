"use client";

import { useState } from "react";
import type { Goal, Member } from "../../data";
import type { Dictionary } from "../../dictionaries";
import { fill, monthDate, type Formatters } from "../../format";
import { Field, FormError } from "../../ui";

export const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const monthInput = { type: "month", pattern: "[0-9]{4}-(0[1-9]|1[0-2])", placeholder: "2026-01", required: true };
export const amountInput = { type: "number", inputMode: "numeric", min: 1, max: 999999999999, step: 1, required: true } as const;

export function readGoal(form: FormData, splitError: string) {
  const body = {
    name: String(form.get("name")).trim(),
    target: Number(form.get("target")),
    months: Number(form.get("months")),
    start: String(form.get("start")),
  };
  if (!form.has("splittable")) return body;
  if (!form.has("splitOn")) return form.has("hadSplit") ? { ...body, split: {} } : body;
  const split = Object.fromEntries(
    [...form]
      .filter(([key, value]) => key.startsWith("split.") && Number(value) > 0)
      .map(([key, value]) => [key.slice("split.".length), Number(value)]),
  );
  if (Object.values(split).reduce((sum, v) => sum + v, 0) !== 100) throw new FormError(splitError);
  return { ...body, split };
}

export const readContribution = (form: FormData) => ({
  amount: Number(form.get("amount")),
  month: String(form.get("month")),
});

export function GoalFields({
  goal,
  members,
  text,
  f,
}: {
  goal?: Goal;
  members: Member[];
  text: Dictionary["goalsPage"];
  f: Formatters;
}) {
  const first = goal?.history.findIndex((v) => v > 0) ?? -1;
  const firstDate = goal && first >= 0 ? monthDate(goal.start, first) : undefined;

  return (
    <>
      <Field label={text.name} name="name" defaultValue={goal?.name} required pattern=".*\S.*" maxLength={80} autoComplete="off" />
      <Field label={text.target} name="target" defaultValue={goal?.target} {...amountInput} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={text.start} name="start" defaultValue={goal?.start ?? currentMonth()} max={firstDate?.toISOString().slice(0, 7)} {...monthInput} />
        <Field label={text.months} name="months" defaultValue={goal?.months ?? 12} {...amountInput} max={600} />
      </div>
      {firstDate && (
        <p className="-mt-2 text-xs text-muted">{fill(text.startLimit, { date: f.monthYear(firstDate) })}</p>
      )}
      {(members.length > 1 || goal?.split) && <SplitFields split={goal?.split} members={members} text={text} f={f} />}
    </>
  );
}

function SplitFields({
  split,
  members,
  text,
  f,
}: {
  split?: Record<string, number>;
  members: Member[];
  text: Dictionary["goalsPage"];
  f: Formatters;
}) {
  const [on, setOn] = useState(!!split);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      members.map((m, i) => {
        const even = Math.floor(100 / members.length) + (i < 100 % members.length ? 1 : 0);
        return [m.id, String(split ? (split[m.id] ?? 0) : even)];
      }),
    ),
  );
  const total = Object.values(values).reduce((sum, v) => sum + Number(v), 0);

  return (
    <fieldset>
      <legend className="sr-only">{text.split}</legend>
      <input type="hidden" name="splittable" value="1" />
      {split && <input type="hidden" name="hadSplit" value="1" />}
      <Field type="checkbox" label={text.splitToggle} name="splitOn" checked={on} onChange={(e) => setOn(e.target.checked)} />
      {on && (
        <div className="mt-2 flex flex-col gap-3">
          {members.map((m) => (
            <Field
              key={m.id}
              label={fill(text.splitMember, { name: m.name })}
              name={`split.${m.id}`}
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              step={1}
              required
              value={values[m.id]}
              onChange={(e) => setValues((v) => ({ ...v, [m.id]: e.target.value }))}
            />
          ))}
          <p aria-live="polite" className={`text-xs font-bold tabular-nums ${total === 100 ? "text-grow" : "text-debt"}`}>
            {fill(total === 100 ? text.splitTotal : text.splitTotalWrong, { total: f.share(total / 100) })}
          </p>
        </div>
      )}
    </fieldset>
  );
}

export function ContributionFields({ goal, dict, f }: { goal: Goal; dict: Dictionary; f: Formatters }) {
  const { overdue, monthlyNeeded } = goal.progress;
  const now = currentMonth();

  return (
    <>
      <Field
        label={dict.goalsPage.amount}
        name="amount"
        hint={overdue ? undefined : fill(dict.goal.needed, { amount: f.money(monthlyNeeded) })}
        {...amountInput}
      />
      <Field label={dict.goalsPage.month} name="month" defaultValue={now} min={goal.start} max={now} {...monthInput} />
    </>
  );
}
