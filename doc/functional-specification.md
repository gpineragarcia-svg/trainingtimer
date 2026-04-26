# Functional Specification

## Purpose
This document defines the app functionality from the user perspective.

## Product Goal
- Gym workout timer with Android-first launch.
- iPhone publication is a future phase.

## Core Features
- Stopwatch start/pause.
- Stopwatch reset to zero.
- High-contrast live elapsed time display (minutes, seconds, milliseconds).
- Visual style aligned with provided mockup reference (dark + orange accent).

## User Flows
- User opens app and sees stopwatch screen.
- User taps `PLAY` to start counting.
- User taps `PAUSE` to stop counting while keeping elapsed value.
- User taps `RESET` to return to `00:00.000`.

## Functional Rules
- The primary timer updates continuously while running.
- Reset always stops the stopwatch and clears elapsed time.
- Initial implementation targets Android behavior and validation only.

## Future Features
- Workout interval mode (work/rest rounds).
- Saved presets and custom routines.
- Session history and performance tracking.
- iOS release support.

## Change Log (Functional)
- 2026-04-26: Initial functional specification file created.
- 2026-04-26: Added Android-first scope and baseline stopwatch behavior.
