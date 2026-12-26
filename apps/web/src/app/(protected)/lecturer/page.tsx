"use client";

import { WorkspacePlaceholder } from "@/features/auth/components/workspace-placeholder";
import { withAuth } from "@/guards/with-auth";

const GuardedLecturerDashboard = withAuth(
  () => (
    <WorkspacePlaceholder
      description="Your class sessions and student attendance tools will appear here."
      title="Lecturer"
    />
  ),
  { roles: ["lecturer"] },
);

export default function LecturerDashboardPage() {
  return <GuardedLecturerDashboard />;
}
