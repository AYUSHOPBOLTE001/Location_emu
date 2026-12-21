# PinShift

**A clean, ad-free mock GPS & route simulator for Android 8.0+ — built without clutter, accounts, or API keys.**

Most mock-location apps on the Play Store drown simple GPS testing in full-screen ads, paywalled route controls, bloated UIs, and background services that crash mid-session. **PinShift** was built to replace all of that with a fast, open-source tool you can rely on—whether you're testing location-aware Android apps from your desk or simulating realistic movement along real streets.

> **[Download Latest Debug APK (`PinShift-debug.apk`)](https://github.com/AYUSHOPBOLTE001/Location_emu/releases/latest/download/PinShift-debug.apk)**  
> Android 8.0+ (API 26+) · No Ads · No Analytics · No Accounts · No API Keys

---

## Why PinShift?

- **Zero ads, zero paywalls:** Multi-stop routing, route alternatives, loop playback, and live speed changes are all built in and unlocked out of the box.
- **No sudden provider dropouts:** Playback runs inside a dedicated Android foreground service with a partial wake lock, persistent notification controls, and clean test-provider teardown when stopped.
- **Lightweight & private:** Under the hood it pairs a minimal native Kotlin service with a local dark-themed Leaflet map UI—no background location permissions, no tracking SDKs, and no sign-in required.

---

## Features

### 4 Simulation Modes & Real Street Routing
- **Fixed:** Hold a single mock GPS pin indefinitely at any location.
- **Walk, Cycle, and Drive:** Generate real street and path routes via Valhalla (`pedestrian`, `bicycle`, and `auto` profiles) with mode-tailored speed sliders:
  - **Walk:** 1–8 km/h (default 5 km/h)
  - **Cycle:** 1–40 km/h (default 18 km/h)
  - **Drive:** 1–150 km/h (default 50 km/h)

### Multi-Stop Waypoints & Segment-Level Control
- **Flexible pin placement:** Set **A** (Start) and **B** (Destination) by tapping the dark-mode map, searching addresses, or picking saved places. Drag pins directly on the map to fine-tune positions, or tap the swap button to reverse `A ↔ B` along with all intermediate stops.
- **Up to 8 intermediate stops:** Insert numbered pass-through waypoints (`1`–`8`) before **B**, reorder them up or down, or remove stops cleanly.
- **Alternative routes & per-segment paths:** View up to 3 route choices as clickable lavender paths on the map, or open **Route** to inspect and swap alternative paths for any individual segment (`A → 1`, `1 → 2`, etc.).

### Continuous Circuit Looping
- Toggle **Loop** to automatically route a return leg from **B** back to **A** and repeat the circuit continuously—without firing extra routing requests on each lap.
- The live HUD badge tracks your active lap and next target (for example, `Drive · Lap 2 → 1`).

### Live Playback & Mid-Trip Rerouting
- **On-the-fly speed control:** Adjust speed anytime from `1` to `150 km/h` while a simulation is running—no restart needed.
- **Pause, resume, or hold:** Pause and resume at your exact simulated coordinates. With Loop off, arriving at **B** cleanly holds the destination fix.
- **Edit routes while moving:** Tap **Route** during live playback to hold your mock GPS at your current simulated position as the new **A**, change **B**, reorder stops, switch paths, or toggle looping. Tap **Apply route** to transition immediately, or **Cancel** to keep your previous route and progress untouched.
- **Smart camera controls:** Follow the live marker automatically, drag the map freely to inspect ahead, tap the crosshair to snap back to following, or tap the frame button to fit the entire route on screen.

### Place Search, Starred Locations & Local History
- **Typeahead & full search:** Live autocomplete suggestions via **Photon** (after 3 characters, biased toward the map center) and full place lookups via **Nominatim**, both cached locally to keep requests fast.
- **Starred places & recents:** Save and rename custom places (like `Home` or `Office`) and quickly reuse your 12 most recent selections—all stored locally in app storage.

### Resilient Foreground Service & Clean Privacy
- **Smooth GPS injection:** Updates Android's `LocationManager` test provider every `500 ms` while moving (`1000 ms` when paused/holding) with interpolated coordinates, calculated bearing/heading, and speed in m/s.
- **Great-circle math:** Distance and heading interpolation handle zero-length tracks, duplicate points, and `±180°` antimeridian crossings cleanly.
- **Persistent notification & safety timeout:** Stop playback anytime from the app or directly from the notification's **Stop** action. Sessions auto-stop after **6 hours** and cleanly remove the mock test provider.
- **Optional foreground-only device fix:** The crosshair button requests a single foreground fix only when tapped while idle (ignoring stale or mock fixes). No `ACCESS_BACKGROUND_LOCATION` permission is ever requested.

---

## Quick Start (Try Your First Route)

1. **[Download the PinShift debug APK](https://github.com/AYUSHOPBOLTE001/Location_emu/releases/latest/download/PinShift-debug.apk)** on Android 8.0 or newer and open it to install (allow installation from your file manager if prompted). You can also [build from source](#build-from-source) below.
2. Enable **Developer options** by going to **Settings → About phone** (or **Software information**) and tapping **Build number** seven times.
3. Turn on device **Location**. Then go to **Settings → Developer options → Select mock location app** and choose **PinShift** (tapping the gear icon in PinShift takes you straight there). Allow notifications if prompted so the **Stop** shortcut works.
4. Pick **Fixed** for a single pin, or **Walk / Cycle / Drive** for a route. Tap **A** to search or tap the map to drop it (setting **A** automatically activates **B**). Drag pins to adjust them, tap the star icon to save a named place, or open **Places** to reuse saved/recent spots.
5. Check the blue route preview, total distance, and estimated time. Adjust the speed slider, then tap **Start simulation**. Tap the chevron next to the summary to collapse or expand controls while previewing or moving.
6. Use **Pause** to hold your current coordinates, **Route** to edit your path mid-trip, or **Stop GPS** (in the app or notification) to restore the normal device GPS provider.
   - *Note:* If playback is ever killed unexpectedly by the OS, clear the mock location app selection in Developer options. Some third-party apps cache their last known location until a fresh real fix arrives.

---

## Route Controls in Detail

- **Switching alternatives:** In **Walk**, **Cycle**, or **Drive**, tap **Route** after setting **A** and **B** (or tap any lavender path directly on the map). The active selected path turns blue.
- **Intermediate stops:** Open **Route → Add stop** to insert up to 8 numbered waypoints before **B** from search, map tap, or saved places. Use the up/down arrows to reorder stops, `×` to remove one, or tap any individual leg under **Check paths by segment** to request alternative paths for that segment alone.
- **Looping:** Toggle **Loop** inside **Route** to close the circuit from **B** back to **A**. Once loaded, repeating laps run locally without extra routing requests.
- **Mid-trip edits:** Tapping **Route** while moving freezes your simulated GPS at your current point as **A**. After adjusting stops or paths, tap **Apply route** to continue from there—or **Cancel** to restore the original route, elapsed distance, and pause state.

---

## Known Limitations & Honest Notes

- Android flags simulated coordinates as mock locations (`isFromMockProvider`), so apps that explicitly reject mock providers may ignore them.
- PinShift simulates GPS coordinates, speed, and bearing only—it does not emulate physical step sensors or accelerometer/gyroscope motion.
- Aggressive OEM battery savers can suspend background services on some phones; disabling battery optimization for PinShift helps for long routes.
- Testing so far has primarily been on the Android emulator. Tried PinShift on a physical phone? **[Open an issue](https://github.com/AYUSHOPBOLTE001/Location_emu/issues)** with your device model, Android version, and route mode!

---

## Architecture, Data & Services

PinShift keeps its footprint small by combining a native Kotlin Android layer (`Main.kt`, `Simulation.kt`, `Track.kt`, `DeviceFix.kt`) with a self-contained WebView UI (`index.html`, `app.js`, `app.css`) served over `appassets.androidplatform.net` under a strict Content-Security-Policy (`allowBackup="false"`, `usesCleartextTraffic="false"`).

- **Local storage only:** Saved places, recent selections (up to 12), search query cache (up to 25), and your last route stay inside private app storage. Clear app data to wipe everything.
- **External OpenStreetMap services (light personal use):**
  - **Map tiles:** OpenStreetMap (`tile.openstreetmap.org`) rendered via bundled **Leaflet 1.9.4** (dark-styled via CSS).
  - **Typeahead suggestions:** **Photon** (`photon.komoot.io`) receives partial queries (3+ chars) and current map center after a brief typing pause.
  - **Full search:** **Nominatim** (`nominatim.openstreetmap.org`) handles submitted searches.
  - **Routing:** **Valhalla** (`valhalla1.openstreetmap.de`) calculates paths from selected pins/stops and travel mode.
- **Bundled licenses:** Material Design Icons (Apache 2.0) in [`src/main/assets/material-LICENSE`](src/main/assets/material-LICENSE) and Leaflet 1.9.4 in [`src/main/assets/package/LICENSE`](src/main/assets/package/LICENSE). Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

---

## Build from Source

Requires **JDK 21**, **Android SDK 36**, and `ANDROID_HOME` pointing to your SDK directory.

```bat
gradlew.bat testDebugUnitTest assembleDebug
```

- **Unit tests:** [`src/test/java/TrackTest.kt`](src/test/java/TrackTest.kt) verifies fixed pins, corner bearings, haversine distances, `±180°` longitude wrapping, and seam-preserving loop transitions.
- **Output APK:** `build/outputs/apk/debug/PinShift-debug.apk` *(updates over an existing install require the same signing key)*.
