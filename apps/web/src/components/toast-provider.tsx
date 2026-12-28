"use client";

import { AlertCircle, CheckCircle2, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type ToastContextValue = {
  showError: (message: string) => void;
  showSuccess: (message: string) => void;
};

type ToastMessage = {
  id: number;
  message: string;
  tone: "error" | "success";
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const nextId = useRef(0);

  const showError = useCallback((message: string) => {
    nextId.current += 1;
    setToast({ id: nextId.current, message, tone: "error" });
  }, []);

  const showSuccess = useCallback((message: string) => {
    nextId.current += 1;
    setToast({ id: nextId.current, message, tone: "success" });
  }, []);

  const dismiss = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const isSuccess = toast?.tone === "success";

  return (
    <ToastContext.Provider value={{ showError, showSuccess }}>
      {children}
      <div
        aria-atomic="true"
        aria-live={isSuccess ? "polite" : "assertive"}
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[140] flex justify-center sm:inset-x-auto sm:bottom-6 sm:right-6"
      >
        {toast ? (
          <div
            className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border bg-white p-3.5 shadow-[0_12px_36px_rgba(12,36,38,0.16)] ${
              isSuccess
                ? "border-[#cde8df] text-[#0e6f56]"
                : "border-[#f0c7c2] text-[#702b27]"
            }`}
            role={isSuccess ? "status" : "alert"}
          >
            {isSuccess ? (
              <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0 text-[#0d7c6e]" size={18} />
            ) : (
              <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0 text-[#b3443b]" size={18} />
            )}
            <p className="m-0 flex-1 text-[13px] font-medium leading-relaxed text-[#0f2426]">
              {toast.message}
            </p>
            <button
              aria-label="Dismiss notification"
              className="grid size-7 shrink-0 place-items-center rounded-lg text-[#78898c] hover:bg-[#f2f5f4] hover:text-[#0f2426]"
              onClick={dismiss}
              type="button"
            >
              <X aria-hidden="true" size={15} />
            </button>
          </div>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider.");
  }
  return context;
}
