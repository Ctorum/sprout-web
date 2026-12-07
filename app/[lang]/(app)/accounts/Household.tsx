"use client";

import { useState } from "react";
import { api } from "../../api";
import type { Member } from "../../data";
import { fill } from "../../format";
import { ArrowDownIcon } from "../../Icons";
import { Button, Field, FormDialog, LoadError, Skeleton } from "../../ui";
import { useResource } from "../../useResource";
import type { SectionProps } from "./Accounts";
import { Amount, EditIcon, IconButton, NameField, Panel, TrashIcon, useRemoval } from "./parts";

type HouseholdMember = Member & { linked: boolean; isYou: boolean };

const base = "/scopes/household";

export function Household({
  dict,
  f,
  reload,
  onMembership,
}: SectionProps & { onMembership: (message: string) => void }) {
  const members = useResource<HouseholdMember[]>(`${base}/members`);
  const invite = useResource<{ code: string }>(`${base}/invite`);
  const guest = invite.error?.status === 403;
  const owner = !invite.error && invite.data !== undefined;

  function refresh() {
    reload();
    members.reload();
    invite.reload();
  }

  return (
    <>
      <Members
        list={members.data}
        error={members.error}
        retry={members.reload}
        owner={owner}
        dict={dict}
        f={f}
        reload={refresh}
      />
      {invite.error && !guest ? (
        <LoadError error={invite.error} onRetry={invite.reload} dict={dict} />
      ) : invite.loading ? (
        <Skeleton className="h-40" />
      ) : (
        <Sharing code={owner ? invite.data?.code : undefined} dict={dict} onMembership={onMembership} />
      )}
    </>
  );
}

function Members({
  list,
  error,
  retry,
  owner,
  dict,
  f,
  reload,
}: SectionProps & {
  list?: HouseholdMember[];
  error?: Parameters<typeof LoadError>[0]["error"];
  retry: () => void;
  owner: boolean;
}) {
  const text = dict.accountsPage;
  const [editing, setEditing] = useState<HouseholdMember | "new">();
  const removal = useRemoval<HouseholdMember>();
  const current = editing === "new" ? undefined : editing;

  async function save(form: FormData) {
    await api(current ? `${base}/members/${current.id}` : `${base}/members`, {
      method: current ? "PATCH" : "POST",
      body: {
        name: String(form.get("name")).trim(),
        income: Number(form.get("income")),
        expenses: Number(form.get("expenses")),
      },
    });
    reload();
  }

  return (
    <Panel
      id="members-title"
      title={text.membersTitle}
      headingRef={removal.headingRef}
      action={
        <Button variant="secondary" onClick={() => setEditing("new")}>
          {text.addMember}
        </Button>
      }
    >
      {error && (
        <div className="mt-3">
          <LoadError error={error} onRetry={retry} dict={dict} />
        </div>
      )}
      {!list && !error && <Skeleton className="mt-3 h-28" />}
      {list?.length === 0 && <p className="mt-2 text-sm text-muted">{text.noMembers}</p>}
      <ul className="@container mt-2 divide-y divide-line">
        {list?.map((member) => {
          const short = member.put - member.surplus;
          const figures = [
            { label: text.income, value: f.money(member.income) },
            { label: text.expenses, value: f.money(member.expenses) },
            { label: text.surplus, value: member.surplus > 0 ? f.signedMoney(member.surplus) : f.money(member.surplus), tone: member.surplus < 0 ? "text-debt" : "" },
            { label: text.put, value: f.money(member.put) },
          ];
          return (
            <li key={member.id} className="py-3">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-info-soft text-sm font-extrabold text-info"
                >
                  {Array.from(member.name)[0]}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold break-words">{member.name}</h3>
                  <p className="text-xs text-muted">
                    {member.isYou ? text.you : member.linked ? text.linked : text.unlinked}
                  </p>
                </div>
                <div className="flex">
                  <IconButton label={fill(text.edit, { name: member.name })} onClick={() => setEditing(member)}>
                    <EditIcon />
                  </IconButton>
                  {!member.isYou && (owner || !member.linked) ? (
                    <IconButton label={fill(text.remove, { name: member.name })} onClick={() => removal.ask(member)}>
                      <TrashIcon />
                    </IconButton>
                  ) : (
                    <span className="size-11" />
                  )}
                </div>
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 @md:grid-cols-4 @md:pl-12">
                {figures.map((figure) => (
                  <div key={figure.label}>
                    <dt className="text-xs text-muted">{figure.label}</dt>
                    <dd className={`text-sm font-bold tabular-nums ${figure.tone ?? ""}`}>{figure.value}</dd>
                  </div>
                ))}
              </dl>
              {member.put > 0 && short > 0 && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-debt @md:pl-12">
                  <ArrowDownIcon width={14} height={14} strokeWidth={2.5} />
                  {fill(text.shortfall, { amount: f.money(short) })}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      <FormDialog
        open={editing !== undefined}
        onClose={() => setEditing(undefined)}
        title={current ? fill(text.edit, { name: current.name }) : text.addMember}
        onSubmit={save}
        dict={dict}
      >
        <NameField label={text.name} name="name" defaultValue={current?.name} />
        <Amount label={text.income} name="income" defaultValue={current?.income} />
        <Amount label={text.expenses} name="expenses" defaultValue={current?.expenses} />
      </FormDialog>

      <FormDialog
        open={removal.target !== undefined}
        onClose={removal.close}
        title={fill(text.removeTitle, { name: removal.target?.name ?? "" })}
        submitLabel={text.removeSubmit}
        onSubmit={() =>
          removal.confirm(async () => {
            await api(`${base}/members/${removal.target?.id}`, { method: "DELETE" });
            reload();
          })
        }
        errors={{ 403: text.ownerOnly, 409: text.cannotRemove }}
        dict={dict}
        danger
      >
        <p className="text-sm text-muted">
          {removal.target?.linked ? text.removeLinkedBody : text.removeUnlinkedBody}
        </p>
      </FormDialog>
    </Panel>
  );
}

function Sharing({
  code,
  dict,
  onMembership,
}: {
  code?: string;
  dict: SectionProps["dict"];
  onMembership: (message: string) => void;
}) {
  const text = dict.accountsPage;
  const [dialog, setDialog] = useState<"join" | "leave">();
  const [copy, setCopy] = useState("");

  async function copyCode(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopy(text.copied);
    } catch {
      setCopy(text.copyFailed);
    }
  }

  return (
    <Panel id="sharing-title" title={text.sharingTitle}>
      {code ? (
        <>
          <p className="mt-1 max-w-[60ch] text-sm text-muted">{text.inviteBody}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <code
              aria-label={text.inviteCode}
              className="min-w-0 rounded-lg bg-raised px-3 py-2.5 text-sm font-bold break-all select-all"
            >
              {code}
            </code>
            <Button variant="secondary" onClick={() => copyCode(code)}>
              {text.copy}
            </Button>
            <p role="status" className="text-sm font-semibold text-grow">
              {copy}
            </p>
          </div>
        </>
      ) : (
        <p className="mt-1 max-w-[60ch] text-sm text-muted">{text.guestBody}</p>
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
        <Button variant="secondary" onClick={() => setDialog("join")}>
          {text.join}
        </Button>
        {!code && (
          <Button variant="secondary" onClick={() => setDialog("leave")}>
            {text.leave}
          </Button>
        )}
      </div>

      <FormDialog
        open={dialog === "join"}
        onClose={() => setDialog(undefined)}
        title={text.join}
        submitLabel={text.joinSubmit}
        onSubmit={async (form) => {
          await api(`${base}/join`, { method: "POST", body: { code: String(form.get("code")).trim() } });
          onMembership(text.joined);
        }}
        errors={{ 404: text.badCode, 409: text.alreadyThere }}
        dict={dict}
      >
        <p className="text-sm text-muted">{code ? text.joinBodyOwner : text.joinBodyGuest}</p>
        <Field label={text.inviteCode} name="code" type="text" required autoComplete="off" spellCheck={false} />
      </FormDialog>

      <FormDialog
        open={dialog === "leave"}
        onClose={() => setDialog(undefined)}
        title={text.leaveTitle}
        submitLabel={text.leave}
        onSubmit={async () => {
          await api(`${base}/leave`, { method: "POST" });
          onMembership(text.left);
        }}
        errors={{ 409: text.alreadyOwn }}
        dict={dict}
        danger
      >
        <p className="text-sm text-muted">{text.leaveBody}</p>
      </FormDialog>
    </Panel>
  );
}
