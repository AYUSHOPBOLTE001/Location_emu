# Contributing to PinShift

Start with [the build instructions](README.md#build). Use a short-lived branch and keep each pull request focused on one change.

## Where to make a change

| Area | Files | What to check |
| --- | --- | --- |
| Map and settings | `src/main/assets/app.js`, `app.css`, `index.html` | Check both themes and the smallest screen you support. |
| Android integration | `Main.kt`, `DeviceFix.kt` | Keep external pages outside the WebView. Test denied permissions. |
| Route geometry | `Track.kt` | Check repeated points, corners and the date line. |
| Timers and traffic | `Journey.kt` | Test waits, the last lap and elapsed time with seeded randomness. |
| GPS playback | `Simulation.kt` | Check pause, background playback and provider cleanup. |

Kotlin sources live in `src/main/java/app/pinshift/`. The map uses latitude and longitude in that order. Journey distances are cumulative metres. The speed control uses km/h and Android receives metres per second.

## Before submitting

- Run `node ui-checks.cjs` and `./gradlew testDebugUnitTest assembleDebug` (use `.\gradlew.bat` on Windows).
- For playback changes, select PinShift through Android Developer options on a test device. Start a route, pause it, resume it and stop from the notification. Confirm that normal location updates resume.
- Describe what changed and which Android versions you tested. Use public landmarks in screenshots and reports. Remove personal locations and identifiers.
- Keep signing keys, generated APKs and local SDK settings out of commits.
