# Agent Rules

- Always read `/Users/pierrenicolas/dev/framly/INFO.md` before making substantial changes to understand the current real state of the product and repository.
- Treat `/Users/pierrenicolas/dev/framly/INFO.md` as a living project snapshot: after each modification, update it if the implemented change makes any section outdated, incomplete, or misleading.
- Do not rewrite `/Users/pierrenicolas/dev/framly/INFO.md` unnecessarily; only adjust the relevant sections so it stays aligned with the actual codebase.
- For frontend work, prefer generic and reusable components over page-specific one-offs.
- When introducing or refining UI building blocks, place them in `/Users/pierrenicolas/dev/framly/apps/web/components` when that improves reuse and consistency.
- Prefer shared styling through `/Users/pierrenicolas/dev/framly/apps/web/app/globals.css` and the existing design tokens/variables before adding local ad hoc values.
- Reuse and extend existing CSS variables as much as possible; create new global variables when needed instead of scattering hard-coded colors, spacing, radii, or shadows across components.
- Do not introduce hard-coded user-facing copy in the web app when it belongs in the translation system.
- Prefer the existing i18n sources and helpers in `/Users/pierrenicolas/dev/framly/packages/shared/src/i18n` and the language context/hooks already used by the app.
- When adding or changing visible UI text, wire it through the existing translation structure and update the relevant locale entries instead of leaving inline strings in components or pages.
- When writing or updating French translations, use proper French spelling and accents (`é`, `è`, `à`, `ç`, etc.) in user-facing copy; do not leave French strings in ASCII-only form unless there is a technical constraint.
