import type { ReactNode } from "react";
import Link from "next/link";

export function DemoLabel({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs text-[#71868a] ${className}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-[#0b897c]" />
      Demo data
    </span>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#00877a]">
            {eyebrow}
          </p>
        )}
        <h1 className="m-0 text-2xl font-bold tracking-tight text-[#193b3f] sm:text-[30px]">
          {title}
        </h1>
        {description && <p className="mb-0 mt-1.5 text-sm text-[#70868b]">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function PrimaryLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#008577] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#006f64] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#008577] ${className}`}
      href={href}
    >
      {children}
    </Link>
  );
}

export function Panel({
  children,
  className = "",
  title,
  description,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  description?: string;
}) {
  return (
    <section className={`min-w-0 rounded-[20px] border border-[#e1e9e6] bg-white p-4 shadow-[0_1px_2px_rgba(21,48,50,0.035),0_10px_30px_rgba(21,48,50,0.025)] sm:p-5 ${className}`}>
      {(title || description) && (
        <div className="mb-4">
          {title && <h2 className="m-0 text-base font-semibold text-[#24464a]">{title}</h2>}
          {description && <p className="mb-0 mt-1 text-xs text-[#72868b]">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="min-w-0 rounded-[20px] border border-[#e1e9e6] bg-white px-4 py-4 shadow-[0_1px_2px_rgba(21,48,50,0.035),0_10px_30px_rgba(21,48,50,0.025)] sm:px-5">
      <p className="m-0 text-[11px] font-medium tracking-[0.015em] text-[#718186]">{label}</p>
      <p className="mb-0 mt-3 text-[28px] font-semibold leading-none tracking-[-0.04em] text-[#1b393d]">{value}</p>
      <p className="mb-0 mt-3 text-[11px] font-medium text-[#087b70]">{note}</p>
    </div>
  );
}

export function Notice({
  title,
  children,
  tone = "teal",
  className = "",
}: {
  title: string;
  children: ReactNode;
  tone?: "teal" | "amber";
  className?: string;
}) {
  return (
    <aside
      className={`${className} rounded-2xl border px-4 py-3.5 ${
        tone === "amber"
          ? "border-[#f1dfbc] bg-[#fff4df]"
          : "border-[#d7ebe6] bg-[#e4f4ef]"
      }`}
    >
      <h2 className="m-0 text-sm font-semibold text-[#007f73]">{title}</h2>
      <div className="mt-1 min-w-0 text-xs leading-relaxed text-[#45656a]">{children}</div>
    </aside>
  );
}

export function DemoTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: ReactNode[][];
}) {
  return (
    <div className="min-w-0 max-w-full overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-xs">
        <thead>
          <tr className="bg-[#f0f5f6] text-[10px] uppercase text-[#6a8085]">
            {headers.map((header) => (
              <th className="border-y border-[#e1eaeb] px-3 py-2.5 font-semibold" key={header}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr className="border-b border-[#e7eeee] text-[#29484d]" key={index}>
              {row.map((cell, cellIndex) => (
                <td className="px-3 py-2.5" key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
