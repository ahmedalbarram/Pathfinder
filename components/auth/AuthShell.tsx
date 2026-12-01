import Link from "next/link";
import clsx from "clsx";
import { Icon } from "../icons";
import { Logo } from "../Logo";
import { ThemeToggle } from "../ThemeToggle";
import { skillsInDomain } from "@/lib/content";
import { orderSkills, selectSkills } from "@/lib/roadmap";

type Variant = "login" | "signup" | "recover";

const COPY: Record<Variant, { title: string; body: string; done: number }> = {
  login: { title: "Welcome back.", body: "Pick up your roadmap, check this week's plan and keep going.", done: 3 },
  recover: { title: "Back on track in a minute.", body: "Your roadmap and progress are safe. Set a new password and carry on.", done: 2 },
  signup: { title: "Know what to learn next.", body: "Skills are ordered by what depends on what, and the plan adjusts when life gets in the way.", done: 0 },
};

/** Real skills from the catalog, so the preview matches what the product actually builds. */
function previewSteps() {
  const skills = selectSkills(skillsInDomain("cybersecurity"), { domain: "cybersecurity", level: "beginner", hoursPerWeek: 8, track: "undecided" });
  return orderSkills(skills).slice(0, 5);
}

function Showcase({ variant }: { variant: Variant }) {
  const { title, body, done } = COPY[variant];
  const steps = previewSteps();
  const rowDelay = (i: number) => 0.7 + i * 0.32;

  return (
    <aside aria-hidden="true" className="showcase relative hidden overflow-hidden text-white lg:flex lg:items-center lg:justify-center lg:p-12">
      <div className="orb -left-20 top-8 size-80 bg-white/25" />
      <div className="orb -bottom-28 -right-10 size-[26rem] bg-[#22d3ee]/40" style={{ animationDelay: "-6s" }} />
      <div className="showcase-grid absolute inset-0" />

      <div className="seq relative w-full max-w-md">
        <h2 className="text-4xl font-extrabold leading-tight tracking-tight">{title}</h2>
        <p className="mt-3 text-lg text-white/80">{body}</p>

        <ol className="mt-10 rounded-3xl border border-white/20 bg-white/10 p-6 shadow-2xl backdrop-blur-md">
          {steps.map((s, i) => {
            const state = i < done ? "done" : i === done ? "current" : "upcoming";
            const last = i === steps.length - 1;
            return (
              <li key={s.id} className="rise relative flex items-start gap-3.5 pb-5 last:pb-0" style={{ animationDelay: `${rowDelay(i)}s` }}>
                {!last && (
                  <span aria-hidden className="absolute start-[13px] top-7 bottom-0 w-0.5 overflow-hidden rounded bg-white/25">
                    {i < done && <span className="grow-y block size-full bg-white" style={{ animationDelay: `${rowDelay(i) + 0.3}s` }} />}
                  </span>
                )}
                <span
                  className={clsx(
                    "relative z-10 grid size-7 shrink-0 place-items-center rounded-full border-2",
                    state === "done" && "border-white bg-white text-[#4338ca]",
                    state === "current" && "pulse-ring border-white bg-white/20",
                    state === "upcoming" && "border-white/40",
                  )}
                >
                  {state === "done" && <Icon name="check" className="pop size-4" />}
                  {state === "current" && <span className="size-2 rounded-full bg-white" />}
                </span>
                <span className="min-w-0 pt-0.5">
                  <span className="block text-sm font-semibold leading-5">{s.title}</span>
                  <span className="block text-xs text-white/70">
                    {s.hours}h · {state === "done" ? "Done" : state === "current" ? "This week" : "Upcoming"}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>

        <p className="mt-6 flex items-center gap-2 text-sm text-white/80">
          <Icon name="check" className="size-4 shrink-0" />
          A skill counts as done when you show what you learned or built.
        </p>
      </div>
    </aside>
  );
}

/** Full-screen split layout: the form on one side, an animated preview of a roadmap on the other. */
export function AuthShell({ variant, children }: { variant: Variant; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Pathfinder home"><Logo /></Link>
          <ThemeToggle />
        </div>
        <div className="seq mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</div>
      </div>
      <Showcase variant={variant} />
    </div>
  );
}
