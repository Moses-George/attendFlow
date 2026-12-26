"use client";

import { ArrowLeft } from "lucide-react";

export function AuthBackButton() {
  return (
    <button
      aria-label="Go back"
      className="absolute left-5 top-5 grid size-11 place-items-center rounded-full border border-[#dce6e3] bg-white text-[#315d58] transition hover:border-[#00877a] hover:text-[#007f73] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73] sm:left-8 sm:top-8"
      onClick={() => window.history.back()}
      type="button"
    >
      <ArrowLeft aria-hidden="true" size={18} />
    </button>
  );
}
