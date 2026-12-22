# 📍 PinShift 1.5

Test a location on Android or play back a trip along real streets. Pick places by name or drop pins on the map. **No ads, account, root access or personal API key required.**

[Install](#install) · [First trip](#first-trip) · [Route controls](#routes) · [Build from source](#build)

| Cobalt Dark | Cobalt Light | Playback options |
| --- | --- | --- |
| ![Route preview in dark mode](docs/DarkRoute.png) | ![Route preview in light mode](docs/LightRoute.png) | ![Loop, traffic and wait controls](docs/PlaybackOptions.png) |

<a id="install"></a>
## 📲 Install on Android 8.0 or newer

1. **Get the APK.** Look under **Assets** in [GitHub Releases](https://github.com/AYUSHOPBOLTE001/Location_emu/releases) for `PinShift-v1.5.apk`. If there’s no APK attached, [build it from source](#build). The source ZIP can’t be installed directly.
2. **Install it.** Open the trusted APK in Files on your phone. If prompted, allow that app to install unknown apps, tap **Install**, then turn that permission back off.
3. **Enable Developer options.** Open **Settings → About phone** and tap **Build number** seven times. Some phones list it under **Software information**.
4. **Select PinShift.** Turn on device **Location**. In **Developer options → Select mock location app**, choose **PinShift**. You can also open Developer options from the gear in PinShift.
5. **Allow notifications** to see wait countdowns and stop playback from the notification shade.

**Updating?** Install over the existing app if both APKs use the same signing key. If Android reports a signature conflict, use a matching build to keep your data. Uninstalling clears your saved places and history.

<a id="first-trip"></a>
## 🚀 Try your first trip

| Mode | Best for | Default | Speed range |
| --- | --- | --- | --- |
| 📌 Fixed | Hold one pin | Stationary | — |
| 🚶 Walk | Pedestrian paths | 5 km/h | 1–8 km/h |
| 🚲 Cycle | Bicycle routes | 18 km/h | 1–40 km/h |
| 🚗 Drive | Roads and simulated traffic | 50 km/h | 1–150 km/h |

1. Choose **Walk**. Search for a place or tap the map to set the green **A** pin. PinShift selects **B** next. Pick a destination for the coral pin. For **Fixed**, choose just one point.
2. Drag either pin to fine-tune it. Check the blue route, distance and estimated time. Adjust the speed slider and tap **Start simulation**.
3. Follow your position on the map. **Pause** holds your location and **Resume** continues the trip. You can change speed during playback.
4. Tap **Stop GPS** in the app or **Stop** in the notification to return to normal GPS. The route stays selected for another run.

**Arrival holds your last position.** A one-way trip holds at B and a completed loop holds at A. Every session ends automatically after **six hours**, including waits.

<a id="routes"></a>
## 🛣️ Plan and edit routes

- **Choose a path.** Tap a lavender alternative or open **Route**. The selected route turns blue. Up to three choices may be available. Use **Check paths by segment** to change just one leg.
- **Add up to eight stops.** Choose **Route → Add stop**, then search, tap the map or select a saved place. Use the arrows to reorder numbered stops and **×** to remove one. **A ↔ B** reverses the trip, including stop order.
- **Edit during playback.** Open **Route** to hold your current simulated position as the new A. **Apply route** starts the revised trip and resets the lap count. **Cancel** restores your previous route, progress and pause state.
- **Refresh choices.** Use **Route → Find other routes** to request fresh alternatives.

## ⏱️ Laps, waits and traffic

| Control | What it does |
| --- | --- |
| **Loop** | Off ends at B. On adds a return to A. Choose **1–99 laps** or **∞** within the six-hour limit. |
| **Wait at B** | Pauses before the return leg. |
| **Wait at A** | Pauses between laps. Hidden for a single lap. |
| **Intermediate waits** | Sets a separate delay for each numbered stop, even with Loop off. |
| **Simulated traffic** | In Drive, choose Off, Clear, Light, Moderate or Heavy. PinShift generates slowdowns and signals locally, without live traffic data. |

**Try a café stop.** For two laps with a café break, add the café as stop 1, turn on **Loop** and choose **2**. Set stop 1 to five minutes, B to one minute and A to 30 seconds. Each lap visits the café and waits at B before returning. The 30-second wait happens only between laps.

Swipe the **hours, minutes and seconds** columns or tap a preset and confirm. Zero removes the delay. **Pause** freezes a countdown and **Skip wait** ends it early. The estimated time covers the current lap and separates travel from waits.

## ⭐ Map, places and appearance

- **Search** shows suggestions after three characters near the map center. Submit a query for a full search. Star a place, rename or delete it, or reopen one of your **12 recent selections** in **Places**.
- **Crosshair** requests a single real location fix while idle with your permission. During playback it resumes following the live marker. Drag to explore, pinch to zoom or tap the frame button to fit the route.
- **Trip summary** shows lap, next target, progress, distance, speed and estimated time. Tap the summary to collapse or expand the controls.
- **Settings → Appearance** offers Cobalt Dark, Light and Follow system. The labeled map stays dark in all three.

## 🔒 Privacy and limitations

Saved places, recent selections and search caches stay on the device. PinShift uses a foreground service for playback and does not request background location permission. Loaded trips, traffic, waits and laps run locally. New map tiles, searches and routes need internet access.

| Service | Information sent |
| --- | --- |
| OpenStreetMap | Map tile requests for the area in view |
| Photon | Partial search text and map center for suggestions |
| Nominatim | Submitted search text |
| Valhalla, with OSRM at routing.openstreetmap.de as fallback | Travel mode and route coordinates, including stops and the simulated position when editing a live trip |

Android marks simulated locations as mock. Some apps ignore them. PinShift simulates GPS position, speed and bearing. It doesn’t generate steps or accelerometer readings.

**Still seeing the last pin?** Tap **Stop GPS** and wait for a fresh device fix. If Android interrupted playback, clear the mock location app selection in Developer options. Other apps may cache the previous location.

<a id="build"></a>
## 🛠️ Build from source

Install **JDK 21** and **Android SDK 36**. Set `ANDROID_HOME` to the SDK directory. Use **Node.js 18+** for the interface checks. Run these commands from the project root in PowerShell.

```powershell
.\gradlew.bat testDebugUnitTest assembleDebug
node ui-checks.cjs
```

On macOS or Linux, replace `.\gradlew.bat` with `./gradlew`. The first build needs internet access for dependencies.

**Debug APK** — `build/outputs/apk/debug/PinShift-debug.apk` on your computer. Copy the file to your phone and follow the installation steps above.

## 📚 Guides and credits

[Usage guide](docs/Usage.md) · [Playback settings](docs/Playback.md) · [Leaflet license](src/main/assets/package/LICENSE) · [Material icons license](src/main/assets/material-LICENSE)

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
