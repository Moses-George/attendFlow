"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export type SelectOption = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
};

type SelectInputOption = string | SelectOption;

function normalizeOptions(options: SelectInputOption[]): SelectOption[] {
  return options.map((option) =>
    typeof option === "string" ? { value: option, label: option } : option,
  );
}

export function Select({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = "Select an option",
  name,
  id,
  ariaLabel,
  disabled = false,
  size = "md",
  className = "",
  align = "start",
}: {
  options: SelectInputOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  name?: string;
  id?: string;
  ariaLabel?: string;
  disabled?: boolean;
  size?: "sm" | "md" | "inline";
  className?: string;
  align?: "start" | "end";
}) {
  const normalized = useMemo(() => normalizeOptions(options), [options]);
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string>(defaultValue ?? "");
  const selectedValue = isControlled ? value : internalValue;
  const selectedOption = normalized.find((option) => option.value === selectedValue);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    openUp: boolean;
    portalRoot: HTMLElement | null;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listboxId = useId();

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const estimatedHeight = Math.min(256, normalized.length * 38 + 12);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < estimatedHeight + 12 && rect.top > estimatedHeight;
    const width = Math.max(rect.width, size === "sm" ? 160 : 180);
    const maxLeft = Math.max(8, window.innerWidth - width - 8);
    const desiredLeft = align === "end" ? rect.right - width : rect.left;
    const left = Math.min(Math.max(8, desiredLeft), maxLeft);
    const portalRoot = trigger.closest("dialog") ?? document.body;

    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      width,
      openUp,
      portalRoot,
    });
  }, [align, normalized.length, size]);

  function openMenu() {
    const index = normalized.findIndex((o) => o.value === selectedValue);
    setActiveIndex(index >= 0 ? index : normalized.findIndex((o) => !o.disabled));
    updatePosition();
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;

    const handleScrollOrResize = () => updatePosition();
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        triggerRef.current?.contains(target) ||
        listRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener("resize", handleScrollOrResize);
    window.addEventListener("scroll", handleScrollOrResize, true);
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open, updatePosition]);

  function commit(nextValue: string) {
    if (!isControlled) setInternalValue(nextValue);
    onValueChange?.(nextValue);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (!open) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => {
        let next = current + 1;
        while (next < normalized.length && normalized[next]?.disabled) next += 1;
        return next < normalized.length ? next : current;
      });
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => {
        let next = current - 1;
        while (next >= 0 && normalized[next]?.disabled) next -= 1;
        return next >= 0 ? next : current;
      });
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(normalized.findIndex((o) => !o.disabled));
    } else if (event.key === "End") {
      event.preventDefault();
      for (let i = normalized.length - 1; i >= 0; i -= 1) {
        if (!normalized[i]?.disabled) {
          setActiveIndex(i);
          break;
        }
      }
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const target = normalized[activeIndex];
      if (target && !target.disabled) commit(target.value);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  const sizeClass =
    size === "sm"
      ? "h-8 rounded-lg border border-[#dce3e2] bg-white px-2.5 text-[12px] shadow-[0_1px_2px_rgba(12,36,38,0.03)] hover:bg-[#f8faf9]"
      : size === "inline"
        ? "h-8 rounded-md border border-transparent bg-transparent px-2 text-[12px] hover:border-[#dce3e2] hover:bg-[#f8faf9]"
        : "h-10 rounded-lg border border-[#d6dedd] bg-white px-3 text-[13px] shadow-[0_1px_2px_rgba(12,36,38,0.03)] hover:border-[#b9c6c4]";

  return (
    <>
      {name ? <input name={name} type="hidden" value={selectedValue} /> : null}
      <button
        aria-controls={open ? listboxId : undefined}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        className={`group inline-flex w-full min-w-0 items-center justify-between gap-2 text-left font-normal text-[#0f2426] outline-none transition focus-visible:border-[#0d7c6e] focus-visible:ring-2 focus-visible:ring-[#0d7c6e]/15 disabled:cursor-not-allowed disabled:bg-[#f2f5f4] disabled:text-[#8c9c9e] ${
          open ? "border-[#0d7c6e] ring-2 ring-[#0d7c6e]/15" : ""
        } ${sizeClass} ${className}`}
        disabled={disabled}
        id={id}
        onClick={() => {
          if (disabled) return;
          if (open) {
            setOpen(false);
          } else {
            openMenu();
          }
        }}
        onKeyDown={handleKeyDown}
        ref={triggerRef}
        type="button"
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selectedOption ? "font-medium text-[#0f2426]" : "text-[#78898c]"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`shrink-0 text-[#78898c] transition-transform duration-150 ${
            open ? "rotate-180 text-[#0d7c6e]" : "group-hover:text-[#4f6366]"
          }`}
          size={size === "sm" || size === "inline" ? 13 : 15}
        />
      </button>

      {open && coords && coords.portalRoot
        ? createPortal(
            <ul
              className="fixed z-[120] max-h-60 overflow-y-auto rounded-xl border border-[#dce3e2] bg-white p-1 shadow-[0_14px_36px_rgba(12,36,38,0.14),0_2px_6px_rgba(12,36,38,0.06)] outline-none"
              id={listboxId}
              ref={listRef}
              role="listbox"
              style={{
                left: coords.left,
                minWidth: coords.width,
                maxWidth: "min(360px, calc(100vw - 16px))",
                top: coords.openUp ? undefined : coords.top,
                bottom: coords.openUp ? window.innerHeight - coords.top : undefined,
              }}
            >
              {normalized.map((option, index) => {
                const isSelected = option.value === selectedValue;
                const isActive = index === activeIndex;
                return (
                  <li
                    aria-disabled={option.disabled || undefined}
                    aria-selected={isSelected}
                    className={`flex cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
                      option.disabled
                        ? "cursor-not-allowed text-[#9aa8aa]"
                        : isActive
                          ? "bg-[#f2f5f4] text-[#0f2426]"
                          : isSelected
                            ? "bg-[#ebf6f3]/70 text-[#096559]"
                            : "text-[#334b4e] hover:bg-[#f2f5f4]"
                    }`}
                    key={option.value}
                    onClick={() => !option.disabled && commit(option.value)}
                    onMouseEnter={() => !option.disabled && setActiveIndex(index)}
                    role="option"
                  >
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block truncate ${
                          isSelected ? "font-semibold text-[#096559]" : "font-normal"
                        }`}
                      >
                        {option.label}
                      </span>
                      {option.description ? (
                        <span className="mt-0.5 block truncate text-[11px] text-[#78898c]">
                          {option.description}
                        </span>
                      ) : null}
                    </span>
                    <Check
                      aria-hidden="true"
                      className={`shrink-0 text-[#0d7c6e] transition-opacity ${
                        isSelected ? "opacity-100" : "opacity-0"
                      }`}
                      size={14}
                      strokeWidth={2.5}
                    />
                  </li>
                );
              })}
            </ul>,
            coords.portalRoot,
          )
        : null}
    </>
  );
}
