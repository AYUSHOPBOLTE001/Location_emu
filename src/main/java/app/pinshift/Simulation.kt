package app.pinshift

import android.app.*
import android.content.Intent
import android.location.*
import android.os.*
import org.json.JSONObject

class Simulation : Service() {
    companion object {
        var active: Simulation? = null
        var error = ""
    }
    private val handler = Handler(Looper.getMainLooper())
    private val gps by lazy { getSystemService(LocationManager::class.java) }
    private var registered = false
    private var wake: PowerManager.WakeLock? = null
    lateinit var track: Track
    var speed = 0.0
    var meters = 0.0
    var paused = false
    private var loop = false
    private lateinit var trip: Journey
    private lateinit var notice: Notification.Builder
    private var previousText = ""
    private var labels = emptyList<String>()
    // Editing freezes movement independently so Cancel preserves a manual pause.
    private val held get() = paused || editing
    fun skipWait() {
        if (trip.wait > 0) {
            trip.skip()
            last = SystemClock.elapsedRealtime()
        }
    }
    var editing = false
        private set
    private var last = 0L
    private var position = Point(0.0,0.0)

    override fun onBind(intent: Intent?) = null
    override fun onStartCommand(intent: Intent?, flags: Int, id: Int): Int {
        if (intent?.action == "stop") {
            shutdown()
            return START_NOT_STICKY
        }
        if(active != null) return START_NOT_STICKY
        try {
            val spec = JSONObject(filesDir.resolve("play.json").readText())
            loadPlan(spec)
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(NotificationChannel("play","Simulation",NotificationManager.IMPORTANCE_LOW))
            val stop = PendingIntent.getService(this,1,Intent(this,Simulation::class.java).setAction("stop"),PendingIntent.FLAG_IMMUTABLE)
            val open = PendingIntent.getActivity(this,2,Intent(this,Main::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE)
            notice = Notification.Builder(this,"play").setSmallIcon(R.drawable.status)
                .apply { if(Build.VERSION.SDK_INT >= 31) setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE) }
                .setColor(0xff006853.toInt()).setContentTitle("PinShift · Mock GPS active").setContentText("Tap to view simulation")
                .setContentIntent(open).setOngoing(true).addAction(android.R.drawable.ic_delete,"Stop",stop).setOnlyAlertOnce(true)
            startForeground(1,notice.build())
            gps.addTestProvider("gps",false,true,false,false,true,true,true,1,1)
            registered = true
            gps.setTestProviderEnabled("gps",true)
            wake = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"PinShift:play")
            wake?.acquire(6*3600000L)
            handler.postDelayed({ error="Session ended after six hours"; shutdown() },6*3600000L)
            active = this
            last = SystemClock.elapsedRealtime()
            tick()
        } catch(e: Exception) {
            error = if(e is SecurityException) "Select PinShift as the mock location app in Developer options." else "Unable to start GPS: "+e.message
            shutdown()
        }
        return START_NOT_STICKY
    }

    private fun loadPlan(spec: JSONObject) {
        val path = spec.getJSONArray("path")
        val next = Track(List(path.length()) {
            val p = path.getJSONArray(it)
            Point(p.getDouble(0),p.getDouble(1))
        })
        val speedKmh = spec.getDouble("speed").coerceIn(0.0,150.0)
        val repeat = spec.optBoolean("loop")
        require(!repeat || next.length > 0 && next.points.first() == next.points.last())
        val raw = spec.optJSONArray("ends")
        val ends = if (raw == null || raw.length() == 0) listOf(next.length)
            else List(raw.length()) { i -> if(i == raw.length()-1) next.length else raw.getDouble(i).coerceIn(0.0,next.length) }
        val waits = ends.indices.map { spec.optJSONArray("waits")?.optInt(it)?.coerceIn(0,21599) ?: 0 }
        val limit = if(repeat) spec.optInt("limit").coerceIn(0,99) else 1
        val journey = Journey(ends,waits,limit,spec.optInt("traffic"))
        labels = ends.indices.map { spec.optJSONArray("labels")?.optString(it) ?: "Stop" }
        trip = journey
        track = next
        speed = speedKmh
        loop = repeat
        meters = 0.0

        position = next.points.first()
        last = SystemClock.elapsedRealtime()
    }

    fun editRoute() {
        editing = true
    }

    fun finishEdit(plan: String? = null) {
        if (!editing) return
        if (plan != null) loadPlan(JSONObject(plan))
        last = SystemClock.elapsedRealtime()
        editing = false
    }

    private fun tick() {
        try {
            // Measure elapsed time because callbacks can be delayed and wall clocks can change.
            val now = SystemClock.elapsedRealtime()
            if (!held) trip.advance((now-last)/1000.0,speed)
            meters = trip.meters
            last = now
            val (point,heading) = track.sample(meters)
            position = point
            val moving = !held && trip.velocity > 0 && !trip.done
            val text = when {
                trip.wait > 0 -> (if (held) "Paused · " else "") + labels[trip.segment].take(30) +
                    " · " + android.text.format.DateUtils.formatElapsedTime(kotlin.math.ceil(trip.wait).toLong())
                trip.done && loop -> "Laps complete · Holding at A"
                else -> "Tap to view simulation"
            }
            if (text != previousText) {
                previousText = text
                runCatching { getSystemService(NotificationManager::class.java).notify(1,notice.setContentText(text).build()) }
            }
            gps.setTestProviderLocation("gps",Location("gps").apply {
                latitude = point.lat
                longitude = point.lon
                time = System.currentTimeMillis()
                elapsedRealtimeNanos = SystemClock.elapsedRealtimeNanos()
                accuracy = 4f
                speed = if(moving) trip.velocity.toFloat() else 0f
                if(moving) bearing = heading
            })
            handler.postDelayed(::tick,if(moving || trip.wait>0) 500L else 1000L)
        } catch(e: Exception) {
            error = "GPS stopped. Check mock location access."
            shutdown()
        }
    }

    fun status() = JSONObject().put("lat",position.lat).put("lon",position.lon)
        .put("wait",kotlin.math.ceil(trip.wait).toInt()).put("waitTotal",trip.waits[trip.segment])
        .put("label",labels[trip.segment]).put("done",trip.done).put("remainingWait",trip.remainingWait)
        .put("actual",if(held) 0.0 else trip.velocity*3.6).put("signal",trip.inTraffic)
        .put("laps",trip.lap-1).put("loop",loop).put("editing",editing)
        .put("meters",meters).put("length",track.length).put("paused",paused).put("speed",speed)

    fun shutdown() {
        handler.removeCallbacksAndMessages(null)
        if(registered) runCatching { gps.removeTestProvider("gps") }
        registered = false
        if(wake?.isHeld == true) wake?.release()
        active = null
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }
    override fun onDestroy() {
        shutdown()
        super.onDestroy()
    }
}
