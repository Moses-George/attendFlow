"use client";

import { CameraPreview } from "@/features/auth/components/student-setup/camera-preview";
import { withAuth } from "@/guards/with-auth";

const GuardedCameraPreview = withAuth(CameraPreview, { roles: ["student"] });

export default function StudentCameraSetupPage() {
  return <GuardedCameraPreview />;
}
