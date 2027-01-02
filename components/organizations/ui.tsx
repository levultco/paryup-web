import Link from "next/link";
import type { ComponentType, ReactNode, SVGProps } from "react";
import {
  ArrowLeftIcon,
  CloseIcon,
  MagnifierIcon,
} from "@/components/icons/solar";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

export function PageHeader({
  title,
  subtitle,
  aside,
}: {
  title: string;
  subtitle?: string;
  aside?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="font-display text-[30px] font-semibold leading-tight tracking-[-0.025em] text-ink">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 text-[15px] leading-6 text-ink-2">{subtitle}</p>
        ) : null}
      </div>
      {aside}
    </header>
  );
}

export function BackLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group -ml-2 inline-flex h-9 w-fit items-center gap-1.5 rounded-full pl-2 pr-3.5 text-sm text-ink-2 transition-colors hover:bg-fill-2 hover:text-ink"
    >
      <ArrowLeftIcon
        aria-hidden
        className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5"
      />
      {children}
    </Link>
  );
}

export function SectionTitle({
  children,
  aside,
}: {
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="mb-3 flex min-h-6 items-center justify-between gap-3 px-1">
      <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
        {children}
      </h2>
      {aside}
    </div>
  );
}

export function Card({
  title,
  action,
  children,
  id,
  className = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <section
      id={id}
      data-card
      className={`scroll-mt-28 rounded-card bg-surface p-5 shadow-card sm:p-7 lg:scroll-mt-8 ${className}`}
    >
      {title || action ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          {title ? (
            <h2 className="font-display text-[19px] font-semibold tracking-[-0.015em] text-ink">
              {title}
            </h2>
          ) : (
            <span />
          )}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

const button =
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.97] active:duration-75 disabled:pointer-events-none";
export const pillButton = `${button} h-10 bg-fill-2 px-[18px] text-sm font-medium text-ink hover:bg-fill-3 disabled:opacity-40`;
export const primaryButton = `${button} h-10 bg-solid px-5 text-sm font-semibold text-on-solid shadow-[0_1px_2px_rgb(0_0_0/0.3)] hover:bg-solid-hover disabled:bg-fill-2 disabled:text-ink-3 disabled:shadow-none`;
export const dangerButton = `${button} h-10 bg-negative-soft px-[18px] text-sm font-medium text-negative hover:bg-[color-mix(in_srgb,var(--bs-negative)_22%,transparent)] disabled:bg-fill-2 disabled:text-ink-3`;
export const quietButton = `${button} h-10 px-4 text-sm font-medium text-ink-2 hover:bg-fill-2 hover:text-ink disabled:opacity-40`;
export const quietDangerButton = `${button} h-10 px-4 text-sm font-medium text-ink-2 hover:bg-negative-soft hover:text-negative disabled:opacity-40`;
export const iconButton = `${button} h-9 w-9 bg-fill-2 text-ink-2 hover:bg-fill-3 hover:text-ink disabled:opacity-40`;

export const inputClass =
  "min-h-11 w-full rounded-field bg-fill-2 px-3.5 py-2.5 text-[15px] text-ink outline-none transition-[background-color,box-shadow] duration-150 placeholder:text-ink-3 hover:bg-fill-3 focus:bg-fill-2 focus:shadow-[0_0_0_2px_var(--bs-accent)] aria-invalid:shadow-[0_0_0_1.5px_var(--bs-negative)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-fill-2";

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string | null;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-2 text-[13px] font-medium text-ink-2">
      {label}
      {children}
      {error ? (
        <span className="text-[13px] font-normal text-negative">{error}</span>
      ) : hint ? (
        <span className="text-[13px] font-normal leading-5 text-ink-3">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
  clearLabel,
  className = "",
  autoFocus,
  maxLength,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  clearLabel?: string;
  className?: string;
  autoFocus?: boolean;
  maxLength?: number;
}) {
  return (
    <div className={`relative min-w-0 ${className}`}>
      <MagnifierIcon
        aria-hidden
        className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-ink-3"
      />
      <input
        type="search"
        value={value}
        maxLength={maxLength}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-10 w-full rounded-full bg-fill-2 pl-10 pr-10 text-sm text-ink outline-none transition-[background-color,box-shadow] duration-150 placeholder:text-ink-3 hover:bg-fill-3 focus:bg-fill-2 focus:shadow-[0_0_0_2px_var(--bs-accent)]"
      />
      {value && clearLabel ? (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => onChange("")}
          className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-fill-3 text-ink-2 transition-[color,transform] hover:text-ink active:scale-90"
        >
          <CloseIcon aria-hidden className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export type BadgeTone =
  | "neutral"
  | "accent"
  | "positive"
  | "warning"
  | "negative";

const BADGE: Record<BadgeTone, string> = {
  neutral: "bg-fill-2 text-ink-2",
  accent: "bg-accent-soft text-accent-ink",
  positive: "bg-positive-soft text-positive",
  warning: "bg-warning-soft text-warning",
  negative: "bg-negative-soft text-negative",
};

export function Badge({
  tone = "neutral",
  dot,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium ${BADGE[tone]}`}
    >
      {dot ? (
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
      ) : null}
      {children}
    </span>
  );
}

export function Notice({
  tone,
  children,
}: {
  tone: "success" | "error";
  children: ReactNode;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-inset px-4 py-3 text-sm leading-6 ${
        tone === "error"
          ? "bg-negative-soft text-negative"
          : "bg-positive-soft text-positive"
      }`}
    >
      {children}
    </p>
  );
}

export function RolePill({ children }: { children: ReactNode }) {
  return <Badge>{children}</Badge>;
}

export type MetricItem = {
  label: string;
  value: string;
  hint?: string;
  href?: string;
};

export function Metrics({
  items,
  stacked,
}: {
  items: MetricItem[];
  stacked?: boolean;
}) {
  const columns =
    items.length >= 4
      ? "grid-cols-2 lg:grid-cols-4"
      : items.length === 3
        ? "grid-cols-3"
        : "grid-cols-2";
  return (
    <div className="h-full overflow-hidden rounded-card bg-surface shadow-card">
      <div
        className={`-ml-px -mt-px grid h-full ${columns} ${stacked ? "xl:grid-cols-1" : ""}`}
      >
        {items.map((m) => {
          const inner = (
            <>
              <span className="block text-[13px] leading-5 text-ink-2">
                {m.label}
              </span>
              <span className="font-display mt-1.5 block truncate text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink sm:text-[32px]">
                {m.value}
              </span>
              {m.hint ? (
                <span className="mt-2 block text-[13px] leading-5 text-ink-3">
                  {m.hint}
                </span>
              ) : null}
            </>
          );
          const cls = `flex min-w-0 flex-col border-l border-t border-hairline px-4 py-5 sm:px-6 ${stacked ? "justify-between xl:justify-center" : "justify-between"}`;
          return m.href ? (
            <Link
              key={m.label}
              href={m.href}
              className={`${cls} transition-colors duration-150 hover:bg-fill-1 active:bg-fill-2`}
            >
              {inner}
            </Link>
          ) : (
            <div key={m.label} className={cls}>
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const GHOST = [
  ["46%", "30%"],
  ["34%", "42%"],
  ["40%", "26%"],
] as const;

export function EmptyState({
  Icon,
  title,
  text,
  action,
  compact,
  bare,
}: {
  Icon: Icon;
  title: string;
  text?: string;
  action?: ReactNode;
  compact?: boolean;
  bare?: boolean;
}) {
  const surface = bare ? "" : "rounded-card bg-surface shadow-card";
  if (compact) {
    return (
      <div
        className={`flex flex-wrap items-center gap-4 ${surface} ${bare ? "py-1" : "p-5"}`}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-field bg-fill-2 text-ink-2">
          <Icon aria-hidden className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1 basis-48">
          <span className="block text-[15px] font-medium text-ink">
            {title}
          </span>
          {text ? (
            <span className="mt-0.5 block text-sm leading-6 text-ink-2">
              {text}
            </span>
          ) : null}
        </span>
        {action}
      </div>
    );
  }
  return (
    <div
      className={`relative isolate overflow-hidden px-6 pb-14 pt-32 text-center ${surface}`}
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 mx-auto flex max-w-2xl flex-col gap-2.5 px-6 pt-6 [mask-image:linear-gradient(to_bottom,black,transparent_92%)]"
      >
        {GHOST.map(([a, b]) => (
          <div
            key={a}
            className="flex items-center gap-3.5 rounded-inset bg-fill-1 p-3"
          >
            <span className="h-9 w-9 rounded-tile bg-fill-2" />
            <span className="flex flex-1 flex-col gap-2">
              <span
                className="h-2 rounded-full bg-fill-3"
                style={{ width: a }}
              />
              <span
                className="h-2 rounded-full bg-fill-2"
                style={{ width: b }}
              />
            </span>
            <span className="h-5 w-14 rounded-full bg-fill-2" />
          </div>
        ))}
      </div>
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-inset bg-elevated text-ink shadow-pop">
        <Icon aria-hidden className="h-6 w-6" />
      </span>
      <p className="font-display mt-5 text-[21px] font-semibold tracking-[-0.02em] text-ink">
        {title}
      </p>
      {text ? (
        <p className="mx-auto mt-2 max-w-md text-[15px] leading-6 text-ink-2">
          {text}
        </p>
      ) : null}
      {action ? <div className="mt-6 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function LoadError({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-4 rounded-card bg-surface px-6 py-12 text-center text-[15px] text-ink-2 shadow-card"
    >
      <p>{children}</p>
      {action}
    </div>
  );
}

export function SaveBar({
  status,
  children,
}: {
  status?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="bs-material sticky bottom-4 z-10 flex items-center justify-end gap-2 rounded-[26px] bg-elevated/85 p-2 shadow-pop max-sm:justify-between max-sm:gap-1 max-sm:[&_button]:px-3 max-sm:[&_button]:text-[13px] backdrop-blur-xl backdrop-saturate-150">
      <span
        className="mr-auto flex min-h-10 items-center gap-2 pl-3.5 text-sm text-ink-2 max-sm:sr-only"
        aria-live="polite"
      >
        {status}
      </span>
      {children}
    </div>
  );
}

export function UnsavedMark({ children }: { children: ReactNode }) {
  return (
    <>
      <span aria-hidden className="h-2 w-2 rounded-full bg-accent" />
      {children}
    </>
  );
}
