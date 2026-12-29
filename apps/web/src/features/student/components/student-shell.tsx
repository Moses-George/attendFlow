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
  History,
  House,
  LogOut,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useGetSessionQuery, useSignOutMutation } from "@/features/auth/api/auth-api";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { sessionCleared } from "@/features/auth/auth-slice";
import { authApi } from "@/features/auth/api/base-api";
import { useToast } from "@/components/toast-provider";
import { useAppDispatch } from "@/store/hooks";
import {
  SidebarBrand,
  SidebarCollapseButton,
  SidebarNavLink,
  SidebarSectionLabel,
} from "@/components/workspace-sidebar";
import { WorkspaceDialog } from "@/components/workspace-dialog";
import { RoleSwitcher } from "@/components/role-switcher";
import { CurrentAcademicPeriodLabel } from "@/components/current-academic-period-label";
import { getStudentAcademicStanding } from "@/features/auth/student-academic-standing";
import { useGetCurrentAcademicPeriodQuery } from "@/store/api/reference-api";

const primaryNavigation: {
  label: string;
  href: string;
  icon: LucideIcon;
}[] = [
  { label: "Home", href: "/student", icon: House },
  { label: "My courses", href: "/student/courses", icon: BookOpen },
  { label: "History", href: "/student/history", icon: History },
  { label: "Progress", href: "/student/progress", icon: ChartNoAxesColumnIncreasing },
];

function isNavigationActive(pathname: string, href: string) {
  if (href === "/student") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function pageLabel(pathname: string) {
  if (pathname === "/student") return "Home";
  if (pathname.startsWith("/student/courses")) return "My courses";
  if (pathname.startsWith("/student/history/correction")) return "Request correction";
  if (pathname.startsWith("/student/history/requests")) return "Request tracking";
  if (pathname.startsWith("/student/history")) return "History";
  if (pathname.startsWith("/student/progress/projection")) return "Attendance projection";
  if (pathname.startsWith("/student/progress")) return "Progress";
  if (pathname.startsWith("/student/attendance")) return "Live check-in";
  if (pathname.startsWith("/student/account")) return "Privacy & device";
  return "Student portal";
}

function initialsFromName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return (parts.map((part) => part[0]).slice(0, 2).join("") || "ST").toUpperCase();
}

export function StudentShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { data: user } = useGetSessionQuery();
  const { data: currentAcademicPeriod } = useGetCurrentAcademicPeriodQuery();
  const { showError } = useToast();
  const [signOut, { isLoading }] = useSignOutMutation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim() || "Student";
  const matric = user?.student_profile?.matric_number ?? "Student account";
  const initials = initialsFromName(fullName);
  const academicStanding = getStudentAcademicStanding(
    user?.student_profile,
    currentAcademicPeriod?.academic_year_label,
  );

  async function handleSignOut() {
    setMenuOpen(false);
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
    dispatch(authApi.util.resetApiState());
    dispatch(sessionCleared());
    router.replace("/login");
  }

  return (
    <div className="min-h-svh bg-[#f8faf9] text-[#0f2426]">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#e4e8e7] bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:hidden">
        <Link
          aria-label="AttendFlow home"
          className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-[#0f2426]"
          href="/student"
        >
          <span className="grid size-7 place-items-center rounded-lg bg-[#0d7c6e] text-white shadow-[0_1px_2px_rgba(13,124,110,0.3)]">
            <Check aria-hidden="true" size={15} strokeWidth={2.75} />
          </span>
          AttendFlow
        </Link>
        <div className="flex items-center gap-1.5">
          <button
            aria-label="Help and support"
            className="grid size-8 place-items-center rounded-lg text-[#5a6d70] transition hover:bg-[#f2f5f4] hover:text-[#0f2426]"
            onClick={() => setHelpOpen(true)}
            type="button"
          >
            <CircleHelp aria-hidden="true" size={17} />
          </button>
          <Link
            aria-label="Open account settings"
            className="grid size-8 place-items-center rounded-full bg-[#ebf6f3] text-[11px] font-semibold text-[#096559]"
            href="/student/account"
          >
            {initials}
          </Link>
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-[#e4e8e7] bg-white py-4 transition-[width,padding] duration-200 lg:flex ${
          sidebarCollapsed ? "w-[68px] px-2.5" : "w-[240px] px-3"
        }`}
      >
        <div
          className={`mb-5 flex h-8 items-center ${
            sidebarCollapsed ? "justify-center" : "justify-between gap-2 px-1"
          }`}
        >
          <SidebarBrand
            className="text-[15px] font-semibold tracking-[-0.025em] text-[#0f2426]"
            collapsed={sidebarCollapsed}
            href="/student"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#0d7c6e] text-white shadow-[0_1px_2px_rgba(13,124,110,0.28)]">
              <Check aria-hidden="true" size={15} strokeWidth={2.75} />
            </span>
            {sidebarCollapsed ? null : <span>AttendFlow</span>}
          </SidebarBrand>
          {!sidebarCollapsed ? (
            <SidebarCollapseButton
              className="text-[#78898c] hover:bg-[#f2f5f4] hover:text-[#0f2426]"
              collapsed={sidebarCollapsed}
              onClick={() => setSidebarCollapsed(true)}
            />
          ) : null}
        </div>

        {sidebarCollapsed ? (
          <div className="mb-3 flex justify-center">
            <SidebarCollapseButton
              className="text-[#78898c] hover:bg-[#f2f5f4] hover:text-[#0f2426]"
              collapsed={sidebarCollapsed}
              onClick={() => setSidebarCollapsed(false)}
            />
          </div>
        ) : null}

        {!sidebarCollapsed ? (
          <div className="mb-4 rounded-xl border border-[#e4e8e7] bg-[#f8faf9] p-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-[#0d7c6e] text-[11px] font-semibold text-white"
              >
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="m-0 truncate text-[13px] font-semibold text-[#0f2426]">
                  {fullName}
                </p>
                <p className="m-0 truncate font-mono text-[10px] text-[#5a6d70]">
                  {matric}
                </p>
                <p className="m-0 mt-0.5 truncate text-[10px] text-[#78898c]">
                  {academicStanding
                    ? `${academicStanding.currentLevel ?? "Not yet started"} · ${
                        academicStanding.expectedGraduationSession
                          ? `Graduation ${academicStanding.expectedGraduationSession}`
                          : "Programme duration not set"
                      }`
                    : "Academic standing not set"}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        <nav aria-label="Student navigation" className="grid gap-0.5">
          <SidebarSectionLabel collapsed={sidebarCollapsed} variant="light">
            Portal
          </SidebarSectionLabel>
          {primaryNavigation.map(({ href, icon, label }) => (
            <SidebarNavLink
              active={isNavigationActive(pathname, href)}
              activeMarker
              collapsed={sidebarCollapsed}
              href={href}
              icon={icon}
              key={href}
              label={label}
              variant="light"
            />
          ))}

          <SidebarSectionLabel collapsed={sidebarCollapsed} variant="light">
            Account
          </SidebarSectionLabel>
          <SidebarNavLink
            active={isNavigationActive(pathname, "/student/account")}
            activeMarker
            collapsed={sidebarCollapsed}
            href="/student/account"
            icon={ShieldCheck}
            label="Privacy & device"
            variant="light"
          />
          <button
            aria-label={sidebarCollapsed ? "Help and support" : undefined}
            className={`flex h-9 items-center rounded-lg text-[13px] font-normal text-[#4f6366] transition hover:bg-[#f2f5f4] hover:text-[#0f2426] ${
              sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
            }`}
            onClick={() => setHelpOpen(true)}
            title={sidebarCollapsed ? "Help & support" : undefined}
            type="button"
          >
            <CircleHelp aria-hidden="true" className="shrink-0 text-[#78898c]" size={16} strokeWidth={1.75} />
            {sidebarCollapsed ? null : <span className="truncate">Help &amp; support</span>}
          </button>
        </nav>

        <div className="mt-auto grid gap-1 border-t border-[#edf1f0] pt-3">
          <RoleSwitcher collapsed={sidebarCollapsed} variant="sidebar" />
          <button
            aria-label={sidebarCollapsed ? "Sign out" : undefined}
            className={`flex h-9 w-full items-center rounded-lg text-left text-[13px] font-normal text-[#5a6d70] transition hover:bg-[#fdf0f2] hover:text-[#b42334] disabled:opacity-60 ${
              sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
            }`}
            disabled={isLoading}
            onClick={handleSignOut}
            title={sidebarCollapsed ? "Sign out" : undefined}
            type="button"
          >
            <LogOut aria-hidden="true" className="shrink-0" size={16} strokeWidth={1.75} />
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
          <span className="text-[#78898c]">Student</span>
          <span aria-hidden="true" className="text-[#cbd5d3]">/</span>
          <span className="truncate font-medium text-[#0f2426]">{pageLabel(pathname)}</span>
        </div>

        <div className="relative flex shrink-0 items-center gap-3">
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
            <span className="max-w-[120px] truncate">{user?.first_name?.trim() || "Student"}</span>
            <ChevronDown aria-hidden="true" className="text-[#78898c]" size={13} />
          </button>
          {menuOpen ? (
            <div className="absolute right-0 top-10 z-50 w-56 rounded-xl border border-[#e4e8e7] bg-white p-1.5 shadow-[0_12px_32px_rgba(12,36,38,0.12)]">
              <div className="border-b border-[#edf1f0] px-2.5 py-2">
                <p className="m-0 truncate text-[12px] font-semibold text-[#0f2426]">{fullName}</p>
                <p className="m-0 truncate font-mono text-[10px] text-[#5a6d70]">{matric}</p>
              </div>
              <RoleSwitcher onSelect={() => setMenuOpen(false)} variant="menu" />
              <Link
                className="mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] text-[#3a5054] transition hover:bg-[#f2f5f4] hover:text-[#0f2426]"
                href="/student/account"
                onClick={() => setMenuOpen(false)}
              >
                <UserRound aria-hidden="true" size={14} />
                Privacy &amp; device
              </Link>
              <button
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] text-[#b42334] transition hover:bg-[#fdf0f2] disabled:opacity-60"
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
        <div className="mx-auto w-full max-w-[1220px] px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Student navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#e4e8e7] bg-white/95 px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 backdrop-blur-md lg:hidden"
      >
        {[
          ...primaryNavigation,
          { label: "Account", href: "/student/account", icon: UserRound },
        ].map(({ href, icon: Icon, label }) => {
          const active = isNavigationActive(pathname, href);
          const mobileLabel = label === "My courses" ? "Courses" : label;
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] transition ${
                active ? "font-semibold text-[#0d7c6e]" : "text-[#5a6d70]"
              }`}
              href={href}
              key={href}
            >
              <Icon aria-hidden="true" size={18} strokeWidth={active ? 2.2 : 1.75} />
              {mobileLabel}
            </Link>
          );
        })}
      </nav>

      <WorkspaceDialog
        description="Quick answers for common attendance and account questions."
        onClose={() => setHelpOpen(false)}
        open={helpOpen}
        title="Help & support"
      >
        <div className="grid gap-3">
          <div className="rounded-xl border border-[#e4e8e7] bg-[#f8faf9] p-3.5">
            <p className="m-0 text-[13px] font-semibold text-[#0f2426]">I cannot check in to a class</p>
            <p className="mb-0 mt-1 text-[12px] leading-relaxed text-[#5a6d70]">
              Check that you are registered for the course and that its attendance window is open. If the issue remains, keep the attempt reference and contact your lecturer.
            </p>
          </div>
          <div className="rounded-xl border border-[#e4e8e7] bg-[#f8faf9] p-3.5">
            <p className="m-0 text-[13px] font-semibold text-[#0f2426]">I need to correct a record</p>
            <p className="mb-0 mt-1 text-[12px] leading-relaxed text-[#5a6d70]">
              Open the attendance history and submit a correction request. Your original record remains visible while it is reviewed.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              className="inline-flex h-9 items-center rounded-lg bg-[#0d7c6e] px-3.5 text-[12px] font-medium text-white hover:bg-[#096559]"
              href="/student/history"
              onClick={() => setHelpOpen(false)}
            >
              Open attendance history
            </Link>
            <Link
              className="inline-flex h-9 items-center rounded-lg border border-[#e4e8e7] bg-white px-3.5 text-[12px] font-medium text-[#0f2426] hover:bg-[#f2f5f4]"
              href="/student/account"
              onClick={() => setHelpOpen(false)}
            >
              Privacy &amp; device settings
            </Link>
          </div>
        </div>
      </WorkspaceDialog>
    </div>
  );
}
