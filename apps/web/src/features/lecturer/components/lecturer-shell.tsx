"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  ChartNoAxesColumnIncreasing,
  Check,
  CircleHelp,
  ClipboardList,
  House,
  LogOut,
  MessageCircle,
  ShieldAlert,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useGetSessionQuery, useSignOutMutation } from "@/features/auth/api/auth-api";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { sessionCleared } from "@/features/auth/auth-slice";
import { useToast } from "@/components/toast-provider";
import { useAppDispatch } from "@/store/hooks";
import { DemoLabel } from "@/components/workspace-ui";
import { SidebarBrand, SidebarCollapseButton, SidebarNavLink } from "@/components/workspace-sidebar";
import { WorkspaceDialog } from "@/components/workspace-dialog";

const navigation: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Overview", href: "/lecturer", icon: House },
  { label: "My courses", href: "/lecturer/courses", icon: BookOpen },
  { label: "Review queue", href: "/lecturer/review", icon: ClipboardList },
  { label: "Early warning", href: "/lecturer/early-warning", icon: ShieldAlert },
  { label: "Assistant", href: "/lecturer/assistant", icon: MessageCircle },
  { label: "Reports", href: "/lecturer/reports", icon: ChartNoAxesColumnIncreasing },
];

function activeLink(pathname: string, href: string) {
  if (href === "/lecturer") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function LecturerShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { data: user } = useGetSessionQuery();
  const { showError } = useToast();
  const [signOut, { isLoading }] = useSignOutMutation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const isProjector = pathname === "/lecturer/projector";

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

  if (isProjector) return <>{children}</>;

  const name = [user?.lecturer_profile?.academic_title, user?.first_name, user?.last_name]
    .filter(Boolean)
    .join(" ") || "Lecturer";

  return (
    <div className="min-h-svh bg-[#f4f8fa] text-[#173b3d]">
      <header className="sticky top-0 z-30 flex h-[62px] items-center justify-between border-b border-[#e3ecee] bg-white px-4 sm:px-7 lg:hidden">
        <Link className="flex items-center gap-2.5 text-lg font-bold text-[#173b3d]" href="/lecturer">
          <span className="grid size-8 place-items-center rounded-lg bg-[#dff4ed] text-[#008577]">
            <Check aria-hidden="true" size={19} strokeWidth={2.5} />
          </span>
          AttendFlow
        </Link>
        <div className="flex items-center gap-1.5">
          <button aria-label="Help and accessibility" className="grid size-9 place-items-center rounded-xl text-[#637b80] transition hover:bg-[#f1f6f6] hover:text-[#087b70]" onClick={() => setHelpOpen(true)} type="button"><CircleHelp aria-hidden="true" size={18} /></button>
          <Link aria-label="Open lecturer profile" className="grid size-9 place-items-center rounded-xl bg-[#f1f6f6] text-[#087b70]" href="/lecturer"><UserRound aria-hidden="true" size={18} /></Link>
        </div>
      </header>

      <aside className={`fixed inset-y-0 left-0 z-30 hidden flex-col overflow-y-auto overflow-x-hidden border-r border-white/5 bg-[#102f32] py-5 text-[#cfdddc] shadow-[8px_0_28px_rgba(14,42,43,0.08)] transition-[width,padding] duration-200 lg:flex ${sidebarCollapsed ? "w-[76px] px-1" : "w-[216px] px-3"}`}>
        <div className={`mb-1 flex items-center ${sidebarCollapsed ? "justify-center" : "justify-between gap-2"}`}>
          <SidebarBrand className="text-[18px] font-bold tracking-tight text-white" collapsed={sidebarCollapsed} href="/lecturer">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#24675e] text-[#b9eee0]">
              <Check aria-hidden="true" size={19} strokeWidth={2.5} />
            </span>
            {sidebarCollapsed ? null : <span>AttendFlow</span>}
          </SidebarBrand>
          <SidebarCollapseButton className="text-[#cfdddc]" collapsed={sidebarCollapsed} onClick={() => setSidebarCollapsed((value) => !value)} />
        </div>
        {!sidebarCollapsed ? <p className="mb-7 ml-1 text-[9px] uppercase tracking-[0.14em] text-[#a6c1be]">Lecturer workspace</p> : null}
        <nav aria-label="Lecturer navigation" className="grid gap-1">
          {navigation.map(({ href, icon: Icon, label }) => {
            const active = activeLink(pathname, href);
            return (
              <SidebarNavLink
                active={active}
                collapsed={sidebarCollapsed}
                href={href}
                icon={Icon}
                key={href}
                label={label}
              />
            );
          })}
        </nav>
        <div className={`mt-auto grid gap-2 pb-1 text-[10px] text-[#afc2c0] ${sidebarCollapsed ? "justify-items-center" : "px-2"}`}>
          {!sidebarCollapsed ? <><p className="mb-1 font-semibold">2026 / 2027</p><p className="m-0">{name}</p></> : null}
          <button className="flex items-center gap-2 text-left hover:text-white disabled:opacity-60" disabled={isLoading} onClick={handleSignOut} type="button">
            <LogOut aria-hidden="true" size={14} />
            {sidebarCollapsed ? null : isLoading ? "Signing out…" : "Sign out"}
          </button>
          <button aria-label={sidebarCollapsed ? "Help and accessibility" : undefined} className={`flex items-center gap-2 text-left hover:text-white ${sidebarCollapsed ? "justify-center" : ""}`} onClick={() => setHelpOpen(true)} title={sidebarCollapsed ? "Help and accessibility" : undefined} type="button">
            <CircleHelp aria-hidden="true" size={14} />
            {sidebarCollapsed ? null : "Help & accessibility"}
          </button>
        </div>
      </aside>

      <div className={`hidden h-[56px] items-center justify-between border-b border-[#e5edef] bg-white px-7 text-[10px] text-[#6d8287] lg:flex lg:pr-7 ${sidebarCollapsed ? "lg:pl-[100px]" : "lg:pl-[240px]"}`}>
        <div className="flex items-center gap-2">
          <span>Workspace</span><span aria-hidden="true">/</span>
          <span className="text-[#26464b]">{navigation.find(({ href }) => activeLink(pathname, href))?.label ?? "Lecturer workspace"}</span>
        </div>
        <div className="flex items-center gap-4"><DemoLabel /><span>Semester 1, 2026/27</span><span className="rounded-lg bg-[#dff3ed] px-3 py-2 text-[9px] font-semibold uppercase text-[#007f73]">Lecturer account</span></div>
      </div>

      <main className={`min-h-[calc(100svh-62px)] pb-24 transition-[margin] duration-200 lg:min-h-[calc(100svh-56px)] lg:pb-10 ${sidebarCollapsed ? "lg:ml-[76px]" : "lg:ml-[216px]"}`}>
        <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-7 sm:py-8 lg:px-6 xl:px-8">
          <div className="mb-4 flex justify-end lg:hidden"><DemoLabel /></div>
          {children}
        </div>
      </main>

      <nav aria-label="Lecturer navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#e3ecee] bg-white px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 lg:hidden">
        {navigation.filter(({ label }) => ["Overview", "My courses", "Review queue", "Early warning", "Reports"].includes(label)).map(({ href, icon: Icon, label }) => {
          const active = activeLink(pathname, href);
          const mobileLabel = label === "Early warning" ? "Support" : label === "My courses" ? "Courses" : label === "Review queue" ? "Review" : label;
          return (
            <Link aria-current={active ? "page" : undefined} className={`flex min-h-12 flex-col items-center justify-center gap-1 text-[9px] ${active ? "font-bold text-[#008577]" : "text-[#61787d]"}`} href={href} key={href}>
              <Icon aria-hidden="true" size={17} strokeWidth={active ? 2.4 : 2} />
              {mobileLabel}
            </Link>
          );
        })}
      </nav>
      <WorkspaceDialog description="Shortcuts and guidance for managing courses, reviews, and attendance sessions." onClose={() => setHelpOpen(false)} open={helpOpen} title="Help & accessibility">
        <div className="grid gap-3">
          <div className="rounded-xl border border-[#e5ecea] bg-[#f8faf9] p-4"><p className="m-0 text-sm font-semibold text-[#24464b]">Review decisions</p><p className="mb-0 mt-1.5 text-xs leading-relaxed text-[#667b7d]">Include a concise reason in every review. Uncertain evidence should be resolved by a person, not treated as a finding.</p></div>
          <div className="rounded-xl border border-[#e5ecea] bg-[#f8faf9] p-4"><p className="m-0 text-sm font-semibold text-[#24464b]">Keyboard access</p><p className="mb-0 mt-1.5 text-xs leading-relaxed text-[#667b7d]">Use Tab to move through controls, Enter to activate links and buttons, and Escape to close dialogs.</p></div>
          <Link className="inline-flex min-h-10 items-center justify-center justify-self-start rounded-lg border border-[#dce7e4] px-4 text-xs font-semibold text-[#315d58]" href="/lecturer/review">Open review queue</Link>
        </div>
      </WorkspaceDialog>
    </div>
  );
}
