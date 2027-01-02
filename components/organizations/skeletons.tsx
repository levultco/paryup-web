// Skeletons con la forma real de cada pantalla del panel (mismas medidas que las cards finales).

const card = "rounded-card bg-surface shadow-card";

export function Sk({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return <div aria-hidden className={`skeleton ${className}`} style={style} />;
}

function Wrap({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={className}
    >
      <span className="sr-only">…</span>
      {children}
    </div>
  );
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Lista de eventos agrupada por mes. */
export function EventCardsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Wrap>
      <Sk className="mb-3 ml-1 h-5 w-28 rounded-full" />
      <div className={`divide-y divide-hairline overflow-hidden ${card}`}>
        {range(rows).map((i) => (
          <div
            key={i}
            className="flex items-center gap-3.5 px-4 py-3.5 sm:gap-5 sm:px-5"
          >
            <Sk className="h-10 w-9 shrink-0 rounded-tile" />
            <Sk className="h-14 w-14 shrink-0 rounded-field sm:h-16 sm:w-16" />
            <div className="flex flex-1 flex-col gap-2.5">
              <Sk className="h-4 w-2/5 rounded-full" />
              <Sk className="h-3.5 w-1/3 rounded-full" />
            </div>
            <Sk className="hidden h-6 w-24 rounded-full sm:block" />
          </div>
        ))}
      </div>
    </Wrap>
  );
}

export function EventDetailSkeleton() {
  return (
    <Wrap className="flex flex-col gap-6">
      <Sk className="h-5 w-32 rounded-full" />
      <div className="flex items-center gap-6">
        <Sk className="h-28 w-[90px] shrink-0 rounded-inset" />
        <div className="flex flex-1 flex-col gap-3">
          <Sk className="h-6 w-24 rounded-full" />
          <Sk className="h-8 w-2/3 rounded-tile" />
          <Sk className="h-4 w-1/2 rounded-full" />
        </div>
      </div>
      <Sk className="h-[380px] w-full rounded-card" />
    </Wrap>
  );
}

export function OverviewSkeleton() {
  return (
    <>
      <div
        role="status"
        aria-busy="true"
        className={`flex min-h-[236px] overflow-hidden ${card}`}
      >
        <Sk className="w-[34%] max-w-[210px]" />
        <div className="flex flex-1 flex-col gap-4 p-7">
          <Sk className="h-6 w-40 rounded-full" />
          <Sk className="h-8 w-3/4 rounded-tile" />
          <Sk className="h-4 w-1/2 rounded-full" />
        </div>
      </div>
      <div
        className={`grid grid-cols-3 divide-x divide-hairline xl:grid-cols-1 xl:divide-x-0 xl:divide-y ${card}`}
      >
        {range(3).map((i) => (
          <div
            key={i}
            className="flex flex-col justify-center gap-2.5 px-4 py-5 sm:px-6"
          >
            <Sk className="h-3.5 w-24 max-w-full rounded-full" />
            <Sk className="h-7 w-14 rounded-tile" />
          </div>
        ))}
      </div>
    </>
  );
}

/** Filas de plantilla: icono, nombre con chips, precio, interruptor y acciones. */
export function TemplateRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Wrap className={`divide-y divide-hairline overflow-hidden ${card}`}>
      {range(rows).map((i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4 sm:px-6">
          <Sk className="h-11 w-11 shrink-0 rounded-field" />
          <div className="flex flex-1 flex-col gap-2.5">
            <Sk className="h-4 w-1/3 rounded-full" />
            <Sk className="h-5 w-40 max-w-full rounded-full" />
          </div>
          <Sk className="hidden h-6 w-14 rounded-full sm:block" />
          <Sk className="h-[26px] w-[44px] rounded-full" />
          <Sk className="hidden h-10 w-20 rounded-full sm:block" />
        </div>
      ))}
    </Wrap>
  );
}

/** Lista agrupada: avatar, dos líneas y un extremo. */
export function ListSkeleton({
  rows = 3,
  avatar = true,
  bare,
}: {
  rows?: number;
  avatar?: boolean;
  bare?: boolean;
}) {
  return (
    <Wrap
      className={`divide-y divide-hairline ${bare ? "" : `overflow-hidden ${card}`}`}
    >
      {range(rows).map((i) => (
        <div
          key={i}
          className={`flex items-center gap-3.5 py-3.5 ${bare ? "" : "px-4"}`}
        >
          {avatar ? <Sk className="h-10 w-10 shrink-0 rounded-full" /> : null}
          <div className="flex flex-1 flex-col gap-2">
            <Sk className="h-4 w-1/3 rounded-full" />
            <Sk className="h-3.5 w-1/4 rounded-full" />
          </div>
          <Sk className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </Wrap>
  );
}

/** Cifras en una sola tarjeta. */
export function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <Wrap className={`grid grid-cols-2 lg:grid-cols-4 ${card}`}>
      {range(count).map((i) => (
        <div key={i} className="flex flex-col gap-2.5 px-5 py-5 sm:px-6">
          <Sk className="h-3.5 w-24 max-w-full rounded-full" />
          <Sk className="h-7 w-16 rounded-tile" />
        </div>
      ))}
    </Wrap>
  );
}

/** Tarjetas de ganancias por promotor. */
export function EarningsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <Wrap className="grid gap-3 lg:grid-cols-2">
      {range(count).map((i) => (
        <div key={i} className={`flex flex-col gap-5 p-5 ${card}`}>
          <div className="flex items-center gap-3">
            <Sk className="h-9 w-9 rounded-full" />
            <Sk className="h-4 w-32 rounded-full" />
          </div>
          <div className="flex flex-col gap-2">
            <Sk className="h-3 w-24 rounded-full" />
            <Sk className="h-9 w-40 rounded-field" />
          </div>
          <div className="grid grid-cols-3 gap-4 border-t border-hairline pt-4">
            {range(3).map((j) => (
              <div key={j} className="flex flex-col gap-2">
                <Sk className="h-3 w-14 rounded-full" />
                <Sk className="h-4 w-16 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </Wrap>
  );
}

/** Zona de reservados: cabecera con imagen y mesas. */
export function AreasSkeleton({ count = 2 }: { count?: number }) {
  return (
    <Wrap className="flex flex-col gap-4">
      {range(count).map((i) => (
        <div key={i} className={`p-5 sm:p-7 ${card}`}>
          <div className="flex items-center gap-3">
            <Sk className="h-12 w-12 rounded-inset" />
            <div className="flex flex-1 flex-col gap-2">
              <Sk className="h-5 w-40 rounded-full" />
              <Sk className="h-3.5 w-28 rounded-full" />
            </div>
            <Sk className="h-10 w-20 rounded-full" />
          </div>
          <div className="mt-5 divide-y divide-hairline overflow-hidden rounded-inset bg-fill-1">
            {range(2).map((j) => (
              <div key={j} className="flex items-center gap-3 px-4 py-3">
                <Sk className="h-4 w-4 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Sk className="h-4 w-32 rounded-full" />
                  <Sk className="h-3 w-44 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </Wrap>
  );
}

/** Formulario de editor: secciones con etiqueta y campo. */
export function FormSkeleton({ sections = 2 }: { sections?: number }) {
  return (
    <Wrap className="flex flex-col gap-6">
      {range(sections).map((i) => (
        <div key={i} className={`flex flex-col gap-5 p-5 sm:p-7 ${card}`}>
          {range(i === 0 ? 3 : 2).map((j) => (
            <div key={j} className="flex flex-col gap-2">
              <Sk className="h-3.5 w-20 rounded-full" />
              <Sk
                className={`${j === 2 ? "h-20" : "h-11"} w-full rounded-field`}
              />
            </div>
          ))}
        </div>
      ))}
    </Wrap>
  );
}

/** Gráfica de ventas: barras de alturas variadas. */
export function ChartSkeleton() {
  // Misma forma que la gráfica real: etiqueta + cifra, área con rejilla punteada y fechas.
  return (
    <Wrap>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Sk className="h-3 w-20 rounded-full" />
          <Sk className="h-8 w-16 rounded-tile" />
        </div>
        <Sk className="h-3 w-16 rounded-full" />
      </div>
      <div className="relative mt-4 h-56 overflow-hidden">
        {[0.25, 0.5, 0.75].map((f) => (
          <div
            key={f}
            aria-hidden
            className="absolute inset-x-0 border-t border-dotted border-hairline"
            style={{ top: `${f * 100}%` }}
          />
        ))}
        <Sk
          className="absolute inset-0"
          style={{
            clipPath:
              "polygon(0 82%, 10% 76%, 22% 70%, 34% 60%, 46% 56%, 58% 44%, 70% 38%, 82% 26%, 91% 22%, 100% 14%, 100% 100%, 0 100%)",
          }}
        />
      </div>
      <div className="mt-2 flex justify-between" aria-hidden>
        <Sk className="h-3 w-10 rounded-full" />
        <Sk className="h-3 w-10 rounded-full" />
      </div>
    </Wrap>
  );
}

/** Resumen de ventas de un evento: mismas medidas que las cifras, "Por entrada" y un renglón. */
export function SalesSummarySkeleton() {
  return (
    <Wrap>
      <div className="-mx-5 grid grid-cols-2 border-y border-hairline sm:-mx-7 lg:grid-cols-4">
        {range(4).map((i) => (
          <div key={i} className="flex flex-col gap-2 px-5 py-5 sm:px-7">
            <Sk className="h-3 w-24 rounded-full" />
            <Sk className="h-8 w-16 rounded-tile" />
          </div>
        ))}
      </div>
      <Sk className="mt-3 h-3 w-40 rounded-full" />
      <Sk className="mt-6 h-4 w-24 rounded-full" />
      <div className="mt-3 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Sk className="h-4 w-36 rounded-full" />
          <Sk className="h-4 w-14 rounded-full" />
        </div>
        <Sk className="h-1.5 w-full rounded-full" />
        <Sk className="h-3 w-56 max-w-full rounded-full" />
      </div>
    </Wrap>
  );
}

/** Órdenes de un evento: filas simples (sin avatar ni tarjeta), como la lista real. */
export function SalesOrdersSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Wrap className="mt-3 flex flex-col divide-y divide-hairline">
      {range(rows).map((i) => (
        <div
          key={i}
          className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
        >
          <div className="flex flex-1 flex-col gap-2">
            <Sk className="h-4 w-28 rounded-full" />
            <Sk className="h-3 w-48 max-w-full rounded-full" />
          </div>
          <Sk className="h-4 w-16 rounded-full" />
          <Sk className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </Wrap>
  );
}

/** Esqueleto del panel completo: barra lateral y contenido. */
export function ShellSkeletonView() {
  return (
    <div role="status" aria-busy="true" className="lg:flex">
      <div className="sticky top-3 m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] w-[264px] shrink-0 flex-col rounded-panel bg-sidebar p-3 shadow-card lg:flex">
        <Sk className="mx-2 mb-4 mt-2 h-6 w-32 rounded-full" />
        <Sk className="h-[52px] w-full rounded-inset" />
        <div className="mt-9 flex flex-1 flex-col gap-3 px-3">
          {range(7).map((i) => (
            <div key={i} className="flex h-7 items-center gap-3">
              <Sk className="h-[18px] w-[18px] rounded-md" />
              <Sk
                className="h-3.5 rounded-full"
                style={{ width: `${44 + ((i * 17) % 30)}%` }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between border-b border-hairline px-4 pb-14 pt-3 lg:hidden">
        <Sk className="h-9 w-40 rounded-full" />
        <Sk className="h-9 w-9 rounded-full" />
      </div>
      <div className="min-w-0 flex-1 px-4 pb-24 pt-7 sm:px-6 lg:px-10 lg:pt-10 xl:px-12">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
          <div className="flex flex-col gap-3">
            <Sk className="h-8 w-48 rounded-tile" />
            <Sk className="h-4 w-80 max-w-full rounded-full" />
          </div>
          <ListSkeleton rows={5} />
        </div>
      </div>
    </div>
  );
}

/** Selector de organizaciones. */
export function HubSkeletonView() {
  return (
    <Wrap className="mx-auto flex w-full max-w-xl flex-col gap-3">
      <Sk className="h-9 w-64 rounded-field" />
      {range(2).map((i) => (
        <div key={i} className={`flex items-center gap-4 p-4 ${card}`}>
          <Sk className="h-12 w-12 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Sk className="h-4 w-1/3 rounded-full" />
            <Sk className="h-3.5 w-1/4 rounded-full" />
          </div>
        </div>
      ))}
    </Wrap>
  );
}
