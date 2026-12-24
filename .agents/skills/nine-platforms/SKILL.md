---
name: nine-platforms
description: The nine platforms the labs of luisblanco.dev grow into, their order, what each promises a visitor and the one law it runs on. Use when placing a lab, choosing what to build next, or checking that an idea belongs.
---

# The nine platforms

A lab is one experiment. A platform is a place: several labs under one law, where a visitor can go on finding things. The
labs become nine platforms, built in this order.

| | Platform | What it promises a visitor | The one law |
|---|---|---|---|
| 1 | Worlds | Go to any known planet, and go in. | Starlight, air, heat and spin decide what a planet looks like. |
| 2 | Living Things | Grow something that never existed, and it notices you. | A few genes and one rule of growth make the whole body. |
| 3 | Contact | Learn a language nobody taught you, from the one who speaks it. | A sign means what happens when you use it. |
| 4 | The Edge | Go where space and time stop behaving. | The shape of space decides what can move where. |
| 5 | The Company | Run a company of people and agents, and find out what breaks. | Work passes from hand to hand, each with a speed, a cost and a rate of mistakes. |
| 6 | One Mind | Open a machine's mind while it is thinking. | The next word is drawn from odds, and the odds can be seen. |
| 7 | Tomorrow | See a hundred versions of tomorrow, then find out which one came. | A forecast is sealed before the day and scored after it. |
| 8 | What If | Remove one cause from history and bet whether the world heals. | Causes spread through a published model. |
| 9 | The Route | Say where you want to get, and see the honest way there. | Some things come before others, and each takes time. |

Which labs stand under each platform today, and the words a visitor reads, are in `PLATFORMS` in
`labs/assets/js/config/site.config.js`. That file is what is online. This table is where it is going, so never copy a
promise from here onto a page that does not keep it yet.

## The rules of the order

1. One platform at a time. Work goes to the first one in the list that is not finished. That is Worlds.
2. A platform is finished when all twelve lines of `.agents/skills/judge-a-lab/SKILL.md` are fully there and the owner has
   said so.
3. A repair may touch any lab at any time: something broken, unreadable or untrue does not wait its turn.
4. Nothing new goes online until the owner has seen it and said yes to it by name. "New" means a page, a way in, a mode,
   a redesign.
5. An idea for a later platform is one line in the pull request, under "To decide". It is not built.

## Does an idea belong?

Ask these in order, and stop at the first no.

1. Does it keep the platform's promise, in the words of the table?
2. Does it come out of the platform's law, or does it need a rule of its own? A second rule usually means it is decoration
   or belongs to another platform.
3. Does it work the same way for everything in the platform? A planet that is a special case is a sign that the law is
   missing a term. Correct the law, and let that planet and all the others follow from it.
4. Would a visitor miss it if it were taken away tomorrow?

## One law, held in one place

- A rule the page states lives in one function, and every part that shows it calls that function. For Worlds that is
  `labs/assets/js/giant/law.js`.
- A rule is tested against things that were measured: a planet whose temperature is known, a cloud deck a probe fell
  through. The test sits beside the rule and names its source.
- Where the measurements end, the page says so with [ILLUSTRATIVE] and one sentence on what was assumed.
- When a rule fails on a real case, the failure is written down where the next person will read it. It is not hidden by a
  special case.
