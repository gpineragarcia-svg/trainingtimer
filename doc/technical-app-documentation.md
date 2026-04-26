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
- Internal refs for start timestamp and elapsed snapshot.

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
