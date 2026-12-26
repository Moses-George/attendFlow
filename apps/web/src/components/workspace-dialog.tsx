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
      <section className="overflow-hidden rounded-[22px] border border-[#e0e8e6] bg-white shadow-[0_24px_80px_rgba(10,36,38,0.24)]">
        <header className="flex items-start justify-between gap-5 border-b border-[#e9efed] px-5 py-5 sm:px-7">
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0a8274]">AttendFlow workspace</p>
            <h2 className="m-0 text-xl font-semibold tracking-[-0.025em] text-[#173b3d]" id={titleId}>{title}</h2>
            {description ? <p className="mb-0 mt-1.5 max-w-xl text-sm leading-relaxed text-[#667b7d]">{description}</p> : null}
          </div>
          <button
            aria-label="Close dialog"
            className="grid size-9 shrink-0 place-items-center rounded-xl text-[#657a7d] transition hover:bg-[#f1f5f4] hover:text-[#263e42] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b8274]"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </header>
        <div className="max-h-[min(70svh,36rem)] overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">{children}</div>
      </section>
    </dialog>
  );
}
