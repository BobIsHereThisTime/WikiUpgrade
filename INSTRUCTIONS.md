# Script Update Instructions

Guidelines for keeping [script.user.js](script.user.js) clean and maintainable as it grows.

## Structure & Code Regions

Organize the script using `//#region <Name>` and `//#endregion` blocks inside the IIFE:

1. **Config** — All hard-coded values (thresholds, colours, selectors, URL patterns, labels, timings).
2. **Styles** — Injected CSS built from `CONFIG` where applicable.
3. **Helpers** — Small, reusable utility functions (parsing, formatting, DOM helpers).
4. **Features** — One region per feature (e.g. `//#region Feature: EXP/HP Ratio`). Each feature should expose its own `update*` function (and a `remove*` function if it needs cleanup across SPA navigation).
5. **Init & Observer** — The central `update()` function and the `MutationObserver` that runs it.

## Hard-Coded Values

- Do **not** scatter magic numbers, selectors, regexes, labels, or colours inside feature functions.
- Add them to the `CONFIG` object at the top of the file so they can be tuned in one place.

## Comments

- Keep comments brief and focused on *why*, not *what*.
- Add a short doc comment above each feature region or non-obvious helper.
- Document any configurable limits or formats inside `CONFIG`.

## DOM & Observer Safety

- The site navigates and updates content without full page reloads (SPA).
- Always guard DOM writes (`if (el.textContent !== value)`) so the `MutationObserver` does not trigger an infinite loop on our own edits.
- Scope cleanup selectors carefully so one feature does not remove another feature's DOM elements or `data-*` attributes.

## Checklist When Adding a Feature

1. Add any hard-coded settings, selectors, or colours to `CONFIG`.
2. Add any new CSS inside `//#region Styles`.
3. Create a new `//#region Feature: <Name>` with its update (and cleanup, if needed) logic.
4. Register its update function in `update()` inside `//#region Init & Observer`.
5. Run `node --check script.user.js` to verify there are no syntax errors.
6. Update [README.md](README.md) with the new feature and bump `@version` in the userscript header.
