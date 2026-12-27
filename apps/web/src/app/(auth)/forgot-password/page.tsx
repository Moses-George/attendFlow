import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AuthHeader } from "@/features/auth/components/auth-header";
import { PasswordResetForm } from "@/features/auth/components/password-reset-form";

export default function ForgotPasswordPage() {
  return (
    <>
      <AuthHeader
        description="Enter your school email address to get help restoring access to your account."
        title="Reset your password"
      />
      <PasswordResetForm />
      <Link
        className="mt-6 inline-flex items-center gap-2 text-[13px] font-semibold text-[#007f73] hover:text-[#005f57] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#007f73] sm:text-sm"
        href="/login"
      >
        <ArrowLeft aria-hidden="true" size={16} />
        Back to sign in
      </Link>
    </>
  );
}
