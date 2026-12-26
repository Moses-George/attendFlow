"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Check, Clock3, LockKeyhole } from "lucide-react";

import { useGetSessionQuery } from "../api/auth-api";
import { getRoleDashboardPath, getStudentSetupPath } from "../role-route";
import { SetupBadge, SetupCallout, SetupIconTile } from "./student-setup/setup-elements";

export function OpeningAccountScreen() {
  const router = useRouter();
  const { data: user } = useGetSessionQuery();

  useEffect(() => {
    if (!user) return;
    if (user.active_role === "student" && user.student_setup_required) {
      router.replace(getStudentSetupPath(user.student_setup_step));
      return;
    }
    const activeRole = user.active_role;
    if (!activeRole) {
      router.replace("/choose-workspace");
      return;
    }
    const timeout = window.setTimeout(
      () => router.replace(getRoleDashboardPath(activeRole)),
      900,
    );
    return () => window.clearTimeout(timeout);
  }, [router, user]);

  return (
    <div className="flex min-h-svh flex-col bg-[#f1f7f5] text-[#173b3d]">
      <header className="flex h-[74px] shrink-0 items-center justify-between bg-white px-5 sm:px-8 lg:px-12">
        <span className="flex items-center gap-3 text-xl font-bold tracking-tight sm:text-[22px]">
          <span className="grid size-[34px] place-items-center rounded-xl bg-[#007f73] text-white">
            <Check aria-hidden="true" size={21} strokeWidth={2.5} />
          </span>
          AttendFlow
        </span>
        <span className="text-xs font-semibold text-[#49686c] sm:text-sm">
          School access
        </span>
      </header>
      <main className="mx-auto w-full max-w-[920px] flex-1 px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
        <SetupIconTile icon={Clock3} />
        <SetupBadge>Signed in</SetupBadge>
        <h1 className="mb-3 mt-4 max-w-[600px] text-[30px] font-bold leading-tight tracking-tight sm:text-4xl">
          Opening your account…
        </h1>
        <p className="mb-5 max-w-[700px] text-sm leading-relaxed text-[#567176] sm:text-base">
          We’re checking the access assigned by your school. You’ll be taken to
          the right place automatically.
        </p>
        <SetupCallout icon={LockKeyhole} title="One moment">
          Please keep this tab open while your account loads.
        </SetupCallout>
        <p aria-live="polite" className="sr-only" role="status">
          Your account is opening.
        </p>
      </main>
      <footer className="flex min-h-[62px] items-center justify-center bg-white px-5 text-center text-xs text-[#49686c] sm:min-h-[70px] sm:text-sm">
        Need help? Contact your school
      </footer>
    </div>
  );
}
