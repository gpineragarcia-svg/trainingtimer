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

## Change Log (Technical)
- 2026-04-26: Initial technical documentation file created.
- 2026-04-26: Added Android-first Expo/React Native/TypeScript scaffold.
- 2026-04-26: Added initial stopwatch baseline screen and Android build scripts.
