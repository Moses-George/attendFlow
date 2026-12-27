"use client";

import { ArrowLeft, ArrowRight, Repeat2 } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { WorkspaceDialog } from "@/components/workspace-dialog";
import { useToast } from "@/components/toast-provider";
import { sessionReceived } from "../auth-slice";
import { useSelectWorkspaceMutation } from "../api/auth-api";
import { getApiErrorMessage } from "../api/error-message";
import {
  getUserRoleLabel,
  type UserRole,
} from "../auth-types";
import { getRoleDashboardPath, getStudentSetupPath } from "../role-route";
import { useAppDispatch } from "@/store/hooks";

export function RoleSwitcher({
  activeRole,
  compact = false,
  onSwitched,
  roles,
}: {
  activeRole: UserRole | null;
  compact?: boolean;
  onSwitched?: () => void;
  roles: UserRole[];
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { showError } = useToast();
  const [selectWorkspace, { isLoading }] = useSelectWorkspaceMutation();
  const [open, setOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const otherRoles = roles.filter((role) => role !== activeRole);

  async function confirmSwitch() {
    if (!selectedRole) return;

    try {
      const response = await selectWorkspace(selectedRole).unwrap();
      dispatch(sessionReceived(response.user));
      onSwitched?.();
      setOpen(false);
      setSelectedRole(null);
      if (response.next_step === "student_setup") {
        router.replace(getStudentSetupPath(response.user.student_setup_step));
      } else {
        router.replace(getRoleDashboardPath(selectedRole));
      }
    } catch (error) {
      showError(
        getApiErrorMessage(error, "We couldn’t switch accounts. Please try again."),
      );
    }
  }

  function closeDialog() {
    setOpen(false);
    setSelectedRole(null);
  }

  if (otherRoles.length === 0) return null;

  return (
    <>
      <button
        aria-label="Switch account"
        className={
          compact
            ? "grid size-8 place-items-center rounded-lg text-[#5a6d70] transition hover:bg-[#f2f5f4] hover:text-[#0f2426] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7c6e]"
            : "mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] text-[#3a5054] transition hover:bg-[#f2f5f4] hover:text-[#0f2426] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7c6e]"
        }
        onClick={() => {
          setSelectedRole(null);
          setOpen(true);
        }}
        title="Switch account"
        type="button"
      >
        <Repeat2 aria-hidden="true" size={14} />
        {compact ? <span className="sr-only">Switch account</span> : "Switch account"}
      </button>
      <WorkspaceDialog
        description={
          selectedRole
            ? `Switch from ${activeRole ? getUserRoleLabel(activeRole) : "your current role"} to ${getUserRoleLabel(selectedRole)}? Your sign-in and assigned permissions will stay the same.`
            : "Choose another role assigned to your account."
        }
        onClose={closeDialog}
        open={open}
        title={selectedRole ? "Confirm account switch" : "Switch account"}
      >
        {selectedRole ? (
          <div className="flex flex-wrap justify-end gap-2">
            <button
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#d4e2df] bg-white px-3.5 text-[13px] font-medium text-[#3a5054] transition hover:bg-[#f2f5f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7c6e] disabled:cursor-wait disabled:opacity-60"
              disabled={isLoading}
              onClick={() => setSelectedRole(null)}
              type="button"
            >
              <ArrowLeft aria-hidden="true" size={14} />
              Choose another role
            </button>
            <button
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#0d7c6e] px-3.5 text-[13px] font-semibold text-white transition hover:bg-[#096559] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7c6e] disabled:cursor-wait disabled:opacity-60"
              disabled={isLoading}
              onClick={confirmSwitch}
              type="button"
            >
              {isLoading ? "Switching…" : "Confirm switch"}
              {isLoading ? null : <ArrowRight aria-hidden="true" size={14} />}
            </button>
          </div>
        ) : (
          <div className="grid gap-2">
            {otherRoles.map((role) => (
              <button
                className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-[#e4e8e7] bg-white px-3.5 text-left text-[13px] font-medium text-[#0f2426] transition hover:border-[#0d7c6e] hover:bg-[#f8faf9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7c6e]"
                key={role}
                onClick={() => setSelectedRole(role)}
                type="button"
              >
                <span className="flex items-center gap-2">
                  <Repeat2 aria-hidden="true" className="text-[#0d7c6e]" size={15} />
                  Switch to {getUserRoleLabel(role)}
                </span>
                <ArrowRight aria-hidden="true" className="text-[#78898c]" size={14} />
              </button>
            ))}
          </div>
        )}
      </WorkspaceDialog>
    </>
  );
}
