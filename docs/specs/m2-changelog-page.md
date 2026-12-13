# Spec: Changelog on its own page

**Milestone:** M2 · **Status:** Approved

<!-- Claude drafted the top half from your request. Edit it freely: it's yours. -->

## 1. Why
As a traveller, I want the home page to be about planning my trip, so that the planner isn't followed by a long list of release notes. People who are curious can still find the changelog from a link in the footer.

## 2. Done when
- [ ] The home page no longer shows the changelog. At the very bottom, a footer has a **Changelog** link.
- [ ] When I click **Changelog**, I go to `/changelog`, which shows every entry (M2, M1, M0), newest first, in the same night-sky style, with a **← Back to the planner** link.
- [ ] When I open `/changelog` directly or refresh it, it loads, and the browser tab says *"Changelog · India Trip Planner"*.
- [ ] On a phone, the footer and the changelog page are easy to read, and nothing overflows.

## 3. Not now
- Dates or version numbers on entries
- Building the changelog automatically from git history
- Keeping a plan on screen after you visit the changelog and come back: the planner starts fresh, the same as reloading the page

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Files:**
  - `lib/changelog.ts` (new): the `ChangelogEntry` type and the `changelog` list, moved out of `app/page.tsx` unchanged. This is where future entries go.
  - `app/changelog/page.tsx` (new, a server component with no `"use client"`): the page title (`metadata`), a back link, and the entries as cards, styled like they are today. Fully static, so the build doesn't need a key.
  - `app/page.tsx`: removes the changelog section and adds a small footer: *"India Trip Planner · AI Developers Workshop · Changelog"*. The **Tell me about an Indian city** button stays in About this app.
  - `README.md` and `docs/specs/README.md`: "add an entry to the changelog in `app/page.tsx`" becomes "in `lib/changelog.ts`". The README's file tree gets the new files.
- **Links:** `next/link`, so moving between the two pages doesn't reload the whole site.
- **Data shapes:** no changes.
- **Model call:** none.

## 5. Tasks
- [x] Move the changelog data into `lib/changelog.ts`. Run `npm run build`.
- [x] Add the `/changelog` page. Run `npm run build`.
- [x] Remove the changelog from the home page and add the footer link. Add a changelog line. Run `npm run lint` and `npm run build`.
- [x] Update `README.md` and `docs/specs/README.md`.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes
- [x] `npm run lint` and `npm run build` pass
