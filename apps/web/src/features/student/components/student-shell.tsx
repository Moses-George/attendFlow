"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  ChartNoAxesColumnIncreasing,
  CircleHelp,
  House,
  LogOut,
  type LucideIcon,
  ShieldCheck,
  UserRound,
  History,
  Check,
} from "lucide-react";
import type { ReactNode } from "react";
import { useGetSessionQuery, useSignOutMutation } from "@/features/auth/api/auth-api";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { sessionCleared } from "@/features/auth/auth-slice";
import { useToast } from "@/components/toast-provider";
import { useAppDispatch } from "@/store/hooks";
import { SidebarBrand, SidebarCollapseButton, SidebarNavLink } from "@/components/workspace-sidebar";
import { WorkspaceDialog } from "@/components/workspace-dialog";

const primaryNavigation: {
  label: string;
  href: string;
  icon: LucideIcon;
}[] = [
  { label: "Home", href: "/student", icon: House },
  { label: "My courses", href: "/student/courses", icon: BookOpen },
  { label: "History", href: "/student/history", icon: History },
  { label: "Progress", href: "/student/progress", icon: ChartNoAxesColumnIncreasing },
  { label: "Account", href: "/student/account", icon: UserRound },
];

function isNavigationActive(pathname: string, href: string) {
  if (href === "/student") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function displayName(firstName: string | null | undefined) {
  return firstName?.trim() || "Student";
}

export function StudentShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { data: user } = useGetSessionQuery();
  const { showError } = useToast();
  const [signOut, { isLoading }] = useSignOutMutation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  async function handleSignOut() {
    try {
      await signOut().unwrap();
    } catch (error) {
      showError(
        getApiErrorMessage(
          error,
          "We couldn’t sign you out. Check your connection and try again.",
        ),
      );
      return;
    }
    dispatch(sessionCleared());
    router.replace("/login");
  }

  return (
    <div className="min-h-svh bg-[#f4f8fa] text-[#173b3d]">
      <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-[#e5edef] bg-white px-5 sm:px-8 lg:hidden">
        <Link
          aria-label="AttendFlow home"
          className="flex items-center gap-3 text-xl font-bold tracking-tight text-[#173b3d]"
          href="/student"
        >
          <span className="grid size-8 place-items-center rounded-[10px] bg-[#dff4ed] text-[#008577]">
            <Check aria-hidden="true" size={20} strokeWidth={2.4} />
          </span>
          AttendFlow
        </Link>
        <div className="flex items-center gap-2">
          <button aria-label="Help and support" className="grid size-10 place-items-center rounded-xl text-[#61787d] transition hover:bg-[#f3f7f8] hover:text-[#087b70]" onClick={() => setHelpOpen(true)} type="button"><CircleHelp aria-hidden="true" size={19} /></button>
          <Link aria-label="Open account settings" className="grid size-10 place-items-center rounded-xl bg-[#f3f7f8] text-[#087b70] hover:bg-[#e6f3f0]" href="/student/account"><UserRound aria-hidden="true" size={19} /></Link>
        </div>
      </header>

      <aside className={`fixed inset-y-0 left-0 z-30 hidden flex-col overflow-y-auto overflow-x-hidden border-r border-[#e3ecef] bg-white py-5 shadow-[8px_0_28px_rgba(28,52,57,0.035)] transition-[width,padding] duration-200 lg:flex ${sidebarCollapsed ? "w-[76px] px-1" : "w-[260px] px-5"}`}>
        <div className={`mb-8 flex items-center ${sidebarCollapsed ? "justify-center" : "justify-between gap-2"}`}>
          <SidebarBrand className="text-[20px] font-bold tracking-tight text-[#173b3d]" collapsed={sidebarCollapsed} href="/student">
            <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[#dff4ed] text-[#008577]">
              <Check aria-hidden="true" size={20} strokeWidth={2.4} />
            </span>
            {sidebarCollapsed ? null : <span>AttendFlow</span>}
          </SidebarBrand>
          <SidebarCollapseButton className="text-[#5e7479] hover:bg-[#f0f5f5]" collapsed={sidebarCollapsed} onClick={() => setSidebarCollapsed((value) => !value)} />
        </div>
        {!sidebarCollapsed ? <div className="mb-7 rounded-2xl border border-[#e7eeed] bg-[#f6f9f8] p-3.5">
          <p className="m-0 truncate text-sm font-semibold">
            {displayName(user?.first_name)}
            {user?.last_name ? ` ${user.last_name}` : ""}
          </p>
          <p className="mb-0 mt-1 truncate text-xs text-[#648087]">
            {user?.student_profile?.matric_number ?? "Student account"}
          </p>
        </div> : null}
        <nav aria-label="Student navigation" className="grid gap-1.5">
          {primaryNavigation.map(({ href, icon: Icon, label }) => {
            const active = isNavigationActive(pathname, href);
            return (
              <SidebarNavLink
                active={active}
                collapsed={sidebarCollapsed}
                href={href}
                icon={Icon}
                key={href}
                label={label}
                variant="light"
              />
            );
          })}
        </nav>
        <div className="mt-auto grid gap-2">
          <SidebarNavLink active={false} collapsed={sidebarCollapsed} href="/student/account" icon={ShieldCheck} label="Privacy & device" variant="light" />
          <button aria-label={sidebarCollapsed ? "Help and support" : undefined} className={`flex min-h-11 items-center rounded-xl text-sm font-medium text-[#586c70] transition hover:bg-[#f1f5f5] hover:text-[#213a40] ${sidebarCollapsed ? "justify-center px-0" : "gap-3 px-3"}`} onClick={() => setHelpOpen(true)} title={sidebarCollapsed ? "Help & support" : undefined} type="button">
            <CircleHelp aria-hidden="true" size={18} />
            {sidebarCollapsed ? null : "Help & support"}
          </button>
          <button
            aria-label={sidebarCollapsed ? "Sign out" : undefined}
            className={`flex min-h-11 items-center rounded-xl text-left text-sm font-medium text-[#586c70] transition hover:bg-[#f1f5f5] disabled:opacity-60 ${sidebarCollapsed ? "justify-center px-0" : "gap-3 px-3"}`}
            disabled={isLoading}
            onClick={handleSignOut}
            title={sidebarCollapsed ? "Sign out" : undefined}
            type="button"
          >
            <LogOut aria-hidden="true" size={17} />
            {sidebarCollapsed ? null : isLoading ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>

      <main className={`min-h-[calc(100svh-70px)] pb-24 transition-[margin] duration-200 lg:min-h-svh lg:pb-12 ${sidebarCollapsed ? "lg:ml-[76px]" : "lg:ml-[260px]"}`}>
        <div className="mx-auto w-full max-w-[1200px] px-5 py-7 sm:px-8 sm:py-9 lg:px-12 lg:py-10">
          {children}
        </div>
      </main>

      <nav
        aria-label="Student navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[#e5edef] bg-white px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 lg:hidden"
      >
        {primaryNavigation
          .filter(({ label }) => label !== "My courses")
          .map(({ href, icon: Icon, label }) => {
            const active = isNavigationActive(pathname, href);
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-1 text-[10px] ${
                  active ? "font-bold text-[#008577]" : "text-[#59747a]"
                }`}
                href={href}
                key={href}
              >
                <Icon aria-hidden="true" size={19} strokeWidth={active ? 2.4 : 2} />
                {label}
              </Link>
            );
          })}
      </nav>
      <WorkspaceDialog description="Quick answers for common attendance and account questions." onClose={() => setHelpOpen(false)} open={helpOpen} title="Help & support">
        <div className="grid gap-3">
          <div className="rounded-xl border border-[#e5ecea] bg-[#f8faf9] p-4"><p className="m-0 text-sm font-semibold text-[#24464b]">I cannot check in to a class</p><p className="mb-0 mt-1.5 text-xs leading-relaxed text-[#667b7d]">Check that you are registered for the course and that its attendance window is open. If the issue remains, keep the attempt reference and contact your lecturer.</p></div>
          <div className="rounded-xl border border-[#e5ecea] bg-[#f8faf9] p-4"><p className="m-0 text-sm font-semibold text-[#24464b]">I need to correct a record</p><p className="mb-0 mt-1.5 text-xs leading-relaxed text-[#667b7d]">Open the attendance history and submit a correction request. Your original record remains visible while it is reviewed.</p></div>
          <div className="flex flex-wrap gap-2 pt-1"><Link className="inline-flex min-h-10 items-center rounded-lg bg-[#087b70] px-4 text-xs font-semibold text-white" href="/student/history">Open attendance history</Link><Link className="inline-flex min-h-10 items-center rounded-lg border border-[#dce7e4] px-4 text-xs font-semibold text-[#315d58]" href="/student/account">Privacy &amp; device settings</Link></div>
        </div>
      </WorkspaceDialog>
    </div>
  );
}
