"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  BookOpen,
  ClipboardList,
  Cog,
  FileSpreadsheet,
  Fingerprint,
  History,
  LogOut,
  GraduationCap,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { useGetSessionQuery, useSignOutMutation } from "@/features/auth/api/auth-api";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { sessionCleared } from "@/features/auth/auth-slice";
import { useToast } from "@/components/toast-provider";
import { useAppDispatch } from "@/store/hooks";
import { SidebarBrand, SidebarCollapseButton, SidebarNavLink } from "@/components/workspace-sidebar";

const navigation: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Academic setup", href: "/admin", icon: GraduationCap },
  { label: "Course offerings", href: "/admin/offerings", icon: BookOpen },
  { label: "Lecturer assignments", href: "/admin/assignments", icon: Users },
  { label: "Registration imports", href: "/admin/imports", icon: FileSpreadsheet },
  { label: "Users and roles", href: "/admin/users", icon: Users },
  { label: "Attendance policies", href: "/admin/policies", icon: ShieldCheck },
  { label: "Model registry", href: "/admin/models", icon: Cog },
  { label: "Drift and fairness", href: "/admin/fairness", icon: Activity },
  { label: "Audit trail", href: "/admin/audit", icon: History },
  { label: "Privacy operations", href: "/admin/privacy", icon: Fingerprint },
  { label: "System health", href: "/admin/health", icon: ClipboardList },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function pageLabel(pathname: string) {
  const item = navigation.find(({ href }) => isActive(pathname, href));
  if (!item) return "Administration";
  if (pathname.startsWith("/admin/policies/simulator")) return "Threshold simulator";
  if (pathname.startsWith("/admin/policies/saved")) return "Policy saved";
  if (pathname.startsWith("/admin/models/risk")) return "Model card";
  if (pathname.startsWith("/admin/models/canary")) return "Canary approval";
  if (pathname.startsWith("/admin/models/rollback-complete")) return "Rollback complete";
  if (pathname.startsWith("/admin/models/rollback")) return "Rollback confirmation";
  if (pathname.startsWith("/admin/imports")) return "Registration imports";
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
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || "Administrator";
  const institutionAdmin = user?.admin_profile?.job_title?.toLowerCase().includes("institution");
  const importWorkspace = pathname.startsWith("/admin/imports");
  const breadcrumb = importWorkspace ? "Administration" : "Workspace";

  async function handleSignOut() {
    try {
      await signOut().unwrap();
    } catch (error) {
      showError(getApiErrorMessage(error, "We couldn’t sign you out. Check your connection and try again."));
      return;
    }
    dispatch(sessionCleared());
    router.replace("/login");
  }

  return (
    <div className="min-h-svh bg-[#f3f8f7] text-[#153b3a]">
      <header className={`fixed inset-x-0 top-0 z-40 flex h-[70px] items-center justify-between border-b border-[#dce7e7] bg-white px-4 transition-[left] duration-200 sm:px-7 lg:px-8 ${sidebarCollapsed ? "lg:left-[76px]" : "lg:left-[240px]"}`}>
        <div className="flex min-w-0 items-center gap-2 text-xs text-[#4f6a70] sm:gap-3">
          <span className="hidden sm:inline">{breadcrumb}</span>
          <span aria-hidden="true" className="hidden sm:inline">/</span>
          <span className="truncate text-[#315258]">{pageLabel(pathname)}</span>
        </div>
        <div className="relative flex shrink-0 items-center gap-2 sm:gap-5">
          <span className="hidden text-[11px] text-[#637b80] sm:inline">{importWorkspace ? "" : "Demo data  ·  "}Semester 1, 2026/27</span>
          <button
            aria-expanded={accountMenuOpen}
            className="min-h-9 rounded-lg bg-[#e0f3ed] px-3 text-[9px] font-bold uppercase tracking-wide text-[#14695f] sm:min-w-[154px] sm:px-4 sm:text-left"
            onClick={() => setAccountMenuOpen(!accountMenuOpen)}
            type="button"
          >
            {importWorkspace ? (institutionAdmin ? "Institution administrator" : name) : "Admin account"}
          </button>
          {accountMenuOpen && (
            <div className="absolute right-0 top-11 z-50 min-w-48 rounded-xl border border-[#dce7e7] bg-white p-2 shadow-lg">
              <p className="mb-2 border-b border-[#edf1f1] px-2 pb-2 text-xs text-[#547075]">{name}</p>
              <button className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs text-[#436267] hover:bg-[#f2f7f6] disabled:opacity-60" disabled={isLoading} onClick={handleSignOut} type="button">
                <LogOut aria-hidden="true" size={14} />{isLoading ? "Signing out…" : "Sign out"}
              </button>
            </div>
          )}
        </div>
      </header>

      <aside className={`sidebar-scroll fixed inset-y-0 left-0 z-30 hidden flex-col overflow-y-auto overflow-x-hidden border-r border-white/[0.08] bg-[#102f32] pb-4 pt-5 text-[#c7d7d5] shadow-[8px_0_28px_rgba(14,42,43,0.08)] transition-[width,padding] duration-200 lg:flex ${sidebarCollapsed ? "w-[76px] px-1.5" : "w-[248px] px-3"}`}>
        <div className={`mb-5 flex items-center ${sidebarCollapsed ? "flex-col gap-2.5" : "justify-between gap-2 px-1"}`}>
          <SidebarBrand className="text-[18px] font-bold tracking-[-0.035em] text-white" collapsed={sidebarCollapsed} href="/admin">
            <span aria-hidden="true" className="grid size-[34px] shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#36a18c] to-[#17665d] text-sm font-extrabold tracking-[-0.06em] text-white shadow-[0_4px_14px_rgba(13,124,104,0.24)]">A</span>
            {sidebarCollapsed ? null : <span>AttendFlow</span>}
          </SidebarBrand>
          <SidebarCollapseButton className="text-[#c7d7d5] hover:bg-white/[0.09]" collapsed={sidebarCollapsed} onClick={() => setSidebarCollapsed((value) => !value)} />
        </div>
        {!sidebarCollapsed ? <p className="mb-3 ml-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#91aeab]">Institution admin</p> : null}
        <nav aria-label="Admin navigation" className="grid gap-1">
          {navigation.map(({ label, href, icon }) => {
            const active = isActive(pathname, href);
            return (
              <SidebarNavLink
                active={active}
                activeMarker
                collapsed={sidebarCollapsed}
                href={href}
                icon={icon}
                key={href}
                label={label}
              >
              </SidebarNavLink>
            );
          })}
        </nav>
        <div className={`mt-auto border-t border-white/[0.09] pt-3 ${sidebarCollapsed ? "grid justify-items-center gap-2" : "grid gap-3"}`}>
          {!sidebarCollapsed ? (
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.045] px-3 py-2.5">
              <p className="m-0 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#91aeab]">Current semester</p>
              <p className="mb-0 mt-1.5 text-xs font-medium text-white">Semester 1 · 2026/27</p>
            </div>
          ) : null}
          {!sidebarCollapsed ? (
            <div className="flex min-w-0 items-center gap-2.5 px-1">
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#24534f] text-[10px] font-semibold text-[#d7f0e8]">
                {name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}
              </span>
              <span className="min-w-0 flex-1 truncate text-xs font-medium text-white">{name}</span>
            </div>
          ) : null}
          <button
            aria-label={sidebarCollapsed ? "Sign out" : undefined}
            className={`flex min-h-10 items-center rounded-xl text-left text-xs font-medium text-[#c7d7d5] transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#78d2bd] disabled:cursor-wait disabled:opacity-60 ${sidebarCollapsed ? "size-10 justify-center px-0" : "gap-3 px-3"}`}
            disabled={isLoading}
            onClick={handleSignOut}
            title={sidebarCollapsed ? (isLoading ? "Signing out…" : "Sign out") : undefined}
            type="button"
          >
            <LogOut aria-hidden="true" size={17} />
            {sidebarCollapsed ? null : isLoading ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>

      <main className={`min-h-svh pb-24 pt-[70px] transition-[margin] duration-200 lg:pb-10 ${sidebarCollapsed ? "lg:ml-[76px]" : "lg:ml-[240px]"}`}>
        <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-7 lg:px-8 lg:py-[30px]">
          {children}
        </div>
      </main>

      <nav aria-label="Admin mobile navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#dce7e7] bg-white px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 lg:hidden">
        {[
          navigation[0],
          navigation[1],
          navigation[3],
          navigation[4],
          navigation[5],
        ].map(({ label, href, icon: Icon }) => {
          const active = isActive(pathname, href);
          const shortLabel = label === "Academic setup" ? "Setup" : label === "Course offerings" ? "Courses" : label === "Registration imports" ? "Imports" : label === "Users and roles" ? "Users" : "Policies";
          return <Link aria-current={active ? "page" : undefined} className={`flex min-h-12 flex-col items-center justify-center gap-1 text-[9px] ${active ? "font-bold text-[#008577]" : "text-[#61787d]"}`} href={href} key={href}><Icon aria-hidden="true" size={17} strokeWidth={active ? 2.4 : 2} />{shortLabel}</Link>;
        })}
      </nav>
    </div>
  );
}
