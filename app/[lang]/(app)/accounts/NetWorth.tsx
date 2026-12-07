"use client";

import { useState } from "react";
import { api } from "../../api";
import type { NetWorthPoint } from "../../data";
import { fill } from "../../format";
import { Button, Field, FormDialog } from "../../ui";
import { useScope } from "../../store";
import type { SectionProps } from "./Accounts";
import { Amount, Panel } from "./parts";

const recent = 6;

function localToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function NetWorth({
  history,
  accountsTotal,
  dict,
  f,
  reload,
}: SectionProps & { history: NetWorthPoint[]; accountsTotal: number }) {
  const scope = useScope();
  const text = dict.accountsPage;
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [all, setAll] = useState(false);
  const newest = [...history].sort((a, b) => b.date.localeCompare(a.date));
  const latest = newest[0];
  const replaced = history.find((p) => p.date === date);
  const day = new Intl.DateTimeFormat(dict.accountsPage.locale, { dateStyle: "medium", timeZone: "UTC" });
  const formatDay = (value: string) => day.format(new Date(value));

  return (
    <Panel
      id="networth-title"
      title={text.netWorthTitle}
      className=""
      action={
        <Button
          variant="secondary"
          onClick={() => {
            setDate(localToday());
            setOpen(true);
          }}
        >
          {text.record}
        </Button>
      }
    >
      {!latest ? (
        <p className="mt-2 text-sm text-muted">{text.noHistory}</p>
      ) : (
        <>
          <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums">{f.money(latest.value)}</p>
          <p className="text-xs text-muted">{fill(text.asOf, { date: formatDay(latest.date) })}</p>
          {history.length > 1 && <Trend points={newest} />}
          <table className="mt-3 w-full text-sm">
            <caption className="sr-only">{text.historyCaption}</caption>
            <thead>
              <tr className="text-xs text-muted">
                <th scope="col" className="py-1 text-left font-semibold">
                  {text.date}
                </th>
                <th scope="col" className="py-1 text-right font-semibold">
                  {text.value}
                </th>
                <th scope="col" className="py-1 text-right font-semibold">
                  {text.change}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line border-t border-line tabular-nums">
              {(all ? newest : newest.slice(0, recent)).map((point, i) => {
                const previous = newest[i + 1];
                const delta = previous ? point.value - previous.value : 0;
                return (
                  <tr key={point.date}>
                    <th scope="row" className="py-2 text-left font-medium text-muted">
                      {formatDay(point.date)}
                    </th>
                    <td className="py-2 pl-2 text-right font-bold">{f.money(point.value)}</td>
                    <td
                      className={`py-2 pl-2 text-right text-xs font-semibold ${delta > 0 ? "text-grow" : delta < 0 ? "text-debt" : "text-muted"}`}
                    >
                      {delta === 0 ? "–" : f.signedMoney(delta)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {history.length > recent && (
            <button
              type="button"
              aria-expanded={all}
              onClick={() => setAll(!all)}
              className="mt-2 min-h-11 text-sm font-bold text-info underline underline-offset-4"
            >
              {all ? text.showRecent : fill(text.showAll, { n: String(history.length) })}
            </button>
          )}
        </>
      )}

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={text.record}
        onSubmit={async (form) => {
          await api(`/scopes/${scope}/networth/snapshots`, {
            method: "POST",
            body: { value: Number(form.get("value")), date: form.get("date") },
          });
          reload();
        }}
        errors={{ 400: text.badSnapshot }}
        dict={dict}
      >
        <Amount
          label={text.value}
          name="value"
          min={-999999999999}
          hint={fill(text.valueHint, { amount: f.money(accountsTotal) })}
        />
        <Field
          label={text.date}
          type="date"
          name="date"
          required
          min="1900-01-01"
          max={localToday()}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <p aria-live="polite" className="text-sm font-semibold text-info empty:hidden">
          {replaced && fill(text.replaces, { amount: f.money(replaced.value) })}
        </p>
      </FormDialog>
    </Panel>
  );
}

function Trend({ points }: { points: NetWorthPoint[] }) {
  const ordered = [...points].reverse();
  const from = Date.parse(ordered[0].date);
  const span = Date.parse(points[0].date) - from || 1;
  const low = Math.min(0, ...points.map((p) => p.value));
  const high = Math.max(0, ...points.map((p) => p.value));
  const y = (v: number) => 62 - ((v - low) / (high - low || 1)) * 60;
  const line = ordered
    .map((p, i) => `${i ? "L" : "M"}${(((Date.parse(p.date) - from) / span) * 300).toFixed(1)} ${y(p.value).toFixed(1)}`)
    .join(" ");

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 64"
      preserveAspectRatio="none"
      className="mt-4 h-16 w-full overflow-visible"
    >
      <line x1="0" x2="300" y1={y(0)} y2={y(0)} className="stroke-line" vectorEffect="non-scaling-stroke" />
      <path
        d={line}
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className="stroke-grow"
      />
    </svg>
  );
}
