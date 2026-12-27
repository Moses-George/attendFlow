"use client";

import Link from "next/link";
import { useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Clock3,
  History,
  KeyRound,
  MapPin,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { demoCourses, demoLiveClass } from "../data/demo-data";
import { StatusBadge } from "@/components/workspace-ui";
import { DemoNotice } from "./student-ui";

const CODE_LENGTH = 6;

export function AttendanceFlow({ courseSlug }: { courseSlug?: string }) {
  const course =
    demoCourses.find((item) => item.slug === courseSlug) ?? demoCourses[0];
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [message, setMessage] = useState("");
  const [cameraStep, setCameraStep] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const code = digits.join("");
  const isComplete = code.length === CODE_LENGTH;

  function setDigitAt(index: number, raw: string) {
    const clean = raw.replace(/\D/g, "");
    setMessage("");
    if (!clean) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      const chars = clean.slice(0, CODE_LENGTH - index).split("");
      chars.forEach((char, offset) => {
        next[index + offset] = char;
      });
      return next;
    });

    const nextFocus = Math.min(index + clean.length, CODE_LENGTH - 1);
    inputRefs.current[nextFocus]?.focus();
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      event.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, CODE_LENGTH);
    if (!pasted) return;
    event.preventDefault();
    setMessage("");
    const next = Array(CODE_LENGTH).fill("");
    pasted.split("").forEach((char, i) => {
      next[i] = char;
    });
    setDigits(next);
    inputRefs.current[Math.min(pasted.length, CODE_LENGTH - 1)]?.focus();
  }

  function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setMessage("Enter all six digits from the classroom screen.");
      return;
    }
    setMessage(
      "Demo only: code validation is not connected. Your attendance was not submitted and no record was changed.",
    );
  }

  const activeStep = cameraStep ? 1 : 0;

  return (
    <div className="mx-auto max-w-[960px]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-[#5a6d70] transition hover:bg-[#edf1f0] hover:text-[#0f2426]"
          href={`/student/courses/${course.slug}`}
        >
          <ArrowLeft aria-hidden="true" size={15} />
          Back to {course.code}
        </Link>
        <StatusBadge tone="success">Window open · Demo</StatusBadge>
      </div>

      {/* Main Split Card */}
      <div className="grid overflow-hidden rounded-2xl border border-[#e4e8e7] bg-white shadow-[0_6px_28px_rgba(12,36,38,0.06)] lg:grid-cols-[minmax(280px,0.88fr)_minmax(0,1.25fr)]">
        {/* Left: Dark Live Session Summary */}
        <aside className="relative flex flex-col justify-between overflow-hidden bg-[#0c2426] p-6 text-white sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full bg-[radial-gradient(circle,rgba(52,198,165,0.22),transparent_68%)]"
          />

          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#34c6a5]/30 bg-[#34c6a5]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#8ef0d6]">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5cd6b8] opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-[#5cd6b8]" />
              </span>
              Live check-in
            </span>

            <p className="mb-0 mt-5 font-mono text-[12px] font-medium text-[#8cbab4]">
              {course.code}
            </p>
            <h1 className="mb-0 mt-1 text-[22px] font-semibold leading-snug tracking-[-0.02em] text-white sm:text-[24px]">
              {course.title}
            </h1>
            <p className="mb-0 mt-1 text-[13px] text-[#a9c7c4]">
              {demoLiveClass.lecture}
            </p>

            <div className="mt-6 grid gap-2.5 rounded-xl border border-white/10 bg-white/[0.05] p-3.5 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#a9c7c4]">
                  <Clock3 aria-hidden="true" size={13} />
                  Closes in
                </span>
                <span className="font-mono text-[14px] font-semibold text-[#8ef0d6] tabular-nums">
                  {demoLiveClass.closesIn}
                </span>
              </div>
              <div className="h-px bg-white/10" />
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#a9c7c4]">
                  <MapPin aria-hidden="true" size={13} />
                  Venue
                </span>
                <span className="font-medium text-white">{course.room}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#a9c7c4]">
                  <Smartphone aria-hidden="true" size={13} />
                  Method
                </span>
                <span className="font-medium text-white">
                  {cameraStep ? "Optional camera" : "Code + device"}
                </span>
              </div>
            </div>
          </div>

          <div className="relative mt-7 border-t border-white/10 pt-5">
            <p className="m-0 mb-2.5 text-[11px] font-medium text-[#8cbab4]">
              Check-in progress
            </p>
            <ol aria-label="Attendance steps" className="m-0 grid list-none gap-2 p-0 text-[12px]">
              {[
                { label: "Enter class code", icon: KeyRound },
                { label: "Optional verification", icon: Camera },
                { label: "Confirmed result", icon: Check },
              ].map((step, index) => {
                const done = index < activeStep;
                const current = index === activeStep;
                return (
                  <li className="flex items-center gap-2.5" key={step.label}>
                    <span
                      className={`grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-semibold ${
                        done
                          ? "bg-[#5cd6b8] text-[#0c2426]"
                          : current
                            ? "border border-[#5cd6b8] bg-[#5cd6b8]/20 text-[#8ef0d6]"
                            : "border border-white/20 text-[#8cbab4]"
                      }`}
                    >
                      {done ? <Check aria-hidden="true" size={11} strokeWidth={3} /> : index + 1}
                    </span>
                    <span
                      className={
                        current
                          ? "font-semibold text-white"
                          : done
                            ? "text-[#cde8df]"
                            : "text-[#84a6a3]"
                      }
                    >
                      {step.label}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </aside>

        {/* Right: Clean Interactive Check-in Form */}
        <section className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <div className="mb-6">
              <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0d7c6e]">
                Step {activeStep + 1} of 3
              </p>
              <h2 className="mb-0 mt-1 text-[21px] font-semibold tracking-[-0.02em] text-[#0f2426]">
                {cameraStep ? "Optional camera check" : "Enter the 6-digit class code"}
              </h2>
              <p className="mb-0 mt-1 text-[13px] leading-relaxed text-[#5a6d70]">
                {cameraStep
                  ? "This preview illustrates the optional check route. No camera stream is opened or captured."
                  : "Look at the classroom projector screen and type or paste the rotating code below."}
              </p>
            </div>

            {cameraStep ? (
              <div className="rounded-xl border border-[#193b3c] bg-[#0c2426] p-6 text-center text-white">
                <div className="relative mx-auto flex aspect-[4/3] max-h-[220px] items-center justify-center rounded-lg border border-white/10 bg-[#08191a]">
                  {/* Subtle viewfinder corners */}
                  <span aria-hidden="true" className="absolute left-3 top-3 size-5 border-l-2 border-t-2 border-[#5cd6b8]" />
                  <span aria-hidden="true" className="absolute right-3 top-3 size-5 border-r-2 border-t-2 border-[#5cd6b8]" />
                  <span aria-hidden="true" className="absolute bottom-3 left-3 size-5 border-b-2 border-l-2 border-[#5cd6b8]" />
                  <span aria-hidden="true" className="absolute bottom-3 right-3 size-5 border-b-2 border-r-2 border-[#5cd6b8]" />
                  <div className="flex flex-col items-center gap-2 px-4">
                    <span className="grid size-12 place-items-center rounded-full border border-[#5cd6b8]/40 bg-[#5cd6b8]/10 text-[#5cd6b8]">
                      <Camera aria-hidden="true" size={21} />
                    </span>
                    <p className="m-0 text-[13px] font-medium text-[#e4f5f0]">
                      Camera preview disabled in demo
                    </p>
                    <p className="m-0 text-[11px] text-[#8cbab4]">
                      No images or biometric templates are stored.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <form className="grid gap-5" onSubmit={submitCode}>
                <div>
                  <label
                    className="mb-2.5 flex items-center justify-between text-[12px] font-semibold text-[#0f2426]"
                    htmlFor="class-code-0"
                  >
                    <span>Class code</span>
                    {code.length > 0 ? (
                      <button
                        className="text-[11px] font-medium text-[#5a6d70] hover:text-[#0d7c6e]"
                        onClick={() => {
                          setDigits(Array(CODE_LENGTH).fill(""));
                          setMessage("");
                          inputRefs.current[0]?.focus();
                        }}
                        type="button"
                      >
                        Clear
                      </button>
                    ) : (
                      <span className="font-normal text-[#78898c]">Paste supported</span>
                    )}
                  </label>

                  <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                    {digits.map((digit, index) => (
                      <input
                        aria-label={`Digit ${index + 1} of 6`}
                        autoComplete={index === 0 ? "one-time-code" : "off"}
                        className={`h-14 w-full rounded-xl border text-center font-mono text-[22px] font-semibold outline-none transition sm:h-16 sm:text-[26px] ${
                          digit
                            ? "border-[#0d7c6e] bg-[#f2faf7] text-[#096559]"
                            : "border-[#d6dedd] bg-[#f8faf9] text-[#0f2426]"
                        } focus:border-[#0d7c6e] focus:bg-white focus:ring-4 focus:ring-[#0d7c6e]/12`}
                        id={`class-code-${index}`}
                        inputMode="numeric"
                        key={index}
                        maxLength={CODE_LENGTH}
                        onChange={(event) => setDigitAt(index, event.target.value)}
                        onKeyDown={(event) => handleKeyDown(index, event)}
                        onPaste={handlePaste}
                        placeholder="·"
                        ref={(el) => {
                          inputRefs.current[index] = el;
                        }}
                        value={digit}
                      />
                    ))}
                  </div>
                </div>

                <button
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0d7c6e] px-5 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(12,36,38,0.14)] transition hover:bg-[#096559] disabled:cursor-not-allowed disabled:bg-[#e9efee] disabled:text-[#78898c] disabled:shadow-none"
                  disabled={!isComplete}
                  type="submit"
                >
                  Verify &amp; mark attendance
                  <ArrowRight aria-hidden="true" size={15} />
                </button>
              </form>
            )}

            {message ? (
              <p
                aria-live="polite"
                className="mt-4 rounded-xl border border-[#f0dfb9] bg-[#fef9ec] px-3.5 py-3 text-[12px] leading-relaxed text-[#82540d]"
                role="status"
              >
                {message}
              </p>
            ) : null}

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#d4e9e3] bg-[#f2faf7] p-3.5">
              <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-[#0d7c6e]" size={15} />
              <p className="m-0 text-[12px] leading-relaxed text-[#3a5054]">
                Attendance is recorded only after the service verifies the rotating code, your linked device, and any required check.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf1f0] pt-4">
            <button
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#d6dedd] bg-white px-3.5 text-[12px] font-medium text-[#0f2426] transition hover:bg-[#f2f5f4]"
              onClick={() => {
                setCameraStep((current) => !current);
                setMessage("");
              }}
              type="button"
            >
              {cameraStep ? <KeyRound aria-hidden="true" size={14} /> : <Camera aria-hidden="true" size={14} />}
              {cameraStep ? "Back to class code" : "Preview optional camera"}
            </button>
            <div className="flex items-center gap-2">
              <Link
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[12px] font-medium text-[#5a6d70] transition hover:bg-[#f2f5f4] hover:text-[#0f2426]"
                href="/student/history"
              >
                <History aria-hidden="true" size={14} />
                History
              </Link>
              <Link
                className="inline-flex h-9 items-center rounded-lg px-3 text-[12px] font-medium text-[#0d7c6e] transition hover:bg-[#ebf6f3]"
                href="/student"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-4">
        <DemoNotice />
      </div>
    </div>
  );
}
