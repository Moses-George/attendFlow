import Image from "next/image";
import loadingImage from "@/assets/images/loading.svg";

export function GlobalLoader({ className = "" }: { className?: string }) {
  return (
    <div
      aria-live="polite"
      className={`grid min-h-[40vh] place-items-center ${className}`}
      role="status"
    >
      <span className="sr-only">Loading AttendFlow</span>
      <Image
        alt=""
        className="h-12 w-12 shrink-0"
        height={48}
        priority
        src={loadingImage}
        width={48}
      />
    </div>
  );
}
