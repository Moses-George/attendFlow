"use client";

import { AlertCircle, X } from "lucide-react";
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
};

type ToastMessage = {
  id: number;
  message: string;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const nextId = useRef(0);

  const showError = useCallback((message: string) => {
    nextId.current += 1;
    setToast({ id: nextId.current, message });
  }, []);

  const dismiss = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 6000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  return (
    <ToastContext.Provider value={{ showError }}>
      {children}
      <div
        aria-atomic="true"
        aria-live="assertive"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:inset-x-auto sm:bottom-6 sm:right-6"
      >
        {toast ? (
          <div
            className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border border-[#f0c7c2] bg-white p-4 text-[#702b27] shadow-[0_12px_40px_rgba(23,59,61,0.18)]"
            role="alert"
          >
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-[#b3443b]"
              size={19}
            />
            <p className="flex-1 text-sm leading-relaxed">{toast.message}</p>
            <button
              aria-label="Dismiss notification"
              className="-mr-1 -mt-1 grid size-8 shrink-0 place-items-center rounded-lg text-[#80514d] hover:bg-[#fff2f0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b3443b]"
              onClick={dismiss}
              type="button"
            >
              <X aria-hidden="true" size={17} />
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
