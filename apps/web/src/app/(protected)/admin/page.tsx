"use client";

import { WorkspacePlaceholder } from "@/features/auth/components/workspace-placeholder";
import { withAuth } from "@/guards/with-auth";

const GuardedAdminDashboard = withAuth(
  () => (
    <WorkspacePlaceholder
      description="Department registration, assignments, and administration tools will appear here."
      title="Department admin"
    />
  ),
  { roles: ["admin"] },
);

export default function AdminDashboardPage() {
  return <GuardedAdminDashboard />;
}
