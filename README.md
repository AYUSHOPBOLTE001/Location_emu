# PinShift

PinShift lets you test a location-aware Android app from your desk. Drop a pin to see what the app shows in another city, or play a walking, cycling, or driving route and watch how it responds as you move. Save places and loop a route to repeat the same test after a change.

## Try your first route

1. [Download the PinShift debug APK](https://github.com/AYUSHOPBOLTE001/Location_emu/releases/latest/download/PinShift-debug.apk) on a device running Android 8 or newer and open it to install. You can also build it from source below. Testing so far has been on an emulator.
2. Enable Developer options by tapping Build number seven times under About phone (sometimes under Software information).
3. Turn on device Location. Under Developer options → Select mock location app choose PinShift. Allow notifications for the Stop shortcut.
4. Choose Fixed for one pin or Walk, Cycle or Drive for a route. Tap A to search or tap the map. Choosing A activates B. Select B the same way. Drag pins to adjust them, or use the swap arrows to reverse the route. Tap the star on either field to name a place. Tap Places to reuse it.
5. The crosshair centers the map on the device when idle. Tap the blue dot to use it as a pin. During playback, this button follows the simulated marker. The square frame control shows the entire route.
6. Check the blue route, distance and estimated time. Set speed, then tap Start simulation. Tap the chevron to collapse or expand the controls, including live speed.
7. Pause holds the current point. Without Loop, arrival holds the destination. Stop GPS in the app or Stop in the notification restores the device provider. Sessions end automatically after six hours. If interrupted unexpectedly, clear the mock app selection in Developer options. Other apps may retain a cached position until a fresh fix.

## Route controls

In Walk, Cycle or Drive, tap Route after setting A and B. Tap a route in the list or a lavender path on the map to choose it. The selected path is blue. Available routes depend on the routing server and mode.

- Add stop inserts a numbered waypoint before B. Choose from the map, search or saved places. Use the arrows to reorder up to eight intermediate stops, or × to remove one. These are pass-through stops without timed waits. Select a segment in Route to request other paths for it.
- Loop adds a routed return from B to A and repeats the circuit until stopped or the six-hour session ends. The live badge shows the lap and next waypoint.
- While moving, tap Route to hold your simulated position at a new A. You can choose another path, change B or edit stops and looping. Tap Apply route to start the edited trip from there. Cancel preserves the previous route and progress. If you were paused, tap Resume when ready. To keep looping the original route without changing its start, use Cancel.
- Route requests send selected pins, intermediate stops and, during edits, the current simulated position to Valhalla. An internet connection is needed for new routes. Repeating a loaded circuit does not require another routing request.

Android flags simulated locations. GPS consumers may ignore them. No physical steps or motion sensors are simulated. Battery management can interrupt playback.

## Data and services

The optional crosshair requests one foreground device fix only when tapped. Location access is optional for search and simulation. Centering the map requests nearby map tiles. Selecting a point as a route endpoint sends it to the router. No background device location permission is requested.

Material Design Icons are bundled with their Apache 2.0 license in material-LICENSE. Leaflet 1.9.4 is bundled under src/main/assets/package with its license. After three characters and a short pause, partial searches and the map center go to Photon for suggestions. Online map tiles and submitted searches use OpenStreetMap and Nominatim. Routing sends the selected endpoints and travel mode to the public Valhalla server. These services can be unavailable or rate limited. Use for light personal testing. Map data © OpenStreetMap contributors https://www.openstreetmap.org/copyright

Saved places, recent selections, search cache and last route stay in app storage. Clear app data to erase them. No advertisements or analytics.

## Build

Use JDK 21, Android SDK 36 and an ANDROID_HOME pointing at the SDK. Run gradlew.bat testDebugUnitTest assembleDebug. Output is build/outputs/apk/debug/PinShift-debug.apk. Updates require the same signing key. Only the emulator has been tested.

Tried PinShift on a phone? [Share how it worked](https://github.com/AYUSHOPBOLTE001/Location_emu/issues) and include your device model, Android version, and the route mode you used.
