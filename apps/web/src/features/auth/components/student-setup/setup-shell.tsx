import type { ReactNode } from "react";
import { Check } from "lucide-react";

export function SetupShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-[#f1f7f5] text-[#173b3d]">
      <header className="flex h-[74px] shrink-0 items-center justify-between bg-white px-5 sm:px-8 lg:px-12">
        <div className="flex items-center gap-3">
          <span className="grid size-[34px] place-items-center rounded-xl bg-[#007f73] text-white">
            <Check aria-hidden="true" size={21} strokeWidth={2.5} />
          </span>
          <span className="text-xl font-bold tracking-tight sm:text-[22px]">
            AttendFlow
          </span>
        </div>
        <span className="text-xs font-semibold text-[#49686c] sm:text-sm">
          Student setup
        </span>
      </header>
      <main className="flex-1">
        <div className="mx-auto w-full max-w-[920px] px-5 py-6 sm:px-8 sm:py-10 lg:px-12 lg:py-12">
          {children}
        </div>
      </main>
      <footer className="flex min-h-[62px] shrink-0 items-center justify-center bg-white px-5 text-center text-xs text-[#49686c] sm:min-h-[70px] sm:text-sm">
        Need help? Contact your school
      </footer>
    </div>
  );
}
