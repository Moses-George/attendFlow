import type {
  ButtonHTMLAttributes,
  ReactNode,
} from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

type CalloutTone = "info" | "warning";

export function SetupBadge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex w-fit items-center rounded-full bg-[#e2f3ee] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#007f73] sm:text-[11px]">
      {children}
    </span>
  );
}

export function SetupIconTile({
  icon: Icon,
}: {
  icon: LucideIcon;
}) {
  return (
    <div className="mb-4 grid size-[62px] place-items-center rounded-[20px] bg-[#e2f3ee] text-[#00877a]">
      <Icon aria-hidden="true" size={27} strokeWidth={2} />
    </div>
  );
}

export function SetupCallout({
  children,
  icon: Icon,
  title,
  tone = "info",
}: {
  children: ReactNode;
  icon: LucideIcon;
  title: string;
  tone?: CalloutTone;
}) {
  const color =
    tone === "warning"
      ? "bg-[#fff1d9] text-[#80500d]"
      : "bg-[#e2f3ee] text-[#173b3d]";
  return (
    <aside className={`flex gap-3 rounded-2xl p-4 ${color}`}>
      <Icon
        aria-hidden="true"
        className="mt-0.5 shrink-0 text-[#00877a]"
        size={17}
      />
      <div>
        <h2 className="m-0 text-sm font-semibold">{title}</h2>
        <div className="mt-1.5 text-xs leading-relaxed text-[#49686c] sm:text-[13px]">
          {children}
        </div>
      </div>
    </aside>
  );
}

const primaryClasses =
  "flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl bg-[#007f73] px-5 text-sm font-semibold text-white transition hover:bg-[#006b61] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[50px]";

export function SetupPrimaryButton({
  children,
  className = "",
  icon: Icon,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: LucideIcon;
}) {
  return (
    <button className={`${primaryClasses} ${className}`} {...props}>
      {children}
      {Icon ? <Icon aria-hidden="true" size={17} /> : null}
    </button>
  );
}

export function SetupSecondaryButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`flex min-h-[48px] w-full items-center justify-center rounded-xl border border-[#d4e2df] bg-white px-5 text-sm font-semibold text-[#173b3d] transition hover:border-[#00877a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73] disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[50px] ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function SetupTextLink({
  children,
  href,
  onClick,
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
}) {
  const className =
    "mt-4 inline-flex min-h-8 items-center text-sm font-semibold text-[#007f73] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73]";
  if (href) {
    return (
      <Link className={className} href={href}>
        {children}
      </Link>
    );
  }
  return (
    <button
      className={className}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}
