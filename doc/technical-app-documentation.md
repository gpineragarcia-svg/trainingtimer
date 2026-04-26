# Technical App Documentation

## Purpose
This document explains how the application is implemented from a technical perspective.

## Architecture Overview
- Technology stack: Expo + React Native + TypeScript.
- Current app shape: single-screen stopwatch baseline (`App.tsx`) used as UI and logic seed.
- Design direction: dark theme with orange accent inspired by `mokups/ui-sample.jpg` (reference only, not final design).

## Project Structure
- `/source/training-timer-mobile` contains the mobile app project.
- Entry points: `index.js` and `App.tsx`.
- Config files:
- `app.json` for Expo app metadata and Android package name.
- `eas.json` for Android cloud build profiles.
- `tsconfig.json` for strict TypeScript settings.

## Build and Tooling
- Package manager: npm.
- Core scripts:
- `npm run start`
- `npm run android`
- `npm run build:android:preview`
- `npm run build:android:production`
- Repository build helpers:
- `/build/setup-mobile-project.ps1`
- `/build/run-android.ps1`
- `/build/build-android.ps1`
- `/build/launch-android-phone.ps1` (compile + launch on phone emulator)

## Data Model
- Not implemented yet.
- Initial stopwatch state model:
- `isRunning: boolean`
- `elapsedMs: number`
- `lapMarks: number[]` (absolute timestamps within current session)
- `restElapsedMs: number`
- `selectedRestSeconds: number | null` (nullable selection)
- `restMode: "none" | "manual" | "auto"`
- Internal refs for start timestamp and elapsed snapshot.
- Target session persistence model includes:
- Session metadata (`start`, `end`, `totalDuration`)
- Ordered blocks (`training`/`rest`)
- Lap marks (absolute timestamp + lap delta)

## Platform Notes (Android/iOS)
- Phase 1 scope is Android-only development and testing.
- iOS support is intentionally deferred.
- Current EAS configuration includes Android build profiles only.
- Standard launch target is phone emulator `Medium_Phone_API_36.1`.
- Repository skill available at `/.codex/skills/launch-android-phone`.
- Launch workflow is non-interactive:
- Ensures Java 17 (`JAVA_HOME`) automatically.
- Restarts and starts Metro on fixed port `8081`.
- Runs Android build/install with `expo run:android --no-bundler`.

## Change Log (Technical)
- 2026-04-26: Initial technical documentation file created.
- 2026-04-26: Added Android-first Expo/React Native/TypeScript scaffold.
- 2026-04-26: Added initial stopwatch baseline screen and Android build scripts.
- 2026-04-26: Added phone-emulator launch workflow and local `launch-android-phone` skill.
- 2026-04-26: Fixed Android Gradle compatibility in `android/app/build.gradle` for current RN/Expo setup by removing unsupported `enableBundleCompression`.
- 2026-04-26: Hardened launch script to avoid interactive Metro prompts (fixed Metro port + Java 17 autodetection).
- 2026-04-26: Fixed runtime startup error by adding missing Expo native modules (`expo-asset`, `expo-constants`).
- 2026-04-26: Reworked central timer dial UI with 60-second graduation ring and moving analog hand synced to elapsed time.
- 2026-04-26: Moved graduation labels outside the dial ring to prevent overlap with tick marks.
- 2026-04-26: Updated dial labels to show `0` instead of `60` and emphasized quarter marks (`0`, `15`, `30`, `45`) with distinct typography/color.
- 2026-04-26: Changed quarter-mark dial labels (`0`, `15`, `30`, `45`) to yellow.
- 2026-04-26: Added five rest badges (`30s`, `45s`, `60s`, `90s`, `120s`) below lap counters and above the central dial, including visual selected state.
- 2026-04-26: Added header buttons `Nueva sesion` and `Hostorico` in the main screen.
- 2026-04-26: Replaced `Nueva sesion`, `Historico`, and `Reset` text buttons with icon-only buttons.
- 2026-04-26: Replaced package-based icon usage with glyph-based icon buttons to avoid dependency instability.
- 2026-04-26: Fixed Android Kotlin build break by pinning `expo-font` to SDK-53-compatible version (`~13.3.2`).
- 2026-04-26: Updated header title to `Training Timer`, reordered header icon buttons (`Historico` then `Nueva sesion`), and added Android status-bar top inset padding to prevent overlap.
- 2026-04-26: Added lap-mark icon button in bottom controls and wired lap mark capture state for active sessions.
- 2026-04-26: Updated lap-mark button icon to flag style.
- 2026-04-26: Replaced central `Play/Pause` text with icon-only controls.
- 2026-04-26: Updated pause icon to match play visual style using custom drawn bars.
- 2026-04-26: Replaced lap counters row with a single compact "current rest" timer below the total session timer.
- 2026-04-26: Added lap row under the current rest timer, showing `LAST` and `CURRENT` lap durations.
- 2026-04-26: Reordered mid-section layout to: rest timer -> rest badges -> lap row.
- 2026-04-26: Updated session data model definition to include lap marks as persisted session data.
- 2026-04-26: Added full secondary dial graduation (micro-ticks across the complete circle) without adding numeric labels.
- 2026-04-26: Increased micro-tick contrast/thickness/length so full dial graduation is visually explicit.
- 2026-04-26: Removed secondary discontinuous micro-tick ring from the dial per UI refinement.
- 2026-04-26: Removed intermediate dial ring; central control now sits directly on the main dial.
- 2026-04-26: Removed the dial graduation ring (tick marks) to eliminate the discontinuous-line circle.
- 2026-04-26: Corrected dial label anchoring so `0/15/30/45` and minor labels are radially centered with consistent spacing.
- 2026-04-26: Applied fine label alignment biases and centered label slots to correct residual `15/45` and `0/30` spacing imbalance.
- 2026-04-26: Increased vertical spacing between rest badges and lap counters (`LAST`/`CURRENT`) for improved separation.
- 2026-04-26: Extended analog hand length to reach the outer edge of the dial.
- 2026-04-26: Implemented rest badge selection as optional single-select (zero or one selected).
- 2026-04-26: Implemented dual rest behavior:
- Auto rest when badge is selected (no center button, auto resume at target).
- Manual rest when no badge is selected (center `Play` visible, user-driven resume).
- 2026-04-26: Grouped rest badges inside a dedicated rest-time panel with clear visual labeling.
- 2026-04-26: Added i18n resource layer with English-named keys and translation catalogs for `en` and `es`.
- 2026-04-26: Wired main screen labels/accessibility strings to i18n translations (default locale: `es`).
- 2026-04-26: Changed locale bootstrap to system language resolution with fallback to English when unsupported.
