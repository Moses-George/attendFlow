import type { ReactNode } from "react";
import { Suspense } from "react";
import { GlobalLoader } from "@/components/global-loader";
import { AdminAuthGate } from "@/features/admin/components/admin-auth-gate";

export const instant = false;

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<GlobalLoader className="min-h-svh bg-[#f4f8fa]" />}>
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
