# Rep & Plate Codex decisions

## Foundation
- Serve static ES modules from the Pages project directory. No build, third-party runtime or external fonts. Use system type, custom stroke icons, violet actions and separate orange, green and blue nutrition colors for quick scanning.
- Use a single versioned journal in IndexedDB database `rep-and-plate-codex`. A personal text log fits in memory and one atomic write makes import and reset safe. Serialize saves and compare revisions in the same transaction to prevent stale tabs overwriting changes. If the journal grows large, split by date in a future migration. Reject unknown versions before writing.
- Store days as local YYYY-MM-DD strings. Step at local noon to avoid DST changes and start weeks on Sunday. Record last night's sleep on the day of waking. Use one weight per date, editable in place.
- Defaults are editable examples. Estimate a starting point at 18 calories, 0.9 g protein and 0.5 oz water per pound, rounded to whole units. Never adjust goals automatically. The backup date tracks file creation, since the browser cannot verify retention in Files.
- Precache the whole static release, claim the scoped client after successful installation, and reload controlled windows on upgrade. Keep storage versions independent of shell cache versions. Never delete another project's caches.
- Use the device theme and a centered mobile column on wider displays. Use native dialogs for focused edits and the system file picker for imports.
- Include a tests directory entry point so Node 24 runs the documented command.
