"use client";

import { PhoneLinkFlow } from "@/features/auth/components/student-setup/phone-link-flow";
import { withAuth } from "@/guards/with-auth";

const GuardedPhoneLinkFlow = withAuth(PhoneLinkFlow, { roles: ["student"] });

export default function StudentDeviceSetupPage() {
  return <GuardedPhoneLinkFlow />;
}
