"use client";

import { useEffect, type ComponentType } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useGetSessionQuery } from "@/features/auth/api/auth-api";
import { getRoleDashboardPath, getStudentSetupPath } from "@/features/auth/role-route";
import type { UserRole } from "@/features/auth/auth-types";

type WithAuthOptions = {
  roles?: UserRole[];
  allowUnselectedWorkspace?: boolean;
  requireCompletedStudentSetup?: boolean;
};

export function withAuth<P extends object>(
  WrappedComponent: ComponentType<P>,
  options: WithAuthOptions = {},
) {
  return function AuthGuard(props: P) {
    const router = useRouter();
    const pathname = usePathname();
    const { data: user, error, isLoading } = useGetSessionQuery();

    useEffect(() => {
      if (isLoading) return;
      if (error || !user) {
        router.replace("/login");
        return;
      }
      if (
        !options.allowUnselectedWorkspace &&
        user.roles.length > 1 &&
        !user.active_role
      ) {
        router.replace("/choose-workspace");
        return;
      }
      if (options.roles?.length) {
        if (!user.active_role || !options.roles.includes(user.active_role)) {
          router.replace(
            user.active_role
              ? getRoleDashboardPath(user.active_role)
              : "/choose-workspace",
          );
          return;
        }
      }
      if (options.requireCompletedStudentSetup && user.student_setup_required) {
        router.replace(getStudentSetupPath(user.student_setup_step));
      }
    }, [error, isLoading, pathname, router, user]);

    if (isLoading || error || !user) {
      return (
        <div
          aria-live="polite"
          className="grid min-h-[40vh] place-items-center text-sm text-[#56716e]"
        >
          Checking your AttendFlow session…
        </div>
      );
    }

    if (
      !options.allowUnselectedWorkspace &&
      user.roles.length > 1 &&
      !user.active_role
    ) {
      return null;
    }
    if (
      options.roles?.length &&
      (!user.active_role || !options.roles.includes(user.active_role))
    ) {
      return null;
    }
    if (options.requireCompletedStudentSetup && user.student_setup_required) {
      return null;
    }

    return <WrappedComponent {...props} />;
  };
}
