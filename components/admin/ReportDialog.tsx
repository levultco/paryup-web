"use client";

import { type ReactNode, useState } from "react";
import { ReportActions } from "@/components/admin/ReportActions";
import { Avatar, Dialog } from "@/components/organizations/promoters-ui";
import { NoteField } from "@/components/organizations/refund-dialogs";
import {
  Notice,
  pillButton,
  primaryButton,
} from "@/components/organizations/ui";
import type { AdminCall } from "@/lib/admin-call";
import { mainHostFor } from "@/lib/backstage-host";
import {
  messageTypeNote,
  MIN_ACCESS_REASON,
  personLabel,
  REPORT_REASON,
  REPORT_TARGET,
  type ReportDetail,
  type ReportPerson,
  type ReportStatus,
  type ReportSummary,
} from "@/lib/moderation";

function Person({
  title,
  person,
  note,
}: {
  title: string;
  person: ReportPerson | null;
  note?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <Avatar id={person?.id ?? "borrada"} image={person?.image} size={36} />
      <div className="min-w-0">
        <p className="text-xs text-white/45">{title}</p>
        <p className="truncate text-sm font-medium text-white">
          {personLabel(person)}
        </p>
        {note ? <p className="text-xs text-amber-300/80">{note}</p> : null}
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs text-white/45">{title}</h3>
      <div className="whitespace-pre-line break-words rounded-2xl bg-white/[0.04] px-4 py-3 text-sm text-white/80">
        {children}
      </div>
    </section>
  );
}

function Detail({ report }: { report: ReportDetail }) {
  const note = messageTypeNote(report.message?.type ?? null);
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Person title="Denuncia" person={report.reporter} />
        {report.targetType !== "EVENT" ? (
          report.reportedUser || report.targetType !== "CONVERSATION" ? (
            <Person
              title="Denunciado"
              person={report.reportedUser}
              note={
                report.reportsAgainst > 1
                  ? `${report.reportsAgainst} denuncias en total`
                  : undefined
              }
            />
          ) : null
        ) : null}
      </div>
      {report.message ? (
        <Block title="Mensaje denunciado">
          {report.message.content ? <p>{report.message.content}</p> : null}
          {note ? <p className="text-white/50">{note}</p> : null}
          {report.message.mediaUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={report.message.mediaUrl}
              alt=""
              className="mt-2 max-h-48 rounded-xl"
            />
          ) : null}
          {!report.message.content && !note && !report.photos.length ? (
            <p className="text-white/50">Sin texto.</p>
          ) : null}
        </Block>
      ) : null}
      {report.targetType === "EVENT" || report.targetType === "CONVERSATION" ? (
        <Block title={REPORT_TARGET[report.targetType]}>
          {report.eventId ? (
            <a
              className="underline underline-offset-2 hover:text-white"
              href={`//${mainHostFor(window.location.host)}/events/${report.eventId}`}
              target="_blank"
              rel="noreferrer"
            >
              {report.label ?? "Ver evento"}
            </a>
          ) : (
            (report.label ?? "Sin nombre")
          )}
        </Block>
      ) : null}
      <Block title="Lo que cuenta quien denuncia">
        {report.description ?? (
          <span className="text-white/50">No ha añadido nada.</span>
        )}
      </Block>
    </div>
  );
}

function Body({
  call,
  summary,
  onDone,
}: {
  call: AdminCall;
  summary: ReportSummary;
  onDone: () => void;
}) {
  const [reason, setReason] = useState("");
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = async () => {
    setBusy(true);
    const res = await call<ReportDetail>(`/reports/${summary.id}/open`, {
      method: "POST",
      body: { reason: reason.trim() },
    });
    setBusy(false);
    if (!res.ok || !res.data) {
      return setError("No se pudo abrir la denuncia. Inténtalo de nuevo.");
    }
    setError(null);
    setReport(res.data);
  };

  const close = async (status: ReportStatus) => {
    setBusy(true);
    const res = await call(`/reports/${summary.id}/status`, {
      method: "POST",
      body: { status },
    });
    setBusy(false);
    if (!res.ok) return setError("No se pudo guardar. Inténtalo de nuevo.");
    onDone();
  };

  if (!report) {
    return (
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          void open();
        }}
      >
        <p className="text-sm text-white/60">
          Puede contener mensajes privados. Quedará registrado que la has
          abierto y el motivo.
        </p>
        <NoteField
          label="¿Por qué la abres?"
          value={reason}
          onChange={setReason}
          placeholder="Por ejemplo: revisión diaria de denuncias"
        />
        {error ? <Notice tone="error">{error}</Notice> : null}
        <button
          type="submit"
          className={primaryButton}
          disabled={busy || reason.trim().length < MIN_ACCESS_REASON}
        >
          {busy ? "Abriendo…" : "Leer denuncia"}
        </button>
      </form>
    );
  }

  const closed = report.status === "RESOLVED" || report.status === "DISMISSED";
  return (
    <div className="flex flex-col gap-6">
      <Detail report={report} />
      <ReportActions
        call={call}
        report={report}
        onChange={(changes) =>
          setReport((current) => current && { ...current, ...changes })
        }
      />
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {closed ? (
            <button
              type="button"
              className={pillButton}
              disabled={busy}
              onClick={() => void close("PENDING")}
            >
              Volver a abrir
            </button>
          ) : (
            <>
              <button
                type="button"
                className={primaryButton}
                disabled={busy}
                onClick={() => void close("RESOLVED")}
              >
                Marcar como resuelta
              </button>
              <button
                type="button"
                className={pillButton}
                disabled={busy}
                onClick={() => void close("DISMISSED")}
              >
                Desestimar
              </button>
            </>
          )}
        </div>
        <p className="text-xs text-white/40">
          Quien denunció verá el nuevo estado en la app. Cerrar la denuncia no
          retira contenido ni suspende a nadie: hazlo antes si hace falta.
        </p>
      </div>
    </div>
  );
}

export function ReportDialog({
  call,
  report,
  onClose,
  onDone,
}: {
  call: AdminCall;
  report: ReportSummary | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const [last, setLast] = useState(report);
  if (report && report !== last) setLast(report);
  return (
    <Dialog
      open={!!report}
      onClose={onClose}
      title={
        last
          ? `${REPORT_TARGET[last.targetType] ?? "Denuncia"} · ${REPORT_REASON[last.reason] ?? last.reason}`
          : "Denuncia"
      }
    >
      {last ? (
        <Body key={last.id} call={call} summary={last} onDone={onDone} />
      ) : null}
    </Dialog>
  );
}
