"use client";

import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Clock3,
  LockKeyhole,
  Smartphone,
  TriangleAlert,
} from "lucide-react";
import { useRef, useState } from "react";

import { useGetSessionQuery, useGetRegistrationOptionsMutation, useVerifyRegistrationMutation } from "../../api/auth-api";
import { getApiErrorMessage } from "../../api/error-message";
import { createPhoneCredential, getAuthErrorMessage, isWebAuthnAvailable } from "../../webauthn";
import {
  SetupBadge,
  SetupCallout,
  SetupIconTile,
  SetupPrimaryButton,
  SetupTextLink,
} from "./setup-elements";
import { SetupProgress } from "./setup-progress";

type PhoneLinkPhase = "ready" | "confirming" | "failed" | "linked";

export function PhoneLinkFlow() {
  const router = useRouter();
  const { data: user } = useGetSessionQuery();
  const [getOptions, { isLoading: isPreparing }] =
    useGetRegistrationOptionsMutation();
  const [verifyRegistration, { isLoading: isVerifying }] =
    useVerifyRegistrationMutation();
  const [phase, setPhase] = useState<PhoneLinkPhase>("ready");
  const [errorMessage, setErrorMessage] = useState("");
  const abortController = useRef<AbortController | null>(null);
  const isBusy = isPreparing || isVerifying;

  async function startPhoneLink() {
    setErrorMessage("");
    if (!isWebAuthnAvailable()) {
      setErrorMessage(
        "This browser can’t link a phone securely. Use a current browser over HTTPS or localhost.",
      );
      setPhase("failed");
      return;
    }

    const controller = new AbortController();
    abortController.current = controller;
    try {
      setPhase("confirming");
      const { challenge_id, options } = await getOptions().unwrap();
      const credential = await createPhoneCredential(options, controller.signal);
      await verifyRegistration({ challenge_id, credential }).unwrap();
      setPhase("linked");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      const serverMessage = getApiErrorMessage(error, "");
      setErrorMessage(serverMessage || getAuthErrorMessage(error));
      setPhase("failed");
    } finally {
      if (abortController.current === controller) abortController.current = null;
    }
  }

  if (phase === "linked" || user?.device_linked) {
    return (
      <div className="mx-auto w-full max-w-[760px]">
        <SetupProgress activeStep={1} />
        <SetupIconTile icon={Check} />
        <SetupBadge>Phone linked</SetupBadge>
        <h1 className="mb-3 mt-4 text-[30px] font-bold leading-tight tracking-tight sm:text-4xl">
          Your phone is ready
        </h1>
        <p className="mb-5 max-w-[660px] text-sm leading-relaxed text-[#567176] sm:text-base">
          From now on, sign in as usual on this phone. Your screen-lock details
          stay on your device.
        </p>
        <SetupPrimaryButton
          icon={ArrowRight}
          onClick={() => router.push("/student/setup/consent")}
        >
          Continue to privacy choices
        </SetupPrimaryButton>
      </div>
    );
  }

  if (phase === "confirming") {
    return (
      <div className="mx-auto w-full max-w-[760px]">
        <SetupProgress activeStep={1} />
        <SetupIconTile icon={LockKeyhole} />
        <SetupBadge>Waiting for your phone</SetupBadge>
        <h1 className="mb-3 mt-4 text-[30px] font-bold leading-tight tracking-tight sm:text-4xl">
          Confirm on this phone
        </h1>
        <p className="mb-5 text-sm leading-relaxed text-[#567176] sm:text-base">
          Follow the prompt on your phone and use its existing screen-lock
          method to confirm the link.
        </p>
        <SetupCallout icon={Clock3} title="Keep this tab open">
          We’ll continue as soon as your phone confirms.
        </SetupCallout>
        {isBusy ? (
          <div
            aria-live="polite"
            className="mt-5 flex min-h-12 items-center justify-center rounded-xl bg-[#e3ece9] text-sm font-semibold text-[#567176]"
          >
            Waiting for confirmation…
          </div>
        ) : null}
        <SetupTextLink
          onClick={() => {
            abortController.current?.abort();
            setPhase("ready");
          }}
        >
          Cancel phone link
        </SetupTextLink>
      </div>
    );
  }

  if (phase === "failed") {
    return (
      <div className="mx-auto w-full max-w-[760px]">
        <SetupProgress activeStep={1} />
        <SetupIconTile icon={Smartphone} />
        <SetupBadge>Phone link not saved</SetupBadge>
        <h1 className="mb-3 mt-4 text-[30px] font-bold leading-tight tracking-tight sm:text-4xl">
          We couldn’t link your phone
        </h1>
        <p className="mb-5 text-sm leading-relaxed text-[#567176] sm:text-base">
          The phone prompt was cancelled, timed out, or this browser doesn’t
          support the check.
        </p>
        <SetupCallout icon={TriangleAlert} title="Before trying again" tone="warning">
          {errorMessage ||
            "Enable a screen lock and open AttendFlow in your phone’s browser, not inside another app."}
        </SetupCallout>
        <div className="mt-4">
          <SetupPrimaryButton
            disabled={isBusy}
            icon={ArrowRight}
            onClick={startPhoneLink}
          >
            Try linking again
          </SetupPrimaryButton>
        </div>
        <SetupTextLink href="/student/setup/recovery">
          Get help linking this phone
        </SetupTextLink>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[760px]">
      <SetupProgress activeStep={1} />
      <SetupIconTile icon={Smartphone} />
      <SetupBadge>First-time student setup</SetupBadge>
      <h1 className="mb-3 mt-4 text-[30px] font-bold leading-tight tracking-tight sm:text-4xl">
        Link your phone
      </h1>
      <p className="mb-5 max-w-[680px] text-sm leading-relaxed text-[#567176] sm:text-base">
        Use the phone you bring to class. Linking lets AttendFlow verify that
        your attendance attempt comes from your phone.
      </p>
      <SetupCallout icon={LockKeyhole} title="A phone check, not a face check">
        Your phone may ask for its screen lock. AttendFlow does not receive your
        PIN, fingerprint, or phone face-unlock data.
      </SetupCallout>
      <div className="mt-4">
        <SetupPrimaryButton
          disabled={isBusy}
          icon={ArrowRight}
          onClick={startPhoneLink}
        >
          {isBusy ? "Waiting for your phone…" : "Link this phone"}
        </SetupPrimaryButton>
      </div>
      {errorMessage ? (
        <p aria-live="polite" className="mt-3 text-sm text-[#9b3d37]" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
