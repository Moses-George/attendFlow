"use client";

import type { ReactNode } from "react";
import { LecturerShell } from "@/features/lecturer/components/lecturer-shell";
import { withAuth } from "@/guards/with-auth";

const GuardedLecturerShell = withAuth(LecturerShell, { roles: ["lecturer"] });

export function LecturerAuthGate({ children }: { children: ReactNode }) {
  return <GuardedLecturerShell>{children}</GuardedLecturerShell>;
}
