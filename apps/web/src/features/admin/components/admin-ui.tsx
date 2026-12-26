import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ArrowRight, Check, ChevronRight } from "lucide-react";
import { Panel } from "@/components/workspace-ui";
import { WorkspaceDialog } from "@/components/workspace-dialog";

export function AdminDialog({
  open,
  title,
  description,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return <WorkspaceDialog open={open} title={title} description={description} onClose={onClose}>{children}</WorkspaceDialog>;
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
    <div className="mb-6 flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-start lg:mb-7">
      <div className="min-w-0">
        <p className="mb-1 text-[9px] font-bold uppercase tracking-wide text-[#008577] sm:text-[10px]">{eyebrow}</p>
        <h1 className="m-0 text-[29px] font-bold leading-[1.12] tracking-tight text-[#153b3f] sm:text-[34px] lg:text-[36px]">{title}</h1>
        {description ? <p className="mb-0 mt-1.5 max-w-3xl text-sm leading-[1.45] text-[#627b80]">{description}</p> : null}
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
  return <AdminPageHeader eyebrow="Registration import / IMP-027" title={title} description={description} action={action} />;
}

const buttonStyle = {
  primary: "border-[#008577] bg-[#008577] text-white hover:bg-[#006f65]",
  secondary: "border-[#d1e0e1] bg-white text-[#1e454b] hover:bg-[#f3f8f7]",
  quiet: "border-transparent bg-transparent text-[#007f73] hover:bg-[#e6f3ef]",
  disabled: "cursor-not-allowed border-[#dce7e7] bg-[#e7eeee] text-[#73898c]",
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
  const style = `inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#008577] ${buttonStyle[isDisabled ? "disabled" : variant]} ${className}`;
  if (href && !isDisabled) return <Link className={style} href={href}>{children}</Link>;
  return <button className={style} {...props} disabled={isDisabled} title={actionless ? "This action is not available in the local preview." : props.title} type={props.type ?? "button"}>{children}</button>;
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
  return <Link className={`inline-flex items-center gap-1 text-xs font-semibold text-[#007f73] hover:underline ${className}`} href={href}>{children}<ArrowRight aria-hidden="true" size={13} /></Link>;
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

  return <AdminButton className={className} onClick={download} variant={variant}>{children}</AdminButton>;
}

export function AdminBadge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "amber" | "red" }) {
  const toneStyle = {
    neutral: "bg-[#edf2f3] text-[#60777c]",
    green: "bg-[#e3f4ed] text-[#16735e]",
    amber: "bg-[#fff2dc] text-[#9a6822]",
    red: "bg-[#fbeaec] text-[#ae3744]",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${toneStyle}`}>{children}</span>;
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
  return (
    <div className={`min-w-0 max-w-full overflow-x-auto ${className}`}>
      <table className="w-full min-w-[700px] border-collapse text-left text-xs">
        <thead>
          <tr className="bg-[#edf4f4] text-[9px] font-semibold uppercase text-[#60797e]">
            {headers.map((header) => <th className="border-y border-[#dfe9e9] px-3 py-[11px] font-semibold" key={header}>{header}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => <tr className={`${rowIndex % 2 ? "bg-[#f6f9f9]" : "bg-white"} border-b border-[#e1eaea] text-[#24444a]`} key={rowIndex}>{row.map((cell, cellIndex) => <td className="px-3 py-[10px] align-middle" key={cellIndex}>{cell}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

export function AdminCard({
  title,
  description,
  children,
  className = "",
  contentClassName = "",
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <Panel className={`!rounded-[20px] !border-[#e1e9e6] !p-5 !shadow-[0_1px_2px_rgba(21,48,50,0.035),0_10px_30px_rgba(21,48,50,0.025)] lg:!p-6 ${className}`}>
      {title || description ? <div className="mb-3.5">{title ? <h2 className="m-0 text-[17px] font-semibold leading-tight text-[#173e43]">{title}</h2> : null}{description ? <p className="mb-0 mt-1 text-xs text-[#688187]">{description}</p> : null}</div> : null}
      <div className={contentClassName}>{children}</div>
    </Panel>
  );
}

export function AdminMetricCard({ label, value, note }: { label: string; value: string; note: string }) {
  return <div className="relative min-h-[140px] overflow-hidden rounded-[20px] border border-[#e1e9e6] bg-white px-6 py-5 shadow-[0_1px_2px_rgba(21,48,50,0.035),0_10px_30px_rgba(21,48,50,0.025)] before:absolute before:inset-y-5 before:left-0 before:w-[3px] before:rounded-r before:bg-[#4b9a89]"><p className="m-0 text-[11px] font-medium tracking-[0.015em] text-[#718186]">{label}</p><p className="mb-0 mt-3 text-[31px] font-semibold leading-none tracking-[-0.04em] text-[#1b393d]">{value}</p><p className="mb-0 mt-3 text-[11px] font-medium text-[#087b70]">{note}</p></div>;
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
    green: "border-[#d7ebe5] bg-[#e2f3ee] text-[#0d796e]",
    amber: "border-[#f1ddba] bg-[#fff2d9] text-[#82500b]",
    red: "border-[#f3d9dd] bg-[#fcebee] text-[#a93140]",
  }[tone];
  return <aside className={`rounded-2xl border px-4 py-3.5 ${style} ${className}`}><h2 className="m-0 text-sm font-semibold">{title}</h2><div className="mt-1 text-xs leading-relaxed text-[#294e53]">{children}</div></aside>;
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
    <ol aria-label="Registration import progress" className="grid grid-cols-3 gap-1 rounded-xl border border-[#d8e5e5] bg-white p-2 sm:grid-cols-6 sm:gap-1.5">
      {importSteps.map((step, index) => {
        const number = index + 1;
        const active = number === current;
        const done = completed.includes(number) || number < current;
        return (
          <li key={step.number}>
            <Link aria-current={active ? "step" : undefined} className={`flex min-h-[34px] items-center gap-1.5 rounded-lg px-2 text-[9px] leading-tight sm:px-2.5 sm:text-[10px] ${active ? "bg-[#e2f3ed] font-bold text-[#007f73]" : done ? "text-[#42686a]" : "text-[#667f83]"}`} href={step.href}>
              <span className="shrink-0 font-bold">{done && !active ? <Check aria-hidden="true" size={12} /> : step.number}</span><span>{step.label}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return <label className="grid gap-1.5 text-[11px] font-medium text-[#46656b]">{label}<input className="min-h-[42px] rounded-lg border border-[#d3e1e2] bg-white px-3 text-xs text-[#36585e] outline-none" disabled readOnly value={value} /></label>;
}

export function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return <div className="border-b border-[#e8eeee] pb-2.5 last:border-0 last:pb-0"><p className="m-0 text-[11px] font-semibold text-[#24494e]">{label}</p><div className="mt-0.5 text-xs leading-relaxed text-[#607b80]">{value}</div></div>;
}

export function InlineLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link className="inline-flex items-center gap-1 text-xs font-semibold text-[#007f73] hover:underline" href={href}>{children}<ChevronRight aria-hidden="true" size={14} /></Link>;
}
