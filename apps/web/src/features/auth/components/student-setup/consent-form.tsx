"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";

import { useGetSessionQuery, useSaveAttendanceConsentMutation } from "../../api/auth-api";
import { getApiErrorMessage } from "../../api/error-message";
import type { ConsentType } from "../../auth-types";
import {
  SetupBadge,
  SetupPrimaryButton,
} from "./setup-elements";
import { SetupProgress } from "./setup-progress";

const CONSENT_VERSION = "2026-12";

export function ConsentForm() {
  const router = useRouter();
  const { data: user } = useGetSessionQuery();
  const [saveConsent, { isLoading }] = useSaveAttendanceConsentMutation();
  const [consentChoice, setConsentChoice] = useState<ConsentType | null>(null);
  const consentType =
    consentChoice ?? user?.consent_type ?? "class_code_only";
  const [faceConsentConfirmed, setFaceConsentConfirmed] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (consentType === "optional_face" && !faceConsentConfirmed) {
      setErrorMessage("Confirm your optional face-check choice to continue.");
      return;
    }
    setErrorMessage("");
    try {
      await saveConsent({
        consent_type: consentType,
        consent_version: CONSENT_VERSION,
      }).unwrap();
      router.push(
        consentType === "optional_face"
          ? "/student/setup/camera"
          : "/student/setup/complete",
      );
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "We couldn’t save your choice. Please try again."),
      );
    }
  }

  return (
    <div className="mx-auto w-full max-w-[760px]">
      <SetupProgress activeStep={2} />
      <SetupBadge>Optional biometrics</SetupBadge>
      <h1 className="mb-3 mt-4 max-w-[600px] text-[30px] font-bold leading-tight tracking-tight sm:text-4xl">
        Choose how you check in
      </h1>
      <p className="mb-5 max-w-[700px] text-sm leading-relaxed text-[#567176] sm:text-base">
        Both options let you mark attendance. Declining face checks has no
        penalty.
      </p>

      <form className="grid gap-4" onSubmit={handleSubmit}>
        <label
          className={`block cursor-pointer rounded-2xl border p-4 transition ${
            consentType === "class_code_only"
              ? "border-2 border-[#00877a] bg-[#e2f3ee]"
              : "border-[#d4e2df] bg-white hover:border-[#9bbdb6]"
          }`}
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold">
            <input
              checked={consentType === "class_code_only"}
              className="size-4 accent-[#007f73]"
              name="consent-type"
              onChange={() => setConsentChoice("class_code_only")}
              type="radio"
              value="class_code_only"
            />
            Use class code only
          </span>
          <span className="ml-[26px] mt-2 block text-xs leading-relaxed text-[#567176] sm:text-[13px]">
            No face data is collected. If a check needs a person, your lecturer
            can confirm in class.
          </span>
        </label>

        <label
          className={`block cursor-pointer rounded-2xl border p-4 transition ${
            consentType === "optional_face"
              ? "border-2 border-[#00877a] bg-[#e2f3ee]"
              : "border-[#d4e2df] bg-white hover:border-[#9bbdb6]"
          }`}
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold">
            <input
              checked={consentType === "optional_face"}
              className="size-4 accent-[#007f73]"
              name="consent-type"
              onChange={() => setConsentChoice("optional_face")}
              type="radio"
              value="optional_face"
            />
            Set up optional face checks
          </span>
          <span className="ml-[26px] mt-2 block text-xs leading-relaxed text-[#567176] sm:text-[13px]">
            Use a camera only when a class check calls for it, never during
            ordinary sign-in.
          </span>
        </label>

        {consentType === "optional_face" ? (
          <div className="rounded-2xl border border-[#d4e2df] bg-white p-4">
            <label className="flex items-start gap-2.5 text-xs font-semibold leading-relaxed text-[#173b3d] sm:text-sm">
              <input
                checked={faceConsentConfirmed}
                className="mt-0.5 size-4 shrink-0 accent-[#007f73]"
                onChange={(event) =>
                  setFaceConsentConfirmed(event.currentTarget.checked)
                }
                type="checkbox"
              />
              I consent to optional face checks for attendance verification.
            </label>
            <p className="mb-0 ml-[26px] mt-2 text-xs leading-relaxed text-[#567176]">
              You can change this choice later. Camera preview is local only;
              this stage does not save images or create a face template.
            </p>
          </div>
        ) : null}

        <details className="rounded-xl text-sm text-[#007f73]">
          <summary className="w-fit cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73]">
            Read the biometric privacy notice
          </summary>
          <p
            className="mt-2 rounded-xl bg-white p-4 text-xs leading-relaxed text-[#567176]"
            id="privacy-notice"
          >
            Face checks are optional and are not used for ordinary sign-in.
            This version stores your preference only. Camera frames and face
            templates are not sent to AttendFlow or saved.
          </p>
        </details>

        {errorMessage ? (
          <p className="text-sm text-[#9b3d37]" role="alert">
            {errorMessage}
          </p>
        ) : null}
        <SetupPrimaryButton disabled={isLoading} icon={ArrowRight} type="submit">
          {isLoading
            ? "Saving your choice…"
            : consentType === "class_code_only"
              ? "Continue with class code"
              : "Agree and continue"}
        </SetupPrimaryButton>
      </form>
    </div>
  );
}
