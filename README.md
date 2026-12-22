# Rep & Plate Codex

[Open Rep & Plate Codex](https://camdrew1220.github.io/codex-rep-and-plate/) to track meals, training and weekly weigh-ins. The app works offline after the first online launch. It uses your phone’s light or dark theme, local calendar days and US units. No account is required.

## Install on iPhone

1. Open the [app link](https://camdrew1220.github.io/codex-rep-and-plate/) in Safari while online.
2. Tap **Share**, then **Add to Home Screen**. If the action is missing, scroll down and check **Edit Actions**.
3. Keep **Open as Web App** enabled if shown. Use **R&P Codex** as the name and tap **Add**.
4. Launch it from the Home Screen while still online. Give it a few seconds to cache the app, then close it and reopen in Airplane Mode to check offline use.

Use the Home Screen icon for everyday logging. iOS may keep Safari and installed web app storage separate. If you started in Safari, export there and import from the Home Screen app. New releases load automatically when you open the app online.

## A typical day

- **Settings** lets you set calorie, protein and water targets, bottle size and weigh-in day. **Suggest targets** estimates starting values from your weight. Adjust them, then tap **Save settings**.
- **Today** shows what’s left for each goal. Add food, tap a water amount, or use **+** for custom ounces and corrections. Log last night’s sleep in half hours and tap **Weight** to weigh in. The default nudge is Sunday. Use the arrows for past days and tap the date to jump back to today.
- **Food** groups meals and snacks by type. Type part of a name and tap a previous entry to fill its numbers. Tap a saved entry to edit, move or delete it. **History** combines name search with a type filter.
- **Workouts** starts with Push. Finish a session to advance Push → Pull → Legs or Upper → Lower. Rest days leave the rotation unchanged. Edit a template with its pencil or build your own from **Exercises**. Log weight × reps for lifts, reps and optional added weight for bodyweight, or minutes and optional miles for cardio. Logged sets survive a reload. Copy a set or last time’s numbers, tap **Rest** for the timer, then **Finish** to record the workout. Keep the app open with sound enabled for rest alerts. iOS can suspend timers and audio when locked.
- **Progress** covers 7, 30 or 90 days. Choose a metric, switch between daily and weekly views, and tap or drag a chart to inspect values. Averages use days with entries. The weight change compares the first and last readings within four weeks. Select a lift for top weight and estimated one-rep max, or tap a calendar day to see its log.

## Protect your journal

Entries live in IndexedDB on this device. They do not sync to GitHub or another phone. Removing the app, clearing website data or losing the device can erase your journal.

Use **Settings → Export backup** and keep the JSON file somewhere private, such as iCloud Drive. Verify the file in Files. The app records when it created the export and reminds you after two weeks. The file includes settings, history, custom exercises, templates and any workout in progress.

To restore, use **Settings → Import backup**, select the file and review the confirmation. **Restoring replaces the entire current journal.** Export your current data first if you want to keep it.

## Development

Serve the repository from its parent directory with `python3 -m http.server 4173`. Open [the local app](http://localhost:4173/codex-rep-and-plate/). There is no build or dependency installation step. Run `node --test tests/` from the repository root with Node 24.

GitHub Pages serves the root of `main`. Keep runtime paths relative and update the asset list and cache version in `sw.js` for each release. See [DECISIONS.md](DECISIONS.md) for storage, calculations and design choices.
