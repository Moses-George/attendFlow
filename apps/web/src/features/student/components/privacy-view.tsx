"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, LockKeyhole, ShieldCheck, Smartphone } from "lucide-react";
import { useSaveAttendanceConsentMutation, useGetSessionQuery } from "@/features/auth/api/auth-api";
import { getApiErrorMessage } from "@/features/auth/api/error-message";
import { useToast } from "@/components/toast-provider";
import { StatusBadge } from "@/components/workspace-ui";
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
        description="Control what you share and how your attendance device is verified."
        eyebrow="Account"
        title="Privacy & device"
      />
      {notice ? (
        <p
          aria-live="polite"
          className="mb-4 rounded-xl border border-[#cde8df] bg-[#ecf8f3] p-3.5 text-[13px] leading-relaxed text-[#0e6f56]"
          role="status"
        >
          {notice}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="grid size-9 place-items-center rounded-lg border border-[#d4e9e3] bg-[#ebf6f3] text-[#0d7c6e]">
                <ShieldCheck aria-hidden="true" size={17} />
              </span>
              <StatusBadge tone={isOptionalFace ? "info" : "success"}>
                {isOptionalFace ? "Optional active" : "Biometrics off"}
              </StatusBadge>
            </div>
            <h2 className="mb-0 mt-3 text-[15px] font-semibold text-[#0f2426]">
              {isOptionalFace ? "Optional face checks" : "Code & device only"}
            </h2>
            <p className="mb-0 mt-1 text-[13px] leading-relaxed text-[#5a6d70]">
              {isOptionalFace
                ? "Optional checks are enabled for your attendance flow. You can switch back to code and linked device at any time."
                : "Biometrics are off. No face template is stored for your account."}
            </p>
          </div>

          <div className="mt-5 border-t border-[#edf1f0] pt-3.5">
            {isOptionalFace ? (
              <button
                className="inline-flex h-9 items-center gap-1.5 text-[13px] font-medium text-[#0d7c6e] hover:underline disabled:opacity-60"
                disabled={isLoading}
                onClick={withdrawFaceConsent}
                type="button"
              >
                <Check aria-hidden="true" size={15} />
                {isLoading ? "Updating preference…" : "Withdraw optional face consent"}
              </button>
            ) : (
              <Link
                className="inline-flex h-9 items-center gap-1.5 text-[13px] font-medium text-[#0d7c6e] hover:underline"
                href="/student/setup/consent"
              >
                Review attendance consent
                <ArrowRight aria-hidden="true" size={14} />
              </Link>
            )}
          </div>
        </Panel>

        <Panel className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="grid size-9 place-items-center rounded-lg border border-[#e4e8e7] bg-[#f8faf9] text-[#0f2426]">
                <Smartphone aria-hidden="true" size={17} />
              </span>
              <StatusBadge tone={user?.device_linked ? "success" : "warning"}>
                {user?.device_linked ? "Linked" : "Not linked"}
              </StatusBadge>
            </div>
            <h2 className="mb-0 mt-3 text-[15px] font-semibold text-[#0f2426]">
              {user?.device_linked ? "Phone linked" : "No phone linked"}
            </h2>
            <p className="mb-0 mt-1 text-[13px] leading-relaxed text-[#5a6d70]">
              Code-based check-ins currently verify your signed-in account, course registration, and session code. Device proof is not part of check-in yet; device replacement requests are reviewed by your institution.
            </p>
          </div>

          <div className="mt-5 border-t border-[#edf1f0] pt-3.5">
            <Link
              className="inline-flex h-9 items-center gap-1.5 text-[13px] font-medium text-[#0d7c6e] hover:underline"
              href="/student/setup/recovery"
            >
              Replace or recover device
              <ArrowRight aria-hidden="true" size={14} />
            </Link>
          </div>
        </Panel>

        <Panel className="lg:col-span-2">
          <h2 className="m-0 mb-3 text-[14px] font-semibold text-[#0f2426]">
            Data &amp; account preferences
          </h2>
          <dl className="m-0 divide-y divide-[#edf1f0] text-[13px]">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[#5a6d70]">Location sharing</dt>
              <dd className="m-0 font-medium text-[#0f2426]">Off</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[#5a6d70]">Attendance projections</dt>
              <dd className="m-0 font-medium text-[#0f2426]">Off by default</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[#5a6d70]">Consent notice</dt>
              <dd className="m-0 inline-flex items-center gap-1 font-mono text-[12px] font-medium text-[#0f2426]">
                v1 <LockKeyhole aria-hidden="true" className="text-[#78898c]" size={13} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-[#5a6d70]">Account email</dt>
              <dd className="m-0 font-medium text-[#0f2426]">{user?.email || "—"}</dd>
            </div>
            {user?.student_profile?.matric_number ? (
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[#5a6d70]">Matric number</dt>
                <dd className="m-0 font-mono text-[12px] font-medium text-[#0f2426]">
                  {user.student_profile.matric_number}
                </dd>
              </div>
            ) : null}
          </dl>
        </Panel>
      </div>

      <p className="mb-0 mt-5 text-[12px] leading-relaxed text-[#5a6d70]">
        Withdrawing consent does not remove your attendance history. Device and attendance records remain subject to your institution’s retention policy.
      </p>
      <div className="mt-4">
        <DemoNotice>
          Dashboard information shown here is a combination of your account settings and sample device details.
        </DemoNotice>
      </div>
    </>
  );
}
