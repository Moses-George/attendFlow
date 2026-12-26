"use client";

import { WorkspacePicker } from "@/features/auth/components/workspace-picker";
import { withAuth } from "@/guards/with-auth";

const GuardedWorkspacePicker = withAuth(WorkspacePicker, {
  allowUnselectedWorkspace: true,
});

export default function ChooseWorkspacePage() {
  return <GuardedWorkspacePicker />;
}
