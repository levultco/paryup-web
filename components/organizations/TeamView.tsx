"use client";

import { UserAvatar } from "@/components/common/UserAvatar";
import {
  ChevronRightIcon,
  CloseIcon,
  LetterOpenedIcon,
  PlainIcon,
} from "@/components/icons/solar";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useOrg } from "@/components/organizations/OrgShell";
import { Group } from "@/components/organizations/promoters-ui";
import { ListSkeleton } from "@/components/organizations/skeletons";
import {
  PageHeader,
  Card,
  pillButton,
  primaryButton,
  dangerButton,
  quietDangerButton,
  iconButton,
  SearchField,
  Badge,
  EmptyState,
} from "@/components/organizations/ui";
import { orgFetch, teamErrorKey } from "@/lib/org-api";
import { intlLocale } from "@/lib/i18n";
import {
  ORG_PERMISSIONS,
  canManageRole,
  rolesAssignableBy,
  type OrgInvite,
  type OrgMember,
  type OrgRole,
} from "@/lib/organizations";
import { Select } from "@/components/organizations/select";
import { Flash } from "@/components/organizations/flash";

type FoundUser = {
  id: string;
  name: string;
  nickname: string | null;
  image: string | null;
};

function Person({
  user,
  children,
}: {
  user: {
    id: string;
    name: string;
    nickname: string | null;
    image: string | null;
  };
  children?: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-fill-2 text-sm font-semibold text-ink">
        <UserAvatar id={user.id} image={user.image} />
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-sm font-medium text-ink">
          {user.name}
        </span>
        {user.nickname ? (
          <span className="truncate text-xs text-ink-3">@{user.nickname}</span>
        ) : null}
      </span>
      {children}
    </div>
  );
}

export function TeamView() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const { slug, org, role, can, capabilities } = useOrg();
  const canInvite = can(ORG_PERMISSIONS.staffInvite);
  const canRemove = can(ORG_PERMISSIONS.staffManage);
  const canChangeRole = can(ORG_PERMISSIONS.rolesManage);
  // Puerta y promotores solo existen con el sistema nativo (misma regla que el backend).
  const assignable = rolesAssignableBy(role).filter(
    (r) =>
      (r !== "PROMOTER" || capabilities.nativePromoters) &&
      (r !== "SECURITY" || capabilities.nativeScanner),
  );

  const [members, setMembers] = useState<OrgMember[] | null>(null);
  const [invites, setInvites] = useState<OrgInvite[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [message, setMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoundUser[] | null>(null);
  const [picked, setPicked] = useState<FoundUser | null>(null);
  const [inviteRole, setInviteRole] = useState<OrgRole>(
    assignable[assignable.length - 1] ?? "MANAGER",
  );
  const searchSeq = useRef(0);

  const load = useCallback(async () => {
    const [m, i] = await Promise.all([
      orgFetch<{ members: OrgMember[] }>(slug, "members"),
      canInvite
        ? orgFetch<{ invites: OrgInvite[] }>(slug, "invites")
        : Promise.resolve(null),
    ]);
    if (!m.ok || !m.data) return setLoadError(true);
    setMembers(m.data.members);
    if (i?.ok && i.data) setInvites(i.data.invites);
  }, [slug, canInvite]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // Búsqueda con debounce; `searchSeq` descarta respuestas antiguas.
  useEffect(() => {
    if (!canInvite || picked || query.trim().length < 2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResults(null);
      return;
    }
    const seq = ++searchSeq.current;
    const timer = setTimeout(async () => {
      const res = await fetch(
        `/api/users/search?query=${encodeURIComponent(query.trim())}`,
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      if (seq === searchSeq.current) setResults(res?.users ?? []);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, picked, canInvite]);

  const memberIds = new Set((members ?? []).map((m) => m.id));
  const pendingIds = new Set(
    invites.map((i) => i.targetUser?.id).filter(Boolean),
  );
  const shown = (results ?? []).filter(
    (u) => !memberIds.has(u.id) && u.id !== user?.id,
  );

  const fail = (status: number, data: unknown) =>
    setMessage({ tone: "error", text: t(teamErrorKey(status, data)) });

  const sendInvite = async () => {
    if (!picked || busy) return;
    setBusy("invite");
    setMessage(null);
    const res = await orgFetch(slug, "invites", {
      method: "POST",
      body: { targetUserId: picked.id, roleKey: inviteRole },
    });
    setBusy(null);
    if (!res.ok) return fail(res.status, res.data);
    setMessage({
      tone: "success",
      text: t("orgs.tm.sent", { name: picked.name }),
    });
    setPicked(null);
    setQuery("");
    await load();
  };

  const revoke = async (id: string) => {
    if (busy) return;
    setBusy(id);
    const res = await orgFetch(slug, `invites/${id}/revoke`, {
      method: "POST",
      body: {},
    });
    setBusy(null);
    if (!res.ok) return fail(res.status, res.data);
    setMessage(null);
    await load();
  };

  const changeRole = async (m: OrgMember, next: OrgRole) => {
    if (busy || next === m.role) return;
    setBusy(m.id);
    const res = await orgFetch(slug, `members/${encodeURIComponent(m.id)}`, {
      method: "PATCH",
      body: { roleKey: next },
    });
    setBusy(null);
    if (!res.ok) return fail(res.status, res.data);
    setMessage({ tone: "success", text: t("orgs.tm.roleChanged") });
    await load();
  };

  const remove = async (m: OrgMember) => {
    if (busy) return;
    setBusy(m.id);
    const res = await orgFetch(slug, `members/${encodeURIComponent(m.id)}`, {
      method: "DELETE",
    });
    setBusy(null);
    setConfirmRemove(null);
    if (!res.ok) return fail(res.status, res.data);
    setMessage({
      tone: "success",
      text: t("orgs.tm.removed", { name: m.name }),
    });
    await load();
  };

  const day = new Intl.DateTimeFormat(intlLocale(locale), {
    day: "numeric",
    month: "short",
  });

  return (
    <div className="flex flex-col gap-7">
      <PageHeader
        title={t("orgs.tm.title")}
        subtitle={t("orgs.tm.subtitle", { name: org.name })}
      />
      {!canInvite && !canRemove && !canChangeRole ? (
        <p className="text-sm text-ink-2">{t("orgs.tm.readOnly")}</p>
      ) : null}
      <Flash message={message} />

      <Card title={t("orgs.tm.members")}>
        {loadError ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-ink-2">{t("orgs.tm.errLoad")}</p>
            <button
              type="button"
              className={pillButton}
              onClick={() => {
                setLoadError(false);
                void load();
              }}
            >
              {t("orgs.common.retry")}
            </button>
          </div>
        ) : !members ? (
          <ListSkeleton bare rows={3} />
        ) : (
          <ul className="flex flex-col divide-y divide-hairline">
            {members.map((m) => {
              const manageable =
                m.id !== user?.id && canManageRole(role, m.role);
              const options = rolesAssignableBy(role);
              return (
                <li
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <Person user={m}>
                    {m.id === user?.id ? (
                      <Badge>{t("orgs.common.you")}</Badge>
                    ) : null}
                  </Person>
                  <div className="flex flex-wrap items-center gap-2">
                    {manageable && canChangeRole ? (
                      <Select
                        size="sm"
                        value={m.role}
                        disabled={busy === m.id}
                        label={t("orgs.tm.role")}
                        onChange={(v) => changeRole(m, v)}
                        options={options.map((r) => ({
                          value: r,
                          label: t(`orgs.role.${r}`),
                        }))}
                      />
                    ) : (
                      <Badge>{t(`orgs.role.${m.role}`)}</Badge>
                    )}
                    {manageable && canRemove ? (
                      confirmRemove === m.id ? (
                        <>
                          <span className="text-xs text-ink-2">
                            {t("orgs.tm.removeConfirm", { name: m.name })}
                          </span>
                          <button
                            type="button"
                            className={dangerButton}
                            disabled={busy === m.id}
                            onClick={() => remove(m)}
                          >
                            {t("orgs.common.confirm")}
                          </button>
                          <button
                            type="button"
                            className={pillButton}
                            onClick={() => setConfirmRemove(null)}
                          >
                            {t("orgs.common.cancel")}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className={quietDangerButton}
                          onClick={() => setConfirmRemove(m.id)}
                        >
                          {t("orgs.tm.remove")}
                        </button>
                      )
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {canInvite ? (
        <>
          <Card title={t("orgs.tm.invite")}>
            <p className="-mt-3 mb-5 text-sm leading-6 text-ink-2">
              {t("orgs.tm.inviteHint")}
            </p>
            {picked ? (
              <div className="flex flex-col gap-4 rounded-inset bg-fill-1 p-4 sm:flex-row sm:items-center sm:justify-between">
                <Person user={picked} />
                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    size="sm"
                    value={inviteRole}
                    label={t("orgs.tm.role")}
                    onChange={setInviteRole}
                    options={assignable.map((r) => ({
                      value: r,
                      label: t(`orgs.role.${r}`),
                    }))}
                  />
                  <button
                    type="button"
                    className={primaryButton}
                    disabled={busy === "invite" || pendingIds.has(picked.id)}
                    onClick={sendInvite}
                  >
                    <PlainIcon aria-hidden className="h-4 w-4" />
                    {busy === "invite"
                      ? t("orgs.tm.sending")
                      : t("orgs.tm.send")}
                  </button>
                  <button
                    type="button"
                    aria-label={t("orgs.common.cancel")}
                    className={iconButton}
                    onClick={() => setPicked(null)}
                  >
                    <CloseIcon aria-hidden className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <>
                <SearchField
                  value={query}
                  onChange={setQuery}
                  placeholder={t("orgs.tm.search")}
                  clearLabel={t("orgs.search.clear")}
                />
                {query.trim().length >= 2 && !results ? (
                  <div className="mt-3">
                    <ListSkeleton bare rows={2} />
                  </div>
                ) : results ? (
                  shown.length > 0 ? (
                    <ul className="mt-3 divide-y divide-hairline overflow-hidden rounded-inset bg-fill-1">
                      {shown.map((u) => (
                        <li key={u.id}>
                          <button
                            type="button"
                            onClick={() => setPicked(u)}
                            className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-fill-1 active:bg-fill-2"
                          >
                            <Person user={u} />
                            <ChevronRightIcon
                              aria-hidden
                              className="h-4 w-4 shrink-0 text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5"
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-4 text-center text-sm text-ink-3">
                      {t("orgs.tm.noResults")}
                    </p>
                  )
                ) : null}
              </>
            )}
          </Card>

          <Group
            title={`${t("orgs.tm.pending")}${invites.length ? ` · ${invites.length}` : ""}`}
          >
            {!members ? (
              <li className="p-5">
                <span className="skeleton block h-10 w-full rounded-field" />
              </li>
            ) : invites.length === 0 ? (
              <li className="p-5">
                <EmptyState
                  compact
                  bare
                  Icon={LetterOpenedIcon}
                  title={t("orgs.tm.noPending")}
                />
              </li>
            ) : (
              invites.map((i) => (
                <li
                  key={i.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <Person
                    user={
                      i.targetUser ?? {
                        id: i.id,
                        name: i.email ?? "—",
                        nickname: null,
                        image: null,
                      }
                    }
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge>{t(`orgs.role.${i.roleKey}`)}</Badge>
                    <span className="text-xs text-ink-3">
                      {t("orgs.tm.expires", {
                        date: day.format(new Date(i.expiresAt)),
                      })}
                    </span>
                    <button
                      type="button"
                      className={quietDangerButton}
                      disabled={busy === i.id}
                      onClick={() => revoke(i.id)}
                    >
                      {t("orgs.tm.revoke")}
                    </button>
                  </div>
                </li>
              ))
            )}
          </Group>
        </>
      ) : null}
    </div>
  );
}
