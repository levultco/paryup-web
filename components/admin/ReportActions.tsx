"use client";

import { type ReactNode, useState } from "react";
import { NoteField } from "@/components/organizations/refund-dialogs";
import {
  dangerButton,
  Notice,
  pillButton,
} from "@/components/organizations/ui";
import type { AdminCall } from "@/lib/admin-call";
import {
  MIN_ACCESS_REASON,
  PHOTO_KIND,
  type ReportAccount,
  type ReportDetail,
  type ReportPhoto,
  reportPhotoUrl,
  suspensionWarnings,
} from "@/lib/moderation";

type Changes = Partial<ReportDetail>;

/** Botón que pide confirmación en el mismo sitio antes de hacer algo que no se deshace. */
function Confirm({
  label,
  question,
  action,
  busy,
  disabled,
  onConfirm,
  children,
}: {
  label: string;
  question: string;
  action: string;
  busy: boolean;
  disabled?: boolean;
  onConfirm: () => void;
  children?: ReactNode;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button
        type="button"
        className={`${dangerButton} self-start`}
        onClick={() => setAsking(true)}
      >
        {label}
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-white/[0.04] p-4">
      <p className="text-sm text-white/80">{question}</p>
      {children}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={dangerButton}
          disabled={busy || disabled}
          onClick={onConfirm}
        >
          {busy ? "Un momento…" : action}
        </button>
        <button
          type="button"
          className={pillButton}
          disabled={busy}
          onClick={() => setAsking(false)}
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}

function Photo({
  reportId,
  photo,
  busy,
  onRemove,
}: {
  reportId: string;
  photo: ReportPhoto;
  busy: boolean;
  onRemove: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const label = PHOTO_KIND[photo.kind];
  const src = reportPhotoUrl(reportId, photo);
  return (
    <li className="flex flex-col gap-3">
      <p className="text-xs text-white/45">{label}</p>
      {failed ? (
        <p className="rounded-2xl bg-white/[0.04] px-4 py-3 text-sm text-white/50">
          No se pudo cargar la foto.
        </p>
      ) : (
        <a href={src} target="_blank" rel="noreferrer" className="self-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={label}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="max-h-72 max-w-full rounded-2xl"
          />
        </a>
      )}
      {photo.kind === "MESSAGE" ? null : (
        <Confirm
          label="Retirar foto"
          question="La foto se borra para siempre. No se puede deshacer."
          action="Retirar foto"
          busy={busy}
          onConfirm={onRemove}
        />
      )}
    </li>
  );
}

function Account({
  account,
  busy,
  onSuspend,
  onRestore,
}: {
  account: ReportAccount;
  busy: boolean;
  onSuspend: (reason: string) => void;
  onRestore: () => void;
}) {
  const [reason, setReason] = useState("");
  if (account.admin) {
    return (
      <p className="text-sm text-white/50">
        Es una cuenta de administrador: no se puede suspender desde aquí.
      </p>
    );
  }
  if (account.suspendedAt) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-amber-300/90">Cuenta suspendida.</p>
        <button
          type="button"
          className={pillButton}
          disabled={busy}
          onClick={onRestore}
        >
          Reactivar cuenta
        </button>
      </div>
    );
  }
  return (
    <Confirm
      label="Suspender cuenta"
      question="Se le cierra la sesión en todos sus dispositivos, no podrá volver a entrar y deja de verse en ParyUp. Puedes reactivarla cuando quieras."
      action="Suspender cuenta"
      busy={busy}
      disabled={reason.trim().length < MIN_ACCESS_REASON}
      onConfirm={() => onSuspend(reason.trim())}
    >
      {suspensionWarnings(account).map((warning) => (
        <p key={warning} className="text-sm text-amber-300/90">
          {warning}
        </p>
      ))}
      <NoteField
        label="Motivo de la suspensión"
        value={reason}
        onChange={setReason}
        placeholder="Por ejemplo: insultos repetidos por chat"
      />
    </Confirm>
  );
}

export function ReportActions({
  call,
  report,
  onChange,
}: {
  call: AdminCall;
  report: ReportDetail;
  onChange: (changes: Changes) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async <T,>(
    path: string,
    body: unknown,
    apply: (data: T) => Changes,
  ) => {
    setBusy(true);
    const res = await call<T>(path, { method: "POST", body });
    setBusy(false);
    if (!res.ok || !res.data) {
      return setError("No se pudo hacer el cambio. Inténtalo de nuevo.");
    }
    setError(null);
    onChange(apply(res.data));
  };

  return (
    <div className="flex flex-col gap-5">
      {report.photos.length ? (
        <ul className="flex flex-col gap-5">
          {report.photos.map((photo) => (
            <Photo
              key={`${photo.kind}-${photo.id ?? photo.url}`}
              reportId={report.id}
              photo={photo}
              busy={busy}
              onRemove={() =>
                void run<{ photos: ReportPhoto[] }>(
                  `/reports/${report.id}/remove-photo`,
                  {
                    kind: photo.kind,
                    ...(photo.id ? { photoId: photo.id } : {}),
                  },
                  ({ photos }) => ({ photos }),
                )
              }
            />
          ))}
        </ul>
      ) : null}
      {report.message ? (
        report.messageRemoved ? (
          <p className="text-sm text-amber-300/90">
            El mensaje ya no está en el chat. Aquí se conserva como prueba.
          </p>
        ) : (
          <Confirm
            label="Retirar mensaje"
            question="Desaparece del chat para todos y no se puede deshacer. En esta denuncia se conserva como prueba."
            action="Retirar mensaje"
            busy={busy}
            onConfirm={() =>
              void run(`/reports/${report.id}/remove-message`, {}, () => ({
                messageRemoved: true,
              }))
            }
          />
        )
      ) : null}
      {report.account ? (
        <Account
          account={report.account}
          busy={busy}
          onSuspend={(reason) =>
            void run<ReportAccount>(
              `/reports/${report.id}/suspend`,
              { reason },
              (account) => ({ account }),
            )
          }
          onRestore={() =>
            void run<ReportAccount>(
              `/reports/suspended/${report.account?.id}/restore`,
              {},
              (account) => ({ account }),
            )
          }
        />
      ) : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
    </div>
  );
}
