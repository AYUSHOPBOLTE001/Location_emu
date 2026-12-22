let limit=0, traffic=0, waitA=0, waitB=0
const levels=['Off','Clear','Light','Moderate','Heavy']
const pad=n=>String(n).padStart(2,'0')
const clock=n=>[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(pad).join(':')
function preferences(){
  const via=mode?points.slice(2):[]
  const waits=via.map(p=>p.wait||0)
  const labels=via.map((p,i)=>'Stop '+(i+1)+' · '+titleFor(p))
  waits.push(loop?waitB:0)
  labels.push('B · '+(points[1]?titleFor(points[1]):'Destination'))
  if(loop){waits.push(limit===1?0:waitA);labels.push('A · Start')}
  return {waits,labels,limit,traffic:mode===3?traffic:0,waitA,waitB}
}
function routeTime(m,kmh,seconds){
  const typical=[kmh,50,36,23,10][mode===3?traffic:0]
  const speed=Math.min(kmh,typical)
  return duration(m+seconds*speed/3.6,speed)
}
function wheel(max,start,label,infinite=false){
  const wrap=element('div','','wheel')
  wrap.append(element('small',label))
  const reel=element('div','','reel')
  wrap.append(reel)
  let value=start
  const rows=[]
  function paint(){
    const n=Math.max(0,Math.min(max,Math.round(reel.scrollTop/48)))
    if(value!==n){
      rows[value].classList.remove('focus')
      rows[n].classList.add('focus')
      value=n
      phone.pulse()
    }
  }
  for(let n=0;n<=max;n++){
    const b=element('button',infinite&&!n?'∞':pad(n),n===start?'focus':'')
    b.onclick=()=>jump(n)
    rows.push(b)
    reel.append(b)
  }
  const jump=n=>{reel.scrollTop=n*48;paint()}
  requestAnimationFrame(()=>{if(reel.isConnected)jump(start)})
  reel.onscroll=paint
  return {wrap,jump,get:()=>{paint();return value}}
}
function picker(title,value,save,laps=false){
  showSheet(title)
  const track=element('div','','slots')
  const wheels=laps?[wheel(99,value,'LAPS',true)]:[
    wheel(5,Math.floor(value/3600),'HOURS'),wheel(59,Math.floor(value/60)%60,'MIN'),wheel(59,value%60,'SEC')]
  wheels.forEach(w=>track.append(w.wrap))
  list.append(track)
  const presets=element('div','','presets')
  for(const n of laps?[1,2,3,5,0]:[0,5,10,15,30]){
    const b=element('button',laps?(n||'∞'):n?n+'m':'Zero')
    b.onclick=()=>wheels.forEach((w,i)=>w.jump(laps?n:i===1?n:0))
    presets.append(b)
  }
  list.append(presets,element('p',laps?'One lap is A → B → A. ∞ repeats until stopped. Sessions end after 6 hours.':'Swipe each column or tap a number. Zero skips this wait.','tripInfo'))
  const done=element('button',laps?'Set laps':'Set wait','view')
  done.onclick=()=>{
    save(wheels.reduce((total,w)=>total*60+w.get(),0))
    summary()
    routeSheet()
  }
  list.append(done)
  const back=element('button','Cancel','cancelTime')
  back.onclick=routeSheet
  list.append(back)
}
function settingsRows(){
  const add=(name,v,fn)=>{
    const row=element('button','','setting')
    row.append(element('span',name),element('b',v),icon('keyboard_arrow_down'))
    row.onclick=fn
    list.append(row)
  }
  if(loop||mode===3)list.append(element('h3','Playback'))
  if(mode===3)add('Simulated traffic',levels[traffic],()=>{
    showSheet('Driving traffic')
    list.append(element('p','Simulated slowdowns and traffic lights. Your speed setting stays the upper target.','tripInfo'))
    levels.forEach((name,i)=>{
      const row=item(i===traffic?'done':'directions_car',name,['Constant speed','Up to 60 km/h','Up to 45 km/h','Up to 30 km/h','Up to 15 km/h'][i],()=>{
        traffic=i;summary();routeSheet()
      })
      if(i===traffic)row.classList.add('choice')
    })
  })
  if(loop){
    add('Number of laps',limit||'∞',()=>picker('Number of laps',limit,n=>limit=n,true))
    list.append(element('h3','Wait times'))
    add('B · Before returning',clock(waitB),()=>picker('Wait at B',waitB,n=>waitB=n))
    if(limit!==1)add('A · Between laps',clock(waitA),()=>picker('Wait at A',waitA,n=>waitA=n))
  }
  if(viaCount()){
    if(!loop)list.append(element('h3','Wait times'))
    points.slice(2).forEach((p,i)=>add((i+1)+' · '+titleFor(p),clock(p.wait||0),
      ()=>picker('Wait at stop '+(i+1),p.wait||0,n=>{points[i+2]={...p,wait:n}})))
  }

}
function waitingUI(s){
  $('waitBox').hidden=!s.wait
  if(s.wait){
    $('waitPlace').textContent=s.label
    $('countdown').textContent=clock(s.wait)
    $('waitProgress').value=1-s.wait/s.waitTotal
  }
  if(!mode)return
  if(s.wait||s.done||s.paused)$('summary').textContent='0 km/h'
  else if(traffic&&mode===3)$('summary').textContent=Math.round(s.actual)+' km/h · '+levels[traffic]
  else $('summary').textContent='Speed · '+$('speedText').value
}
$('skipWait').onclick=()=>phone.skipWait()
