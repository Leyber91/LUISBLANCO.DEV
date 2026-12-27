# ROADMAP

**Since 26 December 2026 the daily routine described here is switched off.** What is built next, and by whom, is in
`.agents/plan/README.md`. The text below is kept as a record.

Luis owns this file. The daily routine builds the first open item under "Next" and appends its record to
EVOLUTION.md. Item 1 is standing: Luis asked on 2026-12-23 for one improvement on each lab, every run. Luis
reorders, adds or strikes items at any time; a struck item is never built.

When "Next" is empty, the routine audits the site and adds one item it can justify from the site itself (a broken
link, a page that fails its checks, a lab announced and never built, a section that says less than the rest of the
site already knows), then builds it on the next run. It never adds more than one item a day.

## Next

1. One improvement for each lab, every run. It never moves to "Done"; each run adds its dated line there.
   - Which labs: every project in labs/assets/js/config/site.config.js that has a page, in the order the hub lists
     them. Not labs/claude-prep/, whose source is not in this repository: write what it needs in the log instead.
   - Finding it: open the lab as a first visitor would, at 1280 px and 390 px, use it, and read what its last grade
     says is missing in labs/levels/<id>.json (read only). Pick the one small change a visitor gains most from:
     something broken, something slow, a first screen that does not say what to do, a control that is hard to use on
     a phone, a wrong or unsourced statement. A repair only a checker would notice comes last, when nothing better is
     found. Do not repeat the kind of change that lab got in its last run.
   - Its size: one commit per lab, readable in five minutes. It improves the lab that is online. It is not a redesign,
     a new page, a new lab or a new way in. Those are published only after Luis has used them and said yes by name.
   - A lab with no change worth making today gets none, and the log says what was looked at. A change that fails its
     check is taken out, and the other labs go on without it.
   - If the run cannot reach every lab, the log names the first one it did not reach, and the next run starts there.
2. Fix what the site checks found on pages that are not labs, one finding per run, most visible page first. A run
   does this as well as item 1, when time is left.
3. The labs hub links to labs/weather/, which returns 404. Build the lab, or remove the link and say so in the log.

## Done

(The routine moves items here with the date and the commit.)

- 2026-12-26: Item 1, one improvement for each lab: 15 of the 16 labs with a page changed, one commit each (Black
  Hole, Dimensions, Exomania, Heptapod, Alternate Reality, The Figure, Primordial Seed, Token EKG, DATASPACE, Glass
  Ward, Honesty Decoder, The Roaster, Personalized Plans, AI Meme Lab, Trending Topics); Claude Prep's needs are in
  the log. Item 1 stays in "Next". Pull request "evolve 2026-12-26: one improvement for each lab".
- 2026-12-25: Item 1, one improvement for each lab: 14 of the 16 labs with a page changed, one commit each (Black
  Hole, Dimensions, Heptapod, Alternate Reality, The Figure, Primordial Seed, Token EKG, DATASPACE, Glass Ward,
  Honesty Decoder, The Roaster, Personalized Plans, AI Meme Lab, Trending Topics); Exomania was looked at and left;
  Claude Prep's needs are in the log. Item 1 stays in "Next". Pull request "evolve 2026-12-25: one improvement for
  each lab".
- 2026-12-24: Item 1, one improvement for each lab: 13 of the 16 labs with a page changed, one commit each
  (Dimensions, Exomania, Alternate Reality, Heptapod, The Figure, Token EKG, DATASPACE, Glass Ward, Honesty Decoder,
  The Roaster, Personalized Plans, AI Meme Lab, Trending Topics); Black Hole and Primordial Seed were looked at and
  left; Claude Prep's needs are in the log. Item 1 stays in "Next". Pull request "evolve 2026-12-24: one improvement
  for each lab".
- 2026-12-23: Item 1, one finding: the first version of the black hole page (labs/bh_animation_page_v1.html) had
  no main landmark; a main element now holds its canvas, back link, title, hint and controls, and nothing moves.
  Item 1 stays in "Next". Pull request "evolve 2026-12-23: first black hole page has a main landmark".
- 2026-12-22: Item 1, one finding: on the black hole page (labs/bh_animation_page.html) the id bh-strip was on both
  the frames strip and the "Measure on the GPU" button; the button is now bh-gpustrip and still measures. Item 1
  stays in "Next". Pull request "evolve 2026-12-22: black hole ids are unique".
- 2026-12-21: Item 1, one finding: on Glass Ward (labs/ai-health.html) the 20 bed lanes were buttons with no
  accessible name, hidden from screen readers yet focused by a click; each is now a div that still picks a bed and
  an hour on a click. Item 1 stays in "Next". Pull request "evolve 2026-12-21: glass ward lanes are not unnamed
  buttons".
- 2026-12-20: Item 1, one finding: on the home page the Tweaks panel's two switches reported no state; each now
  carries aria-checked, kept in step with its "on" class. Item 1 stays in "Next". Pull request "evolve 2026-12-20:
  home tweak switches report their state".
- 2026-12-19: Item 1, one finding: on the home page the Tweaks panel's two switches had no accessible name; each
  now carries its visible caption as its aria-label, and the panel looks as before. Item 1 stays in "Next". Pull
  request "evolve 2026-12-19: home tweak switches have names".
- 2026-12-18: Item 1, one finding: on the home page the Tweaks panel's three range sliders had no accessible name;
  each now carries its visible caption as its aria-label, and the panel looks as before. Item 1 stays in "Next".
  Pull request "evolve 2026-12-18: home tweak sliders have names".
- 2026-12-17: Item 1, one finding: the three-demonstrations page (triad_demos.html) had no main landmark; the
  element holding its kicker, heading, lede, cards and footnote is now a main element, and nothing moves. Item 1
  stays in "Next". Pull request "evolve 2026-12-17: demonstrations page has a main landmark".
- 2026-12-16: Item 1, one finding: the Leak Map demo (leak_map_demo.html) had no main landmark; the section holding
  its canvas, meter and ledger is now a main element, and nothing moves. Item 1 stays in "Next". Pull request
  "evolve 2026-12-16: leak map demo has a main landmark".
- 2026-12-15: Item 1, one finding: the hero prototype (hero_proto.html) had no main landmark; the element holding
  its bar, its name and figure, its title block and its scroll cue is now a main element, and nothing moves. Item 1
  stays in "Next". Pull request "evolve 2026-12-15: hero prototype has a main landmark".
- 2026-12-09: Item 1, one finding: Dimensions (labs/md_animation_page.html) had no main landmark; a main element
  now holds its canvas, heading, ledger and controls, and nothing moves. Item 1 stays in "Next". Pull request
  "evolve 2026-12-09: dimensions has a main landmark".
- 2026-12-08: Item 1, one finding: Seed (labs/seed.html) had no main landmark; the element holding its bar,
  heading, columns and footer is now a main element, and nothing moves. Item 1 stays in "Next". Pull request
  "evolve 2026-12-08: seed has a main landmark".
- 2026-12-04: Item 1, one finding: The Roaster (labs/roaster.html) had no main landmark; the element holding its
  bar, heading, instrument and footer is now a main element, and nothing moves. Item 1 stays in "Next". Pull
  request "evolve 2026-12-04: the roaster has a main landmark".
- 2026-12-03: Item 1, one finding: The Figure (labs/figure.html) had no main landmark; the element holding its bar,
  columns and footer is now a main element, and nothing moves. Item 1 stays in "Next". Pull request "evolve
  2026-12-03: the figure has a main landmark".
- 2026-12-02: Item 1, one finding: the labs hub (labs/index.html) had no main landmark; a main element now wraps
  its content between the header and the footer, and nothing moves. Item 1 stays in "Next". Pull request "evolve
  2026-12-02: labs hub has a main landmark".
- 2026-12-01: Item 1, one finding: on the labs hub (labs/index.html) the eight domain titles of the project rail
  were h4 under an h2; they are now h3 and look as before. Item 1 stays in "Next". Pull request "evolve 2026-12-01:
  labs hub headings keep their order".
- 2026-11-30: Item 1, one finding: on Glass Ward (labs/ai-health.html) the shift number and the world panel's seed
  field shared the id w-seed; the five world fields now take ids that start with "world-". Item 1 stays in "Next".
  Pull request "evolve 2026-11-30: glass ward ids are unique".
- 2026-11-29: Item 1, one finding: Dimensions (labs/md_animation_page.html) had no heading; its title is now an h1
  that looks as before and stays readable to screen readers on phones. Item 1 stays in "Next". Pull request
  "evolve 2026-11-29: dimensions has a page heading".
- 2026-11-28: Item 1, one finding: on Seed (labs/seed.html) the two rule fields had no accessible name; each now
  carries "rule for" and its symbol. Item 1 stays in "Next". Pull request "evolve 2026-11-28: seed rule fields have
  names".
- 2026-11-27: Item 1, one finding: the hero prototype (hero_proto.html) had no meta description; it now has one
  taken from its name, plate, figure and counts. Item 1 stays in "Next". Pull request "evolve 2026-11-27: hero
  prototype has a meta description".
- 2026-11-26: Item 1, one finding: the Leak Map demo (leak_map_demo.html) had no meta description; it now has one
  taken from its heading, its subtitle and its four detectors. Item 1 stays in "Next". Pull request "evolve
  2026-11-26: leak map demo has a meta description".
- 2026-11-25: Item 1, one finding: the three-demonstrations page (triad_demos.html) had no meta description; it
  now has one taken from its heading and its three cards. Item 1 stays in "Next". Pull request "evolve 2026-11-25:
  demonstrations page has a meta description".
- 2026-11-24: Item 1, one finding: the 404 page (404.html) had no meta description; it now has one saying there is
  no page at the address and where the home page leads. Item 1 stays in "Next". Pull request "evolve 2026-11-24:
  404 page has a meta description".
- 2026-11-23: Item 1, one finding: The Roaster (labs/roaster.html) had no meta description; it now has one taken
  from its subtitle and its hub blurb. Item 1 stays in "Next". Pull request "evolve 2026-11-23: roaster has a meta
  description".
- 2026-11-22: Item 1, one finding: Seed (labs/seed.html) had no meta description; it now has one taken from its
  subtitle and its hub blurb. Item 1 stays in "Next". Pull request "evolve 2026-11-22: seed has a meta description".
- 2026-11-21: Item 1, one finding: The Figure (labs/figure.html) had no meta description; it now has one taken
  from its subtitle and its hub blurb. Item 1 stays in "Next". Pull request "evolve 2026-11-21: figure has a meta
  description".
- 2026-11-20: Item 1, one finding: on Dimensions the Plane Dial's range slider had no accessible name; it now
  carries the name "angle of the selected plane, in degrees". Item 1 stays in "Next". Pull request
  "evolve 2026-11-20: dimensions dial slider has a name".
- 2026-11-19: Item 1, one finding: on The Roaster the claim box had no accessible name; its caption "roast your own
  claim" is now its label. Item 1 stays in "Next". Pull request "evolve 2026-11-19: roaster claim box has a name".
- 2026-11-18: Item 1, one finding: on Seed the five fields (grammar, axiom, angle, generation, replay) had no
  accessible name; each caption is now the label of its field. Item 1 stays in "Next". Pull request
  "evolve 2026-11-18: seed fields have names".
- 2026-11-17: Item 1, one finding: on The Figure the question box had no accessible name, so a screen reader
  announced a bare text box; its caption "the question" is now its label. Item 1 stays in "Next". Pull request
  "evolve 2026-11-17: figure question box has a name".
- 2026-11-16: Item 1, one finding: hero_proto.html threw a TypeError on load (it never loaded the framework data
  its figure reads), so the figure was blank, and at 390 px it was 704 px wide with most of the page cut off; it now
  loads the data and, at 960 px and below, scrolls in one column from 320 px up. Item 1 stays in "Next". Pull request
  "evolve 2026-11-16: hero prototype draws and fits phones".
- 2026-11-15: Item 1, one finding: the home page was 1,549 px wide at 1280 px because a 1440 px decorative schematic in
  the "work with me" section ran past the screen edge (not the background canvases, as the 2026-11-14 entry said);
  each page section now clips its own sideways overflow and the page is as wide as the screen from 320 to 1920 px.
  Item 1 stays in "Next". Pull request "evolve 2026-11-15: home page fits the screen width".
- 2026-11-14: Item 1, one finding: on The Roaster at 390 px the headline and footer were cut off and the roast
  panel sat off screen with no way to scroll to it; below 860 px the page now scrolls in one column, from 320 px up.
  Item 1 stays in "Next" (see EVOLUTION.md for what the sweep found). Pull request "evolve 2026-11-14: roaster fits
  phones".
- 2026-11-13: Item 1, one finding: on the AI Meme Lab at 390 px both panels ran 8 px past the screen edge and were
  clipped; they now fit from 320 px up. Item 1 stays in "Next" because it is a standing item and the render sweep
  found two more (see EVOLUTION.md). Pull request "evolve 2026-11-13: meme lab panels fit phones".
- 2026-11-12: Mobile pass on the home page and the labs hub at 390 px. The labs hub menu toggle was off-screen
  below about 470 px; the header now fits from 320 px up. The home page needed no change. Pull request
  "evolve 2026-11-12: labs hub mobile header".
- 2026-11-11: Home page "What changed" strip. Section 02 of the home page lists the last five entries of EVOLUTION.md
  (date and item) with a link to the full log. Pull request "evolve 2026-11-11: home what-changed strip".
- 2026-11-10: Site checks. tools/site_check.mjs checks the 19 published HTML pages and the labs hub config; it found
  nothing on published pages. Pull request "evolve 2026-11-10: site checks".

## Struck

(Luis moves items here; the routine never builds them.)
