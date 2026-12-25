# Finish review: Tailor's bench (app-marketing-page-tsx)

Run inline (no subagent capability in this harness). Inputs not available: signed-in captures
(dashboard, resumes, billing, editor) were blocked by Clerk's new-device email verification, so
Operate surfaces were reviewed from code only; no QUALITY BAR card file exists for this code-led
world, so the ceiling is judged against the contract's OWN-WORLD.

## Review round

disposition: fix

### persistence
Pass. PRODUCT.md present. Code-led build: no comp round, no build state required.
`.impeccable/mocks/decision/` is the direction round (exempt). DESIGN.md is owed after this
review (new world). FORM seed `seed:74564e57df91b550` verified with `concept-seed --check-seed`
(exit 0).

### fidelity
No approved comp (code-led); the model-pick decision sketch is a critique reference only.
Against OWN-WORLD and FIRST VIEWPORT:
- Chalk-white nav with yellow "Start your resume": match.
- Full-width tape measure under the nav: match.
- Bodoni headline, one-sentence lead, chalk-dashed job field, yellow "Start free": match on
  desktop; contradicted on mobile (field collapsed to about 24px because `flex-1` sets a zero
  flex-basis in the stacked layout).
- Pattern piece with notches, two red pins, chalk-blue strike, chalk insertion, "Taken in for"
  note: match. Strike draws, then the insertion appears; reduced motion shows it drawn: match.
- TYPE: Bodoni Moda didone with optical sizing: match.
- MATERIAL: cloth is flat navy with a 1px chalk stripe; chalk marks are flat ink and Kalam hand,
  with no imitation dust or bevels: acceptable for a code medium.
- GROUND: cloth sampled #1A2541 against the named #1D2740 (marginally cooler, within tolerance);
  paper sampled #F5F7F9, a cool white with blue marks: match.
- Step numerals moved from Bodoni to Kalam chalk: adaptation (Bodoni's extra-bold 1 reads as "I").

### ceiling
- The pattern paper drew a generic two-axis grid; dot-and-cross paper has dots and crosses, no
  ruled grid.
- Swatches carried names only, so a visitor choosing among 15 cuts learned nothing about any one.

### material_fixes
1. Mobile hero field collapses; restore its 48px height in the stacked layout (FIRST VIEWPORT).
2. STORY promise "how complete it is (the tape)" is not delivered: `calculateAtsScore` calls are
   commented out in `features/resume/actions/resume.actions.ts`, so the TapeMeasure never renders.
   Owner decision; marketing must not advertise the score meanwhile (Truth).
3. Pricing advertised "Completeness score per resume", which is never computed (Truth).
4. Pattern paper: replace the ruled grid with real dot-and-cross marks (OWN-WORLD).
5. Swatch book: give each cut its real one-line description (STORY: choose a cut).
6. Capture the signed-in surfaces once sign-in is possible (Evidence for the Operate surfaces).

### keep
The cloth-and-tape first viewport with the self-drawing chalk strike on the pinned pattern piece.

## Verdict pass

### verdict
1. Mobile field: resolved. The recapture shows the field and button at equal 48px height.
2. Completeness score: unresolved. Needs the owner's decision; the UI already hides the tape
   when there is no score.
3. Pricing claim: resolved. The line is gone from both plans.
4. Pattern paper: resolved. Dots every 24px with a faint cross every 96px, no ruled grid.
5. Swatch descriptions: resolved. Every card shows its template's description.
6. Signed-in captures: unresolved. Waiting on a Clerk email verification code.

### remaining
Items 2 and 6.

disposition: fix

## Verdict pass 2 (signed-in captures)

Captured after sign-in against the current database (`ai-resume-builder-v2`): dashboard, all
resumes, billing (light and dark, desktop and mobile) and the editor (edit and preview, light and
dark, desktop and mobile).

### verdict
1. Mobile field: resolved (unchanged).
2. Completeness score: unresolved, owner decision. New resumes store 0, so the editor header
   showed a tape frozen at 0 that the revamp had introduced; the tape now renders only for a
   positive score, on cards and in the header, and the empty table column heading is hidden.
3. Pricing claim: resolved (unchanged).
4. Pattern paper: resolved (unchanged).
5. Swatch descriptions: resolved (unchanged).
6. Signed-in captures: resolved. Cloth shell band, pattern-paper ground, Bodoni page titles, one
   tape action per view and flat cards hold across dashboard, resumes, billing and editor; the
   live preview stays a white neutral page inside the dark theme.

Regressions found and fixed in this pass: the editor header named every resume "Untitled resume"
(it read the person's name); it now shows the resume's own title.

Outside scope, reported to the owner: the Aurora template prints a stray "0" when the job title
is empty (`{data.jobTitle?.length && ...}` in `aurora-template.tsx`).

### remaining
Item 2 (owner decision on switching the score calculation back on).

disposition: fix
