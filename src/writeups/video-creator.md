---
title: The video creator
---

## The recipe

Every finished project should become a short video, and I didn't want to start from nothing each time. So project three is a recipe that Claude Code follows, in the same six steps:

1. Look everything up: the project, and what has worked before.
2. Write the plan, second by second.
3. Pick the tools. If nothing has worked before, run a small test and show me.
4. Wait for my yes.
5. Make the video, then check it.
6. Write down what was learned, for next time.

A small script guards the steps. It refuses to move on until the step before has left something behind. Twelve checks look at the video itself: the sound, the words, the facts, whether the opening fills the screen, whether the end joins the start.

## The first draft was boring

The first video was about [the brain](/projects/brain/). The draft was 24.7 seconds of the real glowing brain, with three steps read over the top. It is the one marked "First draft" above.

It passed the checks that a draft can pass. I watched it and said it was very boring.

That was the most useful thing that happened. Checks can tell you a video is loud enough and that its words fit on the screen. They can't tell you that nobody will care.

## A cartoon instead

I asked for a story, like something on TV. Claude made ten seconds of one: a robot forgets its friend every morning, until the friend builds it a brain.

Nothing was drawn by hand. The characters, the rooms, the camera, the music and the sound effects are all code. Three.js makes the 3D, Remotion turns it into a video, and ElevenLabs reads the story. Every pose is worked out from the time, so the same second always looks the same.

Ten seconds was enough for a yes. The whole cartoon is <span class="fig">38.75 seconds</span> and <span class="fig">27</span> shots, and takes under two minutes to turn into a file.

## The real one, inside the story

I asked for one more thing: a moment where the character sits at a computer and you see the actual brain. So the screen in the cartoon plays film of the real thing, and when it fills the picture the words say "The real one".

That film is taken one picture at a time. The script holds the brain's clock still, moves it on by a sixtieth of a second, takes a picture, and does it again. It comes out smooth however slow the computer is.

## One thing to look at

The next video started worse. I nearly scrolled past the first test, because with the sound off you couldn't tell what it was about.

The rule since then: each scene has one thing to look at, and it acts out the words. The first ten seconds went from nine scenes to five. Then the pictures were shown, with no sound, to fresh AI helpers playing strangers, who had to tell the story back.

A few tests later it had become "I told AI to delete your floor". The lines typed on screen really do what they say: change the words and the cartoon changes. Claude Opus 5.6 wrote every scene.

## What went wrong

- **The robot had a square head.** One check looks for flat cards in the opening, because one big picture works better. It took the head for a card. The head was made round. The check was not changed.
- **Lightning failed the same check.** One bolt fell almost straight, so lightning zigzags more now.
- **The loop jumped.** The storm in the last shot ran on its own clock, so the end didn't meet the beginning.
- **A caption landed on Claude's eyes.** Words in capitals are wider than the code expected.
- **I posted early.** Both videos went out as the draft, before the last few checks had been done. That was my call, not the recipe's.

This write-up was drafted by Claude from the build log.

## What's next

More projects, more videos. The code is private for now, so the videos are the thing to look at.

The brain cartoon is on [YouTube](https://www.youtube.com/shorts/SvuI-unsGck) and [TikTok](https://www.tiktok.com/@kestrellabsuk/video/7722899297322290465). The floor one is on [YouTube](https://www.youtube.com/shorts/uTf7WUjQIuw) and [TikTok](https://www.tiktok.com/@kestrellabsuk/video/7723285087470538023).
