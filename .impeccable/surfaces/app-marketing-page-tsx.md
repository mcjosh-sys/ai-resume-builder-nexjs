---
version: 1
slug: "app-marketing-page-tsx"
primary_target: "app/(marketing)/page.tsx"
related_targets: ["app/(main)/dashboard/page.tsx","app/(main)/editor/page.tsx","app/(auth)/layout.tsx"]
---

## Scope
Replacement visual world for the whole app chrome: marketing landing (`app/(marketing)`), auth (`app/(auth)`), signed-in shell (topbar, dashboard, resumes, billing, upgrade prompt) and editor chrome (header, rail, sidebar, bottom nav, copilot panel, suggestion list, modals). Resume templates and PDF output are out of scope and must render exactly as before.

## Mode
Landing: Persuade. Auth, dashboard, resumes, billing, editor: Operate (world lends type, palette, density and one signature move only).

## Audience and job
English-speaking job seekers anywhere, tailoring a resume to a specific job and exporting a PDF. See PRODUCT.md.

## Proof
The product itself: the suggestion diff, the live page, 15 templates, PDF export. No testimonials, logos, user counts or claimed outcomes exist; none may be shown.

## Constraints
Light and dark themes with toggle. Real plans only: Free $0 (2 resumes, 3 templates), Pro $9/month or $79/year, Team coming soon. The score is a completeness score, never "ATS analysis".

## Direction contract
- **THESIS:** A resume is a garment cut to fit one job. CV Copilot is the tailor's bench: chalk marks show every proposed alteration and nothing is cut until the wearer approves. It refuses the category's split hero with a fake browser, gradient wash and three feature cards.
- **OWN-WORLD:** Navy worsted cloth (#1D2740) with a fine chalk stripe is the ground of the landing and the shell band of the app; dot-and-cross pattern paper (white, faint blue grid) is the working ground in light mode; tailor's chalk white and chalk blue are the marking language; tape-measure yellow (#F2C230) marks the one decisive action and the fit; pin red only for destructive states. Bodoni Moda sets headlines like a tailoring house label, Hanken Grotesk does all interface work, Kalam is chalk hand used only for annotations. Corners are cut clean (6px), never pill-soft.
- **STORY:** The visitor sees their own kind of page being taken in for a named job, understands that every change is shown and approved, types the job they want, and starts free. Signed in, they always know which resume they are fitting, how complete it is (the tape), and which alterations wait for a decision.
- **FIRST VIEWPORT:** Navy chalk-stripe cloth, full bleed. Top: nav in chalk white with a yellow "Start your resume". Under it a yellow tape measure runs the full width. Left column: Bodoni headline "Resumes cut to fit the job.", one-sentence lead, and a chalk-dashed field "Which job should it fit?" with a yellow "Start free" button that goes to sign-up. Right: a white paper pattern piece (sample resume, notched edges, two red pins) with a chalk-blue strike through a weak bullet, the replacement written in chalk, and a chalk note "Taken in for: Data analyst, Toronto". Signature interaction: the chalk strike draws itself once on load, then the insertion appears (reduced motion: shown drawn).
- **FORM:** Tailor's bench: grounded candidate 1 of 7 in re-roll round 1, chosen as Impeccable's pick (assigned was candidate 4, card catalogue). seed:74564e57df91b550
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Signature move in Operate surfaces
The tape measure: completeness and fit are drawn as a short yellow tape with tick marks and a chalk marker at the value (editor header, resume cards). Suggested edits use chalk marks: chalk-blue strike on removed text, chalk-dashed underline on inserted text.

## Open decisions
- Resume templates currently inherit the browser default font because `--font-geist-sans` is never defined; left unchanged on purpose (product output), flagged to the owner.
