"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Check, LockKeyhole, ShieldCheck } from "lucide-react";

import { useRequestDeviceReplacementMutation } from "../../api/auth-api";
import { getApiErrorMessage } from "../../api/error-message";
import {
  SetupBadge,
  SetupCallout,
  SetupIconTile,
  SetupPrimaryButton,
  SetupTextLink,
} from "./setup-elements";
import { SetupProgress } from "./setup-progress";

export function DeviceRecoveryFlow() {
  const [requestReplacement, { isLoading }] =
    useRequestDeviceReplacementMutation();
  const [sent, setSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    try {
      const formData = new FormData(event.currentTarget);
      await requestReplacement({
        reason: String(formData.get("reason") ?? "").trim() || undefined,
      }).unwrap();
      setSent(true);
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          "We couldn’t send the request. Contact your school for help.",
        ),
      );
    }
  }

  if (sent) {
    return (
      <div className="mx-auto w-full max-w-[760px]">
        <SetupIconTile icon={Check} />
        <SetupBadge>Recovery request sent</SetupBadge>
        <h1 className="mb-3 mt-4 max-w-[620px] text-[30px] font-bold leading-tight tracking-tight sm:text-4xl">
          Check with your school
        </h1>
        <p className="mb-5 text-sm leading-relaxed text-[#567176] sm:text-base">
          Your school will verify the request and let you know when you can
          link a replacement phone.
        </p>
        <SetupCallout icon={LockKeyhole} title="Your old link is unchanged">
          If you have lost access to your school email, contact your school
          support team directly.
        </SetupCallout>
        <SetupTextLink href="/login">Back to sign in</SetupTextLink>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[760px]">
      <SetupProgress activeStep={1} />
      <SetupIconTile icon={ShieldCheck} />
      <SetupBadge>Account recovery</SetupBadge>
      <h1 className="mb-3 mt-4 max-w-[620px] text-[30px] font-bold leading-tight tracking-tight sm:text-4xl">
        Using a different phone?
      </h1>
      <p className="mb-5 text-sm leading-relaxed text-[#567176] sm:text-base">
        Your account already has a linked phone. Ask your school to help
        replace it before you mark attendance on this one.
      </p>
      <SetupCallout icon={ShieldCheck} title="Already in class?">
        Ask your lecturer to confirm attendance in person. A phone change
        doesn’t change your attendance records.
      </SetupCallout>
      <form className="mt-4 grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-2 text-sm font-semibold text-[#335956]">
          Note for your school (optional)
          <textarea
            className="min-h-24 resize-y rounded-xl border border-[#d4e2df] bg-white p-3 text-sm font-normal text-[#173b3d] outline-none focus:border-[#00877a] focus:ring-2 focus:ring-[#00877a]/15"
            maxLength={1000}
            name="reason"
            placeholder="Tell your school why you need a replacement phone."
          />
        </label>
        {errorMessage ? (
          <p className="text-sm text-[#9b3d37]" role="alert">
            {errorMessage}
          </p>
        ) : null}
        <SetupPrimaryButton disabled={isLoading} icon={ArrowRight} type="submit">
          {isLoading ? "Sending request…" : "Request phone replacement"}
        </SetupPrimaryButton>
      </form>
      <SetupTextLink href="/login">Back to sign in</SetupTextLink>
    </div>
  );
}
