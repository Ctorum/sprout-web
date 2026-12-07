"use client";

import Link from "next/link";
import type { FlowWindow, Scope } from "./data";
import type { Dictionary, Locale } from "./dictionaries";
import { fill, type Formatters } from "./format";
import { CheckIcon, ClockIcon } from "./Icons";
import { Panel } from "./Panel";
import { useResource } from "./useResource";

const columns = [
  { key: "confirmedIn", label: "confirmed", fill: "bg-grow" },
  {
    key: "expectedIn",
    label: "expected",
    fill: "bg-[repeating-linear-gradient(135deg,var(--grow)_0_2px,transparent_2px_4px)]",
  },
  { key: "out", label: "out", fill: "bg-info" },
] as const;

export function FlowPanel({
  scope,
  lang,
  dict,
  f,
}: {
  scope: Scope;
  lang: Locale;
  dict: Dictionary;
  f: Formatters;
}) {
  const resource = useResource<FlowWindow[]>(`/scopes/${scope}/flow`);
  const t = dict.flowPanel;

  return (
    <Panel title={t.title} resource={resource} dict={dict}>
      {(windows) => {
        const total = { confirmedIn: 0, expectedIn: 0, out: 0 };
        for (const w of windows) for (const { key } of columns) total[key] += w[key];
        const max = Math.max(...windows.flatMap((w) => columns.map(({ key }) => w[key])));

        if (max === 0) {
          return (
            <>
              <p className="mt-2 text-sm text-muted">{t.empty}</p>
              <Link
                href={`/${lang}/debts`}
                className="inline-block py-2 text-sm font-bold text-info underline underline-offset-4"
              >
                {t.action}
              </Link>
            </>
          );
        }

        const uncovered = total.out - total.confirmedIn;
        const VerdictIcon = uncovered > 0 ? ClockIcon : CheckIcon;
        return (
          <>
            <p className="mt-2 flex items-start gap-2 text-sm font-semibold">
              <VerdictIcon
                width={16}
                height={16}
                strokeWidth={2.5}
                className={`mt-0.5 shrink-0 ${uncovered > 0 ? "text-debt" : "text-grow"}`}
              />
              {uncovered > 0 ? fill(t.uncovered, { amount: f.money(uncovered) }) : t.covered}
            </p>
            <div role="group" aria-label={t.title} tabIndex={0} className="mt-4 overflow-x-auto">
              <table className="w-full text-right text-xs tabular-nums sm:text-sm">
                <thead>
                  <tr className="text-xs text-muted">
                    <th scope="col" className="pb-2 text-left font-semibold">
                      {t.period}
                    </th>
                    {columns.map((c) => (
                      <th key={c.key} scope="col" className="pb-2 pl-2 font-semibold sm:pl-5">
                        <span className="inline-flex items-center gap-1.5">
                          <span aria-hidden="true" className={`hidden size-2.5 rounded-xs sm:block ${c.fill}`} />
                          {t[c.label]}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line border-y border-line">
                  {windows.map((w, i) => (
                    <tr key={w.from}>
                      <th scope="row" className="py-3 text-left align-top font-semibold">
                        {f.dayRange(w.from, w.to)}
                        {i === 0 && <span className="block text-xs font-medium text-muted">{t.overdue}</span>}
                      </th>
                      {columns.map((c) => (
                        <td key={c.key} className="py-3 pl-2 align-top whitespace-nowrap sm:pl-5">
                          <span className={w[c.key] ? "font-bold" : "text-muted"}>{f.money(w[c.key])}</span>
                          <span aria-hidden="true" className="mt-1.5 flex h-2 justify-end overflow-hidden rounded-full bg-raised">
                            <span className={c.fill} style={{ width: `${(w[c.key] / max) * 100}%` }} />
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="font-extrabold">
                    <th scope="row" className="pt-3 text-left">
                      {t.total}
                    </th>
                    {columns.map((c) => (
                      <td key={c.key} className="pt-3 pl-2 whitespace-nowrap sm:pl-5">
                        {f.money(total[c.key])}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        );
      }}
    </Panel>
  );
}
