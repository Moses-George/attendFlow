"use client";

import { Mail, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useRequestPasswordResetMutation } from "../api/auth-api";
import { getApiErrorMessage } from "../api/error-message";
import { AuthSubmitButton } from "./auth-submit-button";
import { AuthInput } from "./auth-input";

export function PasswordResetForm() {
  const [statusMessage, setStatusMessage] = useState("");
  const [statusIsError, setStatusIsError] = useState(false);
  const [requestPasswordReset, { isLoading }] =
    useRequestPasswordResetMutation();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatusMessage("");
    setStatusIsError(false);
    const formData = new FormData(event.currentTarget);
    try {
      const result = await requestPasswordReset(
        String(formData.get("email")),
      ).unwrap();
      setStatusMessage(result.detail);
    } catch (error) {
      setStatusIsError(true);
      setStatusMessage(
        getApiErrorMessage(
          error,
          "We couldn’t send reset instructions. Please try again later.",
        ),
      );
    }
  }

  return (
    <form
      className="grid w-full max-w-[646px] gap-y-5"
      onSubmit={handleSubmit}
    >
      <AuthInput
        autoComplete="email"
        icon={Mail}
        id="reset-school-email"
        label="School email"
        name="email"
        placeholder="you@university.edu.ng"
        type="email"
      />
      <AuthSubmitButton
        className="mt-5"
        disabled={isLoading}
        icon={Send}
      >
        {isLoading ? "Sending…" : "Send reset link"}
      </AuthSubmitButton>
      {statusMessage ? (
        <p
          aria-live="polite"
          className={`-mt-2 text-sm leading-relaxed ${
            statusIsError ? "text-[#9b3d37]" : "text-[#315d58]"
          }`}
          role="status"
        >
          {statusMessage}
        </p>
      ) : null}
    </form>
  );
}
