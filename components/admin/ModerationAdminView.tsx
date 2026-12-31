"use client";

import { type ReactNode, useCallback, useEffect, useState } from "react";
import { ReportDialog } from "@/components/admin/ReportDialog";
import { Avatar } from "@/components/organizations/promoters-ui";
import { Select } from "@/components/organizations/select";
import { ListSkeleton } from "@/components/organizations/skeletons";
import { Notice, PageHeader, pillButton } from "@/components/organizations/ui";
import { adminCall } from "@/lib/admin-call";
import { DISCOVERY_TZ } from "@/lib/discovery";
import {
  type Page,
  REPORT_REASON,
  REPORT_STATUS,
  REPORT_TARGET,
  type ReportSummary,
  SUPPORT_CATEGORY,
  type SupportMessage,
  type SuspendedAccount,
  personLabel,
} from "@/lib/moderation";

const call = adminCall("/api/admin/moderation");

const date = new Intl.DateTimeFormat("es-ES", {
  timeZone: DISCOVERY_TZ,
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function useInbox<T>(path: "/reports" | "/messages" | "/suspended") {
  const [filter, setFilter] = useState<"open" | "closed">("open");
  const [items, setItems] = useState<T[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (after?: string | null) => {
      const params = new URLSearchParams();
      if (filter === "closed") params.set("closed", "true");
      if (after) params.set("cursor", after);
      const res = await call<Page<T>>(
        `${path}${params.size ? `?${params}` : ""}`,
      );
      if (!res.ok || !res.data) {
        setItems((prev) => prev ?? []);
        return setError("No se pudo cargar la lista. Recarga la página.");
      }
      const page = res.data;
      setError(null);
      setItems((prev) =>
        after && prev ? [...prev, ...page.items] : page.items,
      );
      setCursor(page.nextCursor);
    },
    [filter, path],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return {
    filter,
    items,
    cursor,
    error,
    setError,
    load,
    changeFilter: (value: "open" | "closed") => {
      setItems(null);
      setCursor(null);
      setFilter(value);
    },
  };
}

function Inbox<T extends { id: string }>({
  title,
  closedLabel,
  empty,
  inbox,
  children,
}: {
  title: string;
  closedLabel?: string;
  empty: { open: string; closed?: string };
  inbox: ReturnType<typeof useInbox<T>>;
  children: (item: T) => ReactNode;
}) {
  const { filter, items, cursor, error } = inbox;
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold text-white">{title}</h2>
        {closedLabel ? (
          <Select
            size="sm"
            value={filter}
            onChange={inbox.changeFilter}
            label={`Estado: ${title}`}
            options={[
              { value: "open", label: "Por resolver" },
              { value: "closed", label: closedLabel },
            ]}
          />
        ) : null}
      </div>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {items === null ? (
        <ListSkeleton rows={2} />
      ) : items.length === 0 ? (
        error ? null : (
          <p className="rounded-[28px] bg-raised p-8 text-center text-sm text-white/50">
            {empty[filter]}
          </p>
        )
      ) : (
        <ul className="divide-y divide-white/[0.07] overflow-hidden rounded-[28px] bg-raised shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]">
          {items.map((item) => (
            <li key={item.id}>{children(item)}</li>
          ))}
        </ul>
      )}
      {cursor ? (
        <button
          type="button"
          className={`${pillButton} self-start`}
          onClick={() => void inbox.load(cursor)}
        >
          Cargar más
        </button>
      ) : null}
    </section>
  );
}

export function ModerationAdminView() {
  const reports = useInbox<ReportSummary>("/reports");
  const messages = useInbox<SupportMessage>("/messages");
  const suspended = useInbox<SuspendedAccount>("/suspended");
  const [opened, setOpened] = useState<ReportSummary | null>(null);

  const markMessage = async (message: SupportMessage) => {
    const res = await call(`/messages/${message.id}/status`, {
      method: "POST",
      body: { status: message.status === "RESOLVED" ? "OPEN" : "RESOLVED" },
    });
    if (!res.ok) {
      return messages.setError("No se pudo guardar. Inténtalo de nuevo.");
    }
    await messages.load();
  };

  const restore = async (account: SuspendedAccount) => {
    const res = await call(`/reports/suspended/${account.id}/restore`, {
      method: "POST",
      body: {},
    });
    if (!res.ok) {
      return suspended.setError("No se pudo reactivar. Inténtalo de nuevo.");
    }
    await suspended.load();
  };

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Denuncias y soporte"
        subtitle="Los mensajes de soporte sobre un pedido concreto están en Reembolsos."
      />
      <Inbox
        title="Denuncias"
        closedLabel="Cerradas"
        empty={{
          open: "No hay denuncias por revisar.",
          closed: "Todavía no has cerrado ninguna denuncia.",
        }}
        inbox={reports}
      >
        {(report) => (
          <div className="flex flex-wrap items-center gap-3 p-5">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium text-white">
                {REPORT_REASON[report.reason] ?? report.reason}
              </p>
              <p className="text-sm text-white/50">
                {REPORT_TARGET[report.targetType] ?? report.targetType} ·{" "}
                {date.format(new Date(report.createdAt))}
                {report.status === "PENDING"
                  ? null
                  : ` · ${REPORT_STATUS[report.status]}`}
              </p>
            </div>
            <button
              type="button"
              className={pillButton}
              onClick={() => setOpened(report)}
            >
              Leer
            </button>
          </div>
        )}
      </Inbox>
      <Inbox
        title="Mensajes de soporte"
        closedLabel="Cerrados"
        empty={{
          open: "No hay mensajes por responder.",
          closed: "Todavía no has cerrado ningún mensaje.",
        }}
        inbox={messages}
      >
        {(message) => (
          <div className="flex flex-col gap-3 p-5">
            <div className="flex items-start gap-3">
              <Avatar id={message.user.id} image={message.user.image} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-medium text-white">
                  {message.user.name ?? "Sin nombre"}
                </p>
                <p className="text-sm text-white/50">
                  {SUPPORT_CATEGORY[message.category] ?? message.category} ·{" "}
                  {date.format(new Date(message.createdAt))}
                </p>
                {message.platform || message.appVersion ? (
                  <p className="text-xs text-white/40">
                    {[message.platform, message.appVersion]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ) : null}
              </div>
            </div>
            <p className="whitespace-pre-line break-words rounded-2xl bg-white/[0.04] px-4 py-3 text-sm text-white/75">
              {message.message}
            </p>
            <div className="flex flex-wrap gap-2">
              <a className={pillButton} href={`mailto:${message.user.email}`}>
                Responder por correo
              </a>
              <button
                type="button"
                className={pillButton}
                onClick={() => void markMessage(message)}
              >
                {message.status === "RESOLVED"
                  ? "Volver a abrir"
                  : "Marcar como resuelto"}
              </button>
            </div>
          </div>
        )}
      </Inbox>
      <Inbox
        title="Cuentas suspendidas"
        empty={{ open: "No hay ninguna cuenta suspendida." }}
        inbox={suspended}
      >
        {(account) => (
          <div className="flex flex-wrap items-center gap-3 p-5">
            <Avatar id={account.id} image={account.image} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium text-white">
                {personLabel(account)}
              </p>
              <p className="text-sm text-white/50">
                Desde el {date.format(new Date(account.suspendedAt))}
              </p>
              {account.reason ? (
                <p className="break-words text-sm text-white/65">
                  {account.reason}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              className={pillButton}
              onClick={() => void restore(account)}
            >
              Reactivar cuenta
            </button>
          </div>
        )}
      </Inbox>
      <ReportDialog
        call={call}
        report={opened}
        onClose={() => {
          setOpened(null);
          void suspended.load();
        }}
        onDone={() => {
          setOpened(null);
          void reports.load();
          void suspended.load();
        }}
      />
    </div>
  );
}
