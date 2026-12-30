# Development and verification

Waypoint uses Node.js 24+ and built-in modules only. There is no build step. Runtime data, personal task plans, device configuration, and `.test-output/` are ignored by Git.

## Code map

| File | Responsibility |
| --- | --- |
| `public/app.js` | Rendering, task drafts, action requests, polling, and confirmation dialogs |
| `public/index.html` | Page shell and native dialogs |
| `public/style.css` | Layout, button hierarchy, interaction states, and responsive rules |
| `store.cjs` | Validation, revisions, checklist identity, timing, and task actions |
| `portable-store.cjs` | JSON state, process locking, verification, recovery snapshots, and handoff |
| `paths.cjs` | Environment overrides and per-device data paths |
| `server.cjs` | Local HTTP routes, static assets, request limits, and timer checkpoints |
| `waypoint.cjs` | Configuration, inspection, exports, backups, and migration CLI |

## Task mutation contracts

Browser mutations use `POST /api/action` with `taskId`, `type`, and the current `revision`. Item actions also supply `itemId`; timer starts require an owner. Pause and heartbeat have their own timer-owner handling. Configuration uses `POST /api/configure` with a `config` object and the current revision for an existing task. CLI configurations carry that value as `expectedRevision`.

Checklist IDs are identity, not position. The browser editor keeps IDs and item notes when reordering or renaming, and assigns new IDs to appended steps. Storage merges recorded time and completion by ID. It rejects removal of an item with recorded progress, a focus session, or an active timer reference.

Delete uses the normal action endpoint:

```json
{
  "type": "delete",
  "taskId": "example-task",
  "revision": 3,
  "confirmDelete": true
}
```

This is an illustrative request; use the task's actual revision. The response is `{"deleted":"example-task"}`. A missing confirmation is rejected with 400, a stale revision with 409, and an absent task with 404. The confirmation flag is a validation contract, not authentication or proof of human consent.

The store checks confirmation and revision before removing anything. Deleting a running task clears its timer; deleting a different task preserves the other timer. The entire task object, including sessions and events, is removed transactionally. Archived and completed tasks can also be deleted. Existing snapshots and configuration files are not purged.

The browser captures the task ID, title, and revision when the delete dialog opens. It does not silently update that revision while the user considers the confirmation. Conflict recovery requires cancellation and a fresh confirmation.

## Reads, checkpoints, and recovery

`PortableStore.read()` loads and validates state under the local process lock. It projects elapsed time in memory for display and updates the in-memory SQLite payload used by CLI backups. A normal browser poll does not rewrite the JSON history file. An expired lease falls back to a transaction so its pause is persisted.

The server checkpoints running timers every five seconds. Browser polling does not sustain the timer; the server does. Lease expiry caps sleep or crash gaps before renewal. Mutations reread the latest stored state under the lock, so projected reads do not become an authoritative write source.

Writes retain the existing verified-save and recovery-snapshot behavior. Keep the in-memory SQLite backup path covered when changing reads: a newly opened store must produce a current backup, not its initially empty in-memory database.

## HTTP and browser interaction rules

- The server binds to loopback and validates Host and Origin for local requests.
- JSON requests must be objects. Request chunks are buffered with a byte-count limit and decoded once, preserving UTF-8 characters split across chunks.
- The browser's mutation version prevents an older poll response from replacing state returned after a mutation.
- Polling pauses while a task editor or delete confirmation is open. The server timer continues independently.
- Pending actions disable mutation controls and show progress feedback. Delete requires its dedicated confirmation, rather than the generic action click handler.
- Frequent controls remain visible. Archive and Delete belong in More actions; Escape and outside clicks dismiss it.
- Preserve keyboard focus, semantic selected states, and usable touch targets when changing rendering or styling.

## Automated checks

From the repository root:

```powershell
node --test tests/*.test.cjs
node --check public/app.js
git diff --check
```

If a restricted Windows shell reports `EPERM` resolving `D:\`, use:

```powershell
node --preserve-symlinks --preserve-symlinks-main --test tests/*.test.cjs
node --preserve-symlinks --preserve-symlinks-main --check public/app.js
```

HTTP tests require permission to connect to loopback. A connection-level `EACCES` is an environment restriction, not an HTTP assertion result; rerun with appropriate local network access.

The suite covers storage and HTTP contracts, including confirmed deletion, stale rejection, active-timer cleanup, other-task isolation, absence after reopening and export, read-only timer projection, and fresh-process SQLite backups. The current implementation passed 33 automated tests during the November 2, 2026 review. Browser checks below are manual verification, not part of that automated suite.

## Isolated browser checks

Use a separate, disposable data directory and a separate port. Do not create test tasks in the user's configured workspace. `WAYPOINT_DATA_DIR` and `PORT` are inherited by the test server; set them only in its launch shell. Initialize only a new, deliberately empty test directory. Do not run `setup` to switch the user's per-device configuration for tests.

Example in a dedicated PowerShell terminal:

```powershell
$waypointTestDir = Join-Path $env:TEMP ('waypoint-ui-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $waypointTestDir | Out-Null
$env:WAYPOINT_DATA_DIR = $waypointTestDir
$env:PORT = '4318'
node --preserve-symlinks --preserve-symlinks-main waypoint.cjs init
node --preserve-symlinks --preserve-symlinks-main server.cjs
```

Open `http://127.0.0.1:4318` and verify:

1. Create range and checklist tasks; save metadata and inspect success feedback.
2. Complete a step, then rename and reorder it, append a step, and remove an untouched step. Confirm the recorded step retains its completion and cannot be removed.
3. Start and pause focus; confirm the running row has an In focus badge and controls return to their usable state after saving.
4. Archive and restore; verify Active tasks, All tasks, Archived, project selection, and search together.
5. Open More actions with mouse and keyboard; close it with Escape and an outside click.
6. Open Delete; verify the task name, warning, and initial Cancel focus. Cancel or Escape must leave the task intact. Exercise confirmed deletion only on a disposable test task, then verify the list, history, and timer state.
7. Change a task from a second tab or CLI while its editor or delete dialog is open. Verify stale submissions are rejected and require explicit reload or reconfirmation.
8. Inspect desktop, tablet, and narrow phone layouts for overflow, reachable utility controls, readable buttons, and dialog actions. Restore any temporary viewport override afterward.

Stop the isolated server when finished. Refresh the real workspace only after UI changes are ready; restart its server when server-side code changes, accounting for any running timer. Keep screenshots and generated test data outside tracked files.
