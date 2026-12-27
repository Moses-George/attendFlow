"use client";

import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

export function SidebarSectionLabel({
  children,
  collapsed,
  variant = "dark",
}: {
  children: ReactNode;
  collapsed: boolean;
  variant?: "dark" | "light";
}) {
  if (collapsed) {
    return (
      <span
        aria-hidden="true"
        className={`mx-auto my-3.5 block h-px w-6 ${
          variant === "dark" ? "bg-white/12" : "bg-[#e4e8e7]"
        }`}
      />
    );
  }
  return (
    <p
      className={`mb-2 mt-6 px-3 text-[10px] font-semibold uppercase tracking-[0.1em] first:mt-1 ${
        variant === "dark" ? "text-[#719491]" : "text-[#809092]"
      }`}
    >
      {children}
    </p>
  );
}

export function SidebarNavLink({
  href,
  label,
  icon: Icon,
  active,
  collapsed,
  className = "",
  activeMarker = false,
  variant = "dark",
  badge,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  collapsed: boolean;
  className?: string;
  activeMarker?: boolean;
  variant?: "dark" | "light";
  badge?: string | number;
}) {
  const [hovered, setHovered] = useState(false);
  const [tooltipTop, setTooltipTop] = useState(0);
  const tooltipId = `sidebar-tooltip-${href.replace(/[^a-z0-9]+/gi, "-")}`;

  function showTooltip(element: HTMLAnchorElement) {
    if (collapsed) {
      setTooltipTop(element.getBoundingClientRect().top + element.offsetHeight / 2);
      setHovered(true);
    }
  }

  return (
    <Link
      aria-current={active ? "page" : undefined}
      aria-describedby={collapsed ? tooltipId : undefined}
      aria-label={collapsed ? label : undefined}
      className={`group relative flex h-10 items-center rounded-lg text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34c6a5] ${
        collapsed ? "justify-center px-0" : "gap-3 px-3"
      } ${
        variant === "dark"
          ? active
            ? "bg-white/[0.11] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
            : "font-normal text-[#b3c5c4] hover:bg-white/[0.06] hover:text-white"
          : active
            ? "bg-[#ebf6f3] font-medium text-[#096559]"
            : "font-normal text-[#4f6366] hover:bg-[#f2f5f4] hover:text-[#0f2426]"
      } ${className}`}
      href={href}
      onBlur={() => setHovered(false)}
      onFocus={(event) => showTooltip(event.currentTarget)}
      onMouseEnter={(event) => showTooltip(event.currentTarget)}
      onMouseLeave={() => setHovered(false)}
      title={collapsed ? label : undefined}
    >
      {activeMarker && active ? (
        <span
          aria-hidden="true"
          className={`absolute inset-y-2 left-0 w-[2.5px] rounded-full ${
            variant === "dark" ? "bg-[#34c6a5]" : "bg-[#0d7c6e]"
          }`}
        />
      ) : null}
      <Icon
        aria-hidden="true"
        className={`shrink-0 transition-colors ${
          variant === "dark"
            ? active
              ? "text-[#5cd6b8]"
              : "text-[#7d9c9a] group-hover:text-[#cfe0df]"
            : active
              ? "text-[#0d7c6e]"
              : "text-[#78898c] group-hover:text-[#334b4e]"
        }`}
        size={16}
        strokeWidth={active ? 2.1 : 1.75}
      />
      {collapsed ? null : (
        <span className="min-w-0 flex-1 truncate leading-none">{label}</span>
      )}
      {!collapsed && badge !== undefined ? (
        <span
          className={`ml-auto inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[10px] font-semibold tabular-nums ${
            variant === "dark"
              ? active
                ? "bg-[#34c6a5]/25 text-[#90f0d7]"
                : "bg-white/10 text-[#c9dad8]"
              : active
                ? "bg-[#0d7c6e] text-white"
                : "bg-[#eaeff0] text-[#455c60]"
          }`}
        >
          {badge}
        </span>
      ) : null}
      {collapsed ? (
        <span
          aria-hidden={!hovered}
          className={`pointer-events-none fixed left-[78px] z-[80] -translate-y-1/2 rounded-lg border border-[#e4e8e7] bg-white px-2.5 py-1.5 text-left text-xs font-medium text-[#0f2426] shadow-[0_8px_24px_rgba(12,36,38,0.12)] transition-opacity ${
            hovered ? "visible opacity-100" : "invisible opacity-0"
          }`}
          id={tooltipId}
          role="tooltip"
          style={{ top: tooltipTop }}
        >
          <span className="block whitespace-nowrap">{label}</span>
        </span>
      ) : null}
    </Link>
  );
}

export function SidebarCollapseButton({
  collapsed,
  onClick,
  className = "",
}: {
  collapsed: boolean;
  onClick: () => void;
  className?: string;
}) {
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;
  const label = collapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <button
      aria-expanded={!collapsed}
      aria-label={label}
      className={`grid size-7 shrink-0 place-items-center rounded-md text-current transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#34c6a5] ${className}`}
      onClick={onClick}
      title={label}
      type="button"
    >
      <Icon aria-hidden="true" size={15} strokeWidth={1.85} />
    </button>
  );
}

export function SidebarBrand({
  href,
  collapsed,
  children,
  className = "",
}: {
  href: string;
  collapsed: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      aria-label="AttendFlow home"
      className={`flex min-w-0 items-center ${collapsed ? "justify-center" : "gap-2.5"} ${className}`}
      href={href}
      title={collapsed ? "AttendFlow home" : undefined}
    >
      {children}
    </Link>
  );
}
