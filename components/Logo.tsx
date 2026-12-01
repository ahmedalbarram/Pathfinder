import { APP_NAME } from "@/lib/config";

export function Logo({ size = 32, withName = true }: { size?: number; withName?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className="grid shrink-0 place-items-center rounded-[9px]"
        style={{ width: size, height: size, backgroundImage: "linear-gradient(135deg, #4f46e5, #0891b2)" }}
      >
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
          <path d="M9 23h3.5a4.5 4.5 0 0 0 4.5-4.5v-1a4.5 4.5 0 0 1 4.5-4.5H23" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20.5 9.5 24 13l-3.5 3.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="9" cy="23" r="2.4" fill="#fff" />
        </svg>
      </span>
      {withName && <span className="text-lg font-extrabold tracking-tight">{APP_NAME}</span>}
    </span>
  );
}
