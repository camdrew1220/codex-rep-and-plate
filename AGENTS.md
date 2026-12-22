# Rep & Plate Codex — project instructions

## What we're building
Rep & Plate Codex is a personal fitness app for my iPhone. I'm a college student trying to work out more and gain weight, so the app tracks what matters for that: calories, protein, water, sleep, workouts and a weekly weigh-in. It's a web app installed to my iPhone home screen (a PWA), hosted on GitHub Pages at https://camdrew1220.github.io/codex-rep-and-plate/. It's just for me: one user, no accounts. The name shown under the home-screen icon is "R&P Codex".

## How I work with this project
- I am usually away while you work. Do not ask me to approve plans or confirm steps: make reasonable decisions and keep going.
- Before starting any task, read AGENTS.md, DECISIONS.md and the code your task touches.
- Record every meaningful decision (and why) in DECISIONS.md.
- Only stop and wait for me if you are truly blocked (missing access, a broken repository). If so, say exactly what is missing in one message.
- Keep AGENTS.md accurate about layout, commands and conventions as the project grows. Never add a rule that makes the work wait for my approval.
- Use resources efficiently: no long exploratory detours, no rewriting working code for style alone.

## Tech rules
- Plain HTML, CSS and JavaScript with ES modules. No frameworks, no build step, no npm packages in the app itself. Hand-write small charts with SVG or canvas.
- It must work when served from GitHub Pages under the /codex-rep-and-plate/ path: use relative paths everywhere.
- Installable PWA: a web app manifest, iOS home-screen meta tags (apple-touch-icon, status bar style, standalone display), and a service worker that caches the app so it opens and works fully offline. When I deploy a new version, the app should pick it up on the next launch without losing data. Generate the app icons in code and commit them as PNG files.
- Another app of mine lives on the same site (camdrew1220.github.io). Use a unique IndexedDB database name and service worker cache name that include "codex", and limit the service worker's scope to /codex-rep-and-plate/, so this app never shares or touches another app's data.
- All my data stays on the device in IndexedDB, behind one small data module. Version the data format so future changes can migrate old data safely. No analytics, no tracking, and no network requests except loading the app itself.
- Keep logic (totals, streaks, targets, personal records, trends, date handling) separate from the interface, in modules that can be tested in Node. Tests run with `node --test tests/`.
- Dates use my local time zone. A "day" runs midnight to midnight local time.
- US units: pounds, ounces, miles.

## Design
- Built for iPhone first (test at 390×844), and still usable on a laptop. Respect the iPhone notch and home bar (safe areas).
- Clean, modern and fast, like a well-made native app. Big tap targets, logging anything takes as few taps as possible, and the number keypad appears for number fields.
- Follow the phone's light or dark mode. One strong accent color, plus a color for each of calories, protein and water used consistently everywhere.
- Smooth, subtle animations (rings filling, checkmarks), nothing slow.
- A bottom tab bar with five tabs: Today, Food, Workouts, Progress, Settings.

## Features
Today
- Rings or progress bars for calories, protein and water against my targets, with what's left ("620 cal · 45 g protein to go").
- Sleep: enter hours slept for last night (half hours allowed).
- Whether I worked out today, and a quick start button for the next workout.
- Streaks: days in a row hitting the calorie target, the protein target, the water target, and a weekly workout count.
- A small nudge on the weigh-in day if I haven't logged my weight.
- Arrows or a swipe to view and edit any earlier day.

Food
- "Add meal" and "Add snack". A meal has a type (breakfast, lunch or dinner). Each entry has a name (free text), calories and protein grams.
- Autocomplete from my history: typing a name suggests past entries with their numbers, and one tap fills them in. This replaces a favorites list.
- Today's entries grouped by type, with totals. Tap to edit or delete.
- History: browse past entries, filter by type ("all dinners"), and search by name ("granola bar").
- Entries can be added to an earlier day.

Workouts
- Three kinds of exercise, each logged its own way:
  - Lifts: sets of weight × reps
  - Bodyweight: sets of reps, with optional added weight (weighted pull-ups or dips)
  - Cardio: duration and optional distance (running, stationary bike, and so on)
- An exercise library that comes with common exercises for each kind, where I can add my own.
- Workout templates: start with Push, Pull, Legs, Upper and Lower, filled with sensible common exercises. I can edit them and make new ones. Starting a template fills in its exercises.
- Next-up suggestion: the next workout in the split I did most recently (Push → Pull → Legs → Push, and Upper → Lower → Upper). If nothing is logged yet, suggest Push. Tapping any other template always works. A "Rest day" button; a rest day doesn't break streaks or move the rotation.
- While logging, each exercise shows what I did last time, and a new set can copy the previous one in one tap.
- A rest timer between sets, with an easy start and a short sound or vibration when done.
- Personal records: mark a new best (heaviest weight, most reps at a weight, best estimated one-rep max) with a small celebration.
- Workout history by date, with tap-in details.

Weigh-in
- Log my weight (pounds) any time; my weigh-in day is set in settings (default Sunday).
- A trend line and the change over the last 4 weeks.

Progress
- Charts over 1 week, 1 month and 3 months: daily calories and protein against targets, weekly averages, water, sleep, body weight trend.
- For each lift: how the top weight and estimated one-rep max have changed over time.
- A calendar showing workout days.

Settings
- Targets for calories, protein (grams) and water (ounces). A helper suggests starting targets for gaining weight from my body weight, using common rules of thumb (for example, protein around 0.8–1 g per pound of body weight), clearly labeled as a starting point I can change.
- Water quick-add buttons: +8 oz, +16 oz, and my own bottle size (set here), plus a custom amount.
- Weigh-in day.
- Backup: "Export backup" saves all my data as a JSON file, and "Import backup" restores it (with a confirmation that it replaces current data). Show when I last backed up, and a gentle reminder on Today if it's been more than 2 weeks.
- "Delete all data", with a strong confirmation.

## Layout
- index.html, manifest.webmanifest, sw.js, icons/
- css/
- js/ — one module per area (db, dates, targets, food, workouts, habits, weighin, progress, charts, backup, ui, router, …)
- tests/ — Node tests
- AGENTS.md, DECISIONS.md, README.md

## Git workflow
- Work on a branch for each piece of work and open a pull request if you can; otherwise commit to main in small, working steps.
- Commit and push work in progress often, so nothing is lost.
- When a piece is done: update from the latest main, fix any conflicts, make sure `node --test tests/` passes and the app loads with no console errors (check with a headless browser at 390×844 if one is available, and take screenshots to check the design), then merge it into main.
- Never force-push main. Never delete earlier work.
- Never put real-looking personal data in the repo. Sample data for tests and screenshots lives only in tests/ or behind a developer-only "load sample data" option that's hidden from normal use.

## What "done" means
Version 1 is done when I can open the GitHub Pages link on my iPhone, add R&P Codex to my home screen, open it offline, and in a normal day: log meals and snacks with autocomplete, add water and sleep, run a Push workout from its template with last-time numbers and the rest timer, see Pull suggested next, log a weigh-in, see Today's rings and streaks update, browse my history, see my progress charts, and export and re-import a backup, with no console errors and all tests passing.

## Implementation notes
- Run `node --test tests/` on Node 24. Add tests as `tests/*.test.js`. No install step. Serve the parent folder via a local HTTP server and open `/codex-rep-and-plate/`.
- Regenerate PNG icons with `python tools/icons.py` (Pillow). Add all runtime files to FILES and bump CACHE in sw.js for each deployed release.
- js/router.js calls each tab's renderer with (root, ctx). ctx.day is the selected local day. ctx.go('Food', day) switches tabs and ctx.refresh() redraws in place. Use js/ui.js for icons, date controls, escaping, modals and toast messages. Use shared styles in css/app.css.
- Mutate the imported state in js/db.js and await save(). Keep js/backup.js validation in sync. Data arrays start empty. Store date strings with js/dates.js. Field names and exercise kinds are documented by the schema in js/backup.js. Never render user text as unescaped HTML.
- Renderers are in today.js, food.js, workouts.js, progress.js and settings.js. Supporting logic lives in habits.js, weighin.js, meals.js, training.js and trends.js. Each feature stylesheet follows app.css. For quick actions pass a third argument to ctx.go, e.g. 'meal' or 'snack' for Food, 'start' or 'history' for Workouts, 'weigh' for Today.
