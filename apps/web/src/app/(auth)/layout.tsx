import type { ReactNode } from "react";
import { AuthBackButton } from "@/features/auth/components/auth-back-button";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative min-h-svh overflow-hidden bg-[#e7f5f1] p-3.5 sm:p-5 lg:p-7">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-36 -top-44 h-[30rem] w-[30rem] rotate-[-14deg] rounded-[4rem] bg-[#cde8df]" />
        <div className="absolute left-[20%] -top-52 h-[34rem] w-[38rem] -rotate-[8deg] bg-white/55" />
        <div className="absolute -right-16 -top-36 h-[30rem] w-52 rotate-[11deg] rounded-[4rem] bg-[#c5e3d9]" />
        <div className="absolute -left-10 top-[38%] h-[24rem] w-28 rotate-[8deg] rounded-[3rem] bg-[#c5e3d9]" />
        <div className="absolute -bottom-56 left-[23%] h-[29rem] w-[36rem] rotate-[-9deg] bg-[#cde8df]" />
        <div className="absolute -bottom-44 right-[-7rem] h-[28rem] w-[25rem] rotate-[12deg] rounded-[4rem] bg-white/55" />
      </div>
      <section className="relative z-10 flex min-h-[calc(100svh-1.75rem)] flex-col items-center bg-white px-5 pb-8 pt-16 sm:min-h-[calc(100svh-2.5rem)] sm:px-10 sm:pt-16 lg:min-h-[calc(100svh-3.5rem)]">
        <AuthBackButton />
        <div className="flex w-full flex-1 flex-col items-center">{children}</div>
      </section>
    </main>
  );
}
