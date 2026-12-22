package app.pinshift
import org.junit.Test
import org.junit.Assert.*
import kotlin.random.Random

class JourneyTest {
    @Test fun itinerary() {
        val t=Journey(listOf(10.0,20.0,30.0),listOf(3,4,5),2,0)
        fun advance(seconds:Int) = t.advance(seconds.toDouble(),36.0)
        advance(1)
        assertEquals(3.0,t.wait,0.0)
        assertEquals(0.0,t.velocity,0.0)
        advance(4)
        assertEquals(4.0,t.wait,0.0)
        advance(5)
        assertEquals(5.0,t.wait,0.0)
        assertEquals(1,t.lap)
        advance(5)
        assertEquals(2,t.lap)
        assertEquals(0.0,t.meters,0.0)
        advance(10)
        assertTrue(t.done)
        assertEquals(0.0,t.wait,0.0)
        advance(100)
        assertEquals(30.0,t.meters,0.0)
        assertEquals(2,t.lap)
    }
    @Test fun skipAndNoLoop() {
        val t=Journey(listOf(10.0,20.0),listOf(900,0),1,0)
        t.advance(1.0,36.0)
        t.skip()
        t.advance(1.0,36.0)
        assertTrue(t.done)
    }
    @Test fun unlimitedZeroWait() {
        val t=Journey(listOf(10.0,20.0),listOf(0,0),0,0)
        t.advance(10.0,36.0)
        assertEquals(6,t.lap)
        assertFalse(t.done)
    }
    @Test fun trafficCycles() {
        for(level in 1..4){
            val t=Journey(listOf(100000.0),listOf(0),1,level,Random(2))
            var stopped=false
            var resumed=false
            repeat(800){
                t.advance(.5,100.0)
                assertTrue(t.velocity*3.6<=listOf(100,60,45,30,15)[level])
                if(t.inTraffic && t.velocity==0.0) stopped=true
                if(stopped && t.velocity>0) resumed=true
            }
            assertTrue(resumed)
        }
    }
}
