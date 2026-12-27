import type { ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, Info, CheckCircle2, AlertCircle } from "lucide-react";

export function DemoLabel({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-[#e4e8e7] bg-[#f8faf9] px-2.5 py-0.5 text-[11px] font-medium text-[#5a6d70] ${className}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-[#16a37a]" />
      Demo data
    </span>
  );
}

export function StatusBadge({
  children,
  tone = "neutral",
  dot = true,
  className = "",
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "info";
  dot?: boolean;
  className?: string;
}) {
  const styles = {
    neutral: "border-[#e4e8e7] bg-[#f2f5f4] text-[#455a5d]",
    success: "border-[#cde8df] bg-[#ecf8f3] text-[#0e6f56]",
    warning: "border-[#f0dfb9] bg-[#fef6e6] text-[#905c0f]",
    danger: "border-[#f2d0d4] bg-[#fdf0f2] text-[#b42334]",
    info: "border-[#cfe0ee] bg-[#eef5fb] text-[#1d5b86]",
  }[tone];

  const dotStyles = {
    neutral: "bg-[#7d8e91]",
    success: "bg-[#16a37a]",
    warning: "bg-[#d99026]",
    danger: "bg-[#dc3d4f]",
    info: "bg-[#2f7db3]",
  }[tone];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 ${styles} ${className}`}
    >
      {dot ? (
        <span aria-hidden="true" className={`size-1.5 rounded-full ${dotStyles}`} />
      ) : null}
      {children}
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
    <div className="mb-6 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1 text-[11px] font-medium text-[#0d7c6e]">{eyebrow}</p>
        ) : null}
        <h1 className="m-0 text-[22px] font-semibold leading-tight tracking-[-0.025em] text-[#0f2426] sm:text-[26px]">
          {title}
        </h1>
        {description ? (
          <p className="mb-0 mt-1 text-[13px] leading-relaxed text-[#5a6d70]">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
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
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0d7c6e] px-3.5 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(12,36,38,0.12)] transition hover:bg-[#096559] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7c6e] ${className}`}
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
  action,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <section
      className={`min-w-0 rounded-xl border border-[#e4e8e7] bg-white p-4 shadow-[0_1px_2px_rgba(12,36,38,0.03)] sm:p-5 ${className}`}
    >
      {(title || description || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="m-0 text-[14px] font-semibold tracking-[-0.01em] text-[#0f2426]">
                {title}
              </h2>
            )}
            {description && (
              <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">{description}</p>
            )}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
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
  icon,
  tone = "default",
}: {
  label: string;
  value: string;
  note: string;
  icon?: ReactNode;
  tone?: "default" | "accent" | "warning";
}) {
  const noteColor =
    tone === "warning"
      ? "text-[#905c0f]"
      : tone === "accent"
        ? "text-[#0d7c6e]"
        : "text-[#5a6d70]";

  return (
    <div className="group min-w-0 rounded-xl border border-[#e4e8e7] bg-white p-4 shadow-[0_1px_2px_rgba(12,36,38,0.03)] transition-colors hover:border-[#cfd8d6]">
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 truncate text-[12px] font-medium text-[#5a6d70]">{label}</p>
        {icon ? (
          <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-[#ebf0ef] bg-[#f8faf9] text-[#5a6d70] transition-colors group-hover:text-[#0d7c6e]">
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mb-0 mt-2.5 text-[26px] font-semibold leading-none tracking-[-0.035em] text-[#0f2426] tabular-nums">
        {value}
      </p>
      <p className={`mb-0 mt-2 truncate text-[11px] font-medium ${noteColor}`}>{note}</p>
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
  tone?: "teal" | "amber" | "red";
  className?: string;
}) {
  const styles = {
    teal: "border-[#d4e9e3] bg-[#f2faf7] text-[#0b685c]",
    amber: "border-[#f0dfb9] bg-[#fef9ec] text-[#8c590c]",
    red: "border-[#f2d0d4] bg-[#fef3f4] text-[#a62333]",
  }[tone];

  const Icon =
    tone === "amber"
      ? AlertTriangle
      : tone === "red"
        ? AlertCircle
        : Info;

  return (
    <aside className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 ${styles} ${className}`}>
      <Icon aria-hidden="true" className="mt-0.5 shrink-0" size={15} />
      <div className="min-w-0 flex-1">
        <h2 className="m-0 text-[12px] font-semibold leading-snug">{title}</h2>
        <div className="mt-0.5 min-w-0 text-[12px] leading-relaxed text-[#3a5054]">
          {children}
        </div>
      </div>
    </aside>
  );
}

export function NoticeSuccess({
  title,
  children,
  className = "",
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <aside
      className={`flex items-start gap-2.5 rounded-xl border border-[#cde8df] bg-[#ecf8f3] px-3.5 py-3 text-[#0e6f56] ${className}`}
    >
      <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0" size={15} />
      <div className="min-w-0 flex-1">
        <h2 className="m-0 text-[12px] font-semibold leading-snug">{title}</h2>
        <div className="mt-0.5 text-[12px] leading-relaxed text-[#2c524b]">{children}</div>
      </div>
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
    <div className="-mx-4 min-w-0 overflow-x-auto sm:-mx-5">
      <table className="w-full min-w-[620px] border-collapse text-left text-[13px]">
        <thead>
          <tr className="border-y border-[#e4e8e7] bg-[#f8faf9] text-[11px] font-medium text-[#5a6d70]">
            {headers.map((header, i) => (
              <th
                className={`py-2.5 font-medium ${i === 0 ? "pl-4 pr-3 sm:pl-5" : i === headers.length - 1 ? "pl-3 pr-4 text-right sm:pr-5" : "px-3"}`}
                key={header}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#edf1f0]">
          {rows.map((row, index) => (
            <tr
              className="text-[#1f3639] transition-colors hover:bg-[#f8faf9]"
              key={index}
            >
              {row.map((cell, cellIndex) => (
                <td
                  className={`py-3 align-middle ${cellIndex === 0 ? "pl-4 pr-3 sm:pl-5" : cellIndex === row.length - 1 ? "pl-3 pr-4 text-right sm:pr-5" : "px-3"}`}
                  key={cellIndex}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
