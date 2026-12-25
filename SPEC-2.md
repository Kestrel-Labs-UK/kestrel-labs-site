# SPEC: Kestrel Labs website, the projects update

Written 25 December 2026. `SPEC.md` is version 1, which is finished, and stays as it was. Its rules, look and checks all still apply here.

## What this is

Two more projects are finished: the brain (22 December 2026) and the video creator (24 December 2026). The site shows finished projects, how they were made and the tools they used, so it needs both. Nothing else is added.

The owner asked for all of it to be built and then shown as a preview, 25 December 2026. **Nothing goes live until the owner says yes to the preview.** The preview runs on the owner's own computer. Until that yes, nothing is pushed: this repo is public, so a pushed branch or a hosted preview is already public.

**Finish line:** the brain and the video creator are live on the site, and no line on it is out of date. Then this stops.

## What gets built

1. **A list at `/projects/`.** One large entry for each finished project, newest first, each with a moving picture, one sentence and a link to its page.
2. **A page for each project,** in version 1's order: the project window, the write-up, the credits.
   - `/projects/this-website/`: the page that was at `/projects/`, with its words unchanged except the ones that are out of date.
   - `/projects/brain/`: its window is a film of the brain's own screen.
   - `/projects/video-creator/`: its window is the two videos it has made, playing side by side, next to the first draft that was turned down. That draft was made for the owner's eyes only, and they said yes to showing it after seeing the preview, on 25 December 2026.
3. **Lines that are out of date.**
   - Projects: the website's status said "Going live next". It is live.
   - Projects: "What's next" described the video as planned. It is posted.
   - About: videos "are planned". Three are posted.
   - About: "The code is on GitHub" is true of this website only. The other two repos are private.
   - Home: "This site is project one" stays true. Its link now goes to that project's page, and a second link goes to the list.
4. **Old links keep working.** `/projects/#stage-2-one-prompt` and the other section links go on to the same section of `/projects/this-website/`. The part after `#` never reaches the server, so a short script on the list does it. Without scripts, the visitor sees the list, and the website's entry on it.

**Not in this update:** a blog, sign-ups, a shop, unfinished projects, and the videos' numbers.

## Private things stay private

The brain and the video creator are private repos, and this one is public.

- No link to a private repo. Each page says its code is private.
- The film of the brain shows dots only: no note names, no words. The names come from every kind of note, so none may be read in it, or in any still of it.
- No costs, accounts, view counts, search figures, file paths or names of people.
- The third video asks viewers for a comment near its end. Its film here stops before that.
- The videos play with no sound, and the files hold no sound track. To hear one, the page links to where it is posted.
- `scripts/check-private.mjs` runs on every file, and now looks for Mac home paths too. It also checks the name and address on every commit that is not yet on GitHub, because git can make them up from the computer's own name.

## Words

- Every claim comes from the two projects' own build logs or pages. A quote is the owner's own words.
- What went wrong is in each write-up, as in version 1.
- Drafted by Claude, and the page says so, as version 1's does.

## From the brain

Read 25 December 2026. The brain is private, so its notes are described here and not named.

| What it says | How far to trust it | What it changes here |
|---|---|---|
| The reading font was a good choice, and a person spotted what the scores missed | The owner's own lesson, tried once | Version 1's text styles are used unchanged, and no page has a large empty side |
| The website's tools did their jobs | The owner's own lesson, tried once | Same tools, nothing added. A person looks at every page, because the scores miss faint text |
| The glowing screen was fun to look at | The owner's own lesson, tried once | The brain's page opens on the real screen, moving, with real dots |
| A video of only the glowing brain was boring | The owner's own lesson, tried once | The film is a 16-second loop that changes shape, not a long shot |
| Load a large video lightly | Said | A still shows first, and small silent films load only when they are in view |
| Respect people who ask for less movement | Confirmed | Nothing moves by itself for them. A Play button is there instead |
| Old and new files can mix after an update | Confirmed | After it goes live, the live pages are checked again a few minutes later |

**Similar project:** version 1 of this website: the order of a project page, and the public repo as a finished product.

**The brain has nothing on:** how to lay out a list of projects. This spec settles it, and the owner judges the preview.

**Giving back:** once it is live, the owner's verdict on the list and the pages goes in the brain as a lesson, and the website's project page there is brought up to date.

## Checks

Version 1's checks 1 to 5 on every page, with no limit changed, and the private-details guard. Then:

- **A.** Every old section link lands on its section, tried in a real browser.
- **B.** No page links to a private repo, and no video file has a sound track. Stills from the whole of every film are looked at: the brain's shows no words, and the videos' stop before the comment is asked for.
- **C.** Every link on the site answers.
- **D.** The owner says yes to the preview. Only then is it merged and live.
