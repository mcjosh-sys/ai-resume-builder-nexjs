---
name: CV Copilot
description: A resume editor that shows every suggested change before it is made.
colors:
  cloth: "oklch(0.27 0.055 266)"
  cloth-deep: "oklch(0.22 0.05 266)"
  cloth-line: "oklch(0.34 0.05 266)"
  chalk: "oklch(0.965 0.004 260)"
  chalk-muted: "oklch(0.84 0.02 262)"
  chalk-blue: "oklch(0.76 0.07 252)"
  mark: "oklch(0.52 0.13 255)"
  tape: "oklch(0.83 0.15 85)"
  tape-ink: "oklch(0.2 0.03 266)"
  pin: "oklch(0.53 0.19 26)"
  paper: "oklch(0.995 0.002 260)"
  paper-ink: "oklch(0.2 0.03 266)"
  paper-muted: "oklch(0.45 0.025 264)"
  paper-rule: "oklch(0.9 0.008 262)"
  ground: "oklch(0.975 0.004 262)"
  ink: "oklch(0.21 0.03 266)"
  ink-muted: "oklch(0.47 0.025 264)"
  rule: "oklch(0.89 0.01 262)"
  success: "oklch(0.52 0.12 160)"
  night-ground: "oklch(0.235 0.05 266)"
  night-card: "oklch(0.275 0.055 266)"
  night-rule: "oklch(0.37 0.05 266)"
typography:
  display:
    fontFamily: "Bodoni Moda, Georgia, serif"
    fontSize: "4.5rem"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.02em"
    fontVariation: "'opsz' 96"
  headline:
    fontFamily: "Bodoni Moda, Georgia, serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.015em"
    fontVariation: "'opsz' 72"
  title:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.625
    fontFeature: "'ss01'"
  label:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.25
  chalk:
    fontFamily: "Kalam, cursive"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.35
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  xl: "10px"
spacing:
  gutter-mobile: "16px"
  gutter-tablet: "24px"
  gutter-desktop: "32px"
  section-mobile: "80px"
  section-desktop: "112px"
components:
  button-tape:
    backgroundColor: "{colors.tape}"
    textColor: "{colors.tape-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: "48px"
    padding: "0 24px"
  button-primary:
    backgroundColor: "{colors.cloth}"
    textColor: "{colors.chalk}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "8px 16px"
  button-chalk:
    backgroundColor: "transparent"
    textColor: "{colors.chalk}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "8px 16px"
  input-chalk:
    backgroundColor: "transparent"
    textColor: "{colors.chalk}"
    rounded: "{rounded.md}"
    height: "48px"
    padding: "0 16px"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
  badge-free:
    backgroundColor: "{colors.tape}"
    textColor: "{colors.tape-ink}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
---

# Design System: CV Copilot

## Overview

**Creative North Star: "The Tailor's Bench"**

A resume is a garment cut to fit one job, and CV Copilot is the bench it is cut on. The brand surface is navy worsted cloth with a fine chalk stripe; the working surface is dot-and-cross pattern paper. Every proposed alteration is a chalk mark on that paper, a blue strike through what would go and a dashed chalk line under what would come in, and nothing is cut until the wearer accepts it. Tape-measure yellow is spent on one decisive action per view and on the fit itself.

The system was built to replace the category default: a split hero with a fake browser window, a gradient wash, three feature cards, invented testimonials and a logo strip. None of those return. Proof is the product itself: the marked-up page, the templates, the PDF.

**Key Characteristics:**
- Navy cloth bands for brand chrome (nav, auth, editor header, closing band, Pro plan card); pattern paper for working grounds.
- Tape yellow marks one action per view; chalk-white or ghost for everything else.
- Bodoni Moda for headlines only, Hanken Grotesk for all interface text, Kalam only for chalk annotations.
- Clean-cut corners (6px), flat surfaces, borders instead of shadows.
- Resume output is product, not chrome: it never inherits these tokens.

## Colors

Cool, ink-heavy and tailored: navy cloth, chalk whites and blues, one hot yellow, one red reserved for harm.

### Primary
- **Worsted Navy** (`cloth`): the brand cloth. Ground of the landing hero, auth screens, app topbar and editor header, the Pro plan card and the closing band; the primary button fill in light mode.
- **Tape Yellow** (`tape`, ink `tape-ink`): the single decisive action per view ("Start free", "Start your resume", "Upgrade to Pro", "Download PDF"), the Free badge, and the tape measure. In dark mode it becomes the primary colour.

### Secondary
- **Chalk Blue Mark** (`mark` on paper, `chalk-blue` on cloth): the marking language. Strikes and dashed insert lines on suggested edits, focus rings, links and step numerals.

### Tertiary
- **Pin Red** (`pin`): destructive states only (delete, cancel subscription, errors) and the two pins on the hero pattern piece.

### Neutral
- **Pattern Paper Ground** (`ground`): the light-mode working ground, printed with the dot-and-cross pattern.
- **Paper** (`paper`, `paper-ink`, `paper-muted`, `paper-rule`): pinned pattern pieces and sample pages that stay white in both themes.
- **Ink** (`ink`, `ink-muted`, `rule`): text and hairlines on paper.
- **Chalk** (`chalk`, `chalk-muted`): text on cloth.
- **Night Cloth** (`night-ground`, `night-card`, `night-rule`): dark mode, where the cloth itself becomes the ground.

### Named Rules
**The One Tape Rule.** Tape yellow belongs to one action per view. It may appear twice only when both buttons lead to the same place (the nav and hero both start sign-up); two different actions never share it, so the second becomes chalk or ghost.

**The Red Pin Rule.** Pin red means harm or a literal pin. It never decorates, never marks a sale, never highlights.

**The Ring on Cloth Rule.** Focus rings use the mark blue on paper and chalk blue on cloth; `.bg-cloth` sets this automatically, so never hand-colour a ring.

## Typography

**Display Font:** Bodoni Moda (with Georgia, serif), a high-contrast didone with optical sizing that sets headlines like a tailoring-house label.
**Body Font:** Hanken Grotesk (with ui-sans-serif, system-ui), a quiet grotesque that does every piece of interface work.
**Annotation Font:** Kalam bold, a hand-chalk face used only where a tailor would write on the cloth.

### Hierarchy
- **Display** (800, 3rem mobile to 4.5rem desktop, line-height 0.98, tracking -0.02em, opsz 96): the landing hero headline only.
- **Headline** (800, 2.25rem to 3rem, line-height 1.02, tracking -0.015em, opsz 72): section headings, plan prices, swatch names at smaller sizes (opsz 36).
- **Title** (Hanken 700, 1.25rem to 1.5rem): step titles, card titles, plan names.
- **Body** (Hanken 400, 1rem to 1.125rem, line-height 1.625, measure 36 to 42rem): leads and descriptions; `ss01` is on for the whole app.
- **Label** (Hanken 600, 0.875rem): buttons, badges, field labels, metadata.
- **Chalk** (Kalam 700, 1.125rem; 3rem for step numerals): "Taken in for: ..." notes, the chalk-written replacement on the hero, the auth tagline, step numerals.

### Named Rules
**The Label Rule.** Bodoni never sets interface text, buttons or body copy. If it is not a headline, a price or a template name, it is Hanken.

**The Chalk Rule.** Kalam appears only as something a person would write on the cloth: an annotation, a replacement line, a numeral. Never a heading, never a button.

## Layout

A 7xl (80rem) container with 16px gutters on phones, 24px from 640px and 32px from 1024px. Sections alternate cloth and paper bands and breathe at 80px vertical padding on phones and 112px from 1024px. The landing hero is a two-column grid from 1024px (text and a 34rem pattern piece); "How it works" uses a 22rem heading column beside a steps column; the template swatch book is a 2, 3 then 5 column grid. The editor header switches between its compact and full layouts at a custom 900px (`xm`) breakpoint. Every layout reflows to a single column at 390px with no horizontal scroll.

## Elevation & Depth

Flat by default, with tonal layering between cloth and paper. Cards use a 1px rule and no shadow. Shadows appear only where a real object sits on the cloth.

**Shadow Vocabulary**
- Pattern piece (`0 30px 50px -20px rgb(0 0 0 / 0.55)`): the white paper pinned to the hero cloth.
- Tape strip (`0 6px 14px -8px rgb(0 0 0 / 0.6)`): the tape measure lying across the hero.
- Pin (`0 2px 3px rgb(0 0 0 / 0.4)`): the red pins.
- Dragged row (`shadow-xl`): an editor section item while it is being dragged, and only then.

## Shapes

Clean-cut corners from a 6px base (`--radius: 0.375rem`): 4px badges, 6px buttons, inputs and swatches, 8px cards. Paper pieces are almost square (3px) and carry notches cut into their edges. The tape measure is 2px. Circles are reserved for pins, avatars and dots. Nothing is pill-shaped.

**Dot-and-Cross Paper.** The working ground is a 96px tile: a dot every 24px and a small cross every 96px, in mark blue on light ground and chalk on night cloth. No ruled grid lines.

**Chalk Stripe.** Cloth carries a 1px chalk line every 47px at 9% opacity.

## Components

### Buttons
Cut clean and plain; colour carries the hierarchy.
- **Tape** (`button-tape`): yellow fill, navy ink, semibold, 6px corners; hover darkens to 95% brightness, active to 90%. One action per view (see The One Tape Rule).
- **Primary** (`button-primary`): cloth fill with chalk text in light mode, tape in dark; hover at 90% opacity.
- **Chalk** (`button-chalk`): for cloth surfaces. Transparent with a 35% chalk border that firms to 60% on hover over a 10% chalk wash.
- **Outline and ghost**: the paper-surface secondaries.
- **States**: a 3px focus ring at 50% of the ring colour; disabled at 50% opacity with no pointer events.

### Inputs
- **Chalk field** (`input-chalk`): on cloth, a 2px dashed chalk border at 55% with chalk text; on focus the border turns solid tape yellow. 48px tall.
- **Paper fields**: the shadcn input on a 1px `input` rule, with a mark-blue focus ring.

### Cards
White paper with a 1px rule and 8px corners, no shadow. Never nested. Resume cards carry the tape measure when an ATS readiness score exists.

### Navigation
A sticky cloth band 64px tall: the Bodoni wordmark "CV Copilot" on the left, chalk-muted links that turn chalk with an underline on hover, the tape action and theme toggle on the right. Below 768px the links move into a paper drop-down menu.

### Tape Measure (signature)
A short yellow tape with 10px minor and 50px major ticks, a navy marker at the value, the remainder shaded, and a tabular numeric label. Exposed as `role="meter"` with its value, min and max. Used for ATS readiness on resume cards, in the editor header and in the copilot's ATS check, and as the full-width strip under the landing nav.

### ATS Check
A tab in the copilot panel. The score card shows the number in Kalam with the tape measure below it and one muted bar per category. Findings use the edit-marking language, never pin red: a solid mark-blue dot with "!" for a failing check, a mark-blue outlined dot for one worth improving, a success-green check for a pass, a muted info icon for notes. Fixes are sorted by points lost and each links to its section. Missing job keywords are dashed mark-blue chips with a plus that adds them to Skills; soft skills get a plain dashed chip with no plus, because they belong in the bullets. Found keywords are muted chips with a green check. The only button is the outline "Get AI edits for this job", so the tab adds no tape action.

### Chalk Marks (signature)
Suggested edits never silently replace text. Removed text gets a 2px mark-blue strike (`.chalk-strike`); inserted text gets a 1.5px dashed mark-blue underline (`.chalk-insert`). Every suggestion carries a reason and its own Accept and Reject.

### Swatch
Each resume template is a cloth swatch in a navy shade with a pinked chalk edge along the top, the template name in Bodoni, its one-line description and a Free or Pro tag.

## Do's and Don'ts

### Do:
- **Do** keep resume templates and PDF output on their own pinned tokens inside `.resume-preview-container` (neutral palette, original 0.625rem radius ladder, browser font); check any change to `app/globals.css` by diffing rendered templates.
- **Do** rebuild `public/css/main.css` after editing `app/globals.css`; the PDF route inlines it.
- **Do** label demonstration content as a sample ("Sample resume", "Example suggestions").
- **Do** show prices in US dollars and only features the code enforces.
- **Do** honour `prefers-reduced-motion`: the hero strike is shown already drawn.

### Don't:
- **Don't** bring back testimonials, logo strips, user counts or outcome claims; none exist.
- **Don't** promise that the ATS check gets a resume past a screen or predicts a ranking; call it a readiness check.
- **Don't** use gradients, gradient text, glass or backdrop blur as decoration.
- **Don't** add eyebrow labels above headings, or a coloured bar down one side of a card.
- **Don't** use raw Tailwind palette colours (`gray-500`, `violet-600`) in app chrome; use the tokens. Raw palette classes belong to resume templates only.
- **Don't** make anything pill-shaped or soft-shadowed to look like a card.
