# Worlds: the next jobs, ready to build

First, small: put the timing repair of tools/drives/exomania-worlds-links.mjs, two lines, into a pull request of its own. Name the drive
that failed before and passes after.

## Job 2. At once, and smooth on a phone

Read AGENTS.md first, and the files it names for labs/.

WHAT A VISITOR CAN DO WHEN YOU ARE DONE
Somebody with a three-year-old phone on a slow connection opens labs/exomania-worlds.html, sees a planet within a second,
and turns it with a finger without waiting for the picture to catch up.

HOW IT IS NOW
- A saved picture of the first planet (labs/assets/img/exomania/first.webp, 1400 px square, 108 kB) shows while the live
  one is made. One size serves every screen.
- The live picture is always drawn at one size. main.js passes scales: [1] to stage() in labs/assets/js/kit/stage.js.
  stage() can already step the size down when frames are slow, and up again when they are fast; other labs use it.
- Nobody has measured the page on a phone.

WHAT TO BUILD
1. Measure first. With the browser held to 1.6 Mbit/s and 150 ms, and the processor slowed four times, record the time to
   the first picture of the planet at 390 x 844 and at 1280 x 800, five times each. Report the middle value and the worst.
   tools/drive.mjs cannot slow the line or the processor. Use a small script of your own outside the repository, over
   Chrome's debugging port, and put its text in the pull request.
2. If it is over a second, find the largest cause and remove it. A smaller saved picture for narrow screens is the likely
   one. The picture must keep its place exactly under the live one: door.test.mjs in labs/assets/js/giant/ checks this.
3. Let the live picture change its size when the device is slow. It may not flicker between two sizes, and it may not
   change while a finger is moving the planet. The cloud and the ground must not start again when the size changes:
   sizes() rebuilds the drawing targets, and the weather lives in other textures. Check that it does.
4. On a device that holds 60 frames a second, the picture stays exactly as sharp as it is today.

DO NOT TOUCH
What a planet looks like. No colour, law, cloud or exposure changes in this job.

DONE WHEN
- The numbers from step 1 are in the pull request, before and after.
- The decision to change size is one function with a test that feeds it made-up frame times: steady fast, steady slow,
  one long pause, and a device that sits right at the limit.
- Pictures at both widths, at the full size and at the smallest size, of a rocky world, a hot giant and Jupiter.
- "A real phone" stands under NOT CHECKED, with two lines that tell the owner what to try and what to look for.

STOP AND SAY SO IF
The smallest size that runs smoothly looks poor. Show it, and leave the choice to the owner.

## Job 3. The cool giants

Read AGENTS.md first, and the files it names for labs/.

WHAT A VISITOR CAN DO WHEN YOU ARE DONE
A visitor goes from one cool giant to the next and sees different skies, each for a reason the page can say: how cold it
is, how strongly it pulls, how fast it turns, how much heavy material its air holds. Any of them could be a photograph.

HOW IT IS NOW
- On 24 December 2026 the snapshot of the catalogue held 4,508 giants. 1,477 of them are cool giants by the page's own
  rule: under 900 K, without the haze of the smaller ones, and not still hot from birth.
- Their clouds come from one law, coolClouds() in labs/assets/js/giant/law.js: how much of the globe is covered by
  ammonia, ammonium sulphide and water. By that law 612 of the 1,477 are fully covered, 93 have broken cloud, and 772
  have none of the three, so more than half show clear air. The middle one is at 335 K.
- coolLook() in labs/assets/js/giant/giant.js turns that cover into two colours. The hot giants got more: bright silicate
  cloud, a dark night side, a glow.
- So most cool giants differ from each other by a tint.

WHAT TO BUILD
1. First show the problem. Draw twelve cool giants chosen by a rule, four fully covered, four with broken cloud and four
   with clear air, spread over pull and size. Put them in one sheet. This is the "before" of the pull request.
2. Find in published work what changes in such a sky, and take only what the numbers of the catalogue can decide. Likely
   candidates: height differences between the three cloud decks that show as shadow and depth, how the number and width of
   the bands follow spin and size, where storms stand in relation to the bands, and how far one sees into clear air, and so
   how blue it is. Name each source. Say where it stops being valid.
3. Put each effect into the law that is already there, as a term that holds for every giant. No planet gets a special case.
4. Jupiter must still come out as Jupiter. Its tests stay as they are and pass.
5. Every new rule gets a test against something measured. Jupiter, Saturn, and the giants whose air has been observed are
   the candidates.

DO NOT TOUCH
Rocky worlds, hot giants, the camera and the words on the first screen.

DONE WHEN
- The same twelve planets in one sheet, after. Somebody who sees the sheet without names can sort it from cold to warm,
  and the four with clear air differ from each other too.
- law.test.mjs, giant.test.mjs and the new tests pass, over all giants of the snapshot.
- Each new claim on the page is in its list of sources, tagged [REAL] or [ILLUSTRATIVE].
- The cost of a frame before and after is in the pull request, with the machine it was measured on.

STOP AND SAY SO IF
The published work does not decide a look. Then propose one, tag it as invented, and show it beside today's.

## Job 4. Step back until the star comes into view

Read AGENTS.md first, and the files it names for labs/.

WHAT A VISITOR CAN DO WHEN YOU ARE DONE
In front of a planet, a visitor moves away. The planet grows small, its star comes into view, and its sister planets stand
where they stand today. They press a sister and fall towards it, without a page loading in between.

HOW IT IS NOW
- The camera in labs/assets/js/giant/main.js stops at 2.6 times the first distance. Behind the planet is an invented sky.
- The snapshot has 6,464 planets around 4,857 stars. 1,072 stars have two or more known planets, and 2,679 planets have a
  known sister. TOI-700, the star of the first planet a visitor sees, has four.
- The survey already draws a system flat (labs/assets/js/exoplanet/views/system.js), and the clocks know when many planets
  cross their star (labs/assets/js/exoplanet/overdue/). Read both before you write your own.

WHAT TO BUILD
1. One movement from the planet out to its system, with the same gesture that moves nearer and farther today: the wheel,
   two fingers, plus and minus. It is continuous, and it can be turned round at any point.
2. The star has its real colour and its real size against the orbits. Planets at true size could not be seen, so draw them
   larger, by one factor for all of them, and say so on the screen with the factor.
3. The place of each planet on its orbit is computed for this moment when the catalogue has a clock for it. Without a clock
   the place is invented, and its mark says so.
4. A press on a sister planet takes the visitor there.
5. A star with one known planet shows one planet. Say "one known planet", and do not add others.

DO NOT TOUCH
How a planet looks up close. The two other pages of Exomania.

DONE WHEN
- A test compares the distances, the sizes and the places on the orbits with the catalogue, for TOI-700, TRAPPIST-1 and a
  star with one planet.
- A drive goes out from TOI-700 d, chooses TOI-700 b, and comes back, with the mouse and with the keyboard.
- Six stills along the way out at 1280 x 800 and at 390 x 844. Each has one thing that leads.
- With reduced motion, the change between near and far is one step.

STOP AND SAY SO IF
The planet and the system cannot share one drawing without the near view becoming slower. Show what it costs.

## Job 5. Into the other giants

Read AGENTS.md first, and the files it names for labs/.

WHAT A VISITOR CAN DO WHEN YOU ARE DONE
In front of any cool giant, a visitor presses "Go in" and falls into that planet's own air. A colder one has its clouds
deeper, a heavier one is crossed faster, and the sound follows.

HOW IT IS NOW
- The dive exists for Jupiter. labs/assets/js/giant/dive.js holds one table of its air: temperature, sound speed, density
  and depth at each pressure. The picture (dive-view.js), the instruments (ship.js) and the sound (dive-sound.js) all read
  that table. It is checked against what the Galileo probe measured.
- airAt() already takes the temperature at 1 bar, the pull and the weight of the gas as inputs. The places of the three
  cloud decks are Jupiter's.
- cloudBases() and column() in law.js give the temperature and the cloud bases for any giant.

WHAT TO BUILD
1. The air of the dive comes from the planet: its temperature from column(), its pull from mass and radius, its cloud decks
   from cloudBases(). Jupiter goes through the same path and must come out as it does now, against the same tests.
2. A planet with one cloud deck, or none, is still worth the fall, and more than half of the cool giants have none. Decide
   what leads the picture in clear air: depth, darkness, the colour of scattered light, lightning far below. Show stills before you build the rest.
3. The readings on the glass are that planet's. Beside them, one line says that nobody has measured this air.
4. The sound uses the same law with the new numbers.
5. "Go in" appears only on planets where the law holds, and the page can say why it is missing on others.

DO NOT TOUCH
How a giant looks from outside. Hot giants and rocky worlds.

DONE WHEN
- A test runs the dive's table for every cool giant of the snapshot: pressure, temperature and depth only grow, and every
  value is finite.
- Five stills from inside each of three planets: a cold one, one with only water cloud, and one with clear air. None of
  them is a blank screen. The inside of a cloud becoming an empty grey is the known danger of this job.
- Jupiter's tests pass unchanged.
- Every statement about another planet's air is tagged [ILLUSTRATIVE], with the assumption in one sentence.

STOP AND SAY SO IF
Clear air makes a dull fall. Propose which planets should have "Go in", and why.
