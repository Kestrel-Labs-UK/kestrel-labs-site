# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

`SPEC.md` is the source of truth, built one stage per session; `notes/build-log.md` records each stage. Read both first. `SPEC.md` is edit-locked: changes need the owner's yes.

## Checks

```
npm run check                # SPEC checks 1-5 on every built page; non-zero exit on any failure
npm run check -- --runs 1    # one Lighthouse run per page instead of three, for a quick loop
```

Single checks (run `npm run build` first; Playwright serves `dist/` itself on port 4329):

```
node scripts/check-tokens.mjs                      # check 2
npx playwright test tests/clean-load.spec.mjs      # check 1 (console); 4 = reduced-motion, 5 = screen-sizes
npx playwright test -g "fits at 360px"             # one test
node scripts/lighthouse.mjs http://127.0.0.1:4329/ # check 3, needs a running server
```

Evidence goes to `check-results/` (not in git).

## Rules the code cannot show

- Colours and fonts only from `src/styles/tokens.css`, shaders included (pass token values in as uniforms). After changing a colour token, run `npm run favicon`.
- Never edit `before/` (the byte-exact stage 2 site) or the frozen `design/reference/`.
