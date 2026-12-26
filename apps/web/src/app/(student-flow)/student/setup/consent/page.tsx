"use client";

import { ConsentForm } from "@/features/auth/components/student-setup/consent-form";
import { withAuth } from "@/guards/with-auth";

const GuardedConsentForm = withAuth(ConsentForm, { roles: ["student"] });

export default function StudentConsentPage() {
  return <GuardedConsentForm />;
}
