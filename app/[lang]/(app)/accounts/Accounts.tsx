"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../api";
import type { Account, ScopeData } from "../../data";
import type { Dictionary, Locale } from "../../dictionaries";
import { createFormatters, fill, type Formatters } from "../../format";
import { CardIcon } from "../../Icons";
import { Button, FormDialog, LoadError, Select, Skeleton } from "../../ui";
import { useScope } from "../../store";
import { useScopeData } from "../../useResource";
import { CashCycle } from "./CashCycle";
import { Household } from "./Household";
import { NetWorth } from "./NetWorth";
import {
  Amount,
  BankIcon,
  CashIcon,
  EditIcon,
  IconButton,
  NameField,
  Panel,
  SavingsIcon,
  TrashIcon,
  useRemoval,
} from "./parts";

const kinds = { checking: BankIcon, savings: SavingsIcon, cash: CashIcon, card: CardIcon } as const;

export type SectionProps = { dict: Dictionary; f: Formatters; reload: () => void };

export function Accounts({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const scope = useScope();
  const [membership, setMembership] = useState({ epoch: 0, message: "" });
  const status = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (membership.message) status.current?.focus();
  }, [membership]);

  return (
    <div className="mx-auto max-w-7xl">
      <h1 className="text-2xl font-extrabold tracking-tight">{dict.accountsPage.title}</h1>
      {scope === "household" && membership.message && (
        <p
          ref={status}
          role="status"
          tabIndex={-1}
          className="mt-3 rounded-lg bg-grow-soft px-3 py-2.5 text-sm font-semibold text-grow"
        >
          {membership.message}
        </p>
      )}
      <Content
        key={`${scope}-${membership.epoch}`}
        lang={lang}
        dict={dict}
        onMembership={(message) => setMembership((m) => ({ epoch: m.epoch + 1, message }))}
      />
    </div>
  );
}

function Content({
  lang,
  dict,
  onMembership,
}: {
  lang: Locale;
  dict: Dictionary;
  onMembership: (message: string) => void;
}) {
  const { scope, data, error, loading, reload } = useScopeData();
  const f = useMemo(() => createFormatters(lang), [lang]);

  if (!data) {
    return (
      <div className="mt-6">
        {error && <LoadError error={error} onRetry={reload} dict={dict} />}
        {loading && (
          <div role="status" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
            <span className="sr-only">{dict.shell.loading}</span>
            <Skeleton className="h-80" />
            <Skeleton className="h-96" />
          </div>
        )}
      </div>
    );
  }

  const total = data.accounts.reduce((sum, a) => sum + a.balance, 0);
  const shared = { dict, f, reload };

  return (
    <>
      <p className="mt-1 text-sm text-muted">
        {dict.accountsPage.total} <span className="font-bold text-fg tabular-nums">{f.money(total)}</span>
      </p>
      {error && (
        <div className="mt-6">
          <LoadError error={error} onRetry={reload} dict={dict} />
        </div>
      )}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6">
          {scope === "company" && <CashCycle data={data} {...shared} />}
          <AccountList accounts={data.accounts} {...shared} />
          {scope === "household" && <Household onMembership={onMembership} {...shared} />}
        </div>
        <div className="min-w-0 divide-y divide-line rounded-2xl border border-line bg-surface">
          <Cashflow data={data} {...shared} />
          <NetWorth history={data.netWorthHistory} accountsTotal={total} {...shared} />
        </div>
      </div>
    </>
  );
}

function AccountList({ accounts, dict, f, reload }: SectionProps & { accounts: Account[] }) {
  const scope = useScope();
  const text = dict.accountsPage;
  const [editing, setEditing] = useState<Account | "new">();
  const removal = useRemoval<Account>();
  const current = editing === "new" ? undefined : editing;
  const base = `/scopes/${scope}/accounts`;

  async function save(form: FormData) {
    await api(current ? `${base}/${current.id}` : base, {
      method: current ? "PATCH" : "POST",
      body: { name: String(form.get("name")).trim(), kind: form.get("kind"), balance: Number(form.get("balance")) },
    });
    reload();
  }

  return (
    <Panel
      id="accounts-title"
      title={text.listTitle}
      headingRef={removal.headingRef}
      action={
        accounts.length > 0 && (
          <Button variant="secondary" onClick={() => setEditing("new")}>
            {text.addAccount}
          </Button>
        )
      }
    >
      {accounts.length === 0 ? (
        <>
          <p className="mt-2 max-w-[60ch] text-sm text-muted">{text.noAccounts}</p>
          <Button className="mt-4" onClick={() => setEditing("new")}>
            {text.addAccount}
          </Button>
        </>
      ) : (
        <ul className="@container mt-2 divide-y divide-line">
          {accounts.map((account) => {
            const Icon = kinds[account.kind];
            const owed = account.balance < 0;
            return (
              <li key={account.id} className="flex flex-wrap items-center gap-x-3 py-3 @md:flex-nowrap">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-info-soft text-info">
                  <Icon width={18} height={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold break-words">{account.name}</p>
                  <p className="text-xs text-muted">
                    {text.kinds[account.kind]}
                    {owed && <span className="font-bold text-debt"> · {text.negative}</span>}
                  </p>
                </div>
                <p className={`text-sm font-bold tabular-nums ${owed ? "text-debt" : ""}`}>
                  {f.money(account.balance)}
                </p>
                <div className="flex w-full justify-end @md:w-auto">
                  <IconButton label={fill(text.edit, { name: account.name })} onClick={() => setEditing(account)}>
                    <EditIcon />
                  </IconButton>
                  <IconButton label={fill(text.remove, { name: account.name })} onClick={() => removal.ask(account)}>
                    <TrashIcon />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <FormDialog
        open={editing !== undefined}
        onClose={() => setEditing(undefined)}
        title={current ? fill(text.edit, { name: current.name }) : text.addAccount}
        onSubmit={save}
        dict={dict}
      >
        <NameField label={text.name} name="name" defaultValue={current?.name} />
        <Select label={text.kind} name="kind" defaultValue={current?.kind ?? "checking"}>
          {Object.entries(text.kinds).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Amount
          label={text.balance}
          name="balance"
          min={-999999999999}
          defaultValue={current?.balance}
          hint={text.balanceHint}
        />
      </FormDialog>

      <FormDialog
        open={removal.target !== undefined}
        onClose={removal.close}
        title={fill(dict.form.deleteTitle, { name: removal.target?.name ?? "" })}
        submitLabel={dict.form.delete}
        onSubmit={() =>
          removal.confirm(async () => {
            await api(`${base}/${removal.target?.id}`, { method: "DELETE" });
            reload();
          })
        }
        dict={dict}
        danger
      >
        <p className="text-sm text-muted">
          {fill(text.deleteAccountBody, { amount: f.money(removal.target?.balance ?? 0) })}
        </p>
      </FormDialog>
    </Panel>
  );
}

function Cashflow({ data, dict, f, reload }: SectionProps & { data: ScopeData }) {
  const scope = useScope();
  const text = dict.accountsPage;
  const [open, setOpen] = useState(false);
  const { income, expenses } = data;
  const max = Math.max(income, expenses, 1);
  const unset = income === 0 && expenses === 0;
  const rows = [
    { label: text.income, value: income, tone: "bg-grow" },
    { label: text.expenses, value: expenses, tone: "bg-info" },
  ];

  return (
    <Panel
      id="cashflow-title"
      title={text.monthTitle}
      className=""
      action={
        <Button variant="secondary" onClick={() => setOpen(true)}>
          {unset ? text.setCashflow : text.editCashflow}
        </Button>
      }
    >
      {unset ? (
        <p className="mt-2 text-sm text-muted">{text.noCashflow}</p>
      ) : (
        <dl className="mt-3 flex flex-col gap-3 text-sm">
          {rows.map((row) => (
            <div key={row.label}>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">{row.label}</dt>
                <dd className="font-bold tabular-nums">{f.money(row.value)}</dd>
              </div>
              <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-raised">
                <div
                  className={`h-full origin-left rounded-full transition-transform duration-300 ease-out ${row.tone}`}
                  style={{ transform: `scaleX(${row.value / max})` }}
                />
              </div>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
            <dt className="font-semibold">{text.leftOver}</dt>
            <dd className={`text-lg font-extrabold tabular-nums ${income < expenses ? "text-debt" : ""}`}>
              {f.signedMoney(income - expenses)}
            </dd>
          </div>
        </dl>
      )}
      {scope === "household" && <p className="mt-3 text-xs text-muted">{text.householdCashflowHint}</p>}

      <FormDialog
        open={open}
        onClose={() => setOpen(false)}
        title={text.monthTitle}
        onSubmit={async (form) => {
          await api(`/scopes/${scope}/cashflow`, {
            method: "PATCH",
            body: { income: Number(form.get("income")), expenses: Number(form.get("expenses")) },
          });
          reload();
        }}
        dict={dict}
      >
        <Amount label={text.income} name="income" defaultValue={income} />
        <Amount label={text.expenses} name="expenses" defaultValue={expenses} />
      </FormDialog>
    </Panel>
  );
}
