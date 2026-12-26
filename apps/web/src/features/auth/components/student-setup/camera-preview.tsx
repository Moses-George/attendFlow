"use client";

import { useRouter } from "next/navigation";
import { Camera, CameraOff, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useSaveAttendanceConsentMutation } from "../../api/auth-api";
import { getApiErrorMessage } from "../../api/error-message";
import {
  SetupBadge,
  SetupCallout,
  SetupPrimaryButton,
  SetupSecondaryButton,
} from "./setup-elements";
import { SetupProgress } from "./setup-progress";

type CameraStatus = "off" | "starting" | "ready" | "blocked";
const CONSENT_VERSION = "2026-12";

export function CameraPreview() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>("off");
  const [errorMessage, setErrorMessage] = useState("");
  const [saveConsent, { isLoading }] = useSaveAttendanceConsentMutation();

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setStatus("off");
  }

  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  async function startCamera() {
    setErrorMessage("");
    setStatus("starting");
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access is not available in this browser.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStatus("ready");
    } catch (error) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setStatus("blocked");
      setErrorMessage(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Allow camera access in your browser settings, then try again."
          : error instanceof Error
            ? error.message
            : "We couldn’t open the camera. Check your browser settings and try again.",
      );
    }
  }

  async function continueWithClassCode() {
    stopCamera();
    setErrorMessage("");
    try {
      await saveConsent({
        consent_type: "class_code_only",
        consent_version: CONSENT_VERSION,
      }).unwrap();
      router.replace("/student/setup/complete");
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "We couldn’t save your choice. Please try again."),
      );
    }
  }

  const cameraBlocked = status === "blocked";

  return (
    <div className="mx-auto w-full max-w-[760px]">
      <SetupProgress activeStep={3} />
      {cameraBlocked ? (
        <>
          <div className="mb-4 grid size-[62px] place-items-center rounded-[20px] bg-[#e2f3ee] text-[#00877a]">
            <CameraOff aria-hidden="true" size={27} />
          </div>
          <SetupBadge>Camera unavailable</SetupBadge>
          <h1 className="mb-3 mt-4 text-[30px] font-bold leading-tight tracking-tight sm:text-4xl">
            Camera access is off
          </h1>
          <p className="mb-5 text-sm leading-relaxed text-[#567176] sm:text-base">
            You can allow it in your browser settings, or use a class code
            without a camera.
          </p>
          <p className="mb-5 rounded-xl bg-[#fff1d9] p-4 text-sm leading-relaxed text-[#80500d]">
            {errorMessage}
          </p>
          <div className="grid gap-3">
            <SetupPrimaryButton
              disabled={isLoading}
              onClick={continueWithClassCode}
            >
              {isLoading ? "Saving your choice…" : "Continue with class code"}
            </SetupPrimaryButton>
            <SetupSecondaryButton
              disabled={isLoading}
              onClick={startCamera}
            >
              Try camera again
            </SetupSecondaryButton>
          </div>
        </>
      ) : (
        <>
          <SetupBadge>Optional face setup</SetupBadge>
          <h1 className="mb-3 mt-4 text-[30px] font-bold leading-tight tracking-tight sm:text-4xl">
            Set up face checks
          </h1>
          <p className="mb-5 text-sm leading-relaxed text-[#567176] sm:text-base">
            Camera access is optional. This preview stays on your device; no
            frames or face templates are uploaded or saved.
          </p>

          <div className="relative grid aspect-[7/5] max-h-[360px] place-items-center overflow-hidden rounded-[22px] bg-[#153d3f] text-[#a9e3d7] sm:aspect-[16/8]">
            <video
              aria-label="Local camera preview"
              autoPlay
              className={`absolute inset-0 h-full w-full object-cover ${
                status === "ready" ? "block" : "hidden"
              }`}
              muted
              playsInline
              ref={videoRef}
            />
            {status !== "ready" ? (
              <div className="flex flex-col items-center">
                <div className="grid size-36 place-items-center rounded-[50%] border-2 border-dashed border-[#a9e3d7]/80">
                  <Camera aria-hidden="true" size={24} />
                </div>
                <span className="mt-3 text-xs text-[#d2e9e3]">
                  Camera is off
                </span>
              </div>
            ) : (
              <span className="absolute bottom-3 rounded-full bg-[#102f31]/80 px-3 py-1 text-xs text-white">
                Preview only
              </span>
            )}
          </div>

          <div className="mt-4 grid gap-4">
            <SetupCallout
              icon={Camera}
              title="Face-template setup isn’t enabled yet"
            >
              You can use class codes now. When secure template enrollment is
              available, you can choose face checks again in your privacy
              settings.
            </SetupCallout>
            {errorMessage ? (
              <p className="text-sm text-[#9b3d37]" role="alert">
                {errorMessage}
              </p>
            ) : null}
            {status === "off" || status === "starting" ? (
              <SetupPrimaryButton
                disabled={status === "starting"}
                icon={Camera}
                onClick={startCamera}
              >
                {status === "starting" ? "Opening camera…" : "Enable camera"}
              </SetupPrimaryButton>
            ) : null}
            {status === "ready" ? (
              <SetupPrimaryButton
                disabled={isLoading}
                icon={Check}
                onClick={continueWithClassCode}
              >
                {isLoading ? "Saving your choice…" : "Continue with class code"}
              </SetupPrimaryButton>
            ) : null}
            {status !== "ready" ? (
              <SetupSecondaryButton
                disabled={isLoading}
                onClick={continueWithClassCode}
              >
                Continue without camera
              </SetupSecondaryButton>
            ) : (
              <SetupSecondaryButton
                disabled={isLoading}
                onClick={continueWithClassCode}
              >
                Stop preview and continue
              </SetupSecondaryButton>
            )}
          </div>
        </>
      )}
    </div>
  );
}
