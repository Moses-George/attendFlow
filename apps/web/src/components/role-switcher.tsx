"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Building2,
  GraduationCap,
  ServerCog,
  Settings2,
} from "lucide-react";
import { useGetSessionQuery, useSelectWorkspaceMutation } from "@/features/auth/api/auth-api";
import { authApi } from "@/features/auth/api/base-api";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { sessionReceived } from "@/features/auth/auth-slice";
import type { UserRole } from "@/features/auth/auth-types";
import { getRoleDashboardPath, getStudentSetupPath } from "@/features/auth/role-route";
import { useAppDispatch } from "@/store/hooks";
import { useToast } from "@/components/toast-provider";
import { WorkspaceDialog } from "@/components/workspace-dialog";

const ROLE_META: Record<
  UserRole,
  { label: string; description: string; icon: typeof GraduationCap }
> = {
  student: {
    label: "Student",
    description: "Mark attendance, view courses, and manage privacy preferences.",
    icon: GraduationCap,
  },
  lecturer: {
    label: "Lecturer",
    description: "Run attendance sessions, review exceptions, and view reports.",
    icon: BookOpen,
  },
  department_admin: {
    label: "Department admin",
    description: "Manage course offerings and assignments for your department.",
    icon: Settings2,
  },
  school_admin: {
    label: "School admin",
    description: "Manage the entire institution, periods, users, and policies.",
    icon: Building2,
  },
  it_admin: {
    label: "IT admin",
    description: "Manage system health, privacy operations, and model governance.",
    icon: ServerCog,
  },
};

export function RoleSwitcher({
  variant = "menu",
  collapsed = false,
  dark = false,
  onSelect,
}: {
  variant?: "menu" | "sidebar";
  collapsed?: boolean;
  dark?: boolean;
  onSelect?: () => void;
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { data: user } = useGetSessionQuery();
  const { showError } = useToast();
  const [selectWorkspace, { isLoading }] = useSelectWorkspaceMutation();
  const [pendingRole, setPendingRole] = useState<UserRole | null>(null);

  if (!user || user.roles.length < 2) return null;

  const otherRoles = user.roles.filter((role) => role !== user.active_role);
  if (!otherRoles.length) return null;

  const currentMeta = user.active_role ? ROLE_META[user.active_role] : null;
  const targetMeta = pendingRole ? ROLE_META[pendingRole] : null;

  async function confirmSwitch() {
    if (!pendingRole) return;
    try {
      const response = await selectWorkspace(pendingRole).unwrap();
      dispatch(authApi.util.resetApiState());
      dispatch(sessionReceived(response.user));
      const nextRole = pendingRole;
      setPendingRole(null);
      onSelect?.();
      if (response.next_step === "student_setup") {
        router.replace(getStudentSetupPath(response.user.student_setup_step));
      } else {
        router.replace(getRoleDashboardPath(nextRole));
      }
    } catch (error) {
      showError(
        getApiErrorMessage(error, "We couldn’t switch your workspace. Please try again."),
      );
    }
  }

  return (
    <>
      {variant === "sidebar" ? (
        <div className="grid gap-1">
          {otherRoles.map((role) => {
            const meta = ROLE_META[role];
            return (
              <button
                aria-label={collapsed ? `Switch to ${meta.label}` : undefined}
                className={`flex h-9 w-full items-center rounded-lg text-left text-[12px] font-medium transition ${
                  dark
                    ? "text-[#8ef0d6] hover:bg-white/[0.08] hover:text-white"
                    : "text-[#0d7c6e] hover:bg-[#ebf6f3]"
                } ${collapsed ? "justify-center px-0" : "gap-2.5 px-3"}`}
                key={role}
                onClick={() => setPendingRole(role)}
                title={collapsed ? `Switch to ${meta.label}` : undefined}
                type="button"
              >
                <ArrowLeftRight aria-hidden="true" className="shrink-0" size={14} />
                {collapsed ? null : <span className="truncate">Switch to {meta.label}</span>}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="my-1 border-b border-[#edf1f0] pb-1">
          <p className="m-0 px-2.5 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#78898c]">
            Switch workspace
          </p>
          {otherRoles.map((role) => {
            const meta = ROLE_META[role];
            const Icon = meta.icon;
            return (
              <button
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium text-[#0f2426] transition hover:bg-[#ebf6f3] hover:text-[#096559]"
                key={role}
                onClick={() => setPendingRole(role)}
                type="button"
              >
                <Icon aria-hidden="true" className="shrink-0 text-[#0d7c6e]" size={14} />
                <span className="flex-1 truncate">{meta.label}</span>
                <ArrowLeftRight aria-hidden="true" className="shrink-0 text-[#849598]" size={12} />
              </button>
            );
          })}
        </div>
      )}

      <WorkspaceDialog
        description="You will switch workspaces immediately without signing out. Your permissions will match the selected role."
        onClose={() => {
          if (!isLoading) setPendingRole(null);
        }}
        open={pendingRole !== null}
        title={targetMeta ? `Switch to ${targetMeta.label}?` : "Switch workspace?"}
      >
        {targetMeta ? (
          <div className="grid gap-5">
            <div className="grid items-center gap-3 rounded-xl border border-[#e4e8e7] bg-[#f8faf9] p-4 sm:grid-cols-[1fr_auto_1fr]">
              <div>
                <p className="m-0 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#78898c]">
                  Current
                </p>
                <p className="mb-0 mt-1 text-[13px] font-semibold text-[#0f2426]">
                  {currentMeta?.label ?? "Workspace"}
                </p>
              </div>
              <span className="grid size-8 place-items-center rounded-full border border-[#dce3e2] bg-white text-[#0d7c6e]">
                <ArrowRight aria-hidden="true" size={14} />
              </span>
              <div>
                <p className="m-0 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#0d7c6e]">
                  Switch to
                </p>
                <p className="mb-0 mt-1 text-[13px] font-semibold text-[#0f2426]">
                  {targetMeta.label}
                </p>
                <p className="mb-0 mt-0.5 text-[11px] leading-snug text-[#5a6d70]">
                  {targetMeta.description}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-[#edf1f0] pt-4">
              <button
                className="h-9 rounded-lg border border-[#d6dedd] bg-white px-4 text-[12px] font-medium text-[#0f2426] transition hover:bg-[#f2f5f4] disabled:opacity-60"
                disabled={isLoading}
                onClick={() => setPendingRole(null)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0d7c6e] px-4 text-[12px] font-semibold text-white transition hover:bg-[#096559] disabled:opacity-60"
                disabled={isLoading}
                onClick={confirmSwitch}
                type="button"
              >
                <ArrowLeftRight aria-hidden="true" size={13} />
                {isLoading ? "Switching…" : `Switch to ${targetMeta.label}`}
              </button>
            </div>
          </div>
        ) : null}
      </WorkspaceDialog>
    </>
  );
}
