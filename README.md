# Waypoint

A local progress tracker for reading, revision, research, and other work, with a shared Google Drive data folder for sequential device handoff.

## Open

Double-click **Open Waypoint.cmd** in **D:\dev\Documents\seadog\waypoint**, or run `node server.cjs`. Open http://127.0.0.1:4317.

Node.js **24 or newer** is required. The Windows launcher can use the bundled Codex runtime on this computer. No npm dependencies, accounts, API keys, or build step are needed.

The launcher starts a hidden local server and opens the browser. Running it again reopens the same workspace. Use **Switch device** to pause, save a handoff snapshot, and stop the server. The app does not manage or report Google Drive's upload/download status.

## Where files live

- Code and Git: **D:\dev\Documents\seadog\waypoint**
- Shared data: **D:\dev\GoogleDrive\projects_data\waypoint**
- Current history: **state.json** in the shared data folder
- Task configurations: **tasks/** in the shared data folder
- Handoff snapshots: **handoffs/** in the shared data folder
- Backups: **backups/** in the shared data folder
- Launcher logs: **logs/<computer-name>/** in the shared data folder

The ignored **waypoint.local.json** in the code folder stores this device's data-folder path. It is installation configuration, not work history. Other devices configure their own mount path. Application tests use temporary data, never your shared history.

Run `node waypoint.cjs paths` to discover the actual locations. WAYPOINT_DATA_DIR overrides the configured data folder. WAYPOINT_DB is a legacy SQLite override for tests or migration; leave it unset for normal use. PORT changes the default port, 4317.

A configured data directory and its state.json must exist. If Drive is unavailable or history has not arrived, Waypoint fails instead of silently starting an empty workspace. For a deliberately new empty workspace only, use setup followed by `node waypoint.cjs init`. Existing SQLite history uses migrate instead.

## Continue on another device

Use **one device at a time**, including chats that modify tasks.

1. On the current device, click **Switch device**. Waypoint pauses the timer, saves an immutable JSON snapshot in handoffs/, and closes its server.
2. Wait for Google Drive to finish syncing the folder on both devices. Make it available offline if using streamed Drive files.
3. On the next computer, install/copy the Waypoint source and Node.js 24+. Run this once from its code folder:

```powershell
node waypoint.cjs setup 'PATH-TO-YOUR-SYNCED-WAYPOINT-DATA-FOLDER'
```

4. Launch Waypoint there. Verify that the expected tasks and latest progress are present before continuing. If they are missing, wait for Drive sync.
5. Repeat the handoff when returning to the first computer.

The code can be installed at a different local path on another device. Do not copy waypoint.local.json to a device with a different Drive mount path. A phone/tablet can inspect the synced JSON history/snapshots through Drive; running the full app requires a computer with Node.js.

This is sequential file synchronization, not simultaneous multi-device editing. Local locks coordinate browser/CLI processes on one computer only. Drive does not provide a distributed transaction lock. Detected state conflict copies block saving and are preserved for reconciliation.

## Everyday workflow

1. Create a task with a course, research, or personal project, activity, and singular unit.
2. Choose a numbered range (both endpoints included) or a checklist. Nonconsecutive pages and named sections work as explicit items.
3. Attach material paths/URLs and an optional source-chat link.
4. Start focus; click **Finished this…** for each step. The next unfinished step starts automatically.
5. Pause for breaks. **Mark done** and checkboxes also work without timing.
6. Click a completed checkbox to reopen that item. Recorded time is retained.
7. Use **History** and the activity log to inspect starts, pauses, completion dates, notes, and configuration changes.
8. Archive/restore tasks from Materials & notes and the Archived filter.

Dates are stored as UTC instants and displayed in the browser's time zone. Due dates are planning metadata; they do not schedule reminders. For slide/script revision, a useful step is “revise this slide and its matching speaking notes.” Use separate tasks for substantially different activities.

## Configure from a chat outside this project

Give it the standalone **AGENT.md** guide:

> Read `D:\dev\Documents\seadog\waypoint\AGENT.md` and configure Waypoint for this task. Use the materials and course/research context in this chat, create a useful checklist, and give me the task link.

The guide contains absolute-path commands, the complete task shape, verification, updates, and device handoff. A chat can stay in its original project. AGENTS.md remains the instruction file for chats working inside this repository.

The chat reads and interprets the materials with its available tools. Waypoint stores references and progress; it does not call an AI service or read the source documents itself.

```powershell
node waypoint.cjs paths
node waypoint.cjs list
node waypoint.cjs show TASK_ID
node waypoint.cjs configure 'D:\dev\GoogleDrive\projects_data\waypoint\tasks\my-task.json'
node waypoint.cjs note TASK_ID "Revisit the explanation of the results."
```

For a new task, provide id, title, project (name and kind), activity, unit, and either items or range. See examples/ or AGENT.md for complete JSON. Optional fields include notes, materials, chatUrl, and dueDate. Templates are never loaded automatically.

Keep item IDs stable. For an existing task, read show and include its current revision as expectedRevision in the input. An update may contain only changed metadata; if it supplies items, provide the full desired checklist. Recorded items cannot be removed. A new revision pass should get a new task ID. Stale changes are rejected.

Direct task link: http://127.0.0.1:4317/#TASK_ID. The sidebar can import task JSON from another chat. Personal configuration files belong in the shared tasks/ folder, outside Git.

## Storage, backup, and recovery

The authoritative state is **state.json**, saved under a local process lock with a complete recovery candidate, an in-place write, flush, and read-back verification. This avoids rename-over-existing, which failed in the Windows rclone mount cache. Interrupted writes can leave an incomplete state.json; the complete candidate remains alongside it as .state.json-<UUID>.recovery for manual recovery. Each CLI/browser transaction rereads the current file under a local process lock. Idle reads do not rewrite it. Invalid JSON and detected conflict copies are not silently reset or overwritten.

SQLite is used only in memory to reuse the tested transaction logic in normal shared mode. The app does not sync a live SQLite database or WAL sidecars. The old on-disk database and its pre-migration backup are preserved under backups/. See [SQLite's backup cautions](https://www.sqlite.org/howtocorrupt.html#_backup_or_restore_while_a_transaction_is_active) for why a live database should not be copied by a generic sync process.

**Export history** downloads readable JSON containing tasks, item durations, sessions, events, and metadata. The CLI also exports JSON or creates a consistent SQLite recovery snapshot:

```powershell
node waypoint.cjs export 'D:\dev\GoogleDrive\projects_data\waypoint\backups\history.json'
node waypoint.cjs backup 'D:\dev\GoogleDrive\projects_data\waypoint\backups\history.sqlite'
```

Neither command overwrites an existing output file. Handoff snapshots are created automatically with unique filenames. Waypoint also keeps immutable recovery snapshots in backups/automatic for task actions and about once per minute during focus. These capture proposed saves before publishing state.json; inspect them before recovery, since a failed save may also have produced a snapshot. They are retained until you choose to remove older ones. Saves are read back to verify that the mounted folder retained their contents. This does not verify cloud synchronization.

To recover JSON: stop Waypoint on every device; preserve the current state.json and any conflict copies elsewhere; restore a verified handoff/export snapshot as state.json; let Drive sync before restarting one device. Keep the displaced files until the restored history has been checked. Do not edit the current state file by hand.

To migrate a verified SQLite backup into an empty data folder, configure that folder, then run `node waypoint.cjs migrate ABSOLUTE_BACKUP.sqlite`. Migration refuses to overwrite an existing state.json and preserves the source database.

The files are plaintext. They are synced by your already-configured Drive installation; Waypoint does not authenticate to Drive or transmit files through a separate service. The local HTTP server binds only to 127.0.0.1 and never serves arbitrary data or project files.

## Timing and estimates

Only one step across the workspace runs at a time. Starting another session pauses the previous one. Viewing another task does not switch the timer.

While running, the local server checkpoints elapsed time every five seconds. Timing continues when the browser tab is hidden, throttled, or closed. Use Pause for breaks and Switch device for handoff. A 30-second server lease caps counting after computer sleep, a server crash, or a prolonged stall; it is checked before renewal, so waking the computer does not add the entire sleep interval. Restarting after lease expiry leaves the task paused.

Remaining estimate = mean time of timed completed steps × unfinished step count − time already spent on unfinished steps, clamped to zero. Untimed completions are excluded. The first two completed steps are labeled early estimates. Different types of work may vary considerably.

## Import the original page tracker

The original tool at D:\dev\GoogleDrive\UNC\847\.tool remains unchanged. Its browser storage is not automatically accessible to this server.

Open that tracker in the original browser and use its developer console:

```javascript
copy(localStorage.getItem('oral-exam-page-tracker-2026-10-13'))
```

Save the copied JSON, then use **Import task / old tracker**, or `node waypoint.cjs import-legacy SNAPSHOT.json`. For the earlier session, use the key oral-exam-page-tracker-v1. A null result means the session is absent from that browser.

Import preserves ranges/times and rejects duplicates. It uses the import date for completion because the old tracker did not record dates, and it labels that limitation in history.

## Development

```powershell
node --test tests/*.test.cjs
node --check public/app.js
```

For restricted Windows shells that report EPERM resolving D:\, use Node's --preserve-symlinks and --preserve-symlinks-main flags (or NODE_OPTIONS with those flags).

- store.cjs: task validation, timer, history, SQLite transaction model.
- portable-store.cjs: verified shared saves, local locking, handoff, state validation.
- paths.cjs: per-device configuration and shared paths.
- server.cjs and public/: HTTP and browser interface.
- waypoint.cjs: task configuration, setup, migration, export/backup CLI.
- AGENT.md: standalone external-chat handoff.
- docs/research.md: project exploration and design references.

Tests cover timing, stale changes, persistence, original tracker import, CLI operations, portable shared history, conflict preservation, and handoff shutdown. Cross-device tests simulate sequential clients; actual Google Drive replication must be confirmed through Drive on the other device.
