---
name: look-at-a-page
description: How a page of luisblanco.dev should look and why, how to take its pictures at the right sizes, and what to look for in them. Use before changing anything a visitor sees, and before opening the pull request.
---

# How a page is looked at

A page is judged from its picture, at full size, by somebody who did not make it. Code that reads well and a check that
passes say nothing about whether the page is good.

## The look, with its reasons

These rules are the ones in force since 24 December 2026.

| Rule | Why |
|---|---|
| One element leads every screen, and it is the subject: a planet, a creature, an animal. | A visitor decides in a second. Two things of equal weight mean nothing was chosen. |
| The ground is near black (`--void`), the ink blue-white (`--text`, `--text-bright`). | The subjects make their own light, and it shows only against the dark. |
| Gold (`--accretion`) marks only what is chosen now or has happened. | A visitor learns the signal in seconds. One decorative use breaks it. |
| IBM Plex Mono for what is read or operated, Fraunces for names. Nothing else. | Two voices: the instrument and the thing it shows. |
| Labels in sentence case, with normal letter spacing. | Capitals and wide spacing are slower to read, and they are the mark of a generated page. |
| No small label above a heading, no counters, no arrows after links. | They say nothing the heading does not. |
| No cards, rounded panels, glass, gradient text or icon sets. | They are the default look of generated pages, and they frame the subject instead of showing it. |
| Words stand on the dark side of the picture, over a gradient from black to clear when needed. | The picture stays whole and the words stay readable. |
| Every mark comes from a number. If it encodes nothing, take it out. | Then the picture cannot flatter. |
| Movement shows a change of state or the subject living. Nothing slides in for effect. | Movement is where the eye goes, so it has to mean something. |

The values are in `labs/assets/css/tokens.css`. Use the names, never new numbers.

`.claude/skills/labs-design/SKILL.md` is older. Its parts on gold, ink, type, motion and honest marks still hold. Its
uppercase spaced labels, corner brackets, title blocks, lettered sections and table of seven worlds do not: the table above
replaces them. Many older pages still carry that look. Do not restyle one unless the job says so.

## The floor under every page

- Text is at least 14 px, 15 px on a wide window. Its contrast is at least 4.5 to 1 over whatever lies behind it, the
  brightest part of the picture included.
- Anything a finger presses is at least 44 px high on a phone.
- The keyboard reaches everything, and the focus can be seen.
- With `prefers-reduced-motion` the page is still and complete.
- Nothing scrolls sideways from 320 px up. No text touches other text or a control.
- Loading, empty, failed and full all have a designed state, and nothing jumps when data lands.
- When the drawing cannot run, the page says so in one sentence and offers another way in.

## Taking the pictures

Always 1280 x 800 and 390 x 844. For a change of layout add 1440 x 900, 1920 x 1080 and 375 x 667. Take each one before
your change and after it, with the same planet, seed or question, so that the two can be laid side by side.

A small scenario for `tools/drive.mjs`:

```js
export default async function look(page, { base, width, height }) {
  await page.go(`${base}/labs/exomania-worlds.html`);
  page.check('the world is drawn', await page.until('window.lab && window.lab.ready', 60000));
  await page.shot('first');
  await page.drag(width * 0.4, height * 0.4, width * 0.7, height * 0.4, { steps: 12 });
  await page.sleep(1500);
  await page.shot('after-a-drag');
  page.check('no errors', (await page.errors()).length === 0);
}
```

- Wait for the thing you want to see, as the example does, and not for a guessed number of seconds.
- Keep a scenario you only need once outside the repository. One that proves a rule of the page is a new file in
  `tools/drives/`; the scenarios already there stay as they are.
- A browser without a graphics card draws the same picture slowly, or refuses. If the canvas stays empty, the browser is the
  first suspect. Chromium may need the option `--enable-unsafe-swiftshader`, and the driver has no way to pass it. Write a
  two-line shell script outside the repository, `#!/bin/sh` and then `exec <path to chromium> --enable-unsafe-swiftshader "$@"`,
  and put its path in `LABS_CHROME`. Say in the pull request that the picture was drawn without a graphics card.
- Such a picture shows form, colour and layout. It does not show speed or smoothness, and small seams in it may belong to
  the software. Those stay NOT CHECKED.
- A still cannot judge movement or sound. Say so when they are the point of the job.

## Looking

Open each picture at full size and go through this in order. Write down what you see before you decide what to change.

1. Look for one second, then look away. What was it? If the answer is a layout, the subject does not lead.
2. What did your eye reach second? It should be the name or the one thing to do.
3. Cover the picture with your hand. Do the words still make sense? Cover the words. Is the picture still worth seeing?
4. At 390 px, is it a composition of its own, or the wide one squeezed?
5. Is anything cut, touching, overlapping, too faint or too small?
6. Is any label there only to fill a space?
7. Would somebody who has seen a hundred generated pages think this is one? Name the thing that makes you say so.
8. Lay the picture beside the best page on the site, `labs/exomania-worlds.html`. What does that one have that this one
   lacks?

When something feels wrong, look for the cause in the form and the composition: size, position, light, what leads. Adding
an effect to a weak composition makes it a busier weak composition.

Then run `node tools/anti_tells.mjs scan <the files you changed>` and read what it lists. It finds the marks a program can
find. The questions above are for the rest.
