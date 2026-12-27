"use client";

import type { ReactNode } from "react";
import { AdminShell } from "./admin-shell";
import { ADMIN_ROLES } from "@/features/auth/auth-types";
import { withAuth } from "@/guards/with-auth";

const GuardedAdminShell = withAuth(AdminShell, { roles: ADMIN_ROLES });

export function AdminAuthGate({ children }: { children: ReactNode }) {
  return <GuardedAdminShell>{children}</GuardedAdminShell>;
}
