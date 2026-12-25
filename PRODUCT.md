# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

English-speaking job seekers anywhere, applying to English-language roles. They arrive with a job in mind or an old CV that needs work, usually under time pressure, often on a phone as well as a laptop. Their job: produce a clean, credible resume for a specific application and export it as a PDF they can send.

## Product Purpose

CV Copilot is a resume editor with an AI assistant built in. People fill in structured sections, pick one of 15 templates, see the page update live, and export a print-accurate PDF. The AI helps with the writing: it rewrites the whole resume, tailors it to a pasted job description, turns paragraphs into bullet points, and proposes per-section edits (insert, replace, delete) that the user reviews as a diff and accepts or rejects.

Success: a user goes from blank or outdated CV to a tailored, exported PDF in one sitting, and trusts every line on the page because they approved it.

## Positioning

The AI never silently rewrites the page. Suggestions arrive as reviewable edits against a specific job description, shown as a diff the user accepts or rejects line by line, inside a live, print-accurate editor. The user stays the author.

## Operating Context

- Used alongside a job posting (pasted into the copilot panel) and an existing CV or LinkedIn profile the user copies from by hand.
- Long editing sessions in the editor: section forms on one side, live A4 preview on the other; on mobile, a bottom navigation switches between form, preview and copilot.
- Output is a PDF rendered server-side by headless Chromium from the same template markup as the preview.

## Capabilities and Constraints

- Sections: header (name, job title, contact, links, photo), summary, work experience, education, skills (category, level), languages (level), projects, certifications, awards, custom sections. Sections can be reordered (drag and drop), hidden, or added.
- 15 resume templates: Aurora, Ember, Sage, Nova, Slate, Prism, Velvet, Axis, Banner, Canvas, Focal, Ledger, Chronicle, Summit, Vanguard. Per-resume colour theme and border style (squircle, rounded, square).
- AI features and monthly limits: Free gets 1 suggestions run and unlimited bullet conversion; Pro gets 10 rewrites, 10 tailor-to-job runs and 20 suggestion runs per month, plus unlimited bullet conversion. Providers: Gemini, Groq, OpenRouter with fallback.
- Plans: Free ($0: 2 resumes, 3 templates, default colour, unlimited PDF export). Pro ($9/month or $79/year: unlimited resumes, all templates, colours and border styles). Team is listed as coming soon and is not purchasable. Billing via Paystack; auth via Clerk.
- The per-resume "ATS score" is a profile-completeness score (name, summary length, experience count, education, skills). It does not analyse the resume against applicant tracking systems and must not be described as doing so. The calculation exists (`calculateAtsScore` in `features/resume/actions/resume.actions.ts`) but its calls are commented out, so the score is currently never saved; the UI shows it only when a value exists, and marketing must not advertise it until it is switched back on.
- Not built: importing from PDF or LinkedIn, ATS analysis, a free trial, team seats.
- Resume templates and PDF output are product output, not app chrome. App redesigns must not change how resumes render in the preview or the PDF.
- Light and dark themes, following the system setting by default, with a manual toggle.

## Brand Commitments

- Name: CV Copilot (the logo and footer currently write "CVCopilot"). Existing logo asset at `public/images/logo.png`.
- No confirmed voice, palette or typography commitments; the current look is being replaced.

## Evidence on Hand

- The product itself: the editor, live preview, 15 templates, the suggestion diff view and PDF export are real and can be shown.
- No real testimonials, user counts, customer logos, hiring outcomes or press. Do not invent any of these.

## Product Principles

1. The user is the author. AI proposes, the user decides; every AI change is visible and reversible.
2. Show the work, not the promise. Demonstrate the editor and real suggestions instead of making claims.
3. Honest about limits. Name features by what they actually do (completeness score, monthly AI runs) and never imply capabilities that are not built.
4. The resume is the hero. App chrome stays out of the way of the page being written.

## Accessibility & Inclusion

No formal standard confirmed. Baseline: WCAG 2.2 AA contrast, full keyboard access, visible focus, reduced-motion support, usable at 360px width.
