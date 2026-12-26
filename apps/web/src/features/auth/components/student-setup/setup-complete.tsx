"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";

import { useGetSessionQuery } from "../../api/auth-api";
import { SetupBadge, SetupCallout, SetupIconTile, SetupPrimaryButton } from "./setup-elements";

export function StudentSetupComplete() {
  const router = useRouter();
  const { data: user } = useGetSessionQuery();
  const faceConsent = user?.consent_type === "optional_face";

  return (
    <div className="mx-auto w-full max-w-[760px] pt-4">
      <SetupIconTile icon={Check} />
      <SetupBadge>Setup complete</SetupBadge>
      <h1 className="mb-3 mt-4 text-[30px] font-bold leading-tight tracking-tight sm:text-4xl">
        {faceConsent ? "Class code is ready" : "You’re all set"}
      </h1>
      <p className="mb-5 max-w-[680px] text-sm leading-relaxed text-[#567176] sm:text-base">
        {faceConsent
          ? "No face template was saved. For now, use the class code option to mark attendance. You can change your privacy choice later."
          : "Use class codes to mark attendance. Your phone is linked, and no face data is collected."}
      </p>
      <SetupCallout icon={ShieldCheck} title="Your choice won’t count against you">
        You can change your attendance privacy choice later. Face checks are
        optional and are not used for ordinary sign-in.
      </SetupCallout>
      <div className="mt-4">
        <SetupPrimaryButton
          icon={ArrowRight}
          onClick={() => router.replace("/student")}
        >
          Go to my dashboard
        </SetupPrimaryButton>
      </div>
    </div>
  );
}
