import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { FOUNDER } from "@/lib/founder";

/** Circular founder photo used as the navbar icon. Links to the public founder page. */
export function FounderAvatar({ size = 36, label, className }: { size?: number; label?: string; className?: string }) {
  return (
    <Link
      href={FOUNDER.slug}
      aria-label={`Meet the founder, ${FOUNDER.shortName}`}
      title={`${FOUNDER.shortName}, ${FOUNDER.title}`}
      className={clsx("founder-ring group inline-flex items-center gap-3 rounded-full", className)}
    >
      <span className="founder-ring-frame relative block shrink-0 rounded-full" style={{ width: size, height: size }}>
        <Image
          src={FOUNDER.avatar}
          alt=""
          width={size * 2}
          height={size * 2}
          className="size-full rounded-full border-2 border-surface object-cover"
        />
      </span>
      {label && <span className="text-base font-semibold">{label}</span>}
    </Link>
  );
}
