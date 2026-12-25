import { RESUME_TEMPLATES } from "@/features/editor/resource/templates";
import { FREE_TEMPLATES } from "@/lib/plans";

/**
 * Each template as a cloth swatch: same weave, a different shade per cut.
 * Shades step through the navy family so the book reads as one bolt.
 */
const SHADES = [
  "oklch(0.27 0.055 266)",
  "oklch(0.32 0.05 250)",
  "oklch(0.3 0.04 285)",
  "oklch(0.35 0.03 240)",
  "oklch(0.25 0.04 230)",
];

export function SwatchBook() {
  const free = new Set<string>(FREE_TEMPLATES);

  return (
    <section
      id="templates"
      aria-labelledby="templates-title"
      className="bg-pattern-paper scroll-mt-16 border-b"
    >
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <h2
            id="templates-title"
            className="font-display max-w-xl text-4xl leading-[1.02] font-extrabold tracking-[-0.015em] [font-variation-settings:'opsz'_72] sm:text-5xl"
          >
            {RESUME_TEMPLATES.length} cuts. Three are free.
          </h2>
          <p className="max-w-md text-lg leading-relaxed text-muted-foreground">
            Switch templates at any time without retyping a word. Pro unlocks
            every cut, colour theme and border style.
          </p>
        </div>

        <ul className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {RESUME_TEMPLATES.map((t, i) => {
            const isFree = free.has(t.id);
            return (
              <li
                key={t.id}
                className="bg-cloth relative flex min-h-44 flex-col justify-between gap-5 rounded-md p-4 pt-5"
                style={{ backgroundColor: SHADES[i % SHADES.length] }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-2 rounded-t-md [background:repeating-linear-gradient(90deg,var(--chalk)_0_6px,transparent_6px_10px)] opacity-25"
                />
                <span>
                  <span className="font-display block text-2xl font-bold [font-variation-settings:'opsz'_36]">
                    {t.name}
                  </span>
                  <span className="mt-1.5 block text-sm leading-snug text-chalk-muted">
                    {t.description}
                  </span>
                </span>
                <span
                  className={
                    isFree
                      ? "w-fit rounded-sm bg-tape px-2 py-0.5 text-xs font-bold text-tape-foreground"
                      : "text-sm text-chalk-muted"
                  }
                >
                  {isFree ? "Free" : "Pro"}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
