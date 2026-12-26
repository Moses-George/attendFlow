"use client";

import { OpeningAccountScreen } from "@/features/auth/components/opening-account-screen";
import { withAuth } from "@/guards/with-auth";

const GuardedOpeningAccount = withAuth(OpeningAccountScreen);

export default function OpeningAccountPage() {
  return <GuardedOpeningAccount />;
}
