"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Chart } from "./Chart";
import type { Goal, Scope } from "./data";
import type { Dictionary, Locale } from "./dictionaries";
import { FlowPanel } from "./FlowPanel";
import { createFormatters, fill, monthDate, type Formatters } from "./format";
import { ArrowUpIcon, CheckIcon, ClockIcon } from "./Icons";
import { PlanPanel } from "./PlanPanel";
import { Rail } from "./Rail";
import { LoadError, Notice, Skeleton } from "./ui";
import { useScopeData } from "./useResource";

const ranges = ["3", "6", "all"] as const;
type Range = (typeof ranges)[number];

const tones = {
  reached: { style: "bg-grow-soft text-grow", Icon: CheckIcon },
  ahead: { style: "bg-grow-soft text-grow", Icon: ArrowUpIcon },
  onTrack: { style: "bg-grow-soft text-grow", Icon: CheckIcon },
  behind: { style: "bg-debt-soft text-debt", Icon: ClockIcon },
  idle: { style: "bg-info-soft text-info", Icon: ClockIcon },
} as const;

function statusOf({ target, history, progress }: Goal, f: Formatters, dict: Dictionary) {
  const { saved, overdue, aheadMonths } = progress;
  if (saved >= target) return { tone: "reached", text: dict.goal.reached } as const;
  if (overdue) return { tone: "behind", text: dict.goal.overdue } as const;
  if (history.length === 0) return { tone: "idle", text: dict.goal.notStarted } as const;
  if (aheadMonths > 0) {
    return { tone: "ahead", text: fill(dict.goal.ahead, { n: f.months(aheadMonths) }) } as const;
  }
  if (aheadMonths < 0) {
    return { tone: "behind", text: fill(dict.goal.behind, { n: f.months(-aheadMonths) }) } as const;
  }
  return { tone: "onTrack", text: dict.goal.onTrack } as const;
}

function nextStep({ target, progress }: Goal, f: Formatters, dict: Dictionary) {
  if (progress.saved >= target) return dict.goal.done;
  if (progress.overdue) {
    return fill(dict.goal.short, {
      amount: f.money(target - progress.saved),
      date: f.monthYear(monthDate(progress.deadline)),
    });
  }
  return fill(dict.goal.needed, { amount: f.money(progress.monthlyNeeded) });
}

function Status({ tone, text }: { tone: keyof typeof tones; text: string }) {
  const { style, Icon } = tones[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap ${style}`}
    >
      <Icon width={14} height={14} strokeWidth={2.5} />
      {text}
    </span>
  );
}

export function Dashboard({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const { scope, data, error, loading, reload } = useScopeData();
  const f = useMemo(() => createFormatters(lang), [lang]);
  const [pickedGoal, setPickedGoal] = useState<Partial<Record<Scope, string>>>({});
  const [range, setRange] = useState<Range>("all");

  if (!data) {
    return (
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-6 text-2xl font-extrabold tracking-tight">{dict.home.title}</h1>
        {error && <LoadError error={error} onRetry={reload} dict={dict} />}
        {loading && (
          <div role="status" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
            <span className="sr-only">{dict.shell.loading}</span>
            <div className="flex min-w-0 flex-col gap-8">
              <Skeleton className="h-[28rem]" />
              <Skeleton className="h-48" />
            </div>
            <Skeleton className="h-96" />
          </div>
        )}
      </div>
    );
  }

  const goals = data.goals;
  const current = goals.find((g) => g.id === pickedGoal[scope]) ?? goals[0];

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight">{dict.home.title}</h1>
        <p className="mt-1 text-sm text-muted">
          {dict.home.netWorth}{" "}
          <span className="font-bold text-fg tabular-nums">{f.money(data.netWorth)}</span>
        </p>
      </div>

      {error && (
        <div className="mb-6">
          <LoadError error={error} onRetry={reload} dict={dict} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-8">
          {goals.length > 0 && <PlanPanel scope={scope} dict={dict} f={f} />}

          {current ? (
            <FocusPanel
              key={`${scope}-${current.id}-${range}`}
              goal={current}
              range={range}
              onRange={setRange}
              dict={dict}
              f={f}
            />
          ) : (
            <Notice title={dict.empty.title} body={dict.empty.body}>
              <Link href={`/${lang}/goals`} className="inline-block py-2 text-sm font-bold text-info underline underline-offset-4">
                {dict.empty.action}
              </Link>
            </Notice>
          )}

          {goals.length > 0 && (
            <section aria-labelledby="goals-title">
              <h2 id="goals-title" className="mb-3 text-base font-bold">
                {dict.goals.title}
              </h2>
              <ul className="flex flex-col gap-2">
                {goals.map((g) => {
                  const selected = g.id === current.id;
                  const status = statusOf(g, f, dict);
                  return (
                    <li key={g.id}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setPickedGoal((p) => ({ ...p, [scope]: g.id }))}
                        className="block w-full rounded-xl border border-line bg-surface px-4 py-3.5 text-left transition-colors duration-150 hover:bg-raised aria-pressed:border-info aria-pressed:bg-raised aria-pressed:py-4"
                      >
                        <span className="flex items-start justify-between gap-3">
                          <span className="min-w-0">
                            <span className="block text-sm font-bold break-words">
                              {g.name}
                            </span>
                            <span className="mt-0.5 block text-xs text-muted">
                              {fill(dict.goal.deadline, { date: f.monthYear(monthDate(g.progress.deadline)) })}
                              {" · "}
                              {fill(dict.goal.progress, {
                                saved: f.money(g.progress.saved),
                                target: f.money(g.target),
                              })}
                            </span>
                          </span>
                          <Status tone={status.tone} text={status.text} />
                        </span>
                        <span className="mt-3 flex items-center gap-3">
                          <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                            <span
                              className="block h-full origin-left rounded-full bg-grow transition-transform duration-300 ease-out"
                              style={{ transform: `scaleX(${Math.min(g.progress.share, 1)})` }}
                            />
                          </span>
                          <span className="w-10 text-right text-sm font-bold tabular-nums">
                            {f.share(g.progress.share)}
                          </span>
                        </span>
                        {selected && (
                          <span className="mt-2.5 block text-xs text-muted">
                            {nextStep(g, f, dict)}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <FlowPanel scope={scope} lang={lang} dict={dict} f={f} />
        </div>

        <Rail data={data} dict={dict} f={f} />
      </div>
    </div>
  );
}

function FocusPanel({
  goal,
  range,
  onRange,
  dict,
  f,
}: {
  goal: Goal;
  range: Range;
  onRange: (r: Range) => void;
  dict: Dictionary;
  f: Formatters;
}) {
  const { history, progress } = goal;
  const start = range === "all" ? 0 : Math.max(history.length - Number(range), 0);
  const visiblePlan = progress.plan.slice(start);
  const visibleDates = visiblePlan.map((_, i) => monthDate(goal.start, start + i));
  const visibleActual = history.slice(start);
  const status = statusOf(goal, f, dict);

  return (
    <section
      aria-labelledby="focus-title"
      className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id="focus-title" className="text-base font-bold">
            {goal.name}
          </h2>
          <p className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums">
            {f.money(progress.saved)}
            <span className="ml-2 text-sm font-medium text-muted">
              {fill(dict.goal.of, { target: f.money(goal.target) })}
            </span>
          </p>
          <div className="mt-2">
            <Status tone={status.tone} text={status.text} />
          </div>
        </div>
        <div
          role="group"
          aria-label={dict.chart.range}
          className="grid grid-cols-3 gap-1 rounded-lg bg-raised p-1"
        >
          {ranges.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={range === r}
              onClick={() => onRange(r)}
              className="min-h-9 min-w-12 rounded-md px-3 text-sm font-semibold text-muted transition-colors duration-150 hover:text-fg aria-pressed:bg-surface aria-pressed:text-fg"
            >
              {r === "3" ? dict.chart.r3 : r === "6" ? dict.chart.r6 : dict.chart.all}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <Chart
          labels={visibleDates.map(f.monthShort)}
          plan={visiblePlan}
          actual={visibleActual}
          max={Math.max(goal.target, ...history)}
          compact={f.compact}
          ariaLabel={dict.chart.label}
          describe={(i) =>
            visibleActual[i] === undefined
              ? fill(dict.chart.planOnly, {
                  month: f.monthYear(visibleDates[i]),
                  plan: f.money(visiblePlan[i]),
                })
              : fill(dict.chart.summary, {
                  month: f.monthYear(visibleDates[i]),
                  actual: f.money(visibleActual[i]),
                  plan: f.money(visiblePlan[i]),
                })
          }
          readout={(i) => (
            <>
              <span className="font-bold">{f.monthYear(visibleDates[i])}</span>
              {visibleActual[i] !== undefined && (
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-1 w-5 rounded-full bg-grow" />
                  <span className="text-muted">{dict.chart.actual}</span>
                  <span className="font-bold tabular-nums">{f.money(visibleActual[i])}</span>
                </span>
              )}
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-0 w-5 border-t-2 border-dashed border-info"
                />
                <span className="text-muted">{dict.chart.plan}</span>
                <span className="font-bold tabular-nums">{f.money(visiblePlan[i])}</span>
              </span>
            </>
          )}
        />
      </div>
    </section>
  );
}
