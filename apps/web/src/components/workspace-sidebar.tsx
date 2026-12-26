"use client";

import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";

export function SidebarNavLink({
  href,
  label,
  icon: Icon,
  active,
  collapsed,
  className = "",
  activeMarker = false,
  variant = "dark",
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  collapsed: boolean;
  className?: string;
  activeMarker?: boolean;
  variant?: "dark" | "light";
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
      className={`group relative flex min-h-11 items-center rounded-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78d2bd] ${
        collapsed ? "justify-center px-0" : "gap-3 px-3"
      } ${
        variant === "dark"
          ? active
            ? "bg-[#21564f] font-semibold text-[#e5f6f1]"
            : "text-[#c1d1d0] hover:bg-[#173f40] hover:text-white"
          : active
            ? "bg-[#e7f3f0] font-semibold text-[#096d62]"
            : "text-[#586c70] hover:bg-[#f1f5f5] hover:text-[#213a40]"
      } ${className}`}
      href={href}
      onBlur={() => setHovered(false)}
      onFocus={(event) => showTooltip(event.currentTarget)}
      onMouseEnter={(event) => showTooltip(event.currentTarget)}
      onMouseLeave={() => setHovered(false)}
      title={collapsed ? `${label} · ${href}` : undefined}
    >
      {activeMarker && active ? <span aria-hidden="true" className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-[#71c9b0]" /> : null}
      <Icon aria-hidden="true" className={variant === "dark" ? (active ? "text-[#a8e0d0]" : "text-[#8fa9a7]") : (active ? "text-[#0b8073]" : "text-[#859499]")} size={18} strokeWidth={active ? 2.2 : 1.9} />
      {collapsed ? null : <span className="min-w-0 flex-1 truncate text-[13px]">{label}</span>}
      {collapsed ? (
        <span
          aria-hidden={!hovered}
          className={`pointer-events-none fixed left-[84px] z-[80] -translate-y-1/2 rounded-xl border border-[#d6e4e1] bg-white px-3 py-2 text-left text-xs text-[#173b3a] shadow-[0_12px_32px_rgba(15,45,47,0.18)] transition-opacity ${
            hovered ? "visible opacity-100" : "invisible opacity-0"
          }`}
          id={tooltipId}
          role="tooltip"
          style={{ top: tooltipTop }}
        >
          <span className="block whitespace-nowrap font-semibold">{label}</span>
          <span className="mt-0.5 block whitespace-nowrap text-[10px] text-[#71858a]">{href}</span>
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
      className={`grid size-8 shrink-0 place-items-center rounded-lg text-current transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78d2bd] ${className}`}
      onClick={onClick}
      title={label}
      type="button"
    >
      <Icon aria-hidden="true" size={17} />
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
