# Using Waypoint

Waypoint keeps a task's checklist, focus time, notes, and activity history together. You can manage tasks directly in the browser; using a chat to prepare a task is optional.

## Open your workspace

Run **Open Waypoint.cmd** and open [Waypoint](http://127.0.0.1:4317). This installation stores history in `D:\dev\Documents\seadog\waypoint\data`. The launcher reuses a running server.

After UI updates, refresh the browser to load the new controls. If the page reports that it is disconnected, reopen the launcher. Closing a browser tab does not stop a running focus timer.

## Create and find tasks

Choose **New task** and enter a task name, project name and type, activity, and unit. Use a numbered range for consecutive pages or slides, or select a checklist and enter one step per line. Numbered ranges include both endpoints. Add materials as `label | path or URL`, one per line. A target date and chat link are optional.

The sidebar groups tasks by project. Search matches task names, project names, and activities. Filters work within the selected project and search:

- **Active tasks**: unfinished tasks that are not archived, including tasks ready to start.
- **All tasks**: every task, including completed and archived tasks.
- **Archived**: archived tasks only.
- **History**: tasks of every status, with the activity log selected.

A task link selects the task and clears project and search restrictions. Deleted tasks no longer have a workspace entry.

## Focus and record progress

**Start focus** or **Resume focus** times the next unfinished step. Each unfinished checklist row also has a **Focus** button for selecting that particular step. The currently timed row shows an **In focus** badge.

Only one step can run across the workspace. Starting another pauses the previous one; simply viewing another task does not change the timer.

Use **Finished this…** to complete the timed step and automatically begin the next unfinished step. **Mark done** and checklist completion buttons also work without starting a timer. Reopening a completed step retains its recorded time and completion history; it does not start timing automatically.

Use **Pause** for breaks. Timing continues while the computer is awake and the server is running, even when the browser is closed or another application is in use. A server lease limits counting after sleep or a stalled server. See [timing and estimates](../README.md#timing-and-estimates) for details.

Dates display in the browser's time zone. Target dates are planning information, not reminders.

## Edit a task

Choose **Edit task** to change its name, project, activity, unit, notes, materials, or target date. The editor remains available after work starts.

For an existing checklist:

- Edit a step's label directly.
- Use the up/down buttons to reorder it.
- Choose **Add step** to append a new step.
- Use **Remove** for a step that has no completion, elapsed time, or recorded focus session.

Progress and item notes stay attached to the same step when it is renamed or moved. A step with recorded work cannot be removed, even after its completion is reopened. Create a new task for another reading or revision pass rather than repurposing an old recorded step.

Save applies the draft; Cancel or Escape discards it before saving begins. While a save is in progress, controls indicate that the app is saving and prevent duplicate submissions.

If another tab or chat changes the task during editing, Waypoint rejects the stale save. **Discard draft and load latest task** explicitly discards your draft and opens the current version. Reapply the intended changes there.

## Archive, restore, or delete

Open **More actions** beside Edit task. Infrequent actions are kept in this dropdown, away from the focus and completion buttons. Escape or a click outside closes the dropdown.

| Action | Result | Reversible in the app? |
| --- | --- | --- |
| Archive task | Stops that task's timer and moves it out of Active tasks; retains all history | Yes, with Restore task |
| Restore task | Makes an archived task available again; does not start its timer | Yes, by archiving again |
| Delete task… | Opens a confirmation; confirming removes the task and its workspace history and stops its timer | No |

The delete confirmation names the task and explains that its progress, focus sessions, notes, and activity log will be removed. **Cancel** is initially focused. Cancel or Escape dismisses the confirmation before deletion begins. You must choose **Delete task and history** to submit the deletion.

If the task changes while confirmation is open, deletion is rejected. Cancel, review the updated task, and open Delete again. Deleting one task does not stop another task's timer.

Deletion removes the task from the current workspace and subsequent exports. Existing backups, previous exports, task configuration JSON files, and referenced source documents remain on disk. It is not a secure erasure of those separate files. Importing an old configuration can create a task again; it does not restore that task's deleted progress. Workspace snapshot recovery is described in the [README](../README.md#storage-backup-and-recovery).

## Notes, materials, and interaction cues

**Materials & notes** shows the task's notes, source references, dates, and chat link. Web links open their destinations; local paths can be copied into File Explorer. **Activity log** shows the task's history and lets you add a contextual note.

Actions use buttons with visible boundaries. Primary focus actions are filled; ordinary actions are outlined; destructive actions are red. Links to other destinations remain links. Selected filters and checklist states are exposed to assistive technology. Buttons have keyboard-focus indicators, and action results appear in the status banner.

The layout adapts to narrower windows, including larger checklist touch targets and wrapping task controls. Import and Switch device remain accessible at tablet and phone widths.

## Common questions

- **Where did an archived task go?** Choose Archived or All tasks, then check the project and search filters.
- **Why is Remove disabled for a step?** That step has recorded work. Its history is protected from accidental removal.
- **Why does Delete require confirmation again?** The task changed after the confirmation opened. Review the latest state before deleting it.
- **Why are the new buttons missing?** Refresh the page. Server-code changes also require a server restart; frontend changes load on refresh.
- **Why is the estimate unavailable?** Complete a timed step first. Untimed completions do not establish a reading or working pace.
- **Does Switch device sync my files?** No. It pauses, saves a snapshot, and stops the server. This installation uses local storage; optional synchronization must be configured separately.
