import Link from "next/link";
import type { ReactNode } from "react";
import { Info, type LucideIcon } from "lucide-react";

export function DemoNotice({
  children = "Demo data — attendance actions are not connected yet.",
}: {
  children?: ReactNode;
}) {
  return (
    <p className="flex items-start gap-2 rounded-xl border border-[#f0dfb9] bg-[#fef9ec] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#82540d]">
      <Info aria-hidden="true" className="mt-0.5 shrink-0 text-[#c9841b]" size={14} />
      <span>{children}</span>
    </p>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-1 text-[11px] font-medium text-[#0d7c6e]">{eyebrow}</p>
        <h1 className="m-0 text-[22px] font-semibold leading-tight tracking-[-0.025em] text-[#0f2426] sm:text-[26px]">
          {title}
        </h1>
        {description ? (
          <p className="mb-0 mt-1 max-w-2xl text-[13px] leading-relaxed text-[#5a6d70]">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-xl border border-[#e4e8e7] bg-white p-4 shadow-[0_1px_2px_rgba(12,36,38,0.03)] sm:p-5 ${className}`}
    >
      {children}
    </section>
  );
}

export function PrimaryLink({
  children,
  href,
  icon: Icon,
  className = "",
}: {
  children: ReactNode;
  href: string;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <Link
      className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0d7c6e] px-4 text-center text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(12,36,38,0.12)] transition hover:bg-[#096559] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7c6e] ${className}`}
      href={href}
    >
      {children}
      {Icon ? <Icon aria-hidden="true" size={15} /> : null}
    </Link>
  );
}

export function SecondaryLink({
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
      className={`inline-flex h-10 w-full items-center justify-center rounded-lg border border-[#d6dedd] bg-white px-4 text-center text-[13px] font-medium text-[#0f2426] transition hover:bg-[#f2f5f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7c6e] ${className}`}
      href={href}
    >
      {children}
    </Link>
  );
}

export function AttendanceMeter({
  value,
  minimum = 75,
}: {
  value: number;
  minimum?: number;
}) {
  const onTrack = value >= minimum;
  return (
    <div
      aria-label={`${value}% attendance, ${minimum}% minimum`}
      className="relative h-1.5 overflow-hidden rounded-full bg-[#eaefee]"
      role="img"
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${
          onTrack ? "bg-[#0d7c6e]" : "bg-[#d99026]"
        }`}
        style={{ width: `${Math.min(value, 100)}%` }}
      />
      <span
        aria-hidden="true"
        className="absolute inset-y-0 w-[1.5px] bg-[#0f2426]/45"
        style={{ left: `${minimum}%` }}
      />
    </div>
  );
}
