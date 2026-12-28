"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseIsoDate(value?: string): Date | null {
  if (!value) return null;
  const parts = value.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatReadable(value?: string): string {
  const date = parseIsoDate(value);
  if (!date) return "";
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  minDate,
  maxDate,
  disabled = false,
  id,
  ariaLabel,
  className = "",
}: {
  value?: string;
  onChange: (isoDate: string) => void;
  placeholder?: string;
  minDate?: string;
  maxDate?: string;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const selected = useMemo(() => parseIsoDate(value), [value]);
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    const base = parseIsoDate(value) ?? new Date();
    return { year: base.getFullYear(), month: base.getMonth() };
  });
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    openUp: boolean;
    portalRoot: HTMLElement | null;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const popWidth = 280;
    const popHeight = 318;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < popHeight + 12 && rect.top > popHeight;
    const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - popWidth - 8));
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      openUp,
      portalRoot: trigger.closest("dialog") ?? document.body,
    });
  }, []);

  function toggleOpen() {
    if (disabled) return;
    if (open) {
      setOpen(false);
      return;
    }
    const base = parseIsoDate(value) ?? new Date();
    setViewMonth({ year: base.getFullYear(), month: base.getMonth() });
    updatePosition();
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (triggerRef.current?.contains(target) || popRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handleReflow = () => updatePosition();

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("resize", handleReflow);
    window.addEventListener("scroll", handleReflow, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", handleReflow);
      window.removeEventListener("scroll", handleReflow, true);
    };
  }, [open, updatePosition]);

  const calendarDays = useMemo(() => {
    const first = new Date(viewMonth.year, viewMonth.month, 1);
    const startOffset = first.getDay();
    const daysInMonth = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < startOffset; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push(new Date(viewMonth.year, viewMonth.month, d));
    }
    return cells;
  }, [viewMonth]);

  function prevMonth() {
    setViewMonth((cur) =>
      cur.month === 0 ? { year: cur.year - 1, month: 11 } : { year: cur.year, month: cur.month - 1 },
    );
  }

  function nextMonth() {
    setViewMonth((cur) =>
      cur.month === 11 ? { year: cur.year + 1, month: 0 } : { year: cur.year, month: cur.month + 1 },
    );
  }

  function isDisabledDate(iso: string) {
    if (minDate && iso < minDate) return true;
    if (maxDate && iso > maxDate) return true;
    return false;
  }

  const todayIso = toIsoDate(new Date());

  return (
    <>
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={ariaLabel}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-[#d6dedd] bg-white px-3 text-left text-[13px] shadow-[0_1px_2px_rgba(12,36,38,0.03)] outline-none transition hover:border-[#b9c6c4] focus-visible:border-[#0d7c6e] focus-visible:ring-2 focus-visible:ring-[#0d7c6e]/15 disabled:cursor-not-allowed disabled:bg-[#f2f5f4] disabled:text-[#8c9c9e] ${
          open ? "border-[#0d7c6e] ring-2 ring-[#0d7c6e]/15" : ""
        } ${className}`}
        disabled={disabled}
        id={id}
        onClick={toggleOpen}
        ref={triggerRef}
        type="button"
      >
        <span className={selected ? "font-medium text-[#0f2426] tabular-nums" : "text-[#78898c]"}>
          {selected ? formatReadable(value) : placeholder}
        </span>
        <CalendarIcon aria-hidden="true" className="shrink-0 text-[#78898c]" size={15} />
      </button>

      {open && coords && coords.portalRoot
        ? createPortal(
            <div
              className="fixed z-[130] w-[280px] rounded-xl border border-[#dce3e2] bg-white p-3 shadow-[0_14px_36px_rgba(12,36,38,0.14),0_2px_6px_rgba(12,36,38,0.06)]"
              ref={popRef}
              role="dialog"
              style={{
                left: coords.left,
                top: coords.openUp ? undefined : coords.top,
                bottom: coords.openUp ? window.innerHeight - coords.top : undefined,
              }}
            >
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <button
                  aria-label="Previous month"
                  className="grid size-7 place-items-center rounded-lg border border-[#e4e8e7] text-[#4f6366] transition hover:bg-[#f2f5f4] hover:text-[#0f2426]"
                  onClick={prevMonth}
                  type="button"
                >
                  <ChevronLeft aria-hidden="true" size={14} />
                </button>
                <span className="text-[13px] font-semibold text-[#0f2426]">
                  {MONTHS[viewMonth.month]} {viewMonth.year}
                </span>
                <button
                  aria-label="Next month"
                  className="grid size-7 place-items-center rounded-lg border border-[#e4e8e7] text-[#4f6366] transition hover:bg-[#f2f5f4] hover:text-[#0f2426]"
                  onClick={nextMonth}
                  type="button"
                >
                  <ChevronRight aria-hidden="true" size={14} />
                </button>
              </div>

              <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-semibold text-[#78898c]">
                {WEEKDAYS.map((day) => (
                  <span className="py-1" key={day}>
                    {day}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-0.5">
                {calendarDays.map((date, idx) => {
                  if (!date) return <span key={`empty-${idx}`} />;
                  const iso = toIsoDate(date);
                  const isSelected = iso === value;
                  const isToday = iso === todayIso;
                  const dayDisabled = isDisabledDate(iso);
                  return (
                    <button
                      className={`h-8 rounded-lg text-[12px] tabular-nums transition ${
                        dayDisabled
                          ? "cursor-not-allowed text-[#c2ccc9]"
                          : isSelected
                            ? "bg-[#0d7c6e] font-semibold text-white"
                            : isToday
                              ? "border border-[#0d7c6e]/40 bg-[#ebf6f3] font-semibold text-[#096559] hover:bg-[#d8eee8]"
                              : "text-[#0f2426] hover:bg-[#f2f5f4]"
                      }`}
                      disabled={dayDisabled}
                      key={iso}
                      onClick={() => {
                        onChange(iso);
                        setOpen(false);
                        triggerRef.current?.focus();
                      }}
                      type="button"
                    >
                      {date.getDate()}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 flex items-center justify-between border-t border-[#edf1f0] pt-2">
                <button
                  className="text-[11px] font-medium text-[#0d7c6e] hover:underline disabled:text-[#9aa8aa]"
                  disabled={isDisabledDate(todayIso)}
                  onClick={() => {
                    onChange(todayIso);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  type="button"
                >
                  Today
                </button>
                <button
                  className="text-[11px] font-medium text-[#5a6d70] hover:text-[#0f2426]"
                  onClick={() => setOpen(false)}
                  type="button"
                >
                  Close
                </button>
              </div>
            </div>,
            coords.portalRoot,
          )
        : null}
    </>
  );
}
