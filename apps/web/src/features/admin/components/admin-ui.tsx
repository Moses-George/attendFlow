import Link from "next/link";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
} from "lucide-react";
import { WorkspaceDialog } from "@/components/workspace-dialog";

export function AdminDialog({
  open,
  title,
  description,
  onClose,
  children,
  size = "md",
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  size?: "md" | "lg";
}) {
  return (
    <WorkspaceDialog
      description={description}
      onClose={onClose}
      open={open}
      size={size}
      title={title}
    >
      {children}
    </WorkspaceDialog>
  );
}

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div className="min-w-0">
        <p className="mb-1 text-[11px] font-medium text-[#0d7c6e]">{eyebrow}</p>
        <h1 className="m-0 text-[22px] font-semibold leading-tight tracking-[-0.025em] text-[#0f2426] sm:text-[26px]">
          {title}
        </h1>
        {description ? (
          <div className="mb-0 mt-1 max-w-3xl text-[13px] leading-relaxed text-[#5a6d70]">
            {description}
          </div>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function ImportPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: ReactNode;
  action?: ReactNode;
}) {
  return (
    <AdminPageHeader
      action={action}
      description={description}
      eyebrow="Registration import / IMP-027"
      title={title}
    />
  );
}

const buttonStyle = {
  primary:
    "border-[#0d7c6e] bg-[#0d7c6e] text-white shadow-[0_1px_2px_rgba(12,36,38,0.12)] hover:bg-[#096559]",
  secondary:
    "border-[#d6dedd] bg-white text-[#0f2426] shadow-[0_1px_2px_rgba(12,36,38,0.03)] hover:bg-[#f2f5f4]",
  quiet: "border-transparent bg-transparent text-[#0d7c6e] hover:bg-[#ebf6f3]",
  disabled: "cursor-not-allowed border-[#e4e8e7] bg-[#f2f5f4] text-[#8c9c9e]",
};

export function AdminButton({
  children,
  href,
  variant = "primary",
  className = "",
  disabled = false,
  ...props
}: {
  children: ReactNode;
  href?: string;
  variant?: keyof typeof buttonStyle;
  className?: string;
  disabled?: boolean;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  const actionless = !href && !props.onClick && props.type !== "submit";
  const isDisabled = disabled || actionless;
  const style = `inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3.5 text-[12px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7c6e] ${buttonStyle[isDisabled ? "disabled" : variant]} ${className}`;
  if (href && !isDisabled) {
    return (
      <Link className={style} href={href}>
        {children}
      </Link>
    );
  }
  return (
    <button
      className={style}
      {...props}
      disabled={isDisabled}
      title={actionless ? "This action is not available in the local preview." : props.title}
      type={props.type ?? "button"}
    >
      {children}
    </button>
  );
}

export function AdminAction({
  children,
  href,
  className = "",
}: {
  children: ReactNode;
  href: string;
  className?: string;
}) {
  return (
    <Link
      className={`inline-flex items-center gap-1 whitespace-nowrap text-[12px] font-medium text-[#0d7c6e] hover:underline ${className}`}
      href={href}
    >
      {children}
      <ArrowRight aria-hidden="true" size={12} />
    </Link>
  );
}

export function AdminDownloadButton({
  children,
  filename,
  contents,
  variant = "secondary",
  className = "",
}: {
  children: ReactNode;
  filename: string;
  contents: string;
  variant?: keyof typeof buttonStyle;
  className?: string;
}) {
  function download() {
    const type = filename.endsWith(".csv") ? "text/csv;charset=utf-8" : "text/plain;charset=utf-8";
    const url = URL.createObjectURL(new Blob([contents], { type }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <AdminButton className={className} onClick={download} variant={variant}>
      {children}
    </AdminButton>
  );
}

export function AdminBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "green" | "amber" | "red";
}) {
  const toneStyle = {
    neutral: "border-[#e4e8e7] bg-[#f2f5f4] text-[#455a5d]",
    green: "border-[#cde8df] bg-[#ecf8f3] text-[#0e6f56]",
    amber: "border-[#f0dfb9] bg-[#fef6e6] text-[#905c0f]",
    red: "border-[#f2d0d4] bg-[#fdf0f2] text-[#b42334]",
  }[tone];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 ${toneStyle}`}
    >
      {children}
    </span>
  );
}

export function AdminTable({
  headers,
  rows,
  className = "",
}: {
  headers: string[];
  rows: ReactNode[][];
  className?: string;
}) {
  const [pagination, setPagination] = useState({
    page: 0,
    pageSize: 10,
    rowCount: rows.length,
  });
  const pageSize = pagination.pageSize;
  const page = pagination.rowCount === rows.length ? pagination.page : 0;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const startIndex = currentPage * pageSize;
  const visibleRows = rows.slice(startIndex, startIndex + pageSize);

  return (
    <div className={`-mx-4 min-w-0 sm:-mx-5 ${className}`}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[660px] border-collapse text-left text-[13px]">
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
            {visibleRows.map((row, rowIndex) => (
              <tr
                className="text-[#1f3639] transition-colors hover:bg-[#f8faf9]"
                key={startIndex + rowIndex}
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
      {rows.length > 10 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf1f0] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2 text-[11px] text-[#5a6d70]">
            <span aria-live="polite">
              Showing {startIndex + 1}–{Math.min(startIndex + pageSize, rows.length)} of{" "}
              {rows.length}
            </span>
            <label className="flex items-center gap-1.5">
              <span className="sr-only">Rows per page</span>
              <select
                aria-label="Rows per page"
                className="h-8 rounded-md border border-[#d6dedd] bg-white px-2 text-[11px] text-[#0f2426] outline-none focus:border-[#0d7c6e]"
                onChange={(event) =>
                  setPagination({
                    page: 0,
                    pageSize: Number(event.target.value),
                    rowCount: rows.length,
                  })
                }
                value={pageSize}
              >
                {[10, 25, 50].map((size) => (
                  <option key={size} value={size}>
                    {size} / page
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex items-center gap-1">
            <button
              aria-label="Previous page"
              className="grid size-8 place-items-center rounded-md border border-[#d6dedd] bg-white text-[#4f6366] transition hover:bg-[#f2f5f4] disabled:cursor-not-allowed disabled:opacity-40"
              disabled={currentPage === 0}
              onClick={() =>
                setPagination({ ...pagination, page: currentPage - 1, rowCount: rows.length })
              }
              type="button"
            >
              <ChevronLeft aria-hidden="true" size={15} />
            </button>
            <span className="min-w-[5.5rem] px-2 text-center text-[11px] font-medium tabular-nums text-[#4f6366]">
              Page {currentPage + 1} of {pageCount}
            </span>
            <button
              aria-label="Next page"
              className="grid size-8 place-items-center rounded-md border border-[#d6dedd] bg-white text-[#4f6366] transition hover:bg-[#f2f5f4] disabled:cursor-not-allowed disabled:opacity-40"
              disabled={currentPage >= pageCount - 1}
              onClick={() =>
                setPagination({ ...pagination, page: currentPage + 1, rowCount: rows.length })
              }
              type="button"
            >
              <ChevronRight aria-hidden="true" size={15} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AdminCard({
  title,
  description,
  children,
  className = "",
  contentClassName = "",
  action,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  action?: ReactNode;
}) {
  return (
    <section
      className={`min-w-0 rounded-xl border border-[#e4e8e7] bg-white p-4 shadow-[0_1px_2px_rgba(12,36,38,0.03)] sm:p-5 ${className}`}
    >
      {title || description || action ? (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? (
              <h2 className="m-0 text-[14px] font-semibold tracking-[-0.01em] text-[#0f2426]">
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mb-0 mt-0.5 text-[12px] text-[#5a6d70]">{description}</p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={contentClassName}>{children}</div>
    </section>
  );
}

export function AdminMetricCard({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: string;
  note: string;
  icon?: ReactNode;
}) {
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
      <p className="mb-0 mt-2 truncate text-[11px] font-medium text-[#0d7c6e]">{note}</p>
    </div>
  );
}

export function AdminNotice({
  title,
  children,
  tone = "green",
  className = "",
}: {
  title: string;
  children: ReactNode;
  tone?: "green" | "amber" | "red";
  className?: string;
}) {
  const style = {
    green: "border-[#d4e9e3] bg-[#f2faf7] text-[#0b685c]",
    amber: "border-[#f0dfb9] bg-[#fef9ec] text-[#8c590c]",
    red: "border-[#f2d0d4] bg-[#fef3f4] text-[#a62333]",
  }[tone];

  const Icon =
    tone === "amber" ? AlertTriangle : tone === "red" ? AlertCircle : Info;

  return (
    <aside className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 ${style} ${className}`}>
      <Icon aria-hidden="true" className="mt-0.5 shrink-0" size={15} />
      <div className="min-w-0 flex-1">
        <h2 className="m-0 text-[12px] font-semibold leading-snug">{title}</h2>
        <div className="mt-0.5 text-[12px] leading-relaxed text-[#3a5054]">{children}</div>
      </div>
    </aside>
  );
}

const importSteps = [
  { number: "01", label: "Upload", href: "/admin/imports" },
  { number: "02", label: "File preview", href: "/admin/imports/spreadsheet-preview" },
  { number: "03", label: "Map fields", href: "/admin/imports/map" },
  { number: "04", label: "Validate", href: "/admin/imports/validate" },
  { number: "05", label: "Review & commit", href: "/admin/imports/preview" },
  { number: "06", label: "Results", href: "/admin/imports/import-complete" },
];

export function ImportProgress({ current, completed = [] }: { current: number; completed?: number[] }) {
  return (
    <ol
      aria-label="Registration import progress"
      className="grid grid-cols-2 gap-1 rounded-xl border border-[#e4e8e7] bg-[#f2f5f4] p-1 sm:grid-cols-3 lg:grid-cols-6"
    >
      {importSteps.map((step, index) => {
        const number = index + 1;
        const active = number === current;
        const done = completed.includes(number) || number < current;
        return (
          <li key={step.number}>
            <Link
              aria-current={active ? "step" : undefined}
              className={`flex h-9 items-center gap-2 rounded-lg px-2.5 text-[11px] leading-tight transition ${
                active
                  ? "bg-white font-semibold text-[#0f2426] shadow-[0_1px_2px_rgba(12,36,38,0.08)]"
                  : done
                    ? "font-medium text-[#0e6f56] hover:bg-white/60"
                    : "text-[#5a6d70] hover:bg-white/50"
              }`}
              href={step.href}
            >
              <span
                className={`grid size-5 shrink-0 place-items-center rounded-full font-mono text-[10px] font-semibold ${
                  active
                    ? "bg-[#0d7c6e] text-white"
                    : done
                      ? "bg-[#ebf6f3] text-[#0d7c6e]"
                      : "bg-[#e4e8e7] text-[#5a6d70]"
                }`}
              >
                {done && !active ? <Check aria-hidden="true" size={11} /> : step.number}
              </span>
              <span className="truncate">{step.label}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <label className="grid gap-1.5 text-[12px] font-medium text-[#0f2426]">
      {label}
      <input
        className="h-10 rounded-lg border border-[#e4e8e7] bg-[#f8faf9] px-3 text-[13px] text-[#3a5054] outline-none"
        disabled
        readOnly
        value={value}
      />
    </label>
  );
}

export function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="border-b border-[#edf1f0] pb-2.5 last:border-0 last:pb-0">
      <p className="m-0 text-[12px] font-semibold text-[#0f2426]">{label}</p>
      <div className="mt-0.5 text-[12px] leading-relaxed text-[#5a6d70]">{value}</div>
    </div>
  );
}

export function InlineLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0d7c6e] hover:underline"
      href={href}
    >
      {children}
      <ChevronRight aria-hidden="true" size={14} />
    </Link>
  );
}
