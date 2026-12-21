package app.pinshift

import android.Manifest.permission.*
import android.app.Activity
import android.content.pm.PackageManager.PERMISSION_GRANTED
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.*

// A one-shot, foreground-only lookup. Never registers or changes a mock provider.
class DeviceFix(private val activity: Activity, private val result: (Location?, String) -> Unit) : LocationListener {
    private val manager = activity.getSystemService(LocationManager::class.java)
    private val handler = Handler(Looper.getMainLooper())
    private var listening = false
    private fun granted(name: String) = activity.checkSelfPermission(name) == PERMISSION_GRANTED

    fun request() {
        if (Simulation.active != null || listening) return
        if (!granted(ACCESS_COARSE_LOCATION)) {
            activity.requestPermissions(arrayOf(ACCESS_FINE_LOCATION, ACCESS_COARSE_LOCATION), 2)
        } else begin()
    }

    fun begin() {
        if (Simulation.active != null) return
        if (!granted(ACCESS_COARSE_LOCATION)) {
            result(null, "Allow location in app settings or choose a pin manually.")
            return
        }
        val providers = mutableListOf(LocationManager.NETWORK_PROVIDER)
        if (granted(ACCESS_FINE_LOCATION)) providers.add(LocationManager.GPS_PROVIDER)
        for (provider in providers) {
            runCatching {
                if (manager.isProviderEnabled(provider)) {
                    manager.requestLocationUpdates(provider, 1000L, 0f, this, Looper.getMainLooper())
                    listening = true
                }
            }
        }
        if (!listening) {
            result(null, "Turn on Location or choose a pin manually.")
            return
        }
        handler.postDelayed({
            cancel()
            result(null, "No current fix. Check Location or tap the map.")
        }, 15000L)
    }

    fun cancel() {
        handler.removeCallbacksAndMessages(null)
        if (listening) runCatching { manager.removeUpdates(this) }
        listening = false
    }

    override fun onLocationChanged(location: Location) {
        if (!listening || location.isFromMockProvider ||
            SystemClock.elapsedRealtimeNanos() - location.elapsedRealtimeNanos > 30000000000L) return
        cancel()
        if (Simulation.active == null) result(location, "")
    }
    override fun onProviderDisabled(provider: String) {}
    override fun onProviderEnabled(provider: String) {}
    override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
}
