import { Suspense } from "react";
import { AuthHeader } from "@/features/auth/components/auth-header";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { GlobalLoader } from "@/components/global-loader";

export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeader
        description="Choose a new password for your AttendFlow account."
        title="Create a new password"
      />
      <Suspense fallback={<GlobalLoader className="min-h-40" />}>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
