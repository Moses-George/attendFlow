"use client";

import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from "react";
import { X } from "lucide-react";

export function WorkspaceDialog({
  open,
  title,
  description,
  onClose,
  children,
  size = "md",
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  size?: "md" | "lg";
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose();
  }

  return (
    <dialog
      aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] overflow-visible border-0 bg-transparent p-0 text-[#18383d] backdrop:bg-[#102b30]/50 backdrop:backdrop-blur-[3px]"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
      ref={dialogRef}
      style={{ maxWidth: size === "lg" ? "44rem" : "32rem" }}
    >
      <section className="overflow-hidden rounded-2xl border border-[#e4e8e7] bg-white shadow-[0_24px_64px_rgba(12,36,38,0.18)]">
        <header className="flex items-start justify-between gap-5 border-b border-[#edf1f0] px-5 py-4 sm:px-6">
          <div>
            <p className="mb-1 text-[11px] font-medium text-[#0d7c6e]">AttendFlow</p>
            <h2 className="m-0 text-[17px] font-semibold tracking-[-0.02em] text-[#0f2426]" id={titleId}>{title}</h2>
            {description ? <p className="mb-0 mt-1 max-w-xl text-[13px] leading-relaxed text-[#5a6d70]">{description}</p> : null}
          </div>
          <button
            aria-label="Close dialog"
            className="grid size-8 shrink-0 place-items-center rounded-lg text-[#5a6d70] transition hover:bg-[#f2f5f4] hover:text-[#0f2426] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7c6e]"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={16} />
          </button>
        </header>
        <div className="max-h-[min(70svh,36rem)] overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
      </section>
    </dialog>
  );
}
