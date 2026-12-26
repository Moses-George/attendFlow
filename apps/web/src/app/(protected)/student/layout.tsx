"use client";

import type { ReactNode } from "react";
import { Suspense } from "react";
import { StudentShell } from "@/features/student/components/student-shell";
import { withAuth } from "@/guards/with-auth";
import { GlobalLoader } from "@/components/global-loader";

const GuardedStudentShell = withAuth(
  StudentShell,
  { roles: ["student"], requireCompletedStudentSetup: true },
);

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={<GlobalLoader className="min-h-svh bg-[#f4f8fa]" />}
    >
      <GuardedStudentShell>{children}</GuardedStudentShell>
    </Suspense>
  );
}
