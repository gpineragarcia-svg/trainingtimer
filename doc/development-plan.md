# TrainingTimer Development Plan (Android-first)

## Scope
- Build and publish an Android gym training timer app first.
- Keep architecture ready for future iOS support without implementing iOS delivery now.

## Assumptions
- Primary target devices are Android phones.
- Initial release focuses on session timing with training/rest blocks.
- UI direction is inspired by `mokups/ui-sample.jpg` and can evolve.

## Execution Plan

## Phase 0: Foundation (Done)
- Expo + React Native + TypeScript scaffold.
- Android emulator launch workflow.
- Baseline project documentation.

## Phase 1: Core Session Engine
- Build session state machine (`idle`, `training`, `rest`, `ended`).
- Implement block tracking with timestamps and durations.
- Implement lap mark tracking with absolute timestamp and lap delta.
- Implement pause/resume transitions that create rest/training blocks correctly.
- Add timer continuity for app background/foreground.

## Phase 2: Main Timer UX
- Implement main screen actions:
- `Start Session`, `Pause`, `Resume`, `End Session`.
- Render session total timer and current block timer.
- Implement default rest badges:
- `30s`, `45s`, `60s`, `90s`, `120s`.
- Start rest countdown on `Pause` using selected badge.
- Trigger notification/sound when rest countdown reaches zero.

## Phase 3: Naming and Session Details
- Implement session detail screen with ordered blocks.
- Allow user to edit training block names.
- Add direct access button from main screen to block naming/detail screen.

## Phase 4: Settings and Persistence
- Implement options screen to configure the five rest badges.
- Persist settings locally.
- Persist completed sessions locally.
- Implement history list and history detail view.

## Phase 5: Stabilization and Android Release Prep
- Unit tests for state machine and timer math.
- Smoke tests for critical flows.
- Performance and battery sanity pass.
- Internal Android build for validation.

## Phase 6: Post-MVP Device Integrations (Future)
- Add Android home-screen widget to display current timer state.
- Add widget controls to start/pause/resume session and mark lap.
- Add wearable notification flow so rest-end alerts can be mirrored to smartwatch.
- Ensure widget and wearable alerts stay in sync with in-app timer state.

## Prioritized Backlog (MVP)

## P0 Stories
- `TT-001` Start and end session.
- Acceptance:
- User can start a new session from idle.
- User can end an active session.
- Session is stored only after ending.

- `TT-002` Session total includes rest and training.
- Acceptance:
- Total session timer runs across training and rest.
- Total equals sum of all session blocks.

- `TT-003` Pause creates rest block, resume creates training block.
- Acceptance:
- Pressing pause closes training block and opens rest block.
- Pressing resume closes rest block and opens training block.

- `TT-004` Rest badges default and selection.
- Acceptance:
- App shows `30s`, `45s`, `60s`, `90s`, `120s`.
- User can select one badge as active target.

- `TT-005` Rest countdown + end alert.
- Acceptance:
- On pause, countdown starts with selected badge duration.
- On zero, app emits visible/audible alert.
- User can continue and real rest time keeps counting.

- `TT-006` Save session with blocks.
- Acceptance:
- Stored session contains ordered blocks with type/duration.
- Rest blocks are marked as rest.
- Training blocks are marked as training.
- Stored session contains lap marks with absolute timestamp and lap duration.

## P1 Stories
- `TT-007` Name training blocks.
- Acceptance:
- User can edit training block names in session detail view.
- Names are persisted with session data.

- `TT-008` Access button to training naming flow.
- Acceptance:
- Main screen includes a button to open session detail/naming view.

- `TT-009` Configure rest badges in options.
- Acceptance:
- User can change all five preset values.
- New values persist and are used in next rests.

- `TT-010` Session history.
- Acceptance:
- User can see list of completed sessions.
- User can open a session and inspect blocks and lap marks.

## P2 Stories
- `TT-011` Background/foreground robustness.
- Acceptance:
- Timer remains consistent after app pause/resume.

- `TT-012` Basic analytics summary per session.
- Acceptance:
- Session detail shows total training and total rest durations.

## P3 Stories (Future)
- `TT-013` Android timer widget.
- Acceptance:
- User can add widget to Android home screen.
- Widget shows live session status (running/rest/paused) and main elapsed time.
- Widget actions can control session (`Start/Pause/Resume`) and trigger lap mark.

- `TT-014` Rest-end notification to smartwatch.
- Acceptance:
- When rest finishes, app emits Android notification suitable for wearable relay.
- User receives the rest-end alert on paired smartwatch when available.
- Notification behavior is configurable in settings (enabled/disabled).

## Definition of Done (Feature Level)
- Functional behavior matches acceptance criteria.
- Technical documentation updated in `/doc/technical-app-documentation.md`.
- Functional documentation updated in `/doc/functional-specification.md`.
- Manual Android verification completed on phone emulator.
- No blocking runtime errors in app startup logs.

## Tracking and Update Rule
- This plan must be updated before starting any task that changes scope, priorities, or delivery order.
