"use client";

import { WorkspacePlaceholder } from "@/features/auth/components/workspace-placeholder";
import { withAuth } from "@/guards/with-auth";

const GuardedStudentDashboard = withAuth(
  () => (
    <WorkspacePlaceholder
      description="Your attendance, class codes, and privacy settings will appear here."
      recoveryLink
      title="Student"
    />
  ),
  { roles: ["student"], requireCompletedStudentSetup: true },
);

export default function StudentDashboardPage() {
  return <GuardedStudentDashboard />;
}
