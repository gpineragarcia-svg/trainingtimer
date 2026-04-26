# Functional Specification

## Purpose
This document defines the app functionality from the user perspective.

## Product Goal
- Provide an Android-first gym timer app to track complete workout sessions.
- A session includes both training time and rest time.
- A session also includes lap marks recorded by the user.
- iPhone release is a future phase.

## Functional Scope (MVP)
- Start a session.
- Pause and resume training.
- End a session.
- Track total session time including rests.
- Automatically track rest blocks when paused.
- Configure five quick rest presets (badges).
- Name training blocks.
- Record laps within the session timeline.
- Save session history.
- Persist session history locally on device.

## Domain Model
- Session:
- Has `start time`, `end time`, `total duration`, an ordered list of blocks, lap marks, and a session name.
- Session name is the date+time when training started (first `Play` event of that session).
- Block:
- Type is `training` or `rest`.
- Has `start time`, `end time`, `duration`.
- Training block:
- Can be named by the user (example: `Leg workout`, `Arm workout`).
- Rest block:
- Created automatically when user pauses.
- Uses selected rest badge as target duration.
- Stores real elapsed rest duration.
- Lap mark:
- Recorded manually by the user during a session.
- Stores absolute session timestamp and lap duration since previous lap.

## Main User Flows
- User opens app and sees main timer screen.
- User taps `Start Session`.
- App starts a new session and first training block.
- User taps `Pause`.
- App closes current training block and starts a rest block with selected badge duration.
- App counts down rest and notifies when it ends.
- User taps `Resume`.
- App closes rest block and starts next training block.
- User repeats pause/resume as needed.
- User can tap lap button during session to add lap marks.
- User taps `New Session`.
- App asks whether to save the current session.
- If user selects `Cancel`, user stays in current session without changes.
- If user selects `Save`, current session is stored and a new session starts.
- If user selects `Don't save`, current session is discarded and a new session starts.
- After starting a new session from this flow, timer remains stopped until user presses `Play`.
- User taps `End Session`.
- App closes active block, stores session, and makes it available in history.
- User taps `History`.
- App navigates to history screen and shows all stored sessions.
- User taps one session from history list.
- App opens session detail screen with graphical view (pie chart) of session distribution by training and rest blocks.
- Session detail also shows a summary list where each line is the training duration between rests.
- User opens session details screen.
- User names training blocks from that screen.

## Rest Presets (Badges)
- Default badges:
- `30s`, `45s`, `60s`, `90s`, `120s`.
- Badge selector is shown under timer counters.
- User can change these five values in options screen.
- Selected badge applies to the next rest countdown.
- All badges may be unselected.
- At most one badge can be selected at a time.

## Behavioral Rules
- Total session timer always includes both training and rest.
- Lap marks are part of the session and must be stored with it.
- A session is not stored until `End Session` is executed.
- If one rest badge is selected:
- On `Pause`, app enters rest mode and hides the center `Play` button.
- Rest timer runs automatically for selected badge duration.
- At rest end, app automatically resumes normal training timer flow.
- If no rest badge is selected:
- On `Pause`, app enters rest mode and shows center `Play` button.
- Rest timer runs with undefined duration.
- Rest ends only when user presses `Play`.
- If a rest badge is selected and user changes to another badge during active auto-rest:
- The active rest duration target is updated immediately.
- Dial inner circle shows green progress based on remaining rest time.
- If all badges are deselected during active auto-rest:
- App switches current rest to manual mode.
- Center `Play` button appears.
- Even if a badge is selected again, current rest remains manual until user presses `Play`.
- If app goes background/foreground, timing continuity must be preserved.
- If user minimizes the app and later returns, active training/rest timers must reflect real elapsed time while app was in background.
- If user navigates to another app screen and returns to timer screen, current timer state must be restored (running state, elapsed times, rest mode, selected badge, and laps).
- `New Session` always asks whether to save current session first.
- After choosing `Save` or `Don't save`, a new session starts in stopped state.
- Choosing `Cancel` keeps the current session unchanged.
- When saving a session, the saved session name is derived from training start date/time.

## Screens (MVP)
- Main Timer Screen:
- Session total timer.
- Current block timer and state.
- Rest badges.
- Actions: `Start Session`, `Pause`, `Resume`, `End Session`.
- Session Blocks Screen:
- List of blocks in active or saved session.
- Edit training block names.
- Lap marks must also be visible in session details.
- Options Screen:
- Configure five rest badge values.
- History Screen:
- Saved sessions list and session detail navigation.
- Current implementation shows saved sessions list (name/date-time, total time, lap count).
- Saved sessions are loaded from local SQLite storage.
- Session detail currently includes pie chart visualization based on lap-derived time segments.
- Session detail currently includes pie chart visualization based on training/rest blocks.
- Session detail includes summary lines for each training segment between rests.

## Non-Goals (MVP)
- iOS release pipeline.
- Cloud sync.
- Social features.
- Wearables integration.

## Change Log (Functional)
- 2026-04-26: Initial functional specification file created.
- 2026-04-26: Added Android-first scope and baseline stopwatch behavior.
- 2026-04-26: Added session-based model, rest preset behavior, naming flow, and MVP screens.
- 2026-04-26: Updated session model to include lap marks as first-class session data.
- 2026-04-26: Added explicit rest-mode behavior for selected vs unselected rest badge cases.
- 2026-04-26: Added live auto-rest duration update on badge change, inner-dial green remaining-time progress, and auto->manual rest transition when all badges are deselected.
- 2026-04-26: Added continuity requirements for app minimize/background and in-app screen navigation return.
- 2026-04-26: Added `New Session` confirmation flow with `Save`/`Don't save`; both branches start a new session immediately.
- 2026-04-26: Updated `New Session` flow to include `Cancel`; `Save` and `Don't save` start a new stopped session.
- 2026-04-26: Defined session naming rule as training-start timestamp (first `Play` of session).
- 2026-04-26: Added history navigation and history list screen showing all stored sessions.
- 2026-04-26: Switched session persistence from runtime memory to local SQLite storage.
- 2026-04-26: Added history session detail screen with pie chart visualization (lap segments + final segment).
- 2026-04-26: Updated history detail pie chart to use training/rest blocks and added training-between-rests summary list.
