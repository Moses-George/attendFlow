"use client";

import type { ReactNode } from "react";
import { AdminShell } from "./admin-shell";
import { withAuth } from "@/guards/with-auth";

const GuardedAdminShell = withAuth(AdminShell, { roles: ["admin"] });

export function AdminAuthGate({ children }: { children: ReactNode }) {
  return <GuardedAdminShell>{children}</GuardedAdminShell>;
}
