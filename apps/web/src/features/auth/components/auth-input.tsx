import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type AuthInputProps = {
  autoComplete: string;
  icon: LucideIcon;
  id: string;
  label: string;
  name: string;
  placeholder: string;
  required?: boolean;
  type: "email" | "password" | "text";
  trailingAction?: ReactNode;
};

export function AuthInput({
  autoComplete,
  icon: Icon,
  id,
  label,
  name,
  placeholder,
  required = true,
  type,
  trailingAction,
}: AuthInputProps) {
  return (
    <div className="grid gap-2">
      <label className="text-[13px] font-semibold text-[#335956] sm:text-sm" htmlFor={id}>
        {label}
      </label>
      <div className="flex h-14 items-center gap-3 border border-[#d3e0dd] bg-white px-4 text-[#55716e] transition focus-within:border-[#00877a] focus-within:ring-2 focus-within:ring-[#00877a]/15 sm:h-16">
        <Icon aria-hidden="true" className="shrink-0" size={17} />
        <input
          autoComplete={autoComplete}
          className="w-full min-w-0 appearance-none border-0 bg-transparent text-[13px] text-[#173e3b] shadow-none outline-none ring-0 placeholder:text-[#829693] focus:border-0 focus:shadow-none focus:outline-none focus:ring-0 focus-visible:outline-none sm:text-sm"
          id={id}
          name={name}
          placeholder={placeholder}
          required={required}
          style={{ border: 0, outline: "none", boxShadow: "none" }}
          type={type}
        />
        {trailingAction}
      </div>
    </div>
  );
}
