"use client";

import { useState } from "react";
import { api } from "../../api";
import type { ScopeData } from "../../data";
import { fill } from "../../format";
import { Button, FormDialog } from "../../ui";
import type { SectionProps } from "./Accounts";
import { Amount, Panel } from "./parts";

export function CashCycle({ data, dict, f, reload }: SectionProps & { data: ScopeData }) {
  const text = dict.cashCyclePanel;
  const [open, setOpen] = useState(false);
  const cycle = data.cashCycle;

  return (
    <Panel
      id="cash-cycle-title"
      title={text.title}
      action={
        <Button variant={cycle ? "secondary" : "primary"} onClick={() => setOpen(true)}>
          {cycle ? text.edit : text.set}
        </Button>
      }
    >
      {!cycle ? (
        <p className="mt-2 max-w-[60ch] text-sm text-muted">{text.unset}</p>
      ) : (
        <>
          <p className="mt-2 max-w-[60ch] text-base font-semibold text-pretty">
            {fill(cycle.gapDays > 0 ? text.short : cycle.gapDays < 0 ? text.covered : text.even, {
              days: f.days(Math.abs(cycle.gapDays)),
            })}
          </p>
          <dl className="mt-4 flex flex-col gap-3 text-sm">
            {[
              { label: text.receive, value: cycle.receivableDays, tone: "bg-grow" },
              { label: text.pay, value: cycle.payableDays, tone: "bg-info" },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-muted">{row.label}</dt>
                  <dd className="font-bold tabular-nums">{f.days(row.value)}</dd>
                </div>
                <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-raised">
                  <div
                    className={`h-full origin-left rounded-full transition-transform duration-300 ease-out ${row.tone}`}
                    style={{ transform: `scaleX(${row.value / Math.max(cycle.receivableDays, cycle.payableDays, 1)})` }}
                  />
                </div>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
              <dt className="text-muted">{text.gap}</dt>
              <dd className="font-bold tabular-nums">{f.days(cycle.gapDays)}</dd>
            </div>
            {(cycle.gapDays <= 0 || data.expenses > 0) && (
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <dt className="font-semibold">{text.cashNeeded}</dt>
                <dd className={`text-lg font-extrabold tabular-nums ${cycle.cashNeeded > 0 ? "text-debt" : ""}`}>
                  {f.money(cycle.cashNeeded)}
                </dd>
              </div>
            )}
          </dl>
          {cycle.gapDays > 0 && (
            <p className="mt-1 text-xs text-muted">
              {data.expenses > 0 ? fill(text.estimate, { amount: f.money(data.expenses) }) : text.noExpenses}
            </p>
          )}
        </>
      )}

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={text.formTitle}
        onSubmit={async (form) => {
          await api("/scopes/company/cash-cycle", {
            method: "PATCH",
            body: {
              receivableDays: Number(form.get("receivableDays")),
              payableDays: Number(form.get("payableDays")),
            },
          });
          reload();
        }}
        dict={dict}
      >
        <Amount label={text.receivableLabel} name="receivableDays" max={365} defaultValue={cycle?.receivableDays} />
        <Amount
          label={text.payableLabel}
          name="payableDays"
          max={365}
          defaultValue={cycle?.payableDays}
          hint={text.daysHint}
        />
      </FormDialog>
    </Panel>
  );
}
