"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, PanelsTopLeft } from "lucide-react";
import { useState } from "react";

import { useSignOutMutation } from "../api/auth-api";
import { getApiErrorMessage } from "../api/error-message";
import { sessionCleared } from "../auth-slice";
import { useAppDispatch } from "@/store/hooks";

export function WorkspacePlaceholder({
  title,
  description,
  recoveryLink,
}: {
  title: string;
  description: string;
  recoveryLink?: boolean;
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [signOut, { isLoading }] = useSignOutMutation();
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSignOut() {
    try {
      await signOut().unwrap();
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          "We couldn’t sign you out. Check your connection and try again.",
        ),
      );
      return;
    }
    dispatch(sessionCleared());
    router.replace("/login");
  }

  return (
    <main className="min-h-svh bg-[#f1f7f5] text-[#173b3d]">
      <header className="flex h-[74px] items-center justify-between bg-white px-5 sm:px-8 lg:px-12">
        <span className="text-xl font-bold">AttendFlow</span>
        <button
          aria-label="Sign out"
          className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#49686c] hover:bg-[#f1f7f5] focus-visible:outline-2 focus-visible:outline-[#007f73]"
          disabled={isLoading}
          onClick={handleSignOut}
          type="button"
        >
          <LogOut aria-hidden="true" size={16} />
          {isLoading ? "Signing out…" : "Sign out"}
        </button>
      </header>
      <section className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-20">
        <div className="grid size-14 place-items-center rounded-2xl bg-[#e2f3ee] text-[#007f73]">
          <PanelsTopLeft aria-hidden="true" size={24} />
        </div>
        <p className="mb-2 mt-6 text-xs font-bold uppercase tracking-wide text-[#007f73]">
          {title} workspace
        </p>
        <h1 className="m-0 text-3xl font-bold tracking-tight sm:text-4xl">
          {title} dashboard is coming next
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#567176] sm:text-base">
          {description}
        </p>
        <Link
          className="mt-7 inline-flex min-h-11 items-center rounded-xl border border-[#d4e2df] bg-white px-4 text-sm font-semibold text-[#007f73] hover:border-[#00877a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73]"
          href="/choose-workspace"
        >
          Switch workspace
        </Link>
        {recoveryLink ? (
          <Link
            className="ml-3 inline-flex min-h-11 items-center px-2 text-sm font-semibold text-[#007f73] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73]"
            href="/student/setup/recovery"
          >
            Replace my linked phone
          </Link>
        ) : null}
        {errorMessage ? (
          <p className="mt-4 text-sm text-[#9b3d37]" role="alert">
            {errorMessage}
          </p>
        ) : null}
      </section>
    </main>
  );
}
