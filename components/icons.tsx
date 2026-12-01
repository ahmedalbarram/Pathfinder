import type { ResourceKind, SkillStatus } from "@/lib/types";

const PATHS = {
  video: "M8 5v14l11-7L8 5Z",
  course: "M12 3 1 9l11 6 9-4.9V17h2V9L12 3Zm-6 9.2V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-3.8l-6 3.3-6-3.3Z",
  lab: "M9 3v2h1v4.6l-5.4 8.6A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.7-2.8L14 9.6V5h1V3H9Zm1.6 8.2.4-.6V5h2v5.6l.4.6.9 1.4h-4.6l.9-1.4Z",
  docs: "M6 2h9l5 5v15H6V2Zm8 1.5V8h4.5L14 3.5ZM8 12h8v1.6H8V12Zm0 3.5h8V17H8v-1.5Z",
  book: "M5 3h13a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V3Zm2 14v2h11v-2H7Z",
  clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 5v5.4l3.6 2.1-.8 1.3L11 13V7h2Z",
  check: "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2Z",
  arrow: "M5 11h11.2l-4.6-4.6L13 5l7 7-7 7-1.4-1.4 4.6-4.6H5v-2Z",
  alert: "M12 2 1 21h22L12 2Zm1 14h-2v-2h2v2Zm0-4h-2V9h2v3Z",
  layers: "m12 2 10 5-10 5L2 7l10-5Zm0 12.5L4.7 10.9 2 12.2l10 5 10-5-2.7-1.3L12 14.5Zm0 4.5-7.3-3.6L2 16.7l10 5 10-5-2.7-1.3L12 19Z",
  flag: "M5 3h2v18H5V3Zm3 1h11l-2.5 4L19 12H8V4Z",
  sun: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm-1-15h2v3h-2V2Zm0 17h2v3h-2v-3ZM2 11h3v2H2v-2Zm17 0h3v2h-3v-2ZM4.9 6.3l1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1Zm10.7 10.7 1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1ZM17.7 4.9l1.4 1.4-2.1 2.1-1.4-1.4 2.1-2.1ZM7 15.6l1.4 1.4-2.1 2.1-1.4-1.4L7 15.6Z",
  moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z",
  user: "M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4 0-8 2-8 5v3h16v-3c0-3-4-5-8-5Z",
  mail: "M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z",
  lock: "M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2Zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm3.1-9H8.9V6a3.1 3.1 0 0 1 6.2 0v2Z",
  eye: "M12 4.5C7 4.5 2.7 7.6 1 12c1.7 4.4 6 7.5 11 7.5s9.3-3.1 11-7.5c-1.7-4.4-6-7.5-11-7.5ZM12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  eyeOff: "M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7ZM2 4.27l2.28 2.28.46.46A11.8 11.8 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27ZM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2Zm4.31-.78 3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01Z",
  logout: "m17 7-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5-5-5ZM4 5h8V3H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8v-2H4V5Z",
  chevron: "M7 10l5 5 5-5H7Z",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-4" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}

export const KIND_ICON: Record<ResourceKind, IconName> = {
  video: "video", course: "course", lab: "lab", docs: "docs", book: "book",
};

export const STATUS_ICON: Record<SkillStatus, IconName> = {
  done: "check", late: "alert", current: "flag", upcoming: "clock",
};
