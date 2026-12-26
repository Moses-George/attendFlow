"use client";

import { DeviceRecoveryFlow } from "@/features/auth/components/student-setup/device-recovery-flow";
import { withAuth } from "@/guards/with-auth";

const GuardedDeviceRecovery = withAuth(DeviceRecoveryFlow, { roles: ["student"] });

export default function StudentDeviceRecoveryPage() {
  return <GuardedDeviceRecovery />;
}
