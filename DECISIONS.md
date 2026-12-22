# Rep & Plate Codex decisions

## Foundation
- Serve static ES modules from the Pages project directory. No build, third-party runtime or external fonts. Use system type, custom stroke icons, violet actions and separate orange, green and blue nutrition colors for quick scanning.
- Use a single versioned journal in IndexedDB database `rep-and-plate-codex`. A personal text log fits in memory and one atomic write makes import and reset safe. Serialize saves and compare revisions in the same transaction to prevent stale tabs overwriting changes. If the journal grows large, split by date in a future migration. Reject unknown versions before writing.
- Store days as local YYYY-MM-DD strings. Step at local noon to avoid DST changes and start weeks on Sunday. Record last night's sleep on the day of waking. Use one weight per date, editable in place.
- Defaults are editable examples. Estimate a starting point at 18 calories, 0.9 g protein and 0.5 oz water per pound, rounded to whole units. Never adjust goals automatically. The backup date tracks file creation, since the browser cannot verify retention in Files.
- Precache the whole static release, claim the scoped client after successful installation, and reload controlled windows on upgrade. Keep storage versions independent of shell cache versions. Never delete another project's caches.
- Use the device theme and a centered mobile column on wider displays. Use native dialogs for focused edits and the system file picker for imports.
- Include a tests directory entry point so Node 24 runs the documented command.

## Tracking
- Keep yesterday’s streak while a target can still be met today. Recompute from entries and the current targets, so corrections count immediately. Count completed workouts from Sunday through the selected day. Rest days never advance the split.
- Compare the first and last measured weights within the trailing 28 days. Require two readings and avoid extrapolating missing days.
- Quick-add water as separate entries so an accidental tap can be removed. If the bottle is 8 or 16 oz, share that shortcut. Show a backup reminder after 14 full days since journal creation or the last export.
- Keep starter exercises and the five split templates in code with stable IDs. Save changes as overrides and completed sessions as snapshots. A custom session leaves the latest standard split intact. Use the Epley estimate for lifts above one rep, actual weight for singles. Compare bodyweight records by added load and reps.
- Default the meal type from local time. Reuse the newest matching food by name but keep the selected meal type and date. Keep history filters when editing and allow tapping a date to open its log.
- Chart the last 7, 30 or 90 local days. Weekly buckets start on Sundays and clip to the selected period. Average only logged days per metric to keep missing entries distinct from zero. Show the daily maximum weight and estimated max independently. Plot sparse readings at their actual dates.
- A single training draft survives reloads as sets are logged. Finish includes any valid, typed sets and skips untouched exercises. Start the rest timer from a tap to unlock Web Audio. Use a wall-clock deadline to account for suspended tabs.
- Combine the four independent feature branches into one Phase 2 release so the deployed router, cross-tab actions and offline asset list all change together.
- Explicitly commit the IndexedDB transaction once its revision check and final write are queued. This reduces the window for a fast reload to abort an automatic commit. The updater waits for pending saves before reloading.

## Release checks
- After a three-day mobile walkthrough, keep the Add food sheet on Today so saving immediately shows the new rings. Offer Undo after a water tap and export directly from the overdue reminder. Label an unfinished workout from an earlier day with its actual date.
- Reject duplicate record identities and templates with missing exercises before import. Food and workout editors depend on unique IDs, and a broken template could otherwise open an empty session.
