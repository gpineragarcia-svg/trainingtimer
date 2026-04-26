# TrainingTimer Development Plan (Android-first)

## Scope
- Build and publish an Android gym training timer app first.
- Keep architecture ready for future iOS support without implementing iOS delivery now.

## Assumptions
- Primary target devices are Android phones.
- Initial release focuses on stopwatch and interval timing core flows.
- UI direction is inspired by `mokups/ui-sample.jpg` and can evolve.

## Phase 0: Foundation (Current)
- Project scaffold with Expo + React Native + TypeScript.
- Android-first build scripts and EAS profiles.
- Baseline technical and functional documentation.

## Phase 1: Product Definition
- Finalize MVP feature list and acceptance criteria.
- Define timer domain model (stopwatch, intervals, rounds, rest).
- Confirm navigation and core screen map.
- Produce first functional specification baseline for MVP.

## Phase 2: Core Timer Engine
- Implement robust timer state machine for:
- start/pause/resume/reset
- foreground/background behavior
- lap/split support (if in MVP)
- Add unit tests for timer logic and edge cases.

## Phase 3: Main UI and UX
- Implement stopwatch main screen aligned with target visual style.
- Build interval setup and run screens.
- Add haptics/sound cues (optional per MVP scope).
- Validate accessibility basics (contrast, touch targets, labels).

## Phase 4: Persistence and History
- Persist settings and routines locally.
- Store session results and basic history view.
- Define migration strategy for local data model changes.

## Phase 5: Quality and Release Readiness
- Add integration and smoke test checks for critical flows.
- Run performance and battery sanity checks.
- Prepare Android signing, versioning, and release notes.
- Build Play Store listing assets and publish checklist.

## Phase 6: Android Launch
- Internal test release.
- Closed test rollout.
- Production rollout with monitoring plan.

## Future Phase: iOS Enablement
- Activate iOS build pipeline and signing.
- Resolve platform-specific behavior gaps.
- Prepare App Store submission assets and process.

## Deliverables by Phase
- Phase 1: MVP spec and acceptance criteria.
- Phase 2: Tested timer engine module.
- Phase 3: Production-ready main flows UI.
- Phase 4: Local persistence and history.
- Phase 5: Release package and QA evidence.
- Phase 6: Published Android version.

## Tracking and Update Rule
- This plan must be updated before starting any task that changes scope, priorities, or delivery order.
