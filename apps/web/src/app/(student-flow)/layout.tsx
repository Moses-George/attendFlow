import type { ReactNode } from "react";
import { SetupShell } from "@/features/auth/components/student-setup/setup-shell";

export default function StudentFlowLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <SetupShell>{children}</SetupShell>;
}
