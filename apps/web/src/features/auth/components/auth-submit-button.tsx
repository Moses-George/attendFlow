import type { LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type AuthSubmitButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "type"
> & {
  children: ReactNode;
  icon: LucideIcon;
};

export function AuthSubmitButton({
  children,
  className = "",
  icon: Icon,
  ...props
}: AuthSubmitButtonProps) {
  return (
    <button
      className={`flex min-h-14 w-full items-center justify-center gap-3 bg-[#007f73] px-5 text-[13px] font-semibold text-white transition hover:bg-[#006b61] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007f73] active:bg-[#005f57] sm:min-h-16 sm:text-sm ${className}`}
      {...props}
      type="submit"
    >
      {children}
      <Icon aria-hidden="true" size={17} />
    </button>
  );
}
