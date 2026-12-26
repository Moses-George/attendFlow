import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function DemoNotice({ children = "Demo data — attendance actions are not connected yet." }: { children?: ReactNode }) {
  return (
    <p className="rounded-xl border border-[#ead8ad] bg-[#fff7e8] px-4 py-3 text-xs leading-relaxed text-[#77541c] sm:text-sm">
      {children}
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
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.08em] text-[#00877a] sm:text-[11px]">
          {eyebrow}
        </p>
        <h1 className="m-0 text-[30px] font-bold leading-tight tracking-tight text-[#173b3d] sm:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="mb-0 mt-2 max-w-2xl text-sm leading-relaxed text-[#59747a] sm:text-base">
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
      className={`rounded-[20px] border border-[#e1e9e6] bg-white p-4 shadow-[0_1px_2px_rgba(21,48,50,0.035),0_10px_30px_rgba(21,48,50,0.025)] sm:p-5 ${className}`}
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
      className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#008577] px-5 text-center text-sm font-semibold text-white transition hover:bg-[#006f65] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73] ${className}`}
      href={href}
    >
      {children}
      {Icon ? <Icon aria-hidden="true" size={17} /> : null}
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
      className={`inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#d8e4e8] bg-white px-5 text-center text-sm font-semibold text-[#007f73] transition hover:border-[#008577] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73] ${className}`}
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
      className="relative h-1.5 overflow-hidden rounded-full bg-[#e7eff0]"
      role="img"
    >
      <div
        className={`h-full rounded-full ${onTrack ? "bg-[#008577]" : "bg-[#c28226]"}`}
        style={{ width: `${Math.min(value, 100)}%` }}
      />
      <span
        className="absolute inset-y-0 w-[2px] bg-[#49686c]/60"
        style={{ left: `${minimum}%` }}
      />
    </div>
  );
}
