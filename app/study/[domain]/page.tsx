import { notFound } from "next/navigation";
import { StudyRoom } from "@/components/StudyRoom";
import { DOMAINS } from "@/lib/config";
import { DOMAIN_IDS } from "@/lib/types";

export default function StudyRoomPage({ params, searchParams }: { params: { domain: string }; searchParams: { track?: string } }) {
  if (!(DOMAIN_IDS as readonly string[]).includes(params.domain)) notFound();
  const track = searchParams.track === "soc" || searchParams.track === "pentest" ? searchParams.track : "undecided";
  return <StudyRoom domain={params.domain} track={track} title={DOMAINS[params.domain as (typeof DOMAIN_IDS)[number]].title} />;
}
