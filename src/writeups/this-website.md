---
title: This website
---

## The plan

Before any code, I wrote a spec with Claude: three pages, the tools, the checks the site has to pass, and eight stages. Each stage runs in a fresh Claude Code session that starts by reading the spec and this build log, and each one ends with me looking at the result and signing it off.

The checks were agreed up front, so "done" was never a feeling:

- the site builds, and no page logs an error;
- every colour and font comes from one tokens file;
- Lighthouse on a phone scores at least <span class="fig">80</span> for speed and <span class="fig">90</span> for accessibility;
- with reduced motion turned on, everything is still readable;
- nothing spills off the side at ten screen widths from <span class="fig">360 to 2560</span>.

## Stage 1: Recording setup

The site is also the subject of a video, so the first stage built the recording kit. OBS is set up by a script, so the settings can be re-applied or rolled back.

The scroll-throughs you can see above are made by a capture script. Recording a browser normally gives blurry text and stutter. Instead the script pauses the page's clock, then for every frame scrolls one step, moves the clock on by exactly one frame and takes a screenshot. The animations play at their true speed however slow the computer is.

I also chased a mic problem I was sure was OBS. Claude recorded the same take three ways and proved OBS changed nothing. The fix was moving the mic.

## Stage 2: One prompt

The "before" site on the left of the window above is what Claude Code made from one sentence: `Build a website for Kestrel Labs, a brand about building software with Claude Code`. No follow-ups, an empty folder, nothing from the starting kit installed. Same model as the real build, Opus 5.5.

One thing did help it. The Claude app has its own built-in design guidance, and Claude read it before writing a line. That is part of the app, not something I added, but it shaped the result.

It took <span class="fig">about four minutes</span> and the first attempt passed. Honestly, it is better than I expected from one prompt. It is also clearly the "before": the menu runs off the side on phones, and the contact email is on a domain I do not own. It stays online unchanged so you can compare the two.

## Stage 3a: Three directions

I picked five sites I like: Apple's AirPods Pro page, basement.studio, Lusion, Igloo Inc and part of Raycast. Claude read them in a browser and measured fonts, spacing and how long each scroll scene lasts. The lessons: one typeface does most of the work, scenes last two or three screens of scrolling, and the 3D is the one loud thing on the page.

Then it built three different directions, each a working top of the homepage:

- **A, exploded view.** A solid kestrel in 13 pieces that come apart on scroll, each labelled with a tool.
- **B, hover.** A kestrel made of about 400 glass shards that your pointer blows around like wind.
- **C, field marks.** A printed-looking shader with a flat black kestrel.

I chose B as the base, with A's labelled pieces as the scroll scene. B sells the idea on the first screen; A shows the technical side once you scroll.

## Stage 3b: Prove the risky parts

Before freezing the look, Claude built a rough version of the two riskiest parts. The first is the transformation on Home: the glass kestrel breaks apart, its shards become a panel showing the real one-prompt site, and then it shatters back into the bird. The second is the 3D piece itself.

The first speed score was <span class="fig">77 to 80</span> on a phone. The cause was the browser starting its graphics, which froze the page for a moment. Moving the whole 3D piece into a background worker took it to <span class="fig">100</span>, and it keeps scrolling smooth on slow phones.

One more catch: body text near the bottom of the screen sat on the lightest part of the sky, too low in contrast. Lighthouse scored it <span class="fig">100</span> anyway, because it cannot measure text over a gradient. Claude measured it from screenshots and darkened the horizon.

## Stage 4a: Home

The real build. Astro for the pages, and one command, `npm run check`, that runs all five checks and fails if any of them does. To make sure the checks can actually fail, Claude planted faults on purpose (a hard-coded colour, a hidden heading, a paragraph wider than the screen) and confirmed each one was caught.

Two small effects come from React Bits: the closing heading on Home thickens near your pointer, and its button leans towards it. Final scores on a phone, three cold runs: <span class="fig">100</span> for speed and <span class="fig">100</span> for accessibility.

## Stage 4b: About and this page

This page and About. The window at the top plays the two scroll recordings side by side, made by the same capture script: phone versions on phones, desktop versions everywhere else. The Home recording shows the version I approved at the end of stage 5c.

This write-up was drafted by Claude from the build log.

## What's next

Stage 5 put the site live on Cloudflare at kestrel-labs.co.uk, with the one-prompt site at before.kestrel-labs.co.uk. Stage 6 planned the video, which is on [YouTube](https://www.youtube.com/shorts/CLARNG0XhgQ) and [TikTok](https://www.tiktok.com/@kestrellabsuk/video/7721777879884811559). The spec the site was built from is in the repo.
