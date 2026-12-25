"use client";

import { Button } from "@/components/ui/button";
import { useId, useState } from "react";

const DEFAULT_ROLE = "Data analyst, Toronto";

export function Hero() {
  const [role, setRole] = useState("");
  const inputId = useId();
  const fittedFor = role.trim() || DEFAULT_ROLE;

  return (
    <section
      aria-labelledby="hero-title"
      className="bg-cloth relative overflow-hidden"
    >
      <TapeStrip />

      <div className="mx-auto grid max-w-7xl gap-12 px-4 pt-12 pb-20 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:gap-16 lg:px-8 lg:pt-16 lg:pb-28">
        <div className="flex max-w-2xl flex-col justify-center">
          <h1
            id="hero-title"
            className="font-display text-5xl leading-[0.98] font-extrabold tracking-[-0.02em] [font-variation-settings:'opsz'_96] sm:text-6xl lg:text-7xl"
          >
            Resumes cut to fit the job.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-chalk-muted sm:text-xl">
            Write your sections once, paste a job post, and review each
            suggested change before it touches your page.
          </p>

          <form action="/sign-up" method="get" className="mt-9 max-w-xl">
            <label htmlFor={inputId} className="sr-only">
              Which job should it fit?
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id={inputId}
                name="role"
                type="text"
                autoComplete="organization-title"
                placeholder="Which job should it fit?"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="h-12 w-full rounded-md border-2 border-dashed sm:flex-1 border-chalk/55 bg-transparent px-4 text-base text-chalk placeholder:text-chalk-muted focus-visible:border-solid focus-visible:border-tape focus-visible:outline-none"
              />
              <Button
                type="submit"
                variant="tape"
                className="h-12 px-6 text-base"
              >
                Start free
              </Button>
            </div>
            <p className="mt-3 text-sm text-chalk-muted">
              Free plan: 2 resumes, 3 templates, PDF export any time. No card
              needed.
            </p>
          </form>
        </div>

        <PatternPiece fittedFor={fittedFor} />
      </div>
    </section>
  );
}

function TapeStrip() {
  const marks = Array.from({ length: 21 }, (_, i) => i * 10);
  return (
    <div
      aria-hidden="true"
      className="tape-ticks flex h-9 items-end overflow-hidden pl-3 shadow-[0_6px_14px_-8px_rgb(0_0_0/0.6)] [background-size:10px_32%,50px_58%]"
    >
      {marks.map((m) => (
        <span
          key={m}
          className="w-[100px] shrink-0 pb-0.5 text-[11px] font-bold tabular-nums"
        >
          {m}
        </span>
      ))}
    </div>
  );
}

function PatternPiece({ fittedFor }: { fittedFor: string }) {
  return (
    <figure className="relative mx-auto w-full max-w-[34rem] lg:mt-4">
      <div className="relative rounded-[3px] bg-paper px-7 pt-9 pb-8 text-paper-ink shadow-[0_30px_50px_-20px_rgb(0_0_0/0.55)] sm:px-10 sm:pt-11">
        {/* notches cut into the pattern piece */}
        <span
          aria-hidden="true"
          className="absolute top-40 -left-2 size-4 rotate-45 bg-cloth"
        />
        <span
          aria-hidden="true"
          className="absolute -right-2 bottom-32 size-4 rotate-45 bg-cloth"
        />
        <Pin className="top-4 left-5" />
        <Pin className="top-4 right-5" />

        <p className="font-chalk -rotate-1 text-lg leading-tight text-mark sm:text-xl">
          Taken in for: <span className="break-words">{fittedFor}</span>
        </p>

        <div className="mt-5">
          <p className="text-2xl font-bold sm:text-3xl">Amara Okafor</p>
          <p className="mt-1 text-[0.95rem] text-paper-muted">
            Data analyst, Toronto
          </p>
        </div>

        <p className="mt-6 border-b border-paper-rule pb-1.5 text-sm font-semibold text-paper-muted">
          Experience
        </p>
        <p className="mt-3 text-[0.95rem]">
          <span className="font-semibold">Analyst, Northfield Retail</span>,
          2021 to now
        </p>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-[0.95rem] leading-relaxed">
          <li>
            <span className="hero-strike">
              Responsible for weekly reporting for the sales team.
            </span>
            <span className="sr-only"> (suggested for removal)</span>
            <span className="hero-insert font-chalk mt-1 block text-lg leading-snug text-mark">
              <span className="sr-only">Suggested replacement: </span>
              Rebuilt the weekly sales report in SQL, cutting prep from two days
              to four hours.
            </span>
          </li>
          <li>Built a stock forecast used by 40 store managers.</li>
        </ul>

        <p className="mt-6 border-b border-paper-rule pb-1.5 text-sm font-semibold text-paper-muted">
          Skills
        </p>
        <p className="mt-3 text-[0.95rem]">SQL, Python, Looker, forecasting</p>

        <div className="mt-7 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-md bg-cloth px-3 py-1.5 font-semibold text-chalk">
            Accept
          </span>
          <span className="rounded-md border border-paper-rule px-3 py-1.5 font-semibold">
            Reject
          </span>
          <span className="ml-auto text-paper-muted">1 of 3 changes</span>
        </div>
      </div>
      <figcaption className="mt-4 text-center text-sm text-chalk-muted">
        Sample resume. Suggestions appear as marks you accept or reject.
      </figcaption>

      <style>{`
        .hero-strike { background: linear-gradient(var(--mark), var(--mark)) no-repeat 0 58% / 100% 2.5px; -webkit-box-decoration-break: slice; box-decoration-break: slice; animation: hero-draw 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.5s backwards; }
        .hero-insert { animation: hero-reveal 0.6s cubic-bezier(0.16, 1, 0.3, 1) 1.3s backwards; }
        @keyframes hero-draw { from { background-size: 0% 2.5px; } }
        @keyframes hero-reveal { from { opacity: 0; transform: translateY(4px); filter: blur(2px); } }
      `}</style>
    </figure>
  );
}

function Pin({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute size-3.5 rounded-full bg-pin shadow-[0_2px_3px_rgb(0_0_0/0.4)] ${className}`}
    />
  );
}
