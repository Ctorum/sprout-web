"use client";

import type { Plan, Scope } from "./data";
import type { Dictionary } from "./dictionaries";
import { fill, type Formatters } from "./format";
import { CheckIcon, ClockIcon } from "./Icons";
import { Panel } from "./Panel";
import { useResource } from "./useResource";

function outcome({ needed, funded, monthsSlip }: Plan["goals"][number], f: Formatters, dict: Dictionary) {
  const t = dict.planPanel;
  if (funded >= needed) return { text: t.full, style: "bg-grow-soft text-grow", Icon: CheckIcon };
  const style = "bg-debt-soft text-debt";
  if (monthsSlip === null) return { text: t.nothing, style, Icon: ClockIcon };
  if (monthsSlip === 0) return { text: t.onTime, style: "bg-info-soft text-info", Icon: ClockIcon };
  return { text: fill(t.late, { n: f.months(monthsSlip) }), style, Icon: ClockIcon };
}

export function PlanPanel({ scope, dict, f }: { scope: Scope; dict: Dictionary; f: Formatters }) {
  const resource = useResource<Plan>(`/scopes/${scope}/plan`);
  const t = dict.planPanel;

  return (
    <Panel title={t.title} resource={resource} dict={dict}>
      {({ surplus, needed, gap, goals }) => {
        if (goals.length === 0) {
          return (
            <p className="mt-2 text-sm text-muted">
              {t.empty}
              {surplus > 0 && ` ${fill(t.leftOver, { amount: f.money(surplus) })}`}
            </p>
          );
        }
        const VerdictIcon = gap > 0 ? ClockIcon : CheckIcon;
        return (
          <>
            <p className="mt-2 flex items-start gap-2.5 text-2xl font-extrabold tracking-tight text-balance tabular-nums">
              <VerdictIcon
                width={22}
                height={22}
                strokeWidth={2.5}
                className={`mt-1 shrink-0 ${gap > 0 ? "text-debt" : "text-grow"}`}
              />
              {gap > 0 ? fill(t.short, { amount: f.money(gap) }) : t.covered}
            </p>
            <p className="mt-1 text-sm text-muted">
              {fill(surplus < 0 ? t.deficit : t.summary, {
                surplus: f.money(Math.abs(surplus)),
                needed: f.money(needed),
              })}
            </p>
            <p className="mt-5 text-xs text-muted">{t.order}</p>
            <ol className="mt-1 divide-y divide-line">
              {goals.map((goal) => {
                const { text, style, Icon } = outcome(goal, f, dict);
                return (
                  <li key={goal.id} className="py-3 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                      <p className="min-w-0 text-sm font-bold break-words">{goal.name}</p>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${style}`}
                      >
                        <Icon width={14} height={14} strokeWidth={2.5} />
                        {text}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span aria-hidden="true" className="h-2 min-w-32 flex-1 overflow-hidden rounded-full bg-line">
                        <span
                          className="block h-full origin-left rounded-full bg-grow"
                          style={{ transform: `scaleX(${goal.needed > 0 ? goal.funded / goal.needed : 1})` }}
                        />
                      </span>
                      <span className="text-xs text-muted tabular-nums">
                        {fill(t.amount, { funded: f.money(goal.funded), needed: f.money(goal.needed) })}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        );
      }}
    </Panel>
  );
}
