"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useToast } from "@/components/toast-provider";
import { useAppDispatch } from "@/store/hooks";
import { sessionReceived } from "../auth-slice";
import { authApi } from "../api/base-api";
import { useSignInMutation } from "../api/auth-api";
import { getApiErrorMessage } from "../api/error-message";
import { getRoleDashboardPath, getStudentSetupPath } from "../role-route";
import { AuthSubmitButton } from "./auth-submit-button";
import { AuthInput } from "./auth-input";

export function LoginForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { showError } = useToast();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [signIn, { isLoading }] = useSignInMutation();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    try {
      const result = await signIn({
        email: String(formData.get("email")),
        password: String(formData.get("password")),
      }).unwrap();
      dispatch(authApi.util.resetApiState());
      dispatch(sessionReceived(result.user));

      if (result.next_step === "student_setup") {
        router.replace(getStudentSetupPath(result.user.student_setup_step));
      } else if (result.next_step === "workspace_selection") {
        router.replace("/choose-workspace");
      } else if (result.user.active_role) {
        router.replace(getRoleDashboardPath(result.user.active_role));
      } else {
        router.replace("/choose-workspace");
      }
    } catch (error) {
      showError(
        getApiErrorMessage(error, "We couldn’t sign you in. Please try again."),
      );
    }
  }

  return (
    <form
      className="grid w-full max-w-[646px] gap-y-5"
      onSubmit={handleSubmit}
    >
      <AuthInput
        autoComplete="username"
        icon={Mail}
        id="school-email"
        label="School email"
        name="email"
        placeholder="you@university.edu.ng"
        type="email"
      />
      <AuthInput
        autoComplete="current-password"
        icon={LockKeyhole}
        id="password"
        label="Password"
        name="password"
        placeholder="Enter your password"
        type={passwordVisible ? "text" : "password"}
        trailingAction={
          <button
            aria-label={passwordVisible ? "Hide password" : "Show password"}
            aria-pressed={passwordVisible}
            className="grid size-9 shrink-0 place-items-center text-[#55716e] hover:text-[#007f73] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73]"
            onClick={() => setPasswordVisible((visible) => !visible)}
            type="button"
          >
            {passwordVisible ? (
              <EyeOff aria-hidden="true" size={17} />
            ) : (
              <Eye aria-hidden="true" size={17} />
            )}
          </button>
        }
      />
      <div className="-mt-1 flex justify-end">
        <Link
          className="text-[13px] font-semibold text-[#007f73] hover:text-[#005f57] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#007f73] sm:text-sm"
          href="/forgot-password"
        >
          Forgot password?
        </Link>
      </div>
      <AuthSubmitButton
        disabled={isLoading}
        icon={ArrowRight}
      >
        {isLoading ? "Signing in…" : "Sign in"}
      </AuthSubmitButton>
    </form>
  );
}
