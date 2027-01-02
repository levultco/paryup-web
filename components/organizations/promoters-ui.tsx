"use client";

import { UserAvatar } from "@/components/common/UserAvatar";
import { CloseIcon } from "@/components/icons/solar";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { SectionTitle } from "@/components/organizations/ui";

// Curva de Apple para sheets y disclosures: arranque rápido, asentamiento suave.
export const APPLE_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

/** Interruptor estilo iOS: responde al pulsar (la bolita se estira) y respeta reduced-motion. */
export function Switch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`group relative h-[26px] w-[44px] shrink-0 rounded-full transition-colors duration-300 after:absolute after:-inset-2 motion-reduce:transition-none disabled:opacity-40 ${
        checked ? "bg-accent" : "bg-thumb"
      }`}
    >
      <span
        className={`absolute left-[2px] top-[2px] h-[22px] w-[22px] rounded-full bg-white shadow-[0_1px_4px_rgb(0_0_0/0.35)] transition-all duration-300 group-active:w-[27px] motion-reduce:transition-none ${
          checked
            ? "translate-x-[18px] group-active:translate-x-[13px]"
            : "translate-x-0"
        }`}
        style={{ transitionTimingFunction: APPLE_EASE }}
      />
    </button>
  );
}

export function revealInScroller(
  scroller: HTMLElement | null,
  selector: string,
) {
  const item = scroller?.querySelector<HTMLElement>(selector);
  if (!scroller || !item || scroller.scrollWidth <= scroller.clientWidth)
    return;
  const box = scroller.getBoundingClientRect();
  const rect = item.getBoundingClientRect();
  scroller.scrollTo({
    left:
      scroller.scrollLeft + rect.left - box.left - (box.width - rect.width) / 2,
  });
}

const segment =
  "relative z-10 flex h-8 items-center justify-center whitespace-nowrap rounded-full px-4 text-[13px] font-medium transition-colors duration-150";

/** Control segmentado con indicador deslizante. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  disabled,
}: {
  value: T;
  options: { value: T; label: string; href?: string }[];
  onChange?: (v: T) => void;
  label: string;
  disabled?: boolean;
}) {
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    revealInScroller(scroller.current, '[aria-selected="true"]');
  }, [value]);
  return (
    <div
      ref={scroller}
      className="-m-1 max-w-[calc(100%+0.5rem)] overflow-x-auto rounded-full p-1 [scrollbar-width:none]"
    >
      <div
        role="tablist"
        aria-label={label}
        className={`relative inline-grid min-w-max rounded-full bg-fill-2 p-1 ${disabled ? "opacity-50" : ""}`}
        style={{
          gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
        }}
      >
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 rounded-full bg-thumb shadow-thumb transition-transform duration-300 motion-reduce:transition-none"
          style={{
            width: `calc((100% - 8px) / ${options.length})`,
            transform: `translateX(${index * 100}%)`,
            transitionTimingFunction: APPLE_EASE,
          }}
        />
        {options.map((o) => {
          const cls = `${segment} ${o.value === value ? "text-ink" : "text-ink-2 hover:text-ink"}`;
          return o.href ? (
            <Link
              key={o.value}
              href={o.href}
              role="tab"
              aria-selected={o.value === value}
              className={cls}
            >
              {o.label}
            </Link>
          ) : (
            <button
              key={o.value}
              type="button"
              role="tab"
              aria-selected={o.value === value}
              disabled={disabled}
              onClick={() => onChange?.(o.value)}
              className={cls}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Avatar({
  id,
  image,
  size = 40,
}: {
  id: string;
  image?: string | null;
  size?: number;
}) {
  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-fill-2 text-sm font-semibold text-ink"
      style={{ width: size, height: size }}
    >
      <UserAvatar id={id} image={image} />
    </span>
  );
}

const DOT: Record<string, string> = {
  ACTIVE: "bg-positive",
  PAUSED: "bg-warning",
  REVOKED: "bg-fill-3",
};
export function StatusDot({ status }: { status: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-2 w-2 rounded-full ${DOT[status] ?? "bg-fill-3"}`}
    />
  );
}

/** Grupo de filas con esquinas continuas y separadores insertados (lista agrupada de iOS). */
export function Group({
  title,
  aside,
  children,
}: {
  title?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0">
      {title ? <SectionTitle aside={aside}>{title}</SectionTitle> : null}
      <ul className="divide-y divide-hairline overflow-hidden rounded-card bg-surface shadow-card">
        {children}
      </ul>
    </section>
  );
}

/** Revela contenido animando la altura sin medirla (grid 0fr → 1fr). */
export function Disclosure({
  open,
  children,
}: {
  open: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className="grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none"
      style={{
        gridTemplateRows: open ? "1fr" : "0fr",
        opacity: open ? 1 : 0,
        transitionTimingFunction: APPLE_EASE,
      }}
      aria-hidden={!open}
      inert={!open}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

/** Fila con etiqueta y interruptor (sustituye al checkbox nativo en formularios). */
export function SwitchRow({
  label,
  hint,
  checked,
  onChange,
  disabled,
  className = "",
}: {
  label: ReactNode;
  hint?: ReactNode;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-field bg-fill-1 px-4 py-3 ${className}`}
    >
      <span className="flex min-w-0 flex-col">
        <span className="text-[15px] leading-5 text-ink">{label}</span>
        {hint ? (
          <span className="mt-0.5 text-[13px] leading-5 text-ink-3">
            {hint}
          </span>
        ) : null}
      </span>
      <Switch
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        label={typeof label === "string" ? label : "toggle"}
      />
    </div>
  );
}

/**
 * Diálogo modal. En móvil sube como hoja desde abajo; desde `sm` aparece centrado con
 * escala. Se cierra con Escape, tocando el fondo o con la CloseIcon, y bloquea el scroll de la página.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  size = "md",
  variant = "center",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: "md" | "lg";
  /** `side`: hoja lateral derecha, para formularios largos. */
  variant?: "center" | "side";
}) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
      return;
    }
    setShown(false);
    const timer = setTimeout(() => setMounted(false), 250);
    return () => clearTimeout(timer);
  }, [open]);

  // La entrada solo se lanza cuando el panel ya está en el DOM y con su estado inicial
  // calculado (reflow forzado): con doble rAF, a veces el navegador no llegaba a pintar el
  // estado inicial y el panel aparecía de golpe, sin transición.
  useEffect(() => {
    if (!open || !mounted) return;
    const el = panel.current;
    if (!el) return;
    void el.getBoundingClientRect();
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, [open, mounted]);

  const onKey = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") closeRef.current();
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const html = document.documentElement;
    const prev = document.body.style.overflow;
    const prevGutter = html.style.scrollbarGutter;
    // Al ocultar el scroll de la página, se reserva su hueco para que nada salte.
    html.style.scrollbarGutter = "stable";
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      html.style.scrollbarGutter = prevGutter;
      document.removeEventListener("keydown", onKey);
    };
  }, [mounted, onKey]);

  if (!mounted) return null;
  return createPortal(
    <div
      className={`fixed inset-0 z-[2000] flex ${variant === "side" ? "justify-end sm:p-3" : "items-end justify-center sm:items-center sm:p-6"}`}
      role="presentation"
    >
      <div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[3px] transition-opacity duration-300 motion-reduce:transition-none"
        style={{ opacity: shown ? 1 : 0 }}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`relative flex w-full flex-col overflow-hidden bg-surface shadow-pop outline-none transition-[transform,opacity] duration-[420ms] motion-reduce:transition-none ${
          variant === "side"
            ? "h-full sm:max-w-[600px] sm:rounded-panel"
            : `max-h-[92dvh] rounded-t-panel sm:rounded-panel ${size === "lg" ? "sm:max-w-3xl" : "sm:max-w-xl"}`
        }`}
        style={{
          transitionTimingFunction: APPLE_EASE,
          opacity: shown ? 1 : 0,
          transform: shown
            ? "none"
            : variant === "side"
              ? "translateX(calc(100% + 24px))"
              : "translateY(24px) scale(0.98)",
        }}
      >
        <header className="flex items-center justify-between gap-4 px-6 pb-4 pt-6">
          <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-ink">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-fill-2 text-ink-2 transition-[background-color,transform] duration-100 hover:bg-fill-3 hover:text-ink active:scale-90"
          >
            <CloseIcon aria-hidden className="h-4 w-4" />
          </button>
        </header>
        <div
          className={`bs-scroll overflow-y-auto overscroll-contain px-6 pb-7 pt-1 ${
            variant === "side"
              ? "[&_[data-card]:first-child]:border-0 [&_[data-card]:first-child]:pt-0 [&_[data-card]]:rounded-none [&_[data-card]]:border-t [&_[data-card]]:border-hairline [&_[data-card]]:bg-transparent [&_[data-card]]:shadow-none [&_[data-card]]:p-0 [&_[data-card]]:pt-6 [&_[data-card]]:ring-0 sm:[&_[data-card]]:p-0 sm:[&_[data-card]]:pt-6"
              : ""
          }`}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
