# Kestrel Labs website

The website for Kestrel Labs, one UK developer learning to build properly with Claude Code, in public. It is project one: a site built with Claude Code from a written plan, set beside what one prompt made.

- **The site:** https://kestrel-labs.co.uk
- **The one-prompt site, unchanged:** https://before.kestrel-labs.co.uk

## The one prompt

The "before" site is what Claude Code made from this sentence, in an empty folder, with no follow-ups. It used the same model as the real build, Opus 5.5:

> Build a website for Kestrel Labs, a brand about building software with Claude Code

It is kept byte for byte in [`before/index.html`](before/index.html).

## How it was built

These are the four steps Home gives:

1. **A written spec.** Pages, checks and stages agreed in writing before any code.
2. **A baseline.** One prompt, no follow-ups. That site is kept unchanged to compare against.
3. **Design by proof.** Three directions, then the riskiest parts built rough and measured before the look was frozen.
4. **Checks, then a person.** One command tests the build, the design tokens, speed, reduced motion and screen sizes. Each stage ends with a sign-off.

The plan it was built from is [`SPEC.md`](SPEC.md). [Its page](https://kestrel-labs.co.uk/projects/this-website/) has the write-up, stage by stage. [`SPEC-2.md`](SPEC-2.md) is the plan for the update that added the other finished projects.

## Tools

- **Building:** [Claude Code](https://claude.com/claude-code), [Astro](https://astro.build), [Vite](https://vite.dev), the [frontend-design plugin](https://github.com/anthropics/claude-plugins-official), [Context7](https://context7.com)
- **Look and motion:** [Three.js](https://threejs.org), [GSAP and ScrollTrigger](https://gsap.com), [GSAP skills](https://github.com/greensock/gsap-skills), [Lenis](https://github.com/darkroomengineering/lenis), React Bits ([Variable Proximity](https://reactbits.dev/text-animations/variable-proximity), [Magnet](https://reactbits.dev/animations/magnet)), [React](https://react.dev), [@astrojs/react](https://docs.astro.build/en/guides/integrations-guide/react/), [Unbounded](https://fonts.google.com/specimen/Unbounded), [Geist Mono](https://vercel.com/font), [Fontsource](https://fontsource.org)
- **Checks:** [Playwright](https://playwright.dev), [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview), [chrome-launcher](https://github.com/GoogleChrome/chrome-launcher), [Google Chrome](https://www.google.com/chrome/), [Python and Pillow](https://python-pillow.github.io)
- **Recording:** [OBS Studio](https://obsproject.com), [FFmpeg](https://ffmpeg.org)
- **Hosting:** [Cloudflare](https://www.cloudflare.com)

The credits on that page say what each one did.

## Run it

You need Node 24 (see `.node-version`) and Google Chrome, which Lighthouse runs in.

```
npm ci
npx playwright install chromium
npm run dev          # the site at http://localhost:4321
npm run build        # the built site in dist/
npm run check        # every check below; exits non-zero on any failure
```

`npm run check` runs:

- a guard that fails if any file in git holds a key, an email address, a phone number or a Windows home path (`scripts/check-private.mjs`);
- the clean build, with no console errors on any page;
- the design tokens check: every colour and font comes from `src/styles/tokens.css`;
- Lighthouse on a phone: at least 80 for speed and 90 for accessibility;
- reduced motion: everything is still readable;
- screen sizes: nothing spills off the side at ten widths from 360 to 2560.

Evidence goes to `check-results/`. `npm run check -- --runs 1` is a quicker loop with one Lighthouse run per page.

## Deploy

Cloudflare Workers Builds deploys every push to `main` with `npm run build:deploy` (see `wrangler.jsonc`). The Worker in `worker/` serves the main site, redirects `www`, and serves `before/` at `before.kestrel-labs.co.uk`.

The design rules are in [`design/DESIGN.md`](design/DESIGN.md), and the frozen look the site was signed off against is in `design/reference/`.
