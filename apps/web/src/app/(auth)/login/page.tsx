import { ShieldCheck } from "lucide-react";
import { AuthHeader } from "@/features/auth/components/auth-header";
import { LoginForm } from "@/features/auth/components/login-form";

export default function LoginPage() {
  return (
    <>
      <AuthHeader
        description="Use the school email and password provided by your institution."
        title="Sign in to AttendFlow"
      />
      <LoginForm />
      <aside className="mt-5 flex w-full max-w-[646px] gap-3 bg-[#e7f5f1] p-4 text-[#315d58]">
        <ShieldCheck
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-[#00877a]"
          size={18}
        />
        <div>
          <strong className="mb-1 block text-[13px] font-bold text-[#173e3b] sm:text-sm">
            Access is assigned by your school
          </strong>
          <p className="m-0 text-xs leading-relaxed">
            After sign-in, AttendFlow opens the account approved by your
            institution.
          </p>
        </div>
      </aside>
    </>
  );
}
