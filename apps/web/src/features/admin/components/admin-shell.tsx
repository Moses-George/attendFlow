"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  Check,
  ChevronDown,
  ClipboardList,
  ClipboardCheck,
  Cog,
  FileSpreadsheet,
  Fingerprint,
  GraduationCap,
  History,
  LogOut,
  ShieldCheck,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { useGetSessionQuery, useSignOutMutation } from "@/features/auth/api/auth-api";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { sessionCleared } from "@/features/auth/auth-slice";
import { authApi } from "@/features/auth/api/base-api";
import {
  getAdminRoleLabel,
  isAdminRole,
  type AdminRole,
} from "@/features/auth/auth-types";
import { useToast } from "@/components/toast-provider";
import { useAppDispatch } from "@/store/hooks";
import {
  SidebarBrand,
  SidebarCollapseButton,
  SidebarNavLink,
  SidebarSectionLabel,
} from "@/components/workspace-sidebar";
import { DemoLabel } from "@/components/workspace-ui";
import { RoleSwitcher } from "@/components/role-switcher";
import { CurrentAcademicPeriodLabel } from "@/components/current-academic-period-label";

type NavItem = { label: string; href: string; icon: LucideIcon };
type NavGroup = {
  title: string;
  roles: AdminRole[];
  items: NavItem[];
};

const navGroups: NavGroup[] = [
  {
    title: "Academic",
    roles: ["school_admin", "department_admin"],
    items: [
      { label: "Academic setup", href: "/admin", icon: GraduationCap },
      { label: "Course offerings", href: "/admin/offerings", icon: BookOpen },
      { label: "Lecturer assignments", href: "/admin/assignments", icon: UserCheck },
    ],
  },
  {
    title: "Access & Data",
    roles: ["school_admin", "department_admin"],
    items: [
      { label: "Student registrations", href: "/admin/registrations", icon: ClipboardCheck },
      { label: "Registration imports", href: "/admin/imports", icon: FileSpreadsheet },
      { label: "Users and roles", href: "/admin/users", icon: Users },
    ],
  },
  {
    title: "Governance & AI",
    roles: ["school_admin", "it_admin"],
    items: [
      { label: "Attendance policies", href: "/admin/policies", icon: ShieldCheck },
      { label: "Model registry", href: "/admin/models", icon: Cog },
      { label: "Drift and fairness", href: "/admin/fairness", icon: Activity },
      { label: "Audit trail", href: "/admin/audit", icon: History },
    ],
  },
  {
    title: "Operations",
    roles: ["school_admin", "it_admin"],
    items: [
      { label: "Privacy operations", href: "/admin/privacy", icon: Fingerprint },
      { label: "System health", href: "/admin/health", icon: ClipboardList },
    ],
  },
];

const allNavItems = navGroups.flatMap((group) => group.items);

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function pageLabel(pathname: string) {
  const item = allNavItems.find(({ href }) => isActive(pathname, href));
  if (!item) return "Administration";
  if (pathname.startsWith("/admin/policies/simulator")) return "Threshold simulator";
  if (pathname.startsWith("/admin/policies/saved")) return "Policy saved";
  if (pathname.startsWith("/admin/models/risk")) return "Model card";
  if (pathname.startsWith("/admin/models/canary")) return "Canary approval";
  if (pathname.startsWith("/admin/models/rollback-complete")) return "Rollback complete";
  if (pathname.startsWith("/admin/models/rollback")) return "Rollback confirmation";
  if (pathname.startsWith("/admin/imports")) return "Registration imports";
  if (pathname.startsWith("/admin/registrations")) return "Student registrations";
  return item.label;
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { data: user } = useGetSessionQuery();
  const { showError } = useToast();
  const [signOut, { isLoading }] = useSignOutMutation();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const activeAdminRole: AdminRole = isAdminRole(user?.active_role)
    ? user.active_role
    : "school_admin";
  const roleLabel = getAdminRoleLabel(activeAdminRole);
  const visibleGroups = useMemo(
    () => navGroups.filter((group) => group.roles.includes(activeAdminRole)),
    [activeAdminRole],
  );
  const visibleNavItems = useMemo(
    () => visibleGroups.flatMap((group) => group.items),
    [visibleGroups],
  );

  const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || "Administrator";
  const importWorkspace = pathname.startsWith("/admin/imports");
  const breadcrumb = importWorkspace ? "Administration" : roleLabel;
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  async function handleSignOut() {
    setAccountMenuOpen(false);
    try {
      await signOut().unwrap();
    } catch (error) {
      showError(getApiErrorMessage(error, "We couldn’t sign you out. Check your connection and try again."));
      return;
    }
    dispatch(authApi.util.resetApiState());
    dispatch(sessionCleared());
    router.replace("/login");
  }

  return (
    <div className="min-h-svh bg-[#f8faf9] text-[#0f2426]">
      {/* Topbar — aligned to exact 252px / 68px sidebar width */}
      <header
        className={`fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-[#e4e8e7] bg-white/85 px-4 backdrop-blur-md transition-[left] duration-200 sm:px-6 ${
          sidebarCollapsed ? "lg:left-[68px]" : "lg:left-[252px]"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2 text-[13px]">
          <Link className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#0d7c6e] text-white lg:hidden" href="/admin">
            <Check aria-hidden="true" size={14} strokeWidth={2.75} />
          </Link>
          <span className="hidden text-[#78898c] sm:inline">{breadcrumb}</span>
          <span aria-hidden="true" className="hidden text-[#cbd5d3] sm:inline">/</span>
          <span className="truncate font-medium text-[#0f2426]">{pageLabel(pathname)}</span>
        </div>

        <div className="relative flex shrink-0 items-center gap-2.5 sm:gap-3">
          {!importWorkspace ? <DemoLabel className="hidden sm:inline-flex" /> : null}
          <span className="hidden text-[12px] text-[#5a6d70] xl:inline">
            <CurrentAcademicPeriodLabel />
          </span>
          <span aria-hidden="true" className="hidden h-4 w-px bg-[#e4e8e7] xl:inline" />
          <button
            aria-expanded={accountMenuOpen}
            className="flex h-8 items-center gap-2 rounded-full border border-[#e4e8e7] bg-white pl-1 pr-2.5 text-[12px] font-medium text-[#0f2426] transition hover:bg-[#f8faf9]"
            onClick={() => setAccountMenuOpen(!accountMenuOpen)}
            type="button"
          >
            <span className="grid size-6 place-items-center rounded-full bg-[#ebf6f3] text-[10px] font-semibold text-[#096559]">
              {initials}
            </span>
            <span className="hidden max-w-[140px] truncate sm:inline">{name}</span>
            <ChevronDown aria-hidden="true" className="text-[#78898c]" size={13} />
          </button>
          {accountMenuOpen ? (
            <div className="absolute right-0 top-10 z-50 w-56 rounded-xl border border-[#e4e8e7] bg-white p-1.5 shadow-[0_12px_32px_rgba(12,36,38,0.12)]">
              <div className="border-b border-[#edf1f0] px-2.5 py-2">
                <p className="m-0 truncate text-[12px] font-semibold text-[#0f2426]">{name}</p>
                <p className="m-0 text-[10px] text-[#0d7c6e] font-medium">{roleLabel}</p>
                {activeAdminRole === "department_admin" && user?.admin_profile?.department ? (
                  <p className="m-0 mt-0.5 truncate text-[10px] text-[#5a6d70]">
                    {user.admin_profile.department}
                  </p>
                ) : null}
              </div>
              <RoleSwitcher onSelect={() => setAccountMenuOpen(false)} variant="menu" />
              <button
                className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] text-[#b42334] transition hover:bg-[#fdf0f2] disabled:opacity-60"
                disabled={isLoading}
                onClick={handleSignOut}
                type="button"
              >
                <LogOut aria-hidden="true" size={14} />
                {isLoading ? "Signing out…" : "Sign out"}
              </button>
            </div>
          ) : null}
        </div>
      </header>

      {/* Desktop Sidebar — generous spacing & role-scoped navigation */}
      <aside
        className={`sidebar-scroll fixed inset-y-0 left-0 z-30 hidden flex-col overflow-y-auto overflow-x-hidden border-r border-white/[0.06] bg-[#0c2426] py-5 text-[#b3c5c4] transition-[width,padding] duration-200 lg:flex ${
          sidebarCollapsed ? "w-[68px] px-2.5" : "w-[252px] px-4"
        }`}
      >
        <div
          className={`mb-7 flex h-8 items-center ${
            sidebarCollapsed ? "justify-center" : "justify-between gap-2 px-1"
          }`}
        >
          <SidebarBrand
            className="text-[15px] font-semibold tracking-[-0.025em] text-white"
            collapsed={sidebarCollapsed}
            href={activeAdminRole === "it_admin" ? "/admin/health" : "/admin"}
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#1d6d63] text-[#a7f0db] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
              <Check aria-hidden="true" size={15} strokeWidth={2.75} />
            </span>
            {sidebarCollapsed ? null : <span>AttendFlow</span>}
          </SidebarBrand>
          {!sidebarCollapsed ? (
            <SidebarCollapseButton
              className="text-[#8cb0ad] hover:bg-white/[0.08] hover:text-white"
              collapsed={sidebarCollapsed}
              onClick={() => setSidebarCollapsed(true)}
            />
          ) : null}
        </div>

        {sidebarCollapsed ? (
          <div className="mb-4 flex justify-center">
            <SidebarCollapseButton
              className="text-[#8cb0ad] hover:bg-white/[0.08] hover:text-white"
              collapsed={sidebarCollapsed}
              onClick={() => setSidebarCollapsed(false)}
            />
          </div>
        ) : null}

        <nav aria-label="Admin navigation" className="grid gap-1 pb-6">
          {visibleGroups.map((group) => (
            <div className="grid gap-1" key={group.title}>
              <SidebarSectionLabel collapsed={sidebarCollapsed}>
                {group.title}
              </SidebarSectionLabel>
              <div className="grid gap-1">
                {group.items.map(({ label, href, icon }) => (
                  <SidebarNavLink
                    active={isActive(pathname, href)}
                    activeMarker
                    collapsed={sidebarCollapsed}
                    href={href}
                    icon={icon}
                    key={href}
                    label={label}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-auto grid gap-2.5 border-t border-white/[0.08] pt-4">
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.05] px-3 py-2.5">
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-[#1d5e57] text-[10px] font-semibold text-[#c7f7e6]"
              >
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="m-0 truncate text-[12px] font-medium text-white">{name}</p>
                <p className="m-0 mt-0.5 truncate text-[10px] font-medium text-[#7fe6c9]">
                  {roleLabel}
                </p>
              </div>
            </div>
          ) : null}
          <RoleSwitcher collapsed={sidebarCollapsed} dark variant="sidebar" />
          <button
            aria-label={sidebarCollapsed ? "Sign out" : undefined}
            className={`flex h-10 items-center rounded-lg text-left text-[13px] text-[#b3c5c4] transition hover:bg-white/[0.06] hover:text-white disabled:cursor-wait disabled:opacity-60 ${
              sidebarCollapsed ? "justify-center px-0" : "gap-3 px-3"
            }`}
            disabled={isLoading}
            onClick={handleSignOut}
            title={sidebarCollapsed ? (isLoading ? "Signing out…" : "Sign out") : undefined}
            type="button"
          >
            <LogOut aria-hidden="true" className="shrink-0 text-[#7d9c9a]" size={15} />
            {sidebarCollapsed ? null : isLoading ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main
        className={`min-h-svh pb-24 pt-14 transition-[margin] duration-200 lg:pb-12 ${
          sidebarCollapsed ? "lg:ml-[68px]" : "lg:ml-[252px]"
        }`}
      >
        <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Admin mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-start overflow-x-auto border-t border-[#e4e8e7] bg-white/95 px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 backdrop-blur-md lg:hidden"
      >
        {visibleNavItems.map(({ label, href, icon: Icon }) => {
          const active = isActive(pathname, href);
          const shortLabel =
            label === "Academic setup"
              ? "Setup"
              : label === "Course offerings"
                ? "Courses"
                : label === "Lecturer assignments"
                  ? "Staff"
                  : label === "Registration imports"
                    ? "Imports"
                    : label === "Student registrations"
                      ? "Registrations"
                    : label === "Users and roles"
                      ? "Users"
                      : label === "Attendance policies"
                        ? "Policies"
                        : label === "Model registry"
                          ? "Models"
                          : label === "Drift and fairness"
                            ? "Fairness"
                            : label === "Audit trail"
                              ? "Audit"
                              : label === "Privacy operations"
                                ? "Privacy"
                                : "Health";
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 min-w-[64px] flex-none flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] ${
                active ? "font-semibold text-[#0d7c6e]" : "text-[#5a6d70]"
              }`}
              href={href}
              key={href}
            >
              <Icon aria-hidden="true" size={17} strokeWidth={active ? 2.2 : 1.75} />
              <span className="truncate">{shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
