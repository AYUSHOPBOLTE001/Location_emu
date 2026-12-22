# Playback settings

Install PinShift-v1.5.apk over the previous version signed with the same key. If needed, select PinShift in Android Developer options under Select mock location app.

1. Pick Walk, Cycle or Drive and set A and B. Open Route.
2. Turn Loop on, then tap Number of laps. One lap covers A, all intermediate stops, B and the return to A. Choose 1–99 or ∞. The six-hour session limit includes all waits. The final lap holds at A.
3. Set the wait at B before returning and the wait at A between laps. A is hidden for one lap. Use Add stop for intermediate points, then tap a row under Intermediate waits. Mid-stop waits also work without looping.
4. Swipe the hours, minutes and seconds columns, or tap a preset, then confirm. Zero skips the wait. During a countdown Pause freezes it and Skip wait finishes it early. Allow notifications to see the countdown in the shade.
5. In Drive, choose Simulated traffic. Off keeps the original speed. Clear, Light, Moderate and Heavy vary the target speed and add simulated traffic lights. Signals are generated locally and are independent of real conditions. Route time estimates are approximate and cover the current lap.
6. Start simulation. Editing and applying a replacement route restarts the lap count from the current position. Stop GPS ends playback.

Route requests use Valhalla. If it is unavailable, the OSRM service at routing.openstreetmap.de receives route coordinates, including intermediate stops and simulated positions during live edits. Routing needs connectivity. After a route loads, its playback, waits, signals and laps run on the device.
