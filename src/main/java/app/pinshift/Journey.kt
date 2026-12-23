package app.pinshift

import kotlin.math.*
import kotlin.random.Random

// Ends and waits follow travel order: intermediate stops, B, then A if looping.
class Journey(val ends: List<Double>, val waits: List<Int>, val limit: Int,
              val traffic: Int, private val rng: Random = Random.Default) {
    init {
        require(ends.isNotEmpty() && waits.size == ends.size)
        require(ends.zipWithNext().all { it.first <= it.second })
        require(traffic in 0..4 && limit >= 0)
    }
    var lap = 1
        private set
    var segment = 0
        private set
    var meters = 0.0
        private set
    var wait = 0.0
        private set
    var velocity = 0.0
        private set
    var done = ends.last() <= 0
        private set
    private var phase = 0.0
    private var factor = 1.0
    private var signal = false
    private val cap = listOf(150,60,45,30,15)[traffic] / 3.6

    fun advance(seconds: Double, kmh: Double) {
        var time = seconds
        while (time > 1e-8 && !done) {
            if (wait > 0) {
                val used = min(time,wait)
                wait -= used
                time -= used
                if (wait <= 1e-8) skip()
                continue
            }
            // Split delayed callbacks into steps so braking can respond within the interval.
            val dt = min(time,0.25)
            time -= dt
            val desired = kmh / 3.6
            if (traffic == 0) velocity = desired
            else {
                if (phase <= 0) {
                    signal = !signal && factor != 1.0
                    if (signal) {
                        phase = rng.nextDouble(15.0, 15.0 + traffic * 18)
                        factor = 0.0
                    } else {
                        phase = rng.nextDouble(12.0, 24.0) * (5 - traffic)
                        factor = rng.nextDouble(0.68, 0.99)
                    }
                }
                phase -= dt
                // v² = 2ad gives the approach speed for braking at 2.5 m/s².
                val target = min(min(desired,cap)*factor, sqrt(max(0.0,5.0*(ends[segment]-meters))))
                velocity += (target-velocity).coerceIn(-3.2*dt,2.2*dt)
            }
            meters += velocity * dt
            if (meters + 0.001 >= ends[segment]) {
                meters = ends[segment]
                done = segment == ends.lastIndex && limit != 0 && lap >= limit
                wait = if (done) 0.0 else waits[segment].toDouble()
                if (wait > 0 || done) velocity = 0.0
                else next()
            }
        }
    }
    private fun next() {
        segment++
        if (segment == ends.size) {
            lap++
            meters = 0.0
            segment = 0
        }
    }
    fun skip() {
        if (done) return
        wait = 0.0
        next()
    }
    val inTraffic get() = signal && !done && wait == 0.0
    val remainingWait get() = if(done) 0 else ceil(wait).toInt() +
        waits.indices.filter { it >= segment && (it != segment || wait == 0.0) &&
            (it < ends.lastIndex || limit == 0 || lap < limit) }.sumOf { waits[it] }
}
