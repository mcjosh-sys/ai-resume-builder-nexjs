import { Check, X } from "lucide-react";

type Change = {
  kind: "Replace" | "Insert" | "Delete";
  section: string;
  before?: string;
  after?: string;
  reason: string;
};

const CHANGES: Change[] = [
  {
    kind: "Replace",
    section: "Summary",
    before: "Hard-working analyst with a passion for data.",
    after:
      "Data analyst with four years in retail, focused on sales reporting and demand forecasting in SQL and Python.",
    reason: "The job post asks for retail and forecasting experience.",
  },
  {
    kind: "Insert",
    section: "Skills",
    after: "dbt",
    reason: "Listed under required tools; you mention dbt in a project.",
  },
  {
    kind: "Delete",
    section: "Experience",
    before: "Assisted with various ad hoc tasks as needed.",
    reason: "Vague, and repeats the bullet above it.",
  },
];

export function Fitting() {
  return (
    <section aria-labelledby="fitting-title" className="border-b bg-background">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="max-w-2xl">
          <h2
            id="fitting-title"
            className="font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.015em] [font-variation-settings:'opsz'_72] sm:text-5xl"
          >
            Every change is marked before it&apos;s made.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            Suggestions come back as a list of alterations against the job you
            pasted, each with the reason. Accept the ones that are true to you.
            Reject the rest. You stay the author.
          </p>
        </div>

        <div className="mt-12 overflow-hidden rounded-lg border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-cloth px-5 py-3 text-sm">
            <p className="font-semibold">
              Fitting for: Data analyst, Northfield Retail
            </p>
            <p className="text-chalk-muted tabular-nums">3 changes to review</p>
          </div>
          <ul className="divide-y">
            {CHANGES.map((c) => (
              <li
                key={c.kind + c.section}
                className="grid gap-4 p-5 sm:p-6 lg:grid-cols-[9rem_minmax(0,1fr)_auto] lg:items-start lg:gap-8"
              >
                <div className="text-sm">
                  <p className="font-bold">{c.kind}</p>
                  <p className="text-muted-foreground">{c.section}</p>
                </div>
                <div className="space-y-2 text-base leading-relaxed">
                  {c.before && (
                    <p className="chalk-strike text-muted-foreground">
                      <span className="sr-only">Remove: </span>
                      {c.before}
                    </p>
                  )}
                  {c.after && (
                    <p className="chalk-insert">
                      <span className="sr-only">Add: </span>
                      {c.after}
                    </p>
                  )}
                  <p className="text-sm text-muted-foreground">{c.reason}</p>
                </div>
                <div
                  className="flex gap-2"
                  aria-label="Example controls"
                  role="group"
                >
                  <span className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground">
                    <Check className="size-4" aria-hidden="true" />
                    Accept
                  </span>
                  <span className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-semibold">
                    <X className="size-4" aria-hidden="true" />
                    Reject
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Example suggestions for a sample resume.
        </p>
      </div>
    </section>
  );
}
