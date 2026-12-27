"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Building2, GraduationCap, ServerCog, Settings2, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useGetSessionQuery, useSelectWorkspaceMutation, useSignOutMutation } from "../api/auth-api";
import { getApiErrorMessage } from "../api/error-message";
import { sessionCleared, sessionReceived } from "../auth-slice";
import type { UserRole } from "../auth-types";
import { getRoleDashboardPath, getStudentSetupPath } from "../role-route";
import { useAppDispatch } from "@/store/hooks";
import { useToast } from "@/components/toast-provider";

const workspaceDetails: Record<
  UserRole,
  { title: string; description: string; icon: typeof GraduationCap }
> = {
  student: {
    title: "Student",
    description: "Mark attendance, review history, and manage your privacy choices.",
    icon: GraduationCap,
  },
  lecturer: {
    title: "Lecturer",
    description: "Run class sessions, review evidence, and support students.",
    icon: BookOpen,
  },
  department_admin: {
    title: "Department admin",
    description: "Manage offerings, registrations, and assignments for your department.",
    icon: Settings2,
  },
  school_admin: {
    title: "School admin",
    description: "Manage the entire institution, departments, users, policies, and audits.",
    icon: Building2,
  },
  it_admin: {
    title: "IT admin",
    description: "Manage system health, privacy operations, model registry, and monitoring.",
    icon: ServerCog,
  },
};

export function WorkspacePicker() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { data: user } = useGetSessionQuery();
  const { showError } = useToast();
  const [selectWorkspace, { isLoading }] = useSelectWorkspaceMutation();
  const [signOut, { isLoading: signingOut }] = useSignOutMutation();
  const autoSelectedUserId = useRef<string | null>(null);
  const [autoSelectFailed, setAutoSelectFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!user || user.roles.length !== 1) return;
    const [role] = user.roles;
    if (!role) return;

    if (user.active_role === role) {
      if (role === "student" && user.student_setup_required) {
        router.replace(getStudentSetupPath(user.student_setup_step));
      } else {
        router.replace(getRoleDashboardPath(role));
      }
      return;
    }

    if (autoSelectedUserId.current === user.id) return;
    autoSelectedUserId.current = user.id;
    void selectWorkspace(role)
      .unwrap()
      .then((response) => {
        dispatch(sessionReceived(response.user));
        setAutoSelectFailed(false);
        if (response.next_step === "student_setup") {
          router.replace(getStudentSetupPath(response.user.student_setup_step));
        } else if (response.user.active_role) {
          router.replace(getRoleDashboardPath(response.user.active_role));
        } else {
          router.replace("/choose-workspace");
        }
      })
      .catch((error: unknown) => {
        setAutoSelectFailed(true);
        showError(
          getApiErrorMessage(
            error,
            "We couldn’t open your assigned workspace. Try again.",
          ),
        );
      });
  }, [dispatch, retryCount, router, selectWorkspace, showError, user]);

  async function chooseWorkspace(role: UserRole) {
    if (!user?.roles.includes(role)) {
      showError("That workspace is not assigned to your account.");
      return;
    }
    try {
      const response = await selectWorkspace(role).unwrap();
      dispatch(sessionReceived(response.user));
      if (response.next_step === "student_setup") {
        router.replace(getStudentSetupPath(response.user.student_setup_step));
      } else {
        router.replace("/opening-account");
      }
    } catch (error) {
      showError(
        getApiErrorMessage(error, "We couldn’t open that workspace. Try again."),
      );
    }
  }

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

  function retryAssignedWorkspace() {
    autoSelectedUserId.current = null;
    setAutoSelectFailed(false);
    setRetryCount((count) => count + 1);
  }

  if (user?.roles.length === 1) {
    return (
      <main className="grid min-h-svh place-items-center bg-[#f4f8f9] px-5 text-center">
        <div>
          <p
            aria-live="polite"
            className="text-sm text-[#567176]"
            role="status"
          >
            Opening your assigned workspace…
          </p>
          {autoSelectFailed ? (
            <button
              className="mt-4 rounded-lg px-4 py-2 text-sm font-semibold text-[#007f73] underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73] disabled:opacity-60"
              disabled={isLoading}
              onClick={retryAssignedWorkspace}
              type="button"
            >
              Try again
            </button>
          ) : null}
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-svh bg-[#f4f8f9] text-[#173b3d]">
      <header className="flex h-20 items-center justify-between bg-white px-5 sm:px-8 lg:px-12">
        <span className="text-xl font-bold tracking-tight sm:text-[22px]">
          AttendFlow
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wide text-[#007f73]">
          Signed in securely
        </span>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12 lg:px-12 lg:py-16">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-wide text-[#007f73]">
          Choose workspace
        </p>
        <h1 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Choose your workspace
        </h1>
        <p className="mb-7 text-sm text-[#567176] sm:text-base">
          {user && user.roles.length > 1
            ? "You have more than one role at this institution."
            : "Open your assigned workspace."}
        </p>

        <div className="grid gap-4 lg:grid-cols-3">
          {(user?.roles ?? []).map((role) => {
            const workspace = workspaceDetails[role];
            const Icon = workspace.icon;
            return (
              <button
                className="group flex min-h-40 flex-col rounded-2xl border border-[#d6e3e7] bg-white p-5 text-left transition hover:border-[#00877a] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73] disabled:opacity-60 sm:p-6"
                disabled={isLoading}
                key={role}
                onClick={() => chooseWorkspace(role)}
                type="button"
              >
                <span className="flex w-full items-center justify-between gap-3">
                  <span className="flex items-center gap-3 text-lg font-semibold">
                    <Icon aria-hidden="true" className="text-[#007f73]" size={20} />
                    {workspace.title}
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-1"
                    size={18}
                  />
                </span>
                <span className="mt-4 text-sm leading-relaxed text-[#567176]">
                  {workspace.description}
                </span>
              </button>
            );
          })}
        </div>

        <aside className="mt-5 flex gap-3 rounded-2xl border border-[#d6e3e7] bg-[#e2f3ee] p-4 sm:p-5">
          <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-[#00877a]" size={19} />
          <div>
            <h2 className="m-0 text-sm font-semibold text-[#00877a]">
              Access remains scoped
            </h2>
            <p className="mb-0 mt-1 text-sm leading-relaxed text-[#173b3d]">
              Switching workspaces never adds permissions. You can change
              workspace again from your account menu.
            </p>
          </div>
        </aside>

        <button
          className="mt-5 min-h-12 w-full rounded-xl border border-[#d6e3e7] bg-white px-5 text-sm font-semibold transition hover:border-[#00877a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73] disabled:opacity-60 sm:w-auto sm:min-w-60"
          disabled={signingOut}
          onClick={handleSignOut}
          type="button"
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </main>
      <footer className="bg-white px-5 py-5 text-sm text-[#567176] sm:px-8 lg:px-12">
        Need help? Contact your institution
      </footer>
    </div>
  );
}
