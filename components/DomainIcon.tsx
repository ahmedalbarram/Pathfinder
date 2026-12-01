import { DOMAINS } from "@/lib/config";
import type { DomainId } from "@/lib/types";

const PATHS: Record<DomainId, string> = {
  cybersecurity: "M12 3 4 6v6c0 4.5 3.2 7.8 8 9 4.8-1.2 8-4.5 8-9V6l-8-3Zm-1 11-3-3 1.4-1.4 1.6 1.6 3.6-3.6L16 9l-5 5Z",
  web: "m8.7 16.3-4-4.3 4-4.3L10 9 7.2 12 10 15l-1.3 1.3Zm6.6 0L14 15l2.8-3L14 9l1.3-1.3 4 4.3-4 4.3ZM13.2 5l1.9.5-4.3 14-1.9-.5L13.2 5Z",
  data: "M4 20V10h3.5v10H4Zm6.2 0V4h3.6v16h-3.6Zm6.3 0v-7H20v7h-3.5Z",
  cloud: "M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A6 6 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96Z",
  mobile: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm5 18.2a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2ZM7 5v11h10V5H7Z",
  genai: "m12 2 1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2Zm7 11 .9 2.6 2.6.9-2.6.9L19 20l-.9-2.6-2.6-.9 2.6-.9L19 13ZM5 14l.7 2 2 .7-2 .7L5 19.4l-.7-2-2-.7 2-.7L5 14Z",
  gamedev: "M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 1.99-.9 1.99-2L23 8c0-1.1-.9-2-2-2Zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2Zm4.5 2a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm4-3a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z",
  design: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25ZM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z",
  qa: "M12 3 4 6v6c0 4.5 3.2 7.8 8 9 4.8-1.2 8-4.5 8-9V6l-8-3Zm-1 11-3-3 1.4-1.4 1.6 1.6 3.6-3.6L16 9l-5 5Z",
  dataengineering: "M12 3C7 3 3 4.6 3 6.5S7 10 12 10s9-1.6 9-3.5S17 3 12 3Zm-9 7v3.5C3 15.4 7 17 12 17s9-1.6 9-3.5V10c-1.8 1.5-5.3 2.3-9 2.3S4.8 11.5 3 10Zm0 7v.5C3 19.4 7 21 12 21s9-1.6 9-3.5V17c-1.8 1.5-5.3 2.3-9 2.3S4.8 18.5 3 17Z",
  itsupport: "M3 4h18a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-7v2h3v2H7v-2h3v-2H3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm0 2v11h18V6H3Z",
  networkengineering: "M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM5 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm14 0a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM11 9l-4 6m6-6 4 6",
  embedded: "M8 7V4H6v3H3v2h3v2H3v2h3v2H3v2h3v3h2v-3h8v3h2v-3h3v-2h-3v-2h3v-2h-3V9h3V7h-3V4h-2v3H8Zm0 2h8v8H8V9Z",
  productmanagement: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 2.1a8 8 0 0 1 6.9 6.9h-4.1A4 4 0 0 0 13 8.2V4.1ZM11 4.1v4.1a4 4 0 0 0-2.8 2.8H4.1A8 8 0 0 1 11 4.1ZM4.1 13h4.1a4 4 0 0 0 2.8 2.8v4.1A8 8 0 0 1 4.1 13ZM13 19.9v-4.1a4 4 0 0 0 2.8-2.8h4.1a8 8 0 0 1-6.9 6.9Z",
  businessanalysis: "M4 5h16v3H4zm0 6h7v3H4zm0 6h16v3H4zm10-6h6v3h-6z",
  digitalmarketing: "M3 10v4h3l4 4V6l-4 4zm9-2v8c2.5-.7 4-2.2 4-4s-1.5-3.3-4-4zm2-5v2c3 .8 5 3.3 5 7s-2 6.2-5 7v2c4.2-.8 7-4.2 7-9s-2.8-8.2-7-9z",
  graphicdesign: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25ZM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z",
  videoediting: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm7 3v8l6-4-6-4Z",
  humanresources: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0ZM4 20a8 8 0 0 1 16 0H4Zm14-9a3 3 0 1 0-2.5-4.65A5.9 5.9 0 0 1 18 11Zm1 2c-.5 0-1 .05-1.45.16A9.8 9.8 0 0 1 22 20h-2a7.8 7.8 0 0 0-2.5-5.76c.47-.14.97-.24 1.5-.24Z",
  projectmanagement: "M4 4h16v3H4zm0 6h10v3H4zm0 6h16v3H4zm12-6 4 1.5V15l-4-1.5z",
  grc: "M12 3 4 6v5c0 4.6 3.2 8.1 8 10 4.8-1.9 8-5.4 8-10V6l-8-3Zm-4 8h8v2H8v-2Zm2-4h4v2h-4v-2Zm-1 8h6v2H9v-2Z",
  databaseadmin: "M12 3C7 3 3 4.6 3 6.5v11C3 19.4 7 21 12 21s9-1.6 9-3.5v-11C21 4.6 17 3 12 3Zm0 2c4.2 0 7 .9 7 1.5S16.2 8 12 8 5 7.1 5 6.5 7.8 5 12 5Zm0 14c-4.2 0-7-.9-7-1.5v-3c1.7 1 4.5 1.5 7 1.5s5.3-.5 7-1.5v3c0 .6-2.8 1.5-7 1.5Zm0-5c-4.2 0-7-.9-7-1.5v-3c1.7 1 4.5 1.5 7 1.5s5.3-.5 7-1.5v3c0 .6-2.8 1.5-7 1.5Z",
  technicalwriting: "M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm7 2v4h4l-4-4ZM8 12v1.7h8V12H8Zm0 3.5v1.7h8v-1.7H8Z",
  threed: "m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 2.3L6 7.6l6 3.4 6-3.4-6-3.3Zm-7 5v6.5l6 3.3v-6.5l-6-3.3Zm14 0-6 3.3v6.5l6-3.3V9.3Z",
  blockchain: "M12 2 5 6v6l7 4 7-4V6l-7-4Zm0 2.3L16.8 7 12 9.7 7.2 7 12 4.3ZM5 14l7 4 7-4v4l-7 4-7-4v-4Z",
  mlops: "M12 3a3 3 0 0 1 3 3v1.1a5.5 5.5 0 0 1 3.9 3.9H20a3 3 0 1 1 0 6h-1.1a5.5 5.5 0 0 1-3.9 3.9V22a3 3 0 1 1-6 0v-1.1a5.5 5.5 0 0 1-3.9-3.9H4a3 3 0 1 1 0-6h1.1A5.5 5.5 0 0 1 9 7.1V6a3 3 0 0 1 3-3Zm0 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
  automation: "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
  robotics: "M11 2h2v2.1A7 7 0 0 1 19 11v5a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-5a7 7 0 0 1 6-6.9V2Zm-2.5 8.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm7 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM9 15h6v1.5H9V15Z",
  spatial: "M3 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-3.6l-1.7-2.5a.9.9 0 0 0-1.4 0L9.6 18H6a3 3 0 0 1-3-3V7Zm5.5 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
  solutionseng: "M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2Zm-2 18h4v2h-4v-2Z",
};

export function DomainIcon({ id, className = "size-6" }: { id: DomainId; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d={PATHS[id]} />
    </svg>
  );
}

/** Rounded gradient chip carrying a track's icon, tinted with the track's own colors. */
export function DomainBadge({ id, size = "size-12" }: { id: DomainId; size?: string }) {
  const { from, to } = DOMAINS[id];
  return (
    <span
      className={`grid ${size} shrink-0 place-items-center rounded-xl text-white shadow-md`}
      style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
    >
      <DomainIcon id={id} className="size-1/2" />
    </span>
  );
}
