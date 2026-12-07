"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError } from "../../api";
import type { Entry, Scope } from "../../data";
import type { Dictionary, Locale } from "../../dictionaries";
import { createFormatters, fill, type Formatters } from "../../format";
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, ClockIcon, TrendIcon } from "../../Icons";
import { useScope } from "../../store";
import { Button, ConfirmDelete, errorText, Field, FormDialog, LoadError, Notice, Select, Skeleton } from "../../ui";
import { useResource } from "../../useResource";

const kinds = ["debt", "credit", "invest"] as const;
type Kind = Entry["kind"];

const kindIcons = { debt: ArrowDownIcon, credit: ArrowUpIcon, invest: TrendIcon } as const;

const soonDays = 30;

const quiet =
  "min-h-11 rounded-lg px-2 text-sm sm:px-3 font-semibold text-muted transition-colors duration-150 hover:bg-raised hover:text-fg";

const total = (entries: Entry[]) => entries.reduce((sum, e) => sum + e.amount, 0);

function group(entries: Entry[]) {
  const open = entries.filter((e) => !e.settled);
  return {
    open,
    overdue: open.filter((e) => e.inDays < 0),
    soon: open.filter((e) => e.inDays >= 0 && e.inDays <= soonDays),
    later: open.filter((e) => e.inDays > soonDays),
    settled: entries.filter((e) => e.settled).reverse(),
  };
}

type Editing = { entry?: Entry };

export function Entries({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const scope = useScope();
  return <ScopeEntries key={scope} scope={scope} lang={lang} dict={dict} />;
}

function ScopeEntries({ scope, lang, dict }: { scope: Scope; lang: Locale; dict: Dictionary }) {
  const t = dict.debtsPage;
  const base = `/scopes/${scope}/entries`;
  const { data, error, loading, reload } = useResource<Entry[]>(base);
  const f = useMemo(() => createFormatters(lang), [lang]);
  const date = useMemo(
    () => new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }),
    [lang],
  );
  const [kind, setKind] = useState<Kind>("debt");
  const [editing, setEditing] = useState<Editing>();
  const [deleting, setDeleting] = useState<Entry>();
  const [announcement, setAnnouncement] = useState("");
  const [failure, setFailure] = useState<{ id: string; error: unknown }>();
  const busy = useRef(new Set<string>());
  const focusNext = useRef<string>(undefined);
  const addRef = useRef<HTMLButtonElement>(null);
  const settledRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const id = focusNext.current;
    if (!id) return;
    focusNext.current = undefined;
    const target = document.getElementById(id);
    target?.focus();
    if (target && document.activeElement === target) return;
    (settledRef.current ?? addRef.current)?.focus();
  }, [data]);

  async function change(entry: Entry, body: Partial<Entry>, message: string, focusId: string) {
    if (busy.current.has(entry.id)) return;
    busy.current.add(entry.id);
    setFailure(undefined);
    setAnnouncement("");
    try {
      await api(`${base}/${entry.id}`, { method: "PATCH", body });
      focusNext.current = focusId;
      setAnnouncement(fill(message, { name: entry.name }));
      reload();
    } catch (error) {
      setFailure({ id: entry.id, error });
      if (error instanceof ApiError && error.status === 404) reload();
    }
    busy.current.delete(entry.id);
  }

  async function save(form: FormData) {
    const entry = editing?.entry;
    const nextKind = form.get("kind") as Kind;
    const body = {
      name: String(form.get("name")).trim(),
      amount: Number(form.get("amount")),
      kind: nextKind,
      dueDate: form.get("dueDate"),
      confirmed: nextKind === "credit" && form.has("confirmed"),
    };
    const saved = await api<Entry>(entry ? `${base}/${entry.id}` : base, {
      method: entry ? "PATCH" : "POST",
      body,
    });
    focusNext.current = `edit-${saved.id}`;
    setKind(nextKind);
    setFailure(undefined);
    setAnnouncement(fill(t.saved, { name: body.name }));
    reload();
  }

  async function remove() {
    if (!deleting) return;
    await api(`${base}/${deleting.id}`, { method: "DELETE" });
    focusNext.current = "add-entry";
    setAnnouncement(fill(t.deleted, { name: deleting.name }));
    reload();
  }

  const shown = data?.filter((e) => e.kind === kind) ?? [];
  const groups = group(shown);
  const words = t.kinds[kind];

  const rows = (entries: Entry[]) => (
    <ul className="divide-y divide-line">
      {entries.map((entry) => (
        <Row
          key={entry.id}
          entry={entry}
          dict={dict}
          f={f}
          date={date.format(new Date(entry.dueDate))}
          failure={failure?.id === entry.id ? errorText(failure.error, dict) : undefined}
          onSettle={() =>
            change(
              entry,
              { settled: !entry.settled },
              entry.settled ? t.reopened : words.done,
              `settle-${entry.id}`,
            )
          }
          onConfirm={() =>
            change(
              entry,
              { confirmed: !entry.confirmed },
              entry.confirmed ? t.unconfirmed : t.confirmedDone,
              `confirm-${entry.id}`,
            )
          }
          onEdit={() => setEditing({ entry })}
          onDelete={() => setDeleting(entry)}
        />
      ))}
    </ul>
  );

  return (
    <div className="mx-auto max-w-7xl">
      <div className="max-w-4xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight">{t.title}</h1>
          <Button id="add-entry" ref={addRef} onClick={() => setEditing({})} disabled={!data}>
            {t.add}
          </Button>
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
            <Skeleton className="h-12" />
            <Skeleton className="h-72" />
          </div>
        )}

        {data && (
          <>
            <div role="group" aria-label={t.filter} className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-surface p-1 sm:inline-grid sm:min-w-96">
              {kinds.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => setKind(k)}
                  className="min-h-11 rounded-lg px-2 text-sm font-semibold text-muted transition-colors duration-150 hover:text-fg aria-pressed:bg-raised aria-pressed:text-fg aria-pressed:ring-1 aria-pressed:ring-muted"
                >
                  {t.kinds[k].tab}
                  <span className="ml-1.5 tabular-nums">{data.filter((e) => e.kind === k && !e.settled).length}</span>
                </button>
              ))}
            </div>

            {shown.length === 0 ? (
              <Notice title={words.emptyTitle} body={words.emptyBody}>
                <Button onClick={() => setEditing({})}>{words.add}</Button>
              </Notice>
            ) : (
              <>
                <dl className="mb-5 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                  <Total label={words.open} value={f.money(total(groups.open))} />
                  <Total label={t.overdue} value={f.money(total(groups.overdue))} alert={groups.overdue.length > 0} />
                  <Total label={t.soon} value={f.money(total(groups.soon))} />
                </dl>

                <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
                  {groups.open.length === 0 && <p className="p-5 text-sm text-muted">{words.clear}</p>}
                  {(["overdue", "soon", "later"] as const).map(
                    (section) =>
                      groups[section].length > 0 && (
                        <section key={section} aria-labelledby={`section-${section}`} className="px-4 pt-4 pb-1 sm:px-5">
                          <h2
                            id={`section-${section}`}
                            className={`flex items-center gap-2 text-base font-bold ${section === "overdue" ? "text-debt" : ""}`}
                          >
                            {section === "overdue" && <ClockIcon width={18} height={18} />}
                            {t[section]}
                          </h2>
                          {rows(groups[section])}
                        </section>
                      ),
                  )}
                  {groups.settled.length > 0 && (
                    <details className="px-4 py-1 sm:px-5">
                      <summary
                        ref={settledRef}
                        className="min-h-11 cursor-pointer py-3 text-base font-bold text-muted hover:text-fg"
                      >
                        {words.settled} ({groups.settled.length})
                      </summary>
                      {rows(groups.settled)}
                    </details>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>

      <FormDialog
        open={!!editing}
        onClose={() => setEditing(undefined)}
        title={editing?.entry ? fill(t.editTitle, { name: editing.entry.name }) : t.add}
        onSubmit={save}
        dict={dict}
      >
        <EntryFields entry={editing?.entry} kind={kind} dict={dict} />
      </FormDialog>

      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(undefined)}
        name={deleting?.name ?? ""}
        onConfirm={remove}
        dict={dict}
      />
    </div>
  );
}

function Total({ label, value, alert }: { label: string; value: string; alert?: boolean }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className={alert ? "font-semibold text-debt" : "text-muted"}>{label}</dt>
      <dd className={`font-bold tabular-nums ${alert ? "text-debt" : ""}`}>{value}</dd>
    </div>
  );
}

function Row({
  entry,
  dict,
  f,
  date,
  failure,
  onSettle,
  onConfirm,
  onEdit,
  onDelete,
}: {
  entry: Entry;
  dict: Dictionary;
  f: Formatters;
  date: string;
  failure?: string;
  onSettle: () => void;
  onConfirm: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = dict.debtsPage;
  const words = t.kinds[entry.kind];
  const Icon = entry.settled ? CheckIcon : kindIcons[entry.kind];
  const incoming = entry.kind === "credit";
  const overdue = !entry.settled && entry.inDays < 0;
  const named = (action: string) => `${action}: ${entry.name}`;

  return (
    <li className="py-3">
      <div className="flex items-start gap-3">
        <span
          className={`flex size-9 shrink-0 items-center justify-center rounded-full ${overdue ? "bg-debt-soft text-debt" : "bg-raised text-muted"}`}
        >
          <Icon width={16} height={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold break-words">{entry.name}</p>
          <p className={`text-xs ${overdue ? "font-bold text-debt" : "text-muted"}`}>
            <time dateTime={entry.dueDate}>{date}</time>
            {!entry.settled && ` · ${f.inDays(entry.inDays)}`}
          </p>
          {incoming && !entry.settled && (
            <p
              className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${entry.confirmed ? "bg-grow-soft text-grow" : "bg-info-soft text-info"}`}
            >
              {entry.confirmed ? <CheckIcon width={12} height={12} /> : <ClockIcon width={12} height={12} />}
              {entry.confirmed ? t.confirmed : t.expected}
            </p>
          )}
        </div>
        <p className={`text-sm font-bold tabular-nums ${incoming ? "text-grow" : ""}`}>
          {f.signedMoney(incoming ? entry.amount : -entry.amount)}
        </p>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1 sm:pl-12">
        <Button
          id={`settle-${entry.id}`}
          variant="secondary"
          aria-label={named(entry.settled ? words.unsettle : words.settle)}
          onClick={onSettle}
        >
          {entry.settled ? words.unsettle : words.settle}
        </Button>
        {incoming && !entry.settled && (
          <button
            id={`confirm-${entry.id}`}
            type="button"
            aria-label={named(entry.confirmed ? t.unconfirm : t.confirm)}
            onClick={onConfirm}
            className={quiet}
          >
            {entry.confirmed ? t.unconfirm : t.confirm}
          </button>
        )}
        <span className="ml-auto flex">
          <button id={`edit-${entry.id}`} type="button" aria-label={named(t.edit)} onClick={onEdit} className={quiet}>
            {t.edit}
          </button>
          <button type="button" aria-label={named(dict.form.delete)} onClick={onDelete} className={quiet}>
            {dict.form.delete}
          </button>
        </span>
      </div>
      {failure && (
        <p role="alert" className="mt-2 rounded-lg bg-debt-soft px-3 py-2.5 text-sm font-semibold text-debt">
          {failure}
        </p>
      )}
    </li>
  );
}

function EntryFields({ entry, kind, dict }: { entry?: Entry; kind: Kind; dict: Dictionary }) {
  const t = dict.debtsPage;
  const [picked, setPicked] = useState<Kind>(entry?.kind ?? kind);

  return (
    <>
      <Select label={t.kind} name="kind" value={picked} onChange={(e) => setPicked(e.target.value as Kind)}>
        {kinds.map((k) => (
          <option key={k} value={k}>
            {t.kinds[k].one}
          </option>
        ))}
      </Select>
      <Field label={t.name} name="name" defaultValue={entry?.name} maxLength={120} pattern=".*\S.*" required />
      <Field
        label={t.amount}
        name="amount"
        type="number"
        inputMode="numeric"
        min={1}
        max={999999999999}
        step={1}
        defaultValue={entry?.amount}
        required
      />
      <Field
        label={t.dueDate}
        name="dueDate"
        type="date"
        min="1900-01-01"
        max="2999-12-31"
        defaultValue={entry?.dueDate}
        required
      />
      <div hidden={picked !== "credit"}>
        <Field label={t.confirmedField} name="confirmed" type="checkbox" defaultChecked={entry?.confirmed} />
      </div>
    </>
  );
}
