import { GraduationCap } from "lucide-react";

type AuthHeaderProps = {
  description: string;
  title: string;
};

export function AuthHeader({ description, title }: AuthHeaderProps) {
  return (
    <header className="mb-8 flex w-full max-w-[646px] flex-col items-center text-center">
      <div className="mb-5 inline-flex items-center gap-2 bg-[#e7f5f1] px-3 py-2 text-xs font-semibold text-[#007f73]">
        <GraduationCap aria-hidden="true" size={15} />
        School account
      </div>
      <h1 className="m-0 text-[26px] font-bold tracking-tight text-[#173e3b] sm:text-4xl">
        {title}
      </h1>
      <p className="mb-0 mt-3 max-w-[530px] text-[13px] leading-relaxed text-[#607875] sm:text-base">
        {description}
      </p>
    </header>
  );
}
