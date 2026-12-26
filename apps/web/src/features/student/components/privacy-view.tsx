"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, LockKeyhole, Smartphone } from "lucide-react";
import { useSaveAttendanceConsentMutation, useGetSessionQuery } from "@/features/auth/api/auth-api";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { useToast } from "@/components/toast-provider";
import { DemoNotice, PageHeading, Panel } from "./student-ui";

export function PrivacyView() {
  const { data: user } = useGetSessionQuery();
  const { showError } = useToast();
  const [saveConsent, { isLoading }] = useSaveAttendanceConsentMutation();
  const [notice, setNotice] = useState("");
  const isOptionalFace = user?.consent_type === "optional_face";

  async function withdrawFaceConsent() {
    setNotice("");
    try {
      await saveConsent({
        consent_type: "class_code_only",
        consent_version: "v1",
      }).unwrap();
      setNotice(
        "Your preference is now code and linked device only. No face template is stored by this app.",
      );
    } catch (error) {
      showError(
        getApiErrorMessage(
          error,
          "We couldn’t update your privacy preference. Please try again.",
        ),
      );
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="Account"
        title="Privacy & device"
        description="Control what you share and how you verify."
      />
      {notice ? (
        <p
          aria-live="polite"
          className="mb-4 rounded-xl border border-[#d0e9e3] bg-[#e5f5f0] p-4 text-sm leading-relaxed text-[#245752]"
          role="status"
        >
          {notice}
        </p>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#008577]">
            Attendance consent
          </p>
          <h2 className="m-0 text-lg font-semibold">
            {isOptionalFace ? "Optional face checks" : "Code & device only"}
          </h2>
          <p className="mb-0 mt-2 text-sm leading-relaxed text-[#59747a]">
            {isOptionalFace
              ? "Optional checks are enabled for your attendance flow. You can switch back to code and linked device at any time."
              : "Biometrics are off. No face template is stored for your account."}
          </p>
          {isOptionalFace ? (
            <button
              className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#007f73] hover:underline disabled:opacity-60"
              disabled={isLoading}
              onClick={withdrawFaceConsent}
              type="button"
            >
              <Check aria-hidden="true" size={16} />
              {isLoading ? "Updating preference…" : "Withdraw optional face consent"}
            </button>
          ) : (
            <Link
              className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#007f73] hover:underline"
              href="/student/setup/consent"
            >
              Review attendance consent <ArrowRight aria-hidden="true" size={15} />
            </Link>
          )}
        </Panel>
        <Panel>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#008577]">
            Linked device
          </p>
          <h2 className="m-0 flex items-center gap-2 text-lg font-semibold">
            <Smartphone aria-hidden="true" className="text-[#008577]" size={19} />
            {user?.device_linked ? "Phone linked" : "No phone linked"}
          </h2>
          <p className="mb-0 mt-2 text-sm leading-relaxed text-[#59747a]">
            Attendance check-ins use the device registered to your account.
            Device replacement requests are reviewed by your institution.
          </p>
          <Link
            className="mt-4 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-[#007f73] hover:underline"
            href="/student/setup/recovery"
          >
            Replace or recover device <ArrowRight aria-hidden="true" size={15} />
          </Link>
        </Panel>
        <Panel className="lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#59747a]">Location sharing</span>
              <span className="font-medium">Off</span>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#59747a]">Attendance projections</span>
              <span className="font-medium">Off by default</span>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm sm:col-span-2">
              <span className="text-[#59747a]">Consent notice</span>
              <span className="inline-flex items-center gap-1 font-medium">
                v1 <LockKeyhole aria-hidden="true" size={13} />
              </span>
            </div>
          </div>
          <div className="mt-5 border-t border-[#e8eff0] pt-4">
            <h3 className="m-0 text-sm font-semibold">Your account</h3>
            <p className="mb-0 mt-2 text-sm text-[#59747a]">{user?.email}</p>
            {user?.student_profile?.matric_number ? (
              <p className="mb-0 mt-1 text-xs text-[#59747a]">
                Matric number: {user.student_profile.matric_number}
              </p>
            ) : null}
          </div>
        </Panel>
      </div>
      <p className="mb-0 mt-5 text-xs leading-relaxed text-[#59747a]">
        Withdrawing consent does not remove your attendance history. Device and
        attendance records remain subject to your institution’s retention policy.
      </p>
      <div className="mt-5">
        <DemoNotice>
          Dashboard information shown here is a combination of your account
          settings and sample device details.
        </DemoNotice>
      </div>
    </>
  );
}
