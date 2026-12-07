"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { api } from "../../api";
import type { Goal, Member } from "../../data";
import type { Dictionary, Locale } from "../../dictionaries";
import { createFormatters, fill, monthDate, type Formatters } from "../../format";
import { ArrowUpIcon, CheckIcon, ChevronDownIcon, ClockIcon } from "../../Icons";
import { useScope } from "../../store";
import { Button, ConfirmDelete, FormDialog, LoadError, Notice, Skeleton } from "../../ui";
import { useScopeData } from "../../useResource";
import { Contributions } from "./Contributions";
import { ContributionFields, currentMonth, GoalFields, readContribution, readGoal } from "./GoalFields";
import { quiet } from "./styles";

type Action = { kind: "create" } | { kind: "edit" | "contribute" | "delete"; goal: Goal };

export function Goals({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const scope = useScope();
  return <ScopeGoals key={scope} lang={lang} dict={dict} />;
}

function ScopeGoals({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const { scope, data, error, loading, reload } = useScopeData();
  const f = useMemo(() => createFormatters(lang), [lang]);
  const [action, setAction] = useState<Action>();
  const [announcement, setAnnouncement] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const removed = useRef<string>(undefined);
  const text = dict.goalsPage;

  useEffect(() => {
    if (!data || !removed.current || data.goals.some((g) => g.id === removed.current)) return;
    removed.current = undefined;
    heading.current?.focus();
  }, [data]);

  const close = () => setAction(undefined);
  const goal = action && "goal" in action ? action.goal : undefined;
  const members = data?.members ?? [];

  function changed(message: string) {
    setAnnouncement(message);
    reload();
  }

  async function save(path: string, method: "POST" | "PATCH" | "DELETE", done: string, body?: unknown) {
    setAnnouncement("");
    await api(`/scopes/${scope}/goals${path}`, { method, body });
    changed(done);
  }

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 ref={heading} tabIndex={-1} className="text-2xl font-extrabold tracking-tight">
          {text.title}
        </h1>
        {!!data?.goals.length && <Button onClick={() => setAction({ kind: "create" })}>{text.create}</Button>}
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>

      {error && (
        <div className="mb-6">
          <LoadError error={error} onRetry={reload} dict={dict} />
        </div>
      )}

      {loading && (
        <div role="status" className="flex flex-col gap-4">
          <span className="sr-only">{dict.shell.loading}</span>
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      )}

      {data && data.goals.length === 0 && (
        <Notice title={text.emptyTitle} body={text.emptyBody}>
          <Button onClick={() => setAction({ kind: "create" })}>{text.create}</Button>
        </Notice>
      )}

      {!!data?.goals.length && (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {data.goals.map((g) => (
            <GoalRow
              key={g.id}
              scope={scope}
              goal={g}
              members={members}
              onAction={setAction}
              onChange={changed}
              dict={dict}
              f={f}
            />
          ))}
        </ul>
      )}

      <FormDialog
        open={action?.kind === "create" || action?.kind === "edit"}
        onClose={close}
        title={goal ? fill(text.editTitle, { name: goal.name }) : text.create}
        submitLabel={goal ? dict.form.save : text.createSubmit}
        dict={dict}
        onSubmit={(form) => {
          const body = readGoal(form, text.splitError);
          return goal
            ? save(`/${goal.id}`, "PATCH", text.saved, body)
            : save("", "POST", text.saved, body);
        }}
      >
        <GoalFields goal={goal} members={members} text={text} f={f} />
      </FormDialog>

      <FormDialog
        open={action?.kind === "contribute"}
        onClose={close}
        title={fill(text.contributeTitle, { name: goal?.name ?? "" })}
        submitLabel={text.contributeSubmit}
        dict={dict}
        errors={{ 409: text.monthTaken }}
        onSubmit={(form) =>
          save(`/${goal?.id}/contributions`, "POST", text.contributed, readContribution(form))
        }
      >
        {goal && <ContributionFields goal={goal} dict={dict} f={f} />}
      </FormDialog>

      <ConfirmDelete
        open={action?.kind === "delete"}
        onClose={close}
        name={goal?.name ?? ""}
        dict={dict}
        onConfirm={async () => {
          await save(`/${goal?.id}`, "DELETE", text.deleted);
          removed.current = goal?.id;
        }}
      />
    </div>
  );
}

const tones = {
  good: "bg-grow-soft text-grow",
  late: "bg-debt-soft text-debt",
  idle: "bg-info-soft text-info",
};

function statusOf({ target, history, progress }: Goal, f: Formatters, dict: Dictionary) {
  const { saved, overdue, aheadMonths } = progress;
  if (saved >= target) return { tone: tones.good, Icon: CheckIcon, text: dict.goal.reached };
  if (overdue) return { tone: tones.late, Icon: ClockIcon, text: dict.goal.overdue };
  if (history.length === 0) return { tone: tones.idle, Icon: ClockIcon, text: dict.goal.notStarted };
  if (aheadMonths > 0) {
    return { tone: tones.good, Icon: ArrowUpIcon, text: fill(dict.goal.ahead, { n: f.months(aheadMonths) }) };
  }
  if (aheadMonths < 0) {
    return { tone: tones.late, Icon: ClockIcon, text: fill(dict.goal.behind, { n: f.months(-aheadMonths) }) };
  }
  return { tone: tones.good, Icon: CheckIcon, text: dict.goal.onTrack };
}

const monthIndex = (month: string) => {
  const [year, index] = month.split("-").map(Number);
  return year * 12 + index;
};

function Fact({ label, value, note, late }: { label: string; value: string; note?: string; late?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-bold break-words tabular-nums">{value}</dd>
      {note && (
        <dd className={`mt-0.5 flex items-start gap-1 text-xs ${late ? "font-bold text-debt" : "text-muted"}`}>
          {late && <ClockIcon width={14} height={14} strokeWidth={2.5} className="mt-px shrink-0" />}
          {note}
        </dd>
      )}
    </div>
  );
}

function Projection({ goal, dict, f }: { goal: Goal; dict: Dictionary; f: Formatters }) {
  const text = dict.goalsPage;
  const { target, progress, history, start } = goal;
  const { saved, deadline, arrival, skipArrival, overdue, monthlyNeeded } = progress;
  const month = (value: string) => f.monthYear(monthDate(value));

  if (saved >= target) {
    return (
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
        <Fact label={text.deadline} value={month(deadline)} />
        {arrival && <Fact label={dict.goal.reached} value={month(arrival)} />}
      </dl>
    );
  }

  const slip = arrival ? monthIndex(arrival) - monthIndex(deadline) : 0;

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
      <Fact
        label={text.deadline}
        value={month(deadline)}
        note={overdue ? text.passed : undefined}
        late={overdue}
      />
      {overdue ? (
        <Fact label={text.missing} value={f.money(target - saved)} />
      ) : (
        <Fact label={text.monthly} value={f.money(monthlyNeeded)} />
      )}
      {arrival ? (
        <Fact
          label={text.arrival}
          value={month(arrival)}
          note={
            slip > 0
              ? fill(text.afterDeadline, { n: f.months(slip) })
              : slip < 0
                ? fill(text.beforeDeadline, { n: f.months(-slip) })
                : text.onDeadline
          }
          late={slip > 0}
        />
      ) : (
        <Fact
          label={text.arrival}
          value={text.noProjection}
          note={
            start > currentMonth()
              ? fill(text.startsIn, { date: month(start) })
              : history.some((v) => v > 0)
                ? text.stalled
                : text.noContributions
          }
        />
      )}
      {arrival && skipArrival && (
        <Fact
          label={text.skip}
          value={month(skipArrival)}
          note={fill(text.later, { n: f.months(monthIndex(skipArrival) - monthIndex(arrival)) })}
        />
      )}
    </dl>
  );
}

function GoalRow({
  scope,
  goal,
  members,
  onAction,
  onChange,
  dict,
  f,
}: {
  scope: string;
  goal: Goal;
  members: Member[];
  onAction: (action: Action) => void;
  onChange: (message: string) => void;
  dict: Dictionary;
  f: Formatters;
}) {
  const text = dict.goalsPage;
  const { progress, split, name } = goal;
  const status = statusOf(goal, f, dict);
  const unfinished = progress.saved < goal.target;
  const shares = members.filter((m) => split?.[m.id]);
  const [open, setOpen] = useState(false);
  const listId = useId();

  return (
    <li className="p-5 sm:p-6">
      <div className="grid gap-x-10 gap-y-5 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h2 className="min-w-0 text-base font-bold break-words">{name}</h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap ${status.tone}`}
            >
              <status.Icon width={14} height={14} strokeWidth={2.5} />
              {status.text}
            </span>
          </div>
          <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums">
            {f.money(progress.saved)}
            <span className="ml-2 text-sm font-medium text-muted">
              {fill(dict.goal.of, { target: f.money(goal.target) })}
            </span>
          </p>
          <div className="mt-3 flex items-center gap-3">
            <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-line">
              <span
                className="block h-full origin-left rounded-full bg-grow transition-transform duration-300 ease-out"
                style={{ transform: `scaleX(${Math.min(progress.share, 1)})` }}
              />
            </span>
            <span className="min-w-10 text-right text-sm font-bold tabular-nums">{f.share(progress.share)}</span>
          </div>
          {shares.length > 0 && (
            <ul aria-label={text.split} className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
              {shares.map((m) => (
                <li key={m.id} className="min-w-0 break-words">
                  <span className="font-bold text-fg">{m.name}</span> {f.share(split![m.id] / 100)}
                  {unfinished &&
                    ` · ${fill(text.perMonth, { amount: f.money((progress.monthlyNeeded * split![m.id]) / 100) })}`}
                </li>
              ))}
            </ul>
          )}
        </div>

        <Projection goal={goal} dict={dict} f={f} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {unfinished && goal.start <= currentMonth() && (
          <Button
            variant="secondary"
            aria-label={`${text.contribute}: ${name}`}
            onClick={() => onAction({ kind: "contribute", goal })}
          >
            {text.contribute}
          </Button>
        )}
        <button
          type="button"
          className={quiet}
          aria-label={`${text.contributions}: ${name}`}
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(!open)}
        >
          {text.contributions}
          <ChevronDownIcon
            width={16}
            height={16}
            className={`ml-1 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
          />
        </button>
        <div className="ml-auto flex gap-1">
          <button
            type="button"
            className={quiet}
            aria-label={`${text.edit}: ${name}`}
            onClick={() => onAction({ kind: "edit", goal })}
          >
            {text.edit}
          </button>
          <button
            type="button"
            className={quiet}
            aria-label={`${dict.form.delete}: ${name}`}
            onClick={() => onAction({ kind: "delete", goal })}
          >
            {dict.form.delete}
          </button>
        </div>
      </div>

      <div id={listId} hidden={!open}>
        {open && <Contributions scope={scope} goal={goal} onChange={onChange} dict={dict} f={f} />}
      </div>
    </li>
  );
}
