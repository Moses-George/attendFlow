"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { useResetPasswordMutation } from "../api/auth-api";
import { getApiErrorMessage } from "../api/error-message";
import { AuthInput } from "./auth-input";
import { AuthSubmitButton } from "./auth-submit-button";

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [statusMessage, setStatusMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  useEffect(() => {
    if (!token) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("token");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage("");
    const formData = new FormData(event.currentTarget);
    const newPassword = String(formData.get("new_password"));
    const confirmPassword = String(formData.get("confirm_password"));
    if (newPassword.length < 10) {
      setStatusMessage("Use at least 10 characters for your new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatusMessage("The passwords do not match.");
      return;
    }

    try {
      const response = await resetPassword({
        token,
        new_password: newPassword,
      }).unwrap();
      setStatusMessage(response.detail);
      setSuccess(true);
    } catch (error) {
      setStatusMessage(
        getApiErrorMessage(error, "This reset link is invalid or has expired."),
      );
    }
  }

  if (!token) {
    return (
      <div className="w-full max-w-[646px]">
        <p className="text-sm leading-relaxed text-[#9b3d37]" role="alert">
          This password reset link is missing or invalid. Request a new link to
          continue.
        </p>
        <Link
          className="mt-3 inline-flex text-sm font-semibold text-[#007f73] hover:underline"
          href="/forgot-password"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  if (success) {
    return (
      <div className="w-full max-w-[646px]">
        <p aria-live="polite" className="text-sm leading-relaxed text-[#315d58]" role="status">
          {statusMessage}
        </p>
        <Link
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#007f73] hover:underline"
          href="/login"
        >
          Continue to sign in <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </div>
    );
  }

  return (
    <form className="grid w-full max-w-[646px] gap-y-5" onSubmit={handleSubmit}>
      <AuthInput
        autoComplete="new-password"
        icon={LockKeyhole}
        id="new-password"
        label="New password"
        name="new_password"
        placeholder="At least 10 characters"
        type="password"
      />
      <AuthInput
        autoComplete="new-password"
        icon={LockKeyhole}
        id="confirm-password"
        label="Confirm new password"
        name="confirm_password"
        placeholder="Enter your new password again"
        type="password"
      />
      {statusMessage ? (
        <p aria-live="polite" className="-mb-2 text-sm text-[#9b3d37]" role="alert">
          {statusMessage}
        </p>
      ) : null}
      <AuthSubmitButton
        className="mt-5"
        disabled={isLoading}
        icon={ArrowRight}
      >
        {isLoading ? "Updating password…" : "Update password"}
      </AuthSubmitButton>
    </form>
  );
}
