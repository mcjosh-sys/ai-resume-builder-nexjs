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

- Sections: header (name, job title, contact, links, photo on Pro), summary, work experience, education, skills (category, level), languages (level), projects, certifications, awards, custom sections. Sections can be reordered (drag and drop), hidden, or added.
- 15 resume templates: Aurora, Ember, Sage, Nova, Slate, Prism, Velvet, Axis, Banner, Canvas, Focal, Ledger, Chronicle, Summit, Vanguard. Per-resume colour theme and border style (squircle, rounded, square).
- AI features and monthly limits: Free gets 1 suggestions run and unlimited bullet conversion; Pro gets 10 rewrites, 10 tailor-to-job runs and 20 suggestion runs per month, plus unlimited bullet conversion. Providers: Gemini, Groq, OpenRouter with fallback.
- Plans: Free ($0: 2 resumes, 3 templates, default colour, unlimited PDF export). Pro ($9/month or $79/year: unlimited resumes, all templates, colours and border styles, profile photo). Only five templates (Ember, Nova, Canvas, Chronicle, Vanguard) show a photo and none of them is free, so the photo picker is hidden on Free and the server ignores photo uploads from Free accounts. Team is listed as coming soon and is not purchasable. Billing via Paystack; auth via Clerk.
- ATS check (free on every plan): a rule-based check in `features/ats/engine`, run in the browser as the user edits and again on the server when the resume is saved. It scores "ATS readiness" from 0 to 100 across contact details, sections and layout, experience (dates, bullets, numbers, verbs), writing, and, when a job description is pasted, keyword and job-title match against that posting. The copilot panel's "ATS check" tab lists each finding with a link to the section, and can add a missing keyword to Skills in one click. The score is saved in `Resume.atsScore`; resumes last saved before the check existed hold 0 and show no score until their next save.
- What the ATS check is not: it does not run a real employer's ATS or predict a ranking. It checks what such systems are documented to need (extractable contact details, standard section headings, dated roles, one skill per entry, the posting's vocabulary) and flags two-column templates as a risk for older parsers. Describe it as a readiness check, never as a guarantee of passing a screen.
- The AI part of the check is the existing Suggestions run: asking for edits from the ATS tab sends the check's findings with the resume and job description, and uses one suggestion run.
- Not built: importing from PDF or LinkedIn, a free trial, team seats.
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
3. Honest about limits. Name features by what they actually do (ATS readiness check, monthly AI runs) and never imply capabilities that are not built.
4. The resume is the hero. App chrome stays out of the way of the page being written.

## Accessibility & Inclusion

No formal standard confirmed. Baseline: WCAG 2.2 AA contrast, full keyboard access, visible focus, reduced-motion support, usable at 360px width.
