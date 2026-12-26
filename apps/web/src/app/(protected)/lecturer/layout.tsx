import type { ReactNode } from "react";
import { Suspense } from "react";
import { GlobalLoader } from "@/components/global-loader";
import { LecturerAuthGate } from "@/features/lecturer/components/lecturer-auth-gate";

export const instant = false;

export default function LecturerLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<GlobalLoader className="min-h-svh bg-[#f4f8fa]" />}>
      <LecturerAuthGate>{children}</LecturerAuthGate>
    </Suspense>
  );
}
