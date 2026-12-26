import { Suspense } from "react";
import { AuthHeader } from "@/features/auth/components/auth-header";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeader
        description="Choose a new password for your AttendFlow account."
        title="Create a new password"
      />
      <Suspense fallback={<p className="text-sm text-[#607875]">Loading reset link…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
