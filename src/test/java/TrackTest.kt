package app.pinshift
import org.junit.Test
import org.junit.Assert.*
class TrackTest {
 @Test fun fixed() {
    val p=Point(28.0,77.0)
    assertEquals(p, Track(listOf(p)).sample(200.0).first)
 }
 @Test fun cornerAndEnd() {
    val a=Point(0.0,0.0)
    val b=Point(0.0,0.01)
    val c=Point(0.01,0.01)
    val t=Track(listOf(a,a,b,b,c))
    assertEquals(2223.9,t.length,0.2)
    assertEquals(90f,t.sample(0.0).second,0.01f)
    assertEquals(0.005,t.sample(t.length*.75).first.lat,1e-7)
    assertEquals(c,t.sample(3000.0).first)
 }
 @Test fun wrap() {
    val t=Track(listOf(Point(0.0,179.9),Point(0.0,-179.9)))
    assertEquals(180.0,kotlin.math.abs(t.sample(t.length/2).first.lon),1e-6)
 }
 @Test fun loopPreservesDistanceAcrossSeam() {
    val a=Point(28.0,77.0)
    val t=Track(listOf(a,Point(28.01,77.0),a))
    val step=t.advance(t.length-3,5.0,true)
    assertEquals(1L,step.laps)
    assertEquals(2.0,step.meters,1e-6)
    assertEquals(t.sample(2.0),t.sample(step.meters))
 }
 @Test fun noLoopHoldsAndZeroLengthIsSafe() {
    val a=Point(28.0,77.0)
    val t=Track(listOf(a,Point(28.01,77.0)))
    assertEquals(Track.Step(t.length,0),t.advance(0.0,t.length+5,false))
    assertEquals(Track.Step(0.0,0),Track(listOf(a)).advance(0.0,5.0,true))
 }
 @Test fun multipleLaps() {
    val t=Track(listOf(Point(0.0,0.0),Point(0.0,0.01),Point(0.0,0.0)))
    assertEquals(3L,t.advance(0.0,t.length*3+1,true).laps)
 }
}
