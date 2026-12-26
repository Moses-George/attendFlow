"use client";

import { StudentSetupComplete } from "@/features/auth/components/student-setup/setup-complete";
import { withAuth } from "@/guards/with-auth";

const GuardedSetupComplete = withAuth(StudentSetupComplete, {
  roles: ["student"],
  requireCompletedStudentSetup: true,
});

export default function StudentSetupCompletePage() {
  return <GuardedSetupComplete />;
}
