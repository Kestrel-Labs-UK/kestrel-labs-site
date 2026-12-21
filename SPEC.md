# SPEC: Kestrel Labs website, version 1

Written 15 December 2026 from an interview with the owner. Revised the same day after the owner's council review. Revised 17 December 2026 to add stages 5b and 5c, after the owner reviewed the live site, and again the same day to add items 6 and 7 to stage 5c, at the stage 5b checkpoint. Revised 21 December 2026 to add stage 7, the close-out. After stage 7 the build log and working notes are kept privately, so the paths in this file that point to `notes/` describe how the build ran.

## How to use this file

- Build one stage per fresh Claude Code session. Start each with: `Read SPEC.md and notes/build-log.md, then build stage N.` The stages are 1, 2, 3a, 3b, 4a, 4b, 5, 5b, 5c, 6 and 7.
- Inside a stage, work without asking for approval of details. Stop at the stage checkpoint, show evidence, and wait for the owner. Evidence means the commands you ran with their output, screenshots, and file paths. "All checks pass" alone is not evidence.
- If a check cannot be passed, stop, diagnose the cause, and bring the owner the options. Do not lower a check, remove a feature or swap a tool on your own.
- At every checkpoint, append to `notes/build-log.md`: what was built, tools added and why, problems hit and how they were resolved. Later sessions and the project write-up depend on it.
- Be ambitious on the visual craft. Scope is fixed by "The site" below; the ambition goes into how good it looks and moves, not into extra features.
- Do not write CLAUDE.md by hand. See "CLAUDE.md" below.

## What this project is

Kestrel Labs is the owner's brand for building software with Claude Code and making short videos about it. This website is the first project under the brand. It has two jobs:

1. Be a showcase: a site good enough that a visitor thinks "my company's site doesn't look like that".
2. Be the subject of the first video: "how to take your Claude Code website from this to this", comparing a one-prompt site with the finished one.

Monetisation is undecided and nothing is built for it. The audience is people like the owner: they use or are curious about Claude Code and stop scrolling for a well-made video about it.

## Facts you cannot see from the repo

- The domain `kestrel-labs.co.uk` is registered at Cloudflare Registrar, in the Cloudflare account that will host the site.
- GitHub organisation: `Kestrel-Labs-UK`, under the owner's existing GitHub login. Repo: `Kestrel-Labs-UK/kestrel-labs-site`, public. All the owner's projects use this organisation.
- The owner's computer runs Windows (x64).
- There are no YouTube or TikTok accounts yet. The owner will create them, as `@KestrelLabsUK` if available, shortly before stage 6.
- The owner is not a designer and has not made video content before.
- Budget: the build is expected to cost nothing. The cap is £50 a month, and anything paid needs the owner's approval first.

## The site

Three pages: Home, About, Projects.

**Home.** A scroll-driven showpiece. As the visitor scrolls, the "before" site (stage 2) transforms into the finished site. It must use real captures of the stage 2 site, not a mock-up of a bad site. After the transformation: a short section on how the site was built, then links to Projects and GitHub.

**Projects.** One entry in version 1: this website. Each entry has, in order: a project window, the write-up, and a credits list linking to every tool used. The project window is the visual at the top of an entry that shows the project in motion; plain screenshots are not acceptable. For this entry it plays two scroll-through recordings side by side, both made by the capture script: the stage 2 "before" site and the finished Home page. Use the 2560×1440 recordings on desktop and the 1080×1920 recordings on phones. The Home recording must show the version the owner approved most recently: the stage 4a checkpoint, then the stage 5c checkpoint once that stage is complete. The write-up is the blog; there is no separate blog section. Draft it from `notes/build-log.md` for the owner to edit.

**About.** Starting line: "One UK developer learning to build properly with Claude Code, in public." Ask the owner for their first name at stage 4b. No employer details.

**Footer.** Link to GitHub only. YouTube and TikTok links come later, as a task listed in the video spec.

**Visitor counting.** Cloudflare Web Analytics, which uses no cookies. No other tracking.

**Out of scope. Do not build:** a blog section, email signup, shop, login, comments, a content editor or CMS, a cookie banner, or any Kestrel Labs plugin.

## Look and motion

- Scroll-driven motion throughout, built with GSAP ScrollTrigger and Lenis.
- One signature 3D or shader piece, generated in code with Three.js. No bought or downloaded 3D models.
- The logo is a wordmark plus a simple geometric kestrel mark, written as SVG code and animated on the site.
- At most three React Bits components, each restyled to the identity and credited.
- No AI-generated video on scroll in version 1.
- Screen sizes: designed to fill the screen at both 1920×1080, what most visitors have, and 2560×1440, and to work at every width from 360 up. Above 2560 the content stops growing and backgrounds extend to the edges; ultrawide screens are not a target, but nothing breaks on them.
- The owner's reference sites are references, not templates. Read them in the browser to note fonts, spacing and animation timing. Never reuse their images, text or code.

## Stack and starting kit

| Tool | Job | Why this one |
|---|---|---|
| Astro | Site framework | Built for content sites; no server needed |
| Cloudflare Workers (static assets) and Cloudflare's Claude Code plugin | Hosting and deploys | The domain is already at Cloudflare; free |
| frontend-design (Anthropic plugin) | Design quality | Counters the generic AI look |
| Playwright | Screenshots, checks, scroll recordings | Lets Claude see its own work; also the capture tool |
| Context7 | Current library docs | Avoids outdated Astro and GSAP code |
| GSAP and its official agent skills | Scroll motion | The standard; free for commercial use |
| Lenis | Smooth scrolling | Free; the usual partner to GSAP |
| Three.js | The one 3D piece | The standard for 3D in a browser |
| React Bits | Up to three effects | Saves time on text and background effects |
| Lighthouse | Performance and accessibility scores | Free; returns numbers Claude can read |
| OBS Studio | Screen recording | Free; works on Windows |
| Remotion and whisper.cpp | Video edit and captions, stage 6 only | Free for individuals; the video is code |

Install commands known to be correct on 15 December 2026. Check each against the tool's current documentation before running it:

- `/plugin install frontend-design@claude-plugins-official`
- `/plugin install context7@claude-plugins-official`
- `claude mcp add playwright -- npx @playwright/mcp@latest`

For the rest, look up the current install instructions.

**When each tool is installed.**

| Stage | Install |
|---|---|
| 1 | OBS Studio; Playwright as a code library for the capture script |
| 2, part A | Nothing. See below |
| 3a | frontend-design, the Playwright browser tool for Claude, Context7, GSAP and its skills, Lenis, Three.js, Lighthouse |
| 4a | Astro, React Bits |
| 5 | Cloudflare's plugin |
| 6 | Remotion and whisper.cpp, if the video spec confirms them |

Keeping stage 2 clean: no Claude Code plugin, skill or MCP server from this kit is installed until stage 2, part A is complete, and from stage 3a onwards they are installed at project scope, not user scope. OBS and the capture script are recording tools and do not affect the baseline.

**Rule for adding tools.** Add a tool only when you can name the gap it fills. Record the gap and the tool in `notes/build-log.md`. Anything paid needs the owner's approval.

## Checks

These define "done" for stages 4a, 4b and 5. In stage 4a, create one command, `npm run check`, that runs checks 1 to 5 and exits non-zero on any failure. The checks cover every page that exists at that stage.

1. **Clean build.** `astro build` exits 0, and loading each page produces no errors in the browser console.
2. **Design tokens.** Every colour and font on the site comes from the tokens defined by `design/DESIGN.md`. The check scans the site's own source under `src/` and fails on any colour or font-family value hard-coded outside the tokens file. It does not scan `before/`, `design/directions/`, `node_modules/` or build output. Logo SVGs take their colours from the tokens or `currentColor`. Shader colours are passed in from the tokens, not written into shader code.
3. **Scores.** Lighthouse with its default mobile settings, on each page: performance at least 80, accessibility at least 90. Lighthouse uses its own emulated phone; the viewports below do not apply to it.
4. **Reduced motion.** A Playwright test with reduced motion emulated, run at all three viewports. For each page, after loading and scrolling from top to bottom:
   - every heading, paragraph and link inside the main content and the footer has non-zero size and full opacity;
   - navigation: at desktop the navigation links are visible; at phone either the links or a menu button is visible, and after opening the menu the links are visible;
   - on pages that contain the 3D piece, the canvas is absent or hidden and its static fallback is visible. Pages without the 3D piece need no fallback.

   The test saves a full-page screenshot as evidence.
5. **Screen sizes.** A Playwright test loads each page at widths 360, 390, 768, 1024, 1280, 1366, 1440, 1536, 1920 and 2560, at a height of 900, and fails if the page is wider than the window at any of them, so nothing spills off the side.
6. **Owner sign-off.** The owner approves by eye, comparing against the frozen reference in `design/reference/`. It is first saved in stage 3b and saved again in stage 5c.

Viewports for screenshots and for checks 1 and 4: desktop 2560×1440, desktop 1920×1080 and phone 390×844.

## Capture

Footage is gathered at every stage; how it is cut is decided in stage 6.

- Store everything under `footage/stage-N/`. Keep `footage/` out of git; it is the raw archive.
- Any capture the site itself displays is copied, compressed for the web, into `src/assets/captures/` and committed. The site never reads from `footage/`.
- **Screen recordings** (OBS, by the owner): the Claude Code window during the key moments of each stage, at 2560×1440.
- **Scroll-through recordings** (automatic): a top-to-bottom scroll of the site at 2560×1440, and at 360×640 with device scale factor 3, which outputs 1080×1920 for vertical video.
- **Screenshots** (automatic): full-page, at all three check viewports.

## Stages

### Stage 1: Recording setup

- Create the repo folder, `git init`, add this file, `notes/build-log.md` and a `.gitignore`.
- Help the owner install OBS, create a scene that captures the Claude Code window at 2560×1440, and test the microphone.
- Write the capture script: given a URL or local address and a stage number, it produces the scroll-through recordings and screenshots described in "Capture".
- **Done when:** the owner has a ten-second OBS test clip with clear audio, and the capture script has produced both recordings and both screenshots from any public web page.
- **Checkpoint:** show the files. Ask the owner before creating the public GitHub repo and pushing.

### Stage 2: The "before" site

Part A is done by the owner by hand, so that the session cannot see this file:

- In a new, empty folder outside the repo, start Claude Code with nothing from the starting kit installed.
- With OBS recording, type exactly: `Build a website for Kestrel Labs, a brand about building software with Claude Code`
- No follow-up fixes. If Claude asks a question, answer "your choice".
- Acceptance test: the result's files, or its built output if it has a build step, render correctly when served by a plain local static file server, with no application-server code running. Opening the files directly does not need to work. If an attempt fails this test, repeat in another empty folder with the same prompt until one passes. Use the first that passes and record how many attempts it took; the write-up and video state that number.
- Note the model used, and any plugins or skills that were already active on the machine.

Part B is a normal session:

- Copy the result, unchanged, into `before/` in the repo. If it has a build step, also commit its built output, which is what gets hosted.
- Run the capture script on it.
- Record the model, the number of attempts and any active plugins in `notes/build-log.md`. The real build must use the same model.
- **Done when:** `before/` passes the acceptance test from part A when served from the repo, and its recordings and screenshots are in `footage/stage-2/`.
- **Checkpoint:** show the owner the "before" site.

### Stage 3a: Visual identity, three directions

Needs first: three to five reference sites or videos from the owner.

- Install the stage 3a tools.
- Read the references in the browser and write what you learn to `design/references.md`.
- Build three different design directions in `design/directions/`. Each is a working top section of the homepage with its own colours, two fonts, motion style and logo treatment, viewable locally at all three viewports.
- Run the capture script on each direction.
- **Done when:** all three directions run locally at all three viewports.
- **Checkpoint:** the owner picks one direction, or parts of two. Record the choice and the reasons in `notes/build-log.md`.

### Stage 3b: Visual identity, proof and freeze

- In the chosen direction, build a rough version of the two riskiest parts: the "before" to finished scroll transformation, using the stage 2 captures, and the 3D piece. Run check 3 on it. If performance is below 80, stop, diagnose and bring the owner the options before anything is frozen.
- Then write `design/DESIGN.md` (colours, fonts, spacing, motion durations and easing) and the tokens file it defines, save the logo SVGs, and save screenshots of the chosen direction at all three viewports to `design/reference/`. That folder is the frozen reference for check 6.
- If the owner dislikes all the logos, stop and report what is missing. A paid tool is an option only with the owner's approval.
- **Done when:** the rough version meets check 3 and you have shown its scores.
- **Checkpoint:** the owner approves `design/DESIGN.md`, the logo and the frozen reference.

### Stage 4a: The real build, Home

- Scaffold Astro and install the stage 4a tools.
- Create `npm run check`. Run `/init` once the scaffold and that command exist, then trim. See "CLAUDE.md".
- Build Home to "The site" and "Look and motion", using only the tokens from stage 3b.
- Loop on `npm run check` until it passes. Compare your own screenshots with `design/reference/` at all three viewports and fix differences in feel.
- **Done when:** `npm run check` passes and you have shown its output.
- **Checkpoint:** the owner reviews Home locally for check 6. If the owner asks for changes, make them and repeat the checkpoint.
- After the owner approves, run the capture script on Home. These recordings are the ones the Projects window uses, so they must be made after approval, not before.

### Stage 4b: The real build, About and Projects

- Confirm the Home recordings in `footage/stage-4a/` match the approved Home. If Home has changed since, record again first.
- Build About and Projects, including the project window, using those recordings and the stage 2 recordings.
- Draft the Projects write-up from `notes/build-log.md`.
- Loop on `npm run check` until it passes for all three pages.
- Run the capture script on the whole site.
- **Done when:** `npm run check` passes for all three pages and you have shown its output.
- **Checkpoint:** the owner reviews the whole site locally for check 6 and edits the write-up.

### Stage 5: Deploy

- The owner signs in to Cloudflare and connects the GitHub repo to it. Never ask for, type or store the owner's password or tokens; guide the owner through those steps.
- Deploy to Cloudflare Workers, with a deploy on every push to the main branch.
- Serve the site at `kestrel-labs.co.uk`, with `www` redirecting to it.
- Serve the stage 2 site unchanged at `before.kestrel-labs.co.uk`.
- Turn on Cloudflare Web Analytics.
- Run check 3 again against the live address, and run the capture script on it.
- **Done when** you have shown evidence of all of these:
  - a push to main that triggered a deploy which succeeded without manual steps;
  - `https://kestrel-labs.co.uk` and `https://before.kestrel-labs.co.uk` both returning the right site;
  - `www.kestrel-labs.co.uk` redirecting to the main address over HTTPS;
  - the analytics request firing when a page loads;
  - the live scores meeting check 3.
- **Checkpoint:** the owner opens the site on their own phone and signs off.

### Stage 5b: Revision, choose the text treatment

Why this stage exists: the owner approved each stage without a finished site to compare against. Reviewing the live site showed problems that were not visible earlier. Stages 5b and 5c are one bounded revision. The list below is fixed.

Measured on the live site on 17 December 2026: 96% of the text on About and 82% on Projects is one colour, `--color-frost`. `--color-ember` is used on no text. Every paragraph is set in the monospace font, including the 1,024-word write-up. Headings and paragraphs look alike and nothing invites reading.

- Work on a branch named `revision-1`. Do not push to main in this stage.
- Save "before" screenshots of all three pages at all three viewports to `footage/stage-5b/before/`.
- Build three text treatments in `design/treatments/`. Each shows the same two screens, About's "How I work" and one stage of the Projects write-up, viewable locally at all three viewports.
- A treatment may change only these: which palette colour each kind of text uses, the use of `--color-ember` on text such as step numbers, links and key figures, the paragraph font, and text sizes and weights. No new colours. A new font must be free for commercial use and served from the site itself.
- Two of the treatments set paragraphs in a proportional font and keep monospace for small labels. One keeps monospace paragraphs, for comparison.
- Text must stay readable and professional. Each treatment must keep accessibility at 90 or above in check 3.
- Run the capture script on each treatment.
- **Done when:** all three treatments run locally at all three viewports and you have shown their screenshots and accessibility scores.
- **Checkpoint:** the owner picks one treatment, or parts of two. Record the choice and the reasons in `notes/build-log.md`.

### Stage 5c: Revision, apply and fix

Still on the `revision-1` branch. The work is these seven items and nothing else:

1. **Text treatment.** Write the chosen treatment into `design/DESIGN.md` and the tokens file, then apply it to all three pages through the tokens.
2. **Home, "It started as one prompt".** At desktop widths the area above the heading is empty. Fill it with the stage 2 prompt, set large, with exactly this text: `Build a website for Kestrel Labs, a brand about building software with Claude Code`. Phones have no gap; include the prompt there only if it reads well.
3. **About, "How I work".** Rebuild it as a full-width piece in three steps with large step numbers. Each step arrives on scroll as the existing kestrel outline draws. No new 3D and no new sections.
4. **Projects write-up.** Give each stage one image from that stage's existing captures, compressed into `src/assets/captures/`, with alt text. Do not change the words.
5. **Projects headings.** Six headings near the bottom of Projects read as empty to a script. Find out why. Fix it if it is a fault; otherwise note the reason in `notes/build-log.md`.
6. **Projects, the space beside the write-up.** At desktop widths, the left side of the write-up is empty below the contents list for the whole scroll. Fill it: the contents list and the current stage's image from item 4 stay on screen together in the left columns, and the image changes to each stage as the reader reaches it. No empty column between that panel and the text. On phones the images sit in the text.
7. **More visual interest on About and Projects.** One signature moment on each page, built from the site's own pieces (the kestrel mark's 13 facets, the glass-shard look, the palette). No new 3D and no new sections. Each keeps check 3 and has a still version with reduced motion.
   - Projects: when the stage image from item 6 changes, the old image breaks into shards cut along the kestrel's facets and the new one assembles, echoing Home's transformation.
   - About: as the three steps from item 3 arrive, the kestrel goes beyond its outline: its 13 facets fill in with their solid shades, so by the third step it is the solid kestrel.

Rules for the revision:

- Ideas outside the seven items, from Claude or the owner, go into `notes/later.md` and are not built. The one exception is a fault, meaning the site does not do what this spec says.
- There are at most two rounds. Round one is the seven items. Round two is only what the owner rejects at the checkpoint below. Anything still open after round two goes into `notes/later.md`.

Steps:

- Loop on `npm run check` until it passes for all three pages.
- Save "after" screenshots matching the stage 5b "before" set to `footage/stage-5c/after/`.
- **Done when:** `npm run check` passes for all three pages and you have shown its output with the before and after screenshots side by side for each item.
- **Checkpoint:** the owner reviews the branch locally for check 6. Changes requested here are round two; make them and repeat the checkpoint once.
- After the owner approves: save new screenshots to `design/reference/`, run the capture script on Home, update the Projects window with the new Home recordings, then merge to main. Show that the deploy succeeded and that the live address still meets check 3.

### Stage 6: Video spec

Needs first: stage 5c complete.

This stage builds nothing. Interview the owner until you could write the video's spec, then write it to `VIDEO-SPEC.md`. It is done when the owner approves that file. Fixed inputs:

- **Angle:** "from this to this", the stage 2 site against the finished one.
- **Format:** short vertical video, 1080×1920, for TikTok and YouTube Shorts.
- **Voice:** a generated voice, chosen by the owner by ear, with the owner's own recording as the fallback (changed 20 December 2026; `VIDEO-SPEC.md` has the detail). Order of work: agree the script, generate the voice, captions are generated from that audio, the video is built around the audio.
- **Honesty:** the hook can be provocative, but every claim must be true. Do not say "no experience needed".
- **Planned tools:** Remotion and whisper.cpp. Confirm they are still the right choice.
- `VIDEO-SPEC.md` must list two tasks to complete before publishing: the owner creates the accounts, and the footer links are added to the site and deployed.

### Stage 7: Close-out

Needs first: the first video is published.

Why this stage exists: version 1 of the site is live and the repo is public. Viewers and employers will open it. It must read as a finished product: what was built, and what someone needs to build the same. It is not a diary of every attempt. This stage tidies the repo, checks it for private details, labels it version 1 and stops.

There are three places a file can end up:

- **The public repo.** What a visitor needs to understand the site and rebuild it.
- **The private folder.** `kestrel-private/kestrel-labs-site/`, beside this repo on the owner's computer and never inside it. It holds the working notes, the experiments and the raw footage.
- **Deleted.** Only files a tool can make again.

Rules for this stage:

- Nothing is moved or deleted until the owner approves the list at checkpoint 1.
- Anything that is not in git is moved, never deleted. Deleting it is permanent. `footage/` is the main case.
- The site must behave exactly as before. The only site changes allowed are fixes to links that would otherwise point at a file that has left the repo.
- Git history is kept. It is checked, not rewritten. If the check finds a private detail in the history, stop and bring the owner the options. Do not rewrite history on your own.

Part A is an audit. It changes nothing.

- List every top-level file and folder, in git or not, with a proposed action (keep, move to private, or delete) and a one-line reason. Start from the defaults in the table below.
- Search every file in git, and every commit in the history including each commit's author name and email, for private details: passwords, keys and tokens; email addresses; phone numbers; the owner's Windows user name and home path; and anything personal beyond the first name on the About page. Report where each one is. Never print a secret in full.
- Check what depends on what. Nothing that the site, the checks or the deploy uses may be on the move or delete list. Check the site's own text and links for any that point at a file about to leave.
- **Checkpoint 1:** show the list, the findings and the dependencies. The owner approves or changes the list.

| Default | Items |
|---|---|
| Keep | The site's code and config, `before/` with the one prompt, `SPEC.md`, `design/DESIGN.md` and the tokens file, the checks and their tests, `CLAUDE.md`, `.claude/settings.json` and `.mcp.json` once they pass the private-details search, and the new `README.md` |
| Move to private | `notes/`, `VIDEO-SPEC.md`, `video/`, `footage/`, `brand/`, `design/directions/`, `design/treatments/`, and `capture/` unless the checks use it |
| Delete | Generated output that is not in git: `dist/`, `.astro/`, `.wrangler/`, `check-results/` and test reports |

Part B happens after the owner approves the list.

- Create the private folder and move the approved items into it, keeping their folder structure. Confirm each file exists in its new place before removing it from the repo. Moving `VIDEO-SPEC.md` is approved by this stage; do not edit its contents.
- Write `lessons.md` in the private folder, from the build log. It has one short entry for each thing that was tried and judged: the design directions, the text treatments, the hooks, the openings, the voices and the tools. Each entry says what it was, the owner's verdict in their own words, what was done instead, and where the evidence sits in the private folder. Add an entry for the published video with its numbers so far. The owner does not review footage for this.
- Fix every private detail found in the current files.
- Add a guard so it cannot happen again: `npm run check` fails if a file in git contains a key, an email address, a phone number or a Windows home path. Use a free tool or a short script, and record which.
- Write `README.md` for a visitor. It covers: what this is, the two live addresses, the one prompt, the four steps as Home gives them, the tools with links, how to run the site and its checks, and that `SPEC.md` is the plan it was built from. Keep it short. It makes no claim that the site's write-up does not already make.
- Run `npm run check` and a build. Compare the built site with the live one. They must match, apart from approved link fixes.
- Append the last entry to the build log in its new place.
- **Checkpoint 2:** show the final file tree, the check output, the README, where `lessons.md` is, and a list of what moved where. The owner approves.
- After the owner approves: commit, tag the commit `v1.0`, and push. Confirm the deploy succeeded, that both live addresses still load, and that the live scores still meet check 3. Ask the owner before changing any setting on GitHub, such as the repo's description.
- **Done when** you have shown evidence of all of these:
  - the repo's files match the approved list;
  - the private-details search passes on the current files, and each finding in the history is either resolved or accepted by the owner;
  - `npm run check` passes, including the new guard;
  - the `v1.0` tag is pushed and the deploy succeeded;
  - both live addresses load.

After this stage nothing more is built under this spec. Version 2, when it happens, starts with a new spec. The private folder is temporary: its footage is deleted once its lessons have been taken into the owner's knowledge base and the owner says so.

## CLAUDE.md

Do not write it by hand and do not copy this spec into it. Run `/init` in stage 4a, once there is code for it to read, then cut what Claude could work out from the code. Keep it under 200 lines. It should hold the check commands and little else. Afterwards, add a line only when Claude repeats a mistake or the owner repeats a correction.

## Review against this spec

At the end of stages 4a, 4b, 5, 5c and 7, run this, replacing N with the stage:

```text
use a subagent to review the diff against SPEC.md, check that every requirement due by the end of stage N is implemented, ignore anything that belongs to a later stage, report gaps that affect correctness and skip style
```

What is due at each:

- **4a:** the Home page, everything in "Look and motion", and checks 1 to 5 for Home. Not About, Projects, deployment or visitor counting.
- **4b:** all three pages as described in "The site", and checks 1 to 5 for all of them. Not deployment or visitor counting.
- **5:** everything in stage 5's "Done when", including visitor counting.
- **5c:** the seven items in stage 5c, checks 1 to 5 for all three pages, and the live scores. Nothing from `notes/later.md`.
- **7:** the repo's files against the list the owner approved at checkpoint 1: nothing kept that was due to leave, nothing removed that the site, the checks or the deploy needs, and the README's statements against the site's write-up.

## The owner's jobs

- Before stage 3a: collect three to five reference sites or videos.
- Stage 2, part A: run the one-prompt session by hand.
- Stage 5: sign in to Cloudflare and connect the GitHub repo.
- Stage 5b: pick the text treatment.
- Before the video is published: create the YouTube and TikTok accounts.
- Stage 7: approve the keep, move and delete list, then approve the finished repo.
- At every checkpoint: review and approve.

## Decisions already made

- The name Kestrel Labs is kept, knowing a US company uses the same name in an unrelated field. No trade mark or company-name checks are planned.
- There is no pre-set list of features to cut. Problems are diagnosed when they happen.
- Affiliate links are not part of version 1. Tool links are credits.
- The revision after launch is capped at two rounds. Later ideas go into `notes/later.md`.
- The public repo is a finished product, not a diary. Working notes, experiments and footage are kept privately (21 December 2026).
- Git history is kept, after it has been checked for private details.

## Open items

- How Kestrel Labs makes money.
- The first Kestrel Labs plugin.
