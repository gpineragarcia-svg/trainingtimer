---
name: launch-android-phone
description: Compile and launch the TrainingTimer mobile app on an Android phone emulator. Use when the user asks to run, launch, start, or test the app on Android emulator phone format, including phrases like "launch app", "run Android", "open emulator", or "start on phone emulator".
---

# Launch Android Phone

## Workflow
1. Plan the execution before running commands.
2. Use the repository root as working directory.
3. Run `powershell -ExecutionPolicy Bypass -File .\build\launch-android-phone.ps1`.
4. If the requested AVD differs, run:
`powershell -ExecutionPolicy Bypass -File .\build\launch-android-phone.ps1 -AvdName "<AVD_NAME>"`
5. Report whether compilation and emulator launch completed successfully.

## Expectations
- Compile and install with `expo run:android`.
- Prefer the phone AVD `Medium_Phone_API_36.1`.
- Keep behavior Android-first; do not run iOS commands.
