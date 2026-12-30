# Waypoint

A small local workspace for work you can finish one step at a time: revise slides and a script, read papers, study pages, review sections, or work through a custom checklist.

Waypoint grows the original page timer into persistent tasks organized by course, research project, or personal project. A new chat prepares the task; you track the actual work here.

## Open

Double-click **Open Waypoint.cmd**, then use http://127.0.0.1:4317.

The launcher starts a hidden local server and opens the browser. Running it again opens the same workspace. Node.js **24 or newer** is required; the launcher can use the bundled Codex runtime on this computer. There are no npm dependencies, accounts, API keys, external assets, or build steps. You can also run:

```powershell
node server.cjs
```

Keep the server running while working. To run in a visible terminal, use the command above and Ctrl+C to stop it. A hidden launcher process can be stopped through Task Manager (identify the Node process whose command line ends in this project's server.cjs). Launch again to restart. Optional environment variables: PORT (default 4317) and WAYPOINT_DB (absolute SQLite file path).

The product is named **Waypoint**; the existing workspace folder remains `D:\dev\Documents\seadog\tool` so this chat and its project links continue to work.

## Everyday workflow

1. Create a task with a course/project, activity, and units.
2. Use a numbered range (both endpoints included) or a specific checklist. Nonconsecutive pages and named sections work as checklist items.
3. Attach material paths or URLs and an optional source-chat link.
4. Start focus, then click **Finished this…** for each step. The next unfinished step starts automatically.
5. Pause for breaks. **Mark done** and checklist checkboxes also work without timing.
6. Click a completed checkbox to reopen it; recorded time is retained.
7. Use **History** for all tasks, including completed and archived work. The activity log records starts, pauses, completion, reopening, configuration changes, and notes.
8. Archive a task from **Materials & notes** to put it aside. Restore it from the Archived filter.

Completion dates and each item's completion time are saved automatically. Due dates are optional planning metadata; they do not schedule notifications. Dates are stored as UTC instants and shown in the browser's local time zone.

For slide/script revision, a useful unit is “revise this slide and its matching speaking notes.” Use separate tasks for work with very different paces, such as reading source papers versus rehearsing a talk.

## Configure from a fresh chat

Start a new chat **in this project**, or give a chat elsewhere the absolute path to this repository's AGENTS.md. Example:

> Configure Waypoint for revising my slides and script. This belongs to [course/research project]. Read these materials, identify the pages that need revision, create the checklist, and link this chat to the task.

The chat follows AGENTS.md, reads the materials with its available tools, and uses the CLI. The app itself does not read your documents or call an AI service.

```powershell
node waypoint.cjs list
node waypoint.cjs show TASK_ID
node waypoint.cjs configure tasks/my-task.json
node waypoint.cjs note TASK_ID "Revisit the explanation of the results."
node waypoint.cjs export history.json
```

Export refuses to overwrite an existing file. The UI's **Export history** downloads the same readable JSON, including tasks, item durations, sessions, events, and metadata.

Create a JSON file with this shape (see examples/ for complete examples):

```json
{
  "id": "seminar-revision-oct13",
  "title": "Revise slides and script",
  "project": {
    "name": "My seminar",
    "kind": "course"
  },
  "activity": "Revise",
  "unit": "section",
  "materials": [
    {
      "label": "Slides",
      "location": "D:\\research\\talk.pptx"
    }
  ],
  "items": [
    {
      "id": "motivation",
      "label": "Revise the opening slide + script"
    },
    {
      "id": "results",
      "label": "Revise results slides + script"
    }
  ]
}
```

- Project kind: course, research, or personal.
- Either items or range: { "start": 3, "end": 55 }. Ranges use the unit for labels.
- Optional fields: notes, chatUrl, dueDate (YYYY-MM-DD).
- Item objects accept id, label, and notes. Keep IDs stable across updates.
- Use a unique task ID for a new pass; never reset an old task just to start new work.
- To update an existing task, read it with show and include its current expectedRevision in your input. An update can include only the fields being changed.
- A stale revision is rejected. Re-read and merge instead of blindly retrying.
- Updates retain item progress and reject removing any item with recorded work. Previous metadata is retained in the configuration event.
- The UI locks the checklist after work begins. A chat can append steps safely through stable item IDs.
- Link directly to a task using http://127.0.0.1:4317/#TASK_ID.
- Import task JSON from the sidebar if a chat gave you a file instead of running the CLI. Existing task imports require expectedRevision.

Personal task configurations belong in ignored tasks/. examples/ contains illustrative templates and is never loaded automatically.

## Timing and estimates

Only one step across the workspace runs at a time. Starting another focus session pauses the old one. Merely viewing a task does not change the running timer.

Elapsed time is checkpointed to SQLite during browser contact. The browser sends contact once per second; a 30-second lease pauses abandoned timers. Normal tab closure sends a pause request. If the browser crashes, the machine sleeps, or background tabs are throttled for longer than 30 seconds, the timer pauses after at most 30 seconds beyond the last contact. Resume on return. Pause explicitly for accurate breaks.

Remaining estimate = mean time of timed completed steps × unfinished step count − time already spent on unfinished steps, clamped to zero. Untimed completions are excluded from the mean. The first two completed steps are labeled early estimates. Different kinds of work can vary greatly, so estimates are guidance.

## Data and history

Runtime data is in **data/waypoint.sqlite**, with SQLite WAL sidecars while open. The UI and CLI share transactional storage, so progress survives browser changes and new chats. Task edits/actions use revisions to avoid stale changes. Multiple tabs see updates; only the tab that started a timer renews its lease.

Runtime data, logs, and personal task configs are excluded from Git. Source control tracks the application, not your work history.

For a consistent database backup while the app is running:

```powershell
node waypoint.cjs backup waypoint-backup.sqlite
```

The destination must not already exist. To recover a database backup, stop all Waypoint servers, move the existing data directory aside, create a fresh data directory, and copy the backup to data/waypoint.sqlite. Keep the previous directory until you have verified the recovered history. JSON export is useful for reading and analysis; it is not accepted as a task configuration or a database restore file.

This is a single-user local app bound to 127.0.0.1. It does not sync between computers. SQLite files and exports are plaintext local data; keep them wherever you normally keep your private project files. The server exposes only the three app assets and its API, never arbitrary project files.

## Your original tracker

The original tool in D:\dev\GoogleDrive\UNC\847\.tool is unchanged. Its progress lives in that browser's local storage, so this new server cannot automatically read it.

To bring over a snapshot, open the old tracker in the same browser you used before, open its developer console, and run:

```javascript
copy(localStorage.getItem('oral-exam-page-tracker-2026-10-13'))
```

Save the copied JSON as a .json file, then use **Import task / old tracker**, or:

```powershell
node waypoint.cjs import-legacy snapshot.json
```

For the older session, use the key oral-exam-page-tracker-v1. If the result is null, that session is not present in this browser. Import preserves the range and times, rejects duplicate snapshots, starts paused, and labels completion dates as the import date because the original tracker did not record dates. The imported task defaults to course UNC 847; edit its metadata if needed.

## Development and verification

```powershell
node --test tests/*.test.cjs
node --check public/app.js
```

If a restricted Windows environment reports EPERM while resolving D:\, set NODE_OPTIONS to "--preserve-symlinks --preserve-symlinks-main" for that terminal. This avoids Node resolving inaccessible parent directories and does not change Waypoint's data location.

- store.cjs: validation, transactions, timer, history, legacy import.
- server.cjs: loopback HTTP and static assets.
- waypoint.cjs: CLI for chats and local scripts.
- public/: dependency-free browser UI.
- tests/: storage, concurrency, timing, CLI, and HTTP checks.
- docs/research.md: GitHub exploration and design choices.

Tests use temporary databases. Browser verification uses a separate .test-output/ database and port 4318, so test work does not appear in your real history.
