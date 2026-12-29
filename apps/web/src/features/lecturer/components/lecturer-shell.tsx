"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  BookOpen,
  ChartNoAxesColumnIncreasing,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  House,
  LogOut,
  MessageCircle,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import { useGetSessionQuery, useSignOutMutation } from "@/features/auth/api/auth-api";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { sessionCleared } from "@/features/auth/auth-slice";
import { authApi } from "@/features/auth/api/base-api";
import { useToast } from "@/components/toast-provider";
import { useAppDispatch } from "@/store/hooks";
import { DemoLabel } from "@/components/workspace-ui";
import { RoleSwitcher } from "@/components/role-switcher";
import {
  SidebarBrand,
  SidebarCollapseButton,
  SidebarNavLink,
  SidebarSectionLabel,
} from "@/components/workspace-sidebar";
import { WorkspaceDialog } from "@/components/workspace-dialog";
import { CurrentAcademicPeriodLabel } from "@/components/current-academic-period-label";
import { reviewItems } from "../data/demo-data";

type NavItem = { label: string; href: string; icon: LucideIcon; badge?: number };

const teachingNav: NavItem[] = [
  { label: "Overview", href: "/lecturer", icon: House },
  { label: "My courses", href: "/lecturer/courses", icon: BookOpen },
  { label: "Review queue", href: "/lecturer/review", icon: ClipboardList, badge: reviewItems.length },
];

const insightsNav: NavItem[] = [
  { label: "Early warning", href: "/lecturer/early-warning", icon: ShieldAlert },
  { label: "Assistant", href: "/lecturer/assistant", icon: MessageCircle },
  { label: "Reports", href: "/lecturer/reports", icon: ChartNoAxesColumnIncreasing },
];

const allNav = [...teachingNav, ...insightsNav];

function activeLink(pathname: string, href: string) {
  if (href === "/lecturer") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function pageTitle(pathname: string) {
  const match = allNav.find(({ href }) => activeLink(pathname, href));
  if (pathname.startsWith("/lecturer/sessions/new")) return "Start session";
  if (pathname.startsWith("/lecturer/sessions")) return "Attendance sessions";
  if (pathname.startsWith("/lecturer/headcount")) return "Room headcount";
  if (pathname.startsWith("/lecturer/finalise")) return "Finalise session";
  if (pathname.startsWith("/lecturer/early-warning/outreach")) return "Support outreach";
  if (pathname.startsWith("/lecturer/review/attempt")) return "Attempt review";
  if (pathname.startsWith("/lecturer/review/flag")) return "Pattern flag review";
  if (pathname.startsWith("/lecturer/review/correction")) return "Correction review";
  return match?.label ?? "Lecturer workspace";
}

function getInitials(name: string) {
  const clean = name.replace(/^(dr\.?|prof\.?|mr\.?|mrs\.?|ms\.?)\s+/i, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  return (parts.map((part) => part[0]).slice(0, 2).join("") || "LC").toUpperCase();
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
  const [menuOpen, setMenuOpen] = useState(false);
  const isProjector = pathname === "/lecturer/projector";
  const isAttendancePage =
    pathname === "/lecturer" ||
    pathname.startsWith("/lecturer/courses") ||
    pathname.startsWith("/lecturer/sessions");
  const showDemoLabel = !isAttendancePage;

  async function handleSignOut() {
    setMenuOpen(false);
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

  if (isProjector) return <>{children}</>;

  const name =
    [user?.lecturer_profile?.academic_title, user?.first_name, user?.last_name]
      .filter(Boolean)
      .join(" ") || "Dr. Chidi Okafor";
  const initials = getInitials(name);

  return (
    <div className="min-h-svh bg-[#f8faf9] text-[#0f2426]">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#e4e8e7] bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:hidden">
        <Link className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-[#0f2426]" href="/lecturer">
          <span className="grid size-7 place-items-center rounded-lg bg-[#0d7c6e] text-white shadow-[0_1px_2px_rgba(13,124,110,0.3)]">
            <Check aria-hidden="true" size={15} strokeWidth={2.75} />
          </span>
          AttendFlow
        </Link>
        <div className="flex items-center gap-1.5">
          <button
            aria-label="Help and accessibility"
            className="grid size-8 place-items-center rounded-lg text-[#5a6d70] transition hover:bg-[#f2f5f4] hover:text-[#0f2426]"
            onClick={() => setHelpOpen(true)}
            type="button"
          >
            <CircleHelp aria-hidden="true" size={17} />
          </button>
          <span className="grid size-8 place-items-center rounded-full bg-[#ebf6f3] text-[11px] font-semibold text-[#096559]">
            {initials}
          </span>
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside
        className={`sidebar-scroll fixed inset-y-0 left-0 z-30 hidden flex-col overflow-y-auto overflow-x-hidden border-r border-white/[0.06] bg-[#0c2426] py-4 text-[#b3c5c4] transition-[width,padding] duration-200 lg:flex ${
          sidebarCollapsed ? "w-[68px] px-2.5" : "w-[240px] px-3"
        }`}
      >
        <div
          className={`mb-5 flex h-8 items-center ${
            sidebarCollapsed ? "justify-center" : "justify-between gap-2 px-1"
          }`}
        >
          <SidebarBrand
            className="text-[15px] font-semibold tracking-[-0.025em] text-white"
            collapsed={sidebarCollapsed}
            href="/lecturer"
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
          <div className="mb-3 flex justify-center">
            <SidebarCollapseButton
              className="text-[#8cb0ad] hover:bg-white/[0.08] hover:text-white"
              collapsed={sidebarCollapsed}
              onClick={() => setSidebarCollapsed(false)}
            />
          </div>
        ) : null}

        <nav aria-label="Lecturer navigation" className="grid gap-0.5">
          <SidebarSectionLabel collapsed={sidebarCollapsed}>Teaching</SidebarSectionLabel>
          {teachingNav.map(({ href, icon, label, badge }) => (
            <SidebarNavLink
              active={activeLink(pathname, href)}
              activeMarker
              badge={badge}
              collapsed={sidebarCollapsed}
              href={href}
              icon={icon}
              key={href}
              label={label}
            />
          ))}

          <SidebarSectionLabel collapsed={sidebarCollapsed}>Insights</SidebarSectionLabel>
          {insightsNav.map(({ href, icon, label }) => (
            <SidebarNavLink
              active={activeLink(pathname, href)}
              activeMarker
              collapsed={sidebarCollapsed}
              href={href}
              icon={icon}
              key={href}
              label={label}
            />
          ))}
        </nav>

        <div className="mt-auto grid gap-1 border-t border-white/[0.08] pt-3">
          {!sidebarCollapsed ? (
            <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-white/[0.05] px-2.5 py-2">
              <span
                aria-hidden="true"
                className="grid size-7 shrink-0 place-items-center rounded-full bg-[#1d5e57] text-[10px] font-semibold text-[#c7f7e6]"
              >
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="m-0 truncate text-[12px] font-medium text-white">{name}</p>
                <p className="m-0 truncate text-[10px] text-[#84a6a3]">
                  <CurrentAcademicPeriodLabel />
                </p>
              </div>
            </div>
          ) : null}
          <RoleSwitcher collapsed={sidebarCollapsed} dark variant="sidebar" />
          <button
            aria-label={sidebarCollapsed ? "Help and accessibility" : undefined}
            className={`flex h-9 items-center rounded-lg text-[12px] text-[#b3c5c4] transition hover:bg-white/[0.06] hover:text-white ${
              sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
            }`}
            onClick={() => setHelpOpen(true)}
            title={sidebarCollapsed ? "Help and accessibility" : undefined}
            type="button"
          >
            <CircleHelp aria-hidden="true" className="shrink-0 text-[#7d9c9a]" size={15} />
            {sidebarCollapsed ? null : "Help & accessibility"}
          </button>
          <button
            aria-label={sidebarCollapsed ? "Sign out" : undefined}
            className={`flex h-9 items-center rounded-lg text-left text-[12px] text-[#b3c5c4] transition hover:bg-white/[0.06] hover:text-white disabled:opacity-60 ${
              sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
            }`}
            disabled={isLoading}
            onClick={handleSignOut}
            title={sidebarCollapsed ? "Sign out" : undefined}
            type="button"
          >
            <LogOut aria-hidden="true" className="shrink-0 text-[#7d9c9a]" size={15} />
            {sidebarCollapsed ? null : isLoading ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Desktop Topbar */}
      <header
        className={`fixed inset-x-0 top-0 z-20 hidden h-14 items-center justify-between border-b border-[#e4e8e7] bg-white/85 px-6 backdrop-blur-md transition-[left] duration-200 lg:flex ${
          sidebarCollapsed ? "left-[68px]" : "left-[240px]"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2 text-[13px]">
          <span className="text-[#78898c]">Lecturer</span>
          <span aria-hidden="true" className="text-[#cbd5d3]">/</span>
          <span className="truncate font-medium text-[#0f2426]">{pageTitle(pathname)}</span>
        </div>

        <div className="relative flex shrink-0 items-center gap-3">
          {showDemoLabel ? <DemoLabel /> : null}
          <span className="hidden text-[12px] text-[#5a6d70] xl:inline">
            <CurrentAcademicPeriodLabel />
          </span>
          <span aria-hidden="true" className="hidden h-4 w-px bg-[#e4e8e7] xl:inline" />
          <button
            aria-expanded={menuOpen}
            className="flex h-8 items-center gap-2 rounded-full border border-[#e4e8e7] bg-white pl-1 pr-2.5 text-[12px] font-medium text-[#0f2426] transition hover:bg-[#f8faf9]"
            onClick={() => setMenuOpen((prev) => !prev)}
            type="button"
          >
            <span className="grid size-6 place-items-center rounded-full bg-[#ebf6f3] text-[10px] font-semibold text-[#096559]">
              {initials}
            </span>
            <span className="max-w-[140px] truncate">{name}</span>
            <ChevronDown aria-hidden="true" className="text-[#78898c]" size={13} />
          </button>
          {menuOpen ? (
            <div className="absolute right-0 top-10 z-50 w-56 rounded-xl border border-[#e4e8e7] bg-white p-1.5 shadow-[0_12px_32px_rgba(12,36,38,0.12)]">
              <div className="border-b border-[#edf1f0] px-2.5 py-2">
                <p className="m-0 truncate text-[12px] font-semibold text-[#0f2426]">{name}</p>
                <p className="m-0 text-[10px] text-[#5a6d70]">Lecturer workspace</p>
              </div>
              <RoleSwitcher onSelect={() => setMenuOpen(false)} variant="menu" />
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

      {/* Main Content */}
      <main
        className={`min-h-[calc(100svh-56px)] pb-24 transition-[margin] duration-200 lg:min-h-svh lg:pb-12 lg:pt-14 ${
          sidebarCollapsed ? "lg:ml-[68px]" : "lg:ml-[240px]"
        }`}
      >
        <div className="mx-auto w-full max-w-[1380px] px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
          <div className="mb-4 flex justify-end lg:hidden">
            {showDemoLabel ? <DemoLabel /> : null}
          </div>
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Lecturer navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#e4e8e7] bg-white/95 px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 backdrop-blur-md lg:hidden"
      >
        {allNav
          .filter(({ label }) => ["Overview", "My courses", "Review queue", "Early warning", "Reports"].includes(label))
          .map(({ href, icon: Icon, label }) => {
            const active = activeLink(pathname, href);
            const mobileLabel =
              label === "Early warning"
                ? "Support"
                : label === "My courses"
                  ? "Courses"
                  : label === "Review queue"
                    ? "Review"
                    : label;
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] ${
                  active ? "font-semibold text-[#0d7c6e]" : "text-[#5a6d70]"
                }`}
                href={href}
                key={href}
              >
                <Icon aria-hidden="true" size={17} strokeWidth={active ? 2.2 : 1.75} />
                {mobileLabel}
              </Link>
            );
          })}
      </nav>

      <WorkspaceDialog
        description="Shortcuts and guidance for managing courses, reviews, and attendance sessions."
        onClose={() => setHelpOpen(false)}
        open={helpOpen}
        title="Help & accessibility"
      >
        <div className="grid gap-3">
          <div className="rounded-xl border border-[#e4e8e7] bg-[#f8faf9] p-3.5">
            <p className="m-0 text-[13px] font-semibold text-[#0f2426]">Review decisions</p>
            <p className="mb-0 mt-1 text-[12px] leading-relaxed text-[#5a6d70]">
              Include a concise reason in every review. Uncertain evidence should be resolved by a person, not treated as a finding.
            </p>
          </div>
          <div className="rounded-xl border border-[#e4e8e7] bg-[#f8faf9] p-3.5">
            <p className="m-0 text-[13px] font-semibold text-[#0f2426]">Keyboard access</p>
            <p className="mb-0 mt-1 text-[12px] leading-relaxed text-[#5a6d70]">
              Use Tab to move through controls, Enter to activate links and buttons, and Escape to close dialogs.
            </p>
          </div>
          <Link
            className="inline-flex h-9 items-center justify-center justify-self-start rounded-lg bg-[#0d7c6e] px-3.5 text-[12px] font-medium text-white hover:bg-[#096559]"
            href="/lecturer/review"
            onClick={() => setHelpOpen(false)}
          >
            Open review queue
          </Link>
        </div>
      </WorkspaceDialog>
    </div>
  );
}
