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

## Domain Model
- Session:
- Has `start time`, `end time`, `total duration`, an ordered list of blocks, and lap marks.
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
- User taps `End Session`.
- App closes active block, stores session, and makes it available in history.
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
- If user changes selected badge during an active rest, the change applies to next rest.
- If app goes background/foreground, timing continuity must be preserved.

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
