package app.pinshift

import kotlin.math.*

data class Point(val lat: Double, val lon: Double) {
    init { require(lat in -90.0..90.0 && lon in -180.0..180.0) }
    // Take the short way across the date line when longitude wraps at 180°.
    fun delta(b: Point) = (b.lon - lon + 540) % 360 - 180
    fun distance(b: Point): Double {
        val a = sin(Math.toRadians(b.lat-lat)/2).pow(2) +
            cos(Math.toRadians(lat))*cos(Math.toRadians(b.lat))*sin(Math.toRadians(delta(b))/2).pow(2)
        return 12742000 * asin(sqrt(a.coerceIn(0.0,1.0)))
    }
}

class Track(val points: List<Point>) {
    init { require(points.isNotEmpty()) }
    private val cumulative = DoubleArray(points.size).apply {
        for (i in 1 until size) this[i] = this[i-1] + points[i-1].distance(points[i])
    }
    val length = cumulative.last()
    data class Step(val meters: Double, val laps: Long)
    fun advance(start: Double, travel: Double, loop: Boolean): Step {
        val next = start + travel
        if (!loop || length <= 0) return Step(min(length, next), 0)
        return Step(next % length, (next / length).toLong())
    }
    // Interpolate by distance so densely spaced vertices do not slow playback.
    fun sample(meters: Double): Pair<Point,Float> {
        if (meters >= length) return points.last() to 0f
        var i = cumulative.binarySearch(meters.coerceAtLeast(0.0)).let { if(it<0) -it-1 else it+1 }
        while (i < points.size && cumulative[i] == cumulative[i-1]) i++
        if(i >= points.size) return points.last() to 0f
        val a = points[i-1]
        val b = points[i]
        val f = ((meters-cumulative[i-1])/(cumulative[i]-cumulative[i-1])).coerceIn(0.0,1.0)
        val heading = Math.toDegrees(atan2(a.delta(b)*cos(Math.toRadians(a.lat)), b.lat-a.lat))
        return Point(a.lat+(b.lat-a.lat)*f,(a.lon+a.delta(b)*f+540)%360-180) to ((heading+360)%360).toFloat()
    }
}
