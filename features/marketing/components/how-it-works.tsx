const STEPS = [
  {
    title: "Write your sections",
    body: "Fill in structured sections: summary, experience, education, skills, projects and more. Reorder them by dragging, hide what you don't need, and watch the A4 page update as you type.",
    detail: "15 templates, colour themes and border styles.",
  },
  {
    title: "Fit it to a job",
    body: "Paste a job description. The copilot proposes edits section by section, marked like chalk on a pattern: what to remove, what to add, what to reword. You accept or reject each one.",
    detail: "Rewrite, tailor, bullet points and suggestions.",
  },
  {
    title: "Export the PDF",
    body: "Download a print-accurate PDF rendered from the same markup as your preview, so what you approved is exactly what you send.",
    detail: "Unlimited PDF export on every plan.",
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="bg-pattern-paper scroll-mt-16 border-b"
    >
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-20 lg:px-8 lg:py-28">
        <div>
          <h2
            id="how-title"
            className="font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.015em] [font-variation-settings:'opsz'_72] sm:text-5xl"
          >
            From first draft to a fitted PDF.
          </h2>
          <p className="mt-5 max-w-sm text-lg leading-relaxed text-muted-foreground">
            Three steps, in this order. Nothing changes on your page until you
            say so.
          </p>
        </div>

        <ol className="divide-y divide-dashed divide-border border-y border-dashed">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="grid gap-x-8 gap-y-2 py-8 sm:grid-cols-[4.5rem_minmax(0,1fr)]"
            >
              <span
                aria-hidden="true"
                className="font-chalk text-5xl leading-none font-bold text-mark"
              >
                {i + 1}
              </span>
              <div>
                <h3 className="text-xl font-bold sm:text-2xl">{step.title}</h3>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                  {step.body}
                </p>
                <p className="mt-3 text-sm font-semibold">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
