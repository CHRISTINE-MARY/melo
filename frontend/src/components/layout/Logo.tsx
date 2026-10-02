export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`flex items-center justify-center rounded-xl bg-emerald-600 text-white ${size === "lg" ? "h-11 w-11" : "h-8 w-8"}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className={size === "lg" ? "h-6 w-6" : "h-5 w-5"} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <path d="M3 12h18a9 9 0 0 1-18 0Z" />
          <path d="M9 8c0-2 1-3 3-4M13 8c0-1.5.8-2.5 2-3" />
        </svg>
      </span>
      <span
        className={`font-logo leading-none font-semibold text-[#0f6e56] ${size === "lg" ? "text-[2rem]" : "text-2xl"}`}
      >
        melo
      </span>
    </span>
  );
}
