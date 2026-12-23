async function getJSON(url,timeout=15000){
 const res=await fetch(url,typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(timeout)}:{})
 if(!res.ok)throw Error(res.status)
 return res.json()
}
// GeoJSON puts longitude first. Normalize both formats to Leaflet latitude-longitude pairs.
function decode(shape){
 if(typeof shape!=='string')return shape.coordinates.map(([x,y])=>[y,x])
 let n=0,x=0,y=0,out=[]
 function delta(){
  let bits=0,shift=0,c
  do{
   if(n>=shape.length||shift>30)throw Error()
   c=shape.charCodeAt(n++)-63
   bits|=(c&31)<<shift
   shift+=5
  }while(c>=32)
  return (bits>>>1)^-(bits&1)
 }
 while(n<shape.length){y+=delta();x+=delta();out.push([y/1e6,x/1e6])}
 return out
}

const $ = id => document.getElementById(id)
const phone = window.Phone
const read = key => JSON.parse(localStorage.getItem(key) || '[]')
const write = (key, data) => localStorage.setItem(key, JSON.stringify(data))
function element(tag, text='', css='') {
  const el=document.createElement(tag)
  el.textContent=text
  el.className=css
  return el
}
function icon(name) {
  const i=element('i')
  i.innerHTML=icons[name]
  return i
}
function control(name, title, fn, css='') {
  const b=element('button','',css)
  b.type='button'
  b.setAttribute('aria-label',title)
  if(name)b.append(icon(name))
  b.onclick=fn
  return b
}
for(const node of document.querySelectorAll('[data-icon]'))node.innerHTML=icons[node.dataset.icon]
let messageTimer
function notify(text) {
  clearTimeout(messageTimer)
  $('toast').textContent=text
  $('toast').hidden=false
  messageTimer=setTimeout(()=>$('toast').hidden=true,3600)
}
const map=L.map('map',{zoomControl:false,attributionControl:false}).setView([28.6139,77.209],13)
L.control.attribution({prefix:false}).addTo(map)
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
  maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map)
const marks=L.layerGroup().addTo(map)
const modes=[
  ['Fixed','',0,0,'location_on'],['Walk','pedestrian',5,8,'directions_walk'],
  ['Cycle','bicycle',18,40,'directions_bike'],['Drive','auto',50,150,'directions_car']
]
let mode=0,slot=0,points=[],path=[],meters=0,running=false,collapsed=false
let retry=false, generation=0,routing,routeState='',marker,here,follow=true,lastError='',currentFixTimer
const activePoints=()=>mode?points:points.slice(0,1)
const same=(a,b)=>a && b && a.xy[0]===b.xy[0] && a.xy[1]===b.xy[1]
const saved=p=>read('saved').find(x=>same(x,p))
const titleFor=p=>saved(p)?.alias || (p.name.startsWith('Pin ')?'Dropped pin':p.name.split(',')[0])
const coords=p=>p.xy.map(v=>v.toFixed(5)).join(', ')
const pinFor=ll=>({xy:[ll.lat,ll.lng],name:'Dropped pin',dropped:true})
const distance=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(2)+' km'
function duration(m,speed) {
  const minutes=Math.ceil(m*.06/speed)
  if(minutes<60)return minutes+' min'
  return Math.floor(minutes/60)+' h'+(minutes%60?' '+minutes%60+' min':'')
}
function fit() {
  const pins=activePoints().filter(Boolean).map(p=>p.xy)
  if(!pins.length)return
  map.invalidateSize({animate:false})
  if(pins.length===1)map.setView(pins[0],Math.max(map.getZoom(),15),{animate:false})
  else map.fitBounds(L.latLngBounds(pins).extend(L.latLngBounds(path)),{
    paddingTopLeft:[28,70],paddingBottomRight:[72,32],maxZoom:18,animate:false
  })
}
new ResizeObserver(()=>map.invalidateSize({animate:false})).observe($('canvas'))
$('plus').onclick=()=>map.zoomIn()
$('minus').onclick=()=>map.zoomOut()
$('fit').onclick=()=>{follow=false;fit()}
map.on('dragstart',()=>follow=false)
function locate() {
  if(running){
    follow=true
    map.setView(marker.getLatLng(),Math.max(map.getZoom(),16))
    return
  }
  notify('Finding your location…')
  $('locate').disabled=true
  clearTimeout(currentFixTimer)
  currentFixTimer=setTimeout(()=>$('locate').disabled=false,17000)
  phone.locate()
}
$('locate').onclick=locate
function devicePosition(p) {
  $('locate').disabled=false
  if(running)return
  if(p.error)return notify(p.error)
  const xy=[p.lat,p.lon]
  if(here)here.remove()
  here=L.circleMarker(xy,{bubblingMouseEvents:false,radius:10,color:'white',weight:3,fillColor:'#358bff',fillOpacity:1}).addTo(map)
  here.on('click',()=>place({xy,name:'My location',dropped:true},slot))
  map.setView(xy,16)
  notify('Tap the blue dot to select your location.')
}

function fieldLabel(i){
  return !mode?'Location':i>=2?'Stop '+(i-1):i?'Destination':'Start'
}
function fields() {
  $('fields').replaceChildren()
  $('swap').hidden=!mode||rerouting
  $('swap').disabled=!points[0]||!points[1]
  for(let i=0;i<(mode?2:1);i++){
    const p=points[i], label=fieldLabel(i)
    const row=element('div','','field'+(slot===i&&mode?' active':''))
    const pick=control('',label+(p?' · '+titleFor(p):''),()=>openSearch(i),'pick grow')
    pick.disabled=rerouting&&i===0
    pick.append(element('span',i?'B':'A','letter'+(i?' end':'')))
    const block=element('div','','grow')
    if(p){
      block.append(element('small',(p.dropped||p.name.startsWith('Pin '))&&!saved(p)?.alias?coords(p):label,'name'),
        element('span',titleFor(p),'name'))
    } else {
      block.append(element('span',mode?(i?'Choose destination':'Choose start'):'Search for a place','name placeholder'))
    }
    pick.append(block)
    row.append(pick)
    if(p){
      const existing=saved(p)
      row.append(control(existing?'star':'star_outline',existing?'Edit saved place':'Save '+label,
        ()=>namePlace(p),existing?'star saved':'star'))
    }else row.append(control('search','Search '+label,()=>openSearch(i),'star'))
    $('fields').append(row)
  }
  const empty=!activePoints().some(Boolean)
  $('reset').hidden=empty||running||rerouting
  $('fit').hidden=empty
}
function draw() {
  marks.clearLayers()
  if(!running)choices.forEach((other,i)=>{
    if(i===selected)return
    L.polyline(other.path,{weight:7,color:'#a6a3cd',opacity:.85,bubblingMouseEvents:false})
      .addTo(marks).on('click',()=>selectRoute(i))
  })
  if(path.length>1){
    L.polyline(path,{weight:9,color:'#08283e',interactive:false}).addTo(marks)
    L.polyline(path,{weight:5,color:'#5dc6ff',interactive:false}).addTo(marks)
  }
  activePoints().forEach((p,i)=>{
    if(!p)return
    const html=i>=2?'<span class="letter via"><b>'+code(i)+'</b></span>':i?'<span class="letter end"><b>B</b></span>':'<span class="letter"><b>A</b></span>'
    const pin=L.marker(p.xy,{title:fieldLabel(i)+' · '+titleFor(p),draggable:!running&&!(rerouting&&i===0),
      icon:L.divIcon({iconSize:[34,40],iconAnchor:[17,40],className:'drop',html})}).addTo(marks)
    pin.on('dragend',()=>place(pinFor(pin.getLatLng().wrap()),i))
    pin.on('click',()=>{if(!running)openSearch(i)})
  })
}
function modeUI() {
  Array.from($('modes').children).forEach((b,i)=>{
    b.classList.toggle('on',mode===i)
    b.setAttribute('aria-pressed',mode===i)
  })
  $('speedBox').hidden=!mode
  $('speed').max=modes[mode][3]||1
  $('speed').value=modes[mode][2]||1
}
modes.forEach(([name,,,,symbol],i)=>{
  const btn=control(symbol,name,()=>{
    if(mode===i)return
    mode=i
    slot=i&&points[0]?1:0
    modeUI()
    planRoute()
  })
  btn.append(name)
  $('modes').append(btn)
})
function summary(){
  routeTools()
  $('speedText').textContent=$('speed').value+' km/h'
  $('summary').textContent=running?(mode?'Speed · '+$('speedText').textContent:'Holding this location'):
    routeState || (path.length?(mode?distance(meters)+'  ·  '+routeTime(meters,+$('speed').value,preferences().waits.reduce((a,b)=>a+b,0)):'Ready · Fixed location'):
    (mode?'Set '+(slot?'B · Destination':'A · Start')+' on map':'Search or tap the map'))
  const detail=$('breakdown')
  detail.hidden=running||!mode||!path.length
  if(!detail.hidden){
    const wait=preferences().waits.reduce((a,b)=>a+b,0)
    const travel=routeTime(meters,+$('speed').value,0)
    detail.textContent=(loop?'Lap · ':'')+travel+' '+['','walk','cycle','drive'][mode]+
      (wait?' + '+(wait<60?wait+' sec':Math.ceil(wait/60)+' min')+' wait':'')
  }
  $('start').disabled=!path.length&&!retry
}
$('speed').oninput=()=>{
  summary()
  if(running)phone.speed(+$('speed').value)
}
function fold(flag){
  collapsed=flag
  $('options').hidden=flag||rerouting
  $('arrow').innerHTML=icons[flag?'keyboard_arrow_up':'keyboard_arrow_down']
  $('fold').setAttribute('aria-expanded',!flag)
  $('fold').setAttribute('aria-label',flag?'Expand controls':'Collapse controls')
  $('start').hidden=running||flag&&!path.length&&!retry
  $('modes').hidden=running||rerouting
  $('top').hidden=running&&!mode
  $('fold').disabled=rerouting
  $('arrow').hidden=rerouting
}
$('fold').onclick=()=>{
  fold(!collapsed)
  if(!running&&points[0]&&mode&&points[1])fit()
}
function place(p,i,focus=false){
  if(running||submitting||rerouting&&i===0)return
  const proposed=points.slice()
  proposed[i]=p
  const seq=[proposed[0],...proposed.slice(2),proposed[1]]
  if(mode&&(same(proposed[0],proposed[1])||seq.some((point,k)=>k&&same(point,seq[k-1]))))
    return notify('Choose different places for adjacent stops and endpoints.')
  if(i>=2)proposed[i]={...p,wait:points[i]?.wait||0}
  points=proposed
  write('recent',[p,...read('recent').filter(x=>!same(x,p))].slice(0,12))
  slot=!mode?0:!points[0]?0:!points[1]||i>=2?1:i
  planRoute()
  if(focus&&(!mode||!points[0]||!points[1]))map.setView(p.xy,16)
  if(mode&&(!points[0]||!points[1]))notify(slot?'Now choose B or tap the map.':'Now choose A or tap the map.')
}
map.on('click',e=>{
  if(!running)place(pinFor(e.latlng.wrap()),slot)
})
$('swap').onclick=()=>{
  points=[points[1],points[0],...points.slice(2).reverse()]
  slot=1
  planRoute()
}
$('reset').onclick=()=>{points=[];slot=0;loop=false;limit=waitA=waitB=0;fold(false);planRoute()}
// Storage keeps the two endpoint slots stable. Playback uses travel order.
let loop=false, choices=[], selected=0, ends=[], rerouting=false, submitting=false
let legs=[], selectingLeg=0, optionsRequest=0
const ordered=()=>[points[0],...points.slice(2),points[1],...(loop?[points[0]]:[])]
const code=i=>i<2?'AB'[i]:String(i-1)
const viaCount=()=>Math.max(0,points.length-2)
function routeTools(){
  $('routes').hidden=!mode||running
  $('routes').replaceChildren(icon('route'),'Route')
  $('liveRoute').hidden=!running||!mode
  $('cancelEdit').hidden=!rerouting
  $('places').hidden=$('setup').hidden=rerouting
  $('locate').hidden=rerouting
  $('routeKey').hidden=running||!mode||!path.length||(!loop&&!viaCount()&&choices.length<=1)
  const details=[]
  if(choices.length>1)details.push('Route '+(selected+1)+' / '+choices.length)
  if(viaCount())details.push(viaCount()+(viaCount()===1?' stop':' stops'))
  if(loop)details.push('Loop')
  $('routeKey').textContent=details.join(' · ')
}
function measure(parts){
  let distance=0, last
  return parts.map(part=>{
    for(const xy of part){
      const p=L.latLng(xy)
      if(last)distance+=last.distanceTo(p)
      last=p
    }
    return distance
  })
}
function makeChoice(parts){
  const sections=parts.map(x=>x.slice())
  if(rerouting)sections[0].unshift(points[0].xy)
  // Close any small snapping difference so playback wraps continuously.
  if(loop)sections[sections.length-1].push(sections[0][0])
  const ends=measure(sections), length=ends[ends.length-1]
  if(!length||sections.reduce((n,x)=>n+x.length,0)>80000)throw Error('Invalid route')
  return {parts,path:sections.flat(),ends,length}
}
function selectRoute(index){
  const c=choices[index]
  if(!c||running)return
  selected=index
  legs=c.parts
  path=c.path
  meters=c.length
  ends=c.ends
  routeState=''
  draw()
  summary()
  fold(collapsed)
  fit()
}
async function requestRoutes(stops){
  const req={locations:stops.map(p=>({lat:p.xy[0],lon:p.xy[1],type:'break'})),
    costing:modes[mode][1],shape_format:'polyline6',directions_type:'none'}
  if(stops.length===2)req.alternates=2
  let data
  try{
    data=await getJSON('https://valhalla1.openstreetmap.de/route?json='+encodeURIComponent(JSON.stringify(req)),5500)
  }catch{
    const profile={auto:'car',pedestrian:'foot',bicycle:'bike'}[req.costing]
    const coords=stops.map(p=>p.xy[1]+','+p.xy[0]).join(';')
    const url='https://routing.openstreetmap.de/routed-'+profile+'/route/v1/driving/'+coords
    const reply=await getJSON(url+'?overview=false&steps=true&geometries=geojson&alternatives='+(stops.length===2))
    return reply.routes.map(route=>route.legs.map(leg=>{
      const shape=leg.steps.flatMap(step=>decode(step.geometry))
      if(!leg.distance||shape.length<2)throw Error()
      return shape
    }))
  }
  return [data,...(data.alternates||[])].map(result=>{
    if(result.trip.legs.length!==stops.length-1)throw Error()
    return result.trip.legs.map(leg=>{
      const xy=decode(leg.shape)
      if(xy.length<2||xy.length>80000)throw Error()
      return xy
    })
  })
}
function planRoute(){
  // Ignore late responses for earlier pins by checking the generation after each request.
  retry=false
  const id=++generation
  clearTimeout(routing)
  path=[];ends=[];legs=[];choices=[];selected=0;selectingLeg=0
  meters=0
  routeState=''
  fields()
  draw()
  if(points[0]&&!mode)path=[points[0].xy]
  if(mode&&points[0]&&points[1]){
    routeState='Finding a route…'
    fit()
    routing=setTimeout(async()=>{
      try {
        const routes=await requestRoutes(ordered())
        if(id!==generation)return
        choices=routes.map(makeChoice)
        selectRoute(0)
      }catch{
        if(id!==generation)return
        path=[]
        retry=true
        routeState='Route unavailable'
        notify('Move a pin, check your connection or retry.')
        summary()
        fold(collapsed)
        $('start').replaceChildren(icon('refresh'),'Retry route')
      }
      if(sheet.open&&$('title').dataset.route==='yes')routeSheet()
    },450)
  }
  $('start').replaceChildren(icon('play_arrow'),rerouting?'Apply route':'Start simulation')
  fold(collapsed)
  summary()
}
async function inspectLeg(i){
  showSheet('Route choices')
  const token=++optionsRequest, version=generation
  const stops=ordered().slice(i,i+2)
  list.append(element('p','Checking available paths…'))
  try{
    const alternatives=await requestRoutes(stops)
    if(version!==generation||token!==optionsRequest||!sheet.open)return
    const candidates=[legs[i],...alternatives.map(parts=>parts[0])]
    const seen=new Set()
    choices=[]
    for(const candidate of candidates){
      const key=JSON.stringify(candidate)
      if(seen.has(key))continue
      seen.add(key)
      const parts=legs.slice()
      parts[i]=candidate
      choices.push(makeChoice(parts))
    }
    selectingLeg=i
    selectRoute(0)
    routeSheet()
  }catch{
    if(token!==optionsRequest||version!==generation||!sheet.open)return
    routeSheet()
    list.prepend(element('p','Could not load alternatives. Your current path is still selected.'))
  }
}
function reorder(i,delta){
  const j=i+delta
  if(j<2||j>=points.length)return
  const copy=points.slice()
  ;[copy[i],copy[j]]=[copy[j],copy[i]]
  const seq=[copy[0],...copy.slice(2),copy[1]]
  if(seq.some((p,k)=>k&&same(p,seq[k-1])))return
  points=copy
  slot=1
  planRoute()
  routeSheet()
}
function routeSheet(){
  if(!mode||running)return
  showSheet(rerouting?'Change route':'Route options')
  $('title').dataset.route='yes'
  $('doneRoute').hidden=false
  if(rerouting)list.append(element('p','GPS held at A. Apply to continue or cancel to keep the original route.','tripInfo'))
  const complete=!!points[0]&&!!points[1]
  for(const i of [0,...points.slice(2).map((_,n)=>n+2),1]){
    const p=points[i]
    const row=element('div','','line stopRow')
    const pick=control('',fieldLabel(i),()=>openSearch(i),'item grow')
    pick.disabled=rerouting&&i===0
    pick.append(element('span',code(i),'letter'+(i===1?' end':i>1?' via':'')))
    const text=element('div','','grow')
    text.append(element('span',p?titleFor(p):'Choose '+fieldLabel(i).toLowerCase(),'stopName'))
    if(p)text.append(element('small',p.dropped?coords(p):fieldLabel(i)))
    pick.append(text)
    row.append(pick)
    if(i>=2){
      if(i>2)row.append(control('keyboard_arrow_up','Move earlier',()=>reorder(i,-1)))
      if(i<points.length-1)row.append(control('keyboard_arrow_down','Move later',()=>reorder(i,1)))
      row.append(control('close','Remove stop',()=>{
        const seq=ordered(),before=seq[i-2],after=seq[i]
        if(same(before,after)){list.prepend(element('p','Change one of the neighboring places first.'));return}
        points.splice(i,1);slot=1;planRoute();routeSheet()
      }))
    }
    list.append(row)
  }
  const actions=element('div','','line routeActions')
  const add=control('add','Add stop',()=>openSearch(points.length),'grow action')
  add.append(viaCount()>=8?'8 stops':'Add stop')
  add.disabled=!complete||viaCount()>=8
  const toggle=control('refresh','Loop back to A',()=>{
    loop=!loop;planRoute();routeSheet()
  },'grow action'+(loop?' on':''))
  toggle.setAttribute('aria-pressed',loop)
  toggle.append(loop?'Loop on':'Loop off')
  actions.append(add,toggle)
  list.append(actions)
  settingsRows()
  if(loop)list.append(element('p',limit?'After B, return to A. The final lap ends at A.':'Repeat A → B → A until stopped or the 6-hour limit.','tripInfo'))
  if(!complete)list.append(element('p','Choose A and B first, then add intermediate stops.','tripInfo'))
  if(routeState)list.append(element('p',routeState,'tripInfo'))
  if(path.length&&!choices.length&&complete)item('refresh','Find other routes','Refresh from the routing service',()=>{planRoute();routeSheet()})
  if(choices.length){
    const codes=['A',...points.slice(2).map((_,n)=>String(n+1)),'B',...(loop?['A']:[])]
    const legName=i=>codes[i]+' → '+codes[i+1]
    if(choices.length>1){
      list.append(element('h3',legs.length>1?'Via '+legName(selectingLeg)+' · total trip':'Choose a route'))
      choices.forEach((c,n)=>{
        const row=item(n===selected?'done':'route','Route '+(n+1),distance(c.length)+' · '+routeTime(c.length,+$('speed').value,preferences().waits.reduce((a,b)=>a+b,0)),()=>{
          closeSheet();selectRoute(n)
        })
        if(n===selected)row.classList.add('choice')
      })
    }else if(legs.length===1){
      list.append(element('p','One path available. Add a stop to route through another place.','tripInfo'))
    }
    if(legs.length>1){
      list.append(element('h3','Check paths by segment'))
      legs.forEach((_,i)=>item('route',legName(i),null,()=>inspectLeg(i)))
    }
  }
  $('doneRoute').onclick=()=>{closeSheet();fit()}
}
$('routes').onclick=$('routeKey').onclick=routeSheet

// Search, saved places and local history share one keyboard-aware sheet.
const sheet=$('sheet'), list=$('list'), query=$('q'), cache=new Map()
let pending, controller, searchId=0, lastSearch=0, editing=null, fromLibrary=false
function cancelSearch(){
  clearTimeout(pending)
  optionsRequest++
  controller?.abort()
  controller=null
  searchId++
}
function closeSheet(){
  cancelSearch()
  sheet.close()
  document.activeElement?.blur()
}
function handleBack(){
  if(sheet.open&&list.querySelector('.slots')){routeSheet();return true}
  if(!sheet.open){
    if(!rerouting)return false
    $('cancelEdit').click()
    return true
  }
  closeSheet()
  return true
}
$('back').onclick=closeSheet
sheet.oncancel=cancelSearch
function showSheet(title,form){
  cancelSearch()
  $('target')?.remove()
  $('doneRoute').hidden=true
  $('title').dataset.route='no'
  $('title').textContent=title
  list.replaceChildren()
  $('lookup').hidden=form!=='search'
  $('naming').hidden=form!=='name'
  list.hidden=form==='name'
  if(!sheet.open)sheet.showModal()
  list.scrollTop=0
}
function item(symbol,text,sub,fn){
  const row=element('div','','line')
  const btn=control(symbol,text,fn,'item grow')
  const label=element('div',text,'grow')
  if(sub)label.append(element('small',sub))
  btn.append(label)
  row.append(btn)
  list.append(row)
  return row
}
function choice(p,symbol){
  const label=titleFor(p)
  const detail=p.dropped||p.name.startsWith('Pin ')?coords(p):p.name===label?'':p.name.startsWith(label+', ')?p.name.slice(label.length+2):p.name
  return item(symbol,label,detail,()=>{
    closeSheet()
    place(p,slot,true)
  })
}
function localChoices(library=false){
  list.replaceChildren()
  if(!library){
    item('map','Choose on map','',()=>{closeSheet();notify('Tap the map to set '+fieldLabel(slot).toLowerCase()+'.')})
    if(points[slot])item('location_on',titleFor(points[slot]),coords(points[slot])+' · Show on map',()=>{
      closeSheet()
      map.setView(points[slot].xy,16)
    })
  }
  for(const key of ['saved','recent']){
    const items=read(key)
    if(!items.length&&!library)continue
    list.append(element('h3',key==='saved'?'Starred places':'Recent places'))
    if(!items.length)list.append(element('p',key==='saved'?'Tap the star beside a place to save it.':'Selected places will appear here.'))
    items.forEach((p,i)=>{
      const row=choice(p,key==='saved'?'star':'history')
      if(library){
        if(key==='saved')row.append(control('edit','Rename place',()=>namePlace(p,true)))
        row.append(control('delete_outline','Remove from '+key,()=>{
          items.splice(i,1)
          write(key,items)
          fields()
          localChoices(true)
        }))
      }
    })
  }
}
function openSearch(i){
  if(rerouting&&i===0)return
  slot=i
  fields()
  query.value=''
  showSheet(mode?(i>=2?fieldLabel(i):i?'B · Destination':'A · Start'):'Find a place','search')
  localChoices()
  query.focus()
}
$('places').onclick=()=>{
  showSheet(mode?'Places for '+(slot?'B':'A'):'Your places')
  if(mode){
    const row=element('div','','line')
    for(let i=0;i<2;i++){
      const b=control('location_on',fieldLabel(i),()=>{
        slot=i
        fields()
        $('places').click()
      },'grow '+(i===slot?'soft':''))
      b.append(i?'B · End':'A · Start')
      row.append(b)
    }
    sheet.insertBefore(row,list)
    row.id='target'
  }
  localChoices(true)
}
function namePlace(p,library=false){
  editing=p
  fromLibrary=library
  const existing=saved(p)
  showSheet(existing?'Rename place':'Save place','name')
  $('address').textContent=p.dropped?coords(p):p.name
  $('alias').value=existing?.alias || (p.dropped?'':p.name.split(',')[0].slice(0,60))
  $('alias').focus()
  $('alias').select()
}
$('naming').onsubmit=e=>{
  e.preventDefault()
  const alias=$('alias').value.trim()
  if(!alias)return
  write('saved',[{...editing,alias},...read('saved').filter(p=>!same(p,editing))])
  fields()
  closeSheet()
  if(fromLibrary)$('places').click()
  else notify('Saved '+alias)
}
function searchResults(items,source){
  list.replaceChildren()
  if(!items.length)list.append(element('p','No matches. Try another name or use the map.'))
  for(const p of items)choice(p,'location_on')
  list.append(element('small',source+' · © OpenStreetMap'))
  list.scrollTop=0
}
query.oninput=()=>{
  cancelSearch()
  const term=query.value.trim()
  if(!term)return localChoices()
  if(term.length<3){list.replaceChildren(element('p','Type at least 3 letters for suggestions.'));return}
  list.replaceChildren(element('p','Looking for places…'))
  const center=map.getCenter().wrap()
  const key=term+center.lat.toFixed(1)+','+center.lng.toFixed(1)
  if(cache.has(key))return searchResults(cache.get(key),'Photon')
  pending=setTimeout(async()=>{
    const task=new AbortController()
    controller=task
    const timeout=setTimeout(()=>task.abort(),10000)
    try {
      const url='https://photon.komoot.io/api/?limit=6&lang=en&lat='+center.lat+'&lon='+center.lng+'&q='+encodeURIComponent(term)
      const res=await fetch(url,{signal:task.signal})
      if(!res.ok)throw Error()
      const data=await res.json()
      if(task.signal.aborted)return
      const items=data.features.map(f=>{
        const p=f.properties
        const name=[...new Set([p.name,p.street,p.city,p.state,p.country].filter(Boolean))].join(', ')
        return {name,xy:f.geometry.coordinates.slice(0,2).reverse()}
      }).filter(p=>p.name)
      if(cache.size>=30)cache.delete(cache.keys().next().value)
      cache.set(key,items)
      searchResults(items,'Photon')
    }catch{
      if(task===controller&&query.value.trim()===term)list.replaceChildren(element('p','Suggestions unavailable. Tap Search to try a full search.'))
    }finally{clearTimeout(timeout)}
  },600)
}
$('lookup').onsubmit=async e=>{
  e.preventDefault()
  cancelSearch()
  const q=query.value.trim(), id=searchId
  if(!q)return localChoices()
  query.blur()
  const cached=read('queries'), hit=cached.find(entry=>entry.q===q)
  if(hit)return searchResults(hit.items,'Nominatim')
  if(Date.now()-lastSearch<1200)return list.replaceChildren(element('p','Wait a moment and try again.'))
  lastSearch=Date.now()
  list.replaceChildren(element('p','Searching…'))
  try{
    const data=await getJSON('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&q='+encodeURIComponent(q))
    const items=data.map(x=>({name:x.display_name,xy:[+x.lat,+x.lon]}))
    write('queries',[{q,items},...cached].slice(0,25))
    if(searchId===id)searchResults(items,'Nominatim')
  }catch{
    if(searchId===id)list.replaceChildren(element('p','Search unavailable. Check your connection or choose on the map.'))
  }
}
function applyTheme(){
  const pref=localStorage.getItem('theme')||'dark'
  const light=pref==='light'||(pref==='system'&&!phone.systemDark())
  document.documentElement.classList.toggle('light',light)
  document.querySelectorAll('[data-theme]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.theme===pref))
  phone.bars(light)
}
applyTheme()
$('setup').onclick=()=>{
  showSheet('Settings')
  list.append(element('h3','Appearance'))
  const themes=element('div','','themes')
  for(const [key,title] of [['dark','Dark'],['light','Light'],['system','Follow system']]){
    const btn=element('button',title)
    btn.dataset.theme=key
    btn.onclick=()=>{localStorage.setItem('theme',key);applyTheme()}
    themes.append(btn)
  }
  list.append(themes,element('h3','GPS setup'))
  applyTheme()
  item('settings','Developer options','Select mock location app → PinShift',()=>phone.settings())
  list.append(element('p','Turn on Location. Select Fixed for one pin, or a travel mode to set A and B. Tap a field to search or tap the map. Drag a pin to adjust it.'))
  list.append(element('p','Tap the crosshair to center on your device before starting. Tap the blue dot to use that position. Only this feature needs location access.'))
  list.append(element('p','Stop GPS in PinShift or the notification to end playback. Use Route to choose paths, add stops or loop via A. Without looping, GPS holds at B. Sessions end after six hours.'))
  const about=element('section','','about')
  about.setAttribute('aria-label','About PinShift')
  const project=element('a','View project on GitHub')
  project.href='https://github.com/AYUSHOPBOLTE001/Location_emu'
  about.append(element('h3','About PinShift'),
    element('strong','PinShift '+(phone.version?.()||'')),
    element('p','Developed by Ayush Singh'),project,
    element('small','Map data © OpenStreetMap contributors · Leaflet · Photon · Nominatim · Valhalla · OSRM · Material icons'))
  list.append(about)
}
// The service holds the current fix while the replacement is being planned.
// Cancel leaves the running track, its elapsed distance and pause state intact.
$('liveRoute').onclick=()=>{if(running&&mode)phone.editRoute()}
$('cancelEdit').onclick=()=>{if(!submitting)phone.finishEdit('')}
function editFromHere(s){
  if(!running||rerouting)return
  const old=read('plan')
  const remaining=old.points.slice(2).filter((_,i)=>old.ends[i]>s.meters+1)
  const returning=old.loop&&s.meters>=old.ends[old.points.length-2]
  const destination=s.done||s.meters>=s.length?null:returning?old.points[0]:old.points[1]
  running=false
  rerouting=true
  marker.remove()
  $('planner').hidden=false
  $('live').hidden=$('liveBadge').hidden=true
  document.querySelector('main').classList.remove('playing')
  points=[{xy:[s.lat,s.lon],name:'Current position'},destination,...remaining]
  slot=1
  loop=old.loop
  fold(true)
  planRoute()
  notify('GPS held at A. Tap Route to edit stops or select another path.')
}
function editFinished(s){
  if(!rerouting)return
  if(submitting)write('plan',currentPlan())
  submitting=rerouting=false
  switchView(true,s)
}
function editFailed(){
  submitting=false
  notify('Could not apply this route. Retry or cancel.')
}
function currentPlan(){
  return {...preferences(),mode,points:activePoints(),path,ends,loop:!!mode&&loop}
}
$('start').onclick=()=>{
  if(running||submitting)return
  if(!path.length)return planRoute()
  try{
    const spec=JSON.stringify({...preferences(),ends,path,speed:mode?+$('speed').value:0,loop:!!mode&&loop})
    if(spec.length>4000000)throw Error()
    if(rerouting){
      submitting=true
      phone.finishEdit(spec)
    }else{
      write('plan',currentPlan())
      phone.start(spec)
    }
  }catch{
    submitting=false
    notify('Route too large to save. Try a shorter route.')
  }
}
$('pause').onclick=()=>phone.pause()
$('stop').onclick=()=>phone.stop()
function switchView(live,s){
  running=live
  $('planner').hidden=live
  $('live').hidden=$('liveBadge').hidden=!live
  $('toast').hidden=true
  $('locate').disabled=false
  $('locate').setAttribute('aria-label',live?'Follow simulation':'Center on my location')
  document.querySelector('main').classList.toggle('playing',live)
  if(live){
    if(sheet.open)closeSheet()
    ++generation
    clearTimeout(routing)
    if(here)here.remove()
    const plan=read('plan')
    mode=plan.mode
    points=plan.points
    path=plan.path
    loop=!!plan.loop
    limit=plan.limit||0
    waitA=plan.waitA||0
    waitB=plan.waitB||0
    traffic=plan.traffic||0
    ends=plan.ends||[]
    meters=s.length
    routeState=''
    choices=[]
    modeUI()
    $('speed').value=s.speed||1
    $('modeName').textContent=mode?modes[mode][0]:titleFor(points[0])
    $('progressBox').hidden=!mode
    fields()
    draw()
    fold(true)
    summary()
    follow=true
    marker=L.marker([s.lat,s.lon],{icon:L.divIcon({className:'liveDot',iconSize:[20,20]}),zIndexOffset:1000,interactive:false}).addTo(map)
    map.invalidateSize({animate:false}).setView([s.lat,s.lon],16,{animate:false})
  }else{
    marker?.remove()
    if(sheet.open)closeSheet()
    ++generation
    clearTimeout(routing)
    const previous=read('plan')
    mode=previous.mode
    points=previous.points
    path=previous.path
    loop=!!previous.loop
    ends=previous.ends||[]
    meters=ends[ends.length-1]||0
    limit=previous.limit||0
    waitA=previous.waitA||0
    waitB=previous.waitB||0
    traffic=previous.traffic||0
    retry=false
    routeState=''
    choices=[]
    legs=[]
    slot=mode?1:0
    $('start').replaceChildren(icon('play_arrow'),'Start simulation')
    fields()
    draw()
    fold(false)
    summary()
    fit()
    notify('Simulation stopped')
  }
}
function syncState(s){
  const live=s.lat!==undefined
  if(rerouting){
    if(live)return
    rerouting=submitting=false
    switchView(false,s)
  }
  if(live!==running)switchView(live,s)
  if(!live){
    if(s.error&&s.error!==lastError)notify(s.error)
    lastError=s.error
    return
  }
  marker.setLatLng([s.lat,s.lon])
  if(follow&&!map.getBounds().pad(-.22).contains(marker.getLatLng()))map.panTo(marker.getLatLng())
  const left=Math.max(0,s.length-s.meters)
  $('state').textContent=mode&&!left?'Arrived':s.paused?'Paused':'Live'
  $('pause').hidden=!left
  waitingUI(s)
  if(!mode)return
  $('state').textContent=s.paused?'Paused':s.done?'Arrived':s.wait?'Waiting':s.signal?'Traffic':'Live'
  $('pause').hidden=s.done
  const next=ends.findIndex(m=>m>s.meters)
  const upcoming=next<0?points[0]:next<viaCount()?points[next+2]:next===viaCount()?points[1]:points[0]
  const destination=next<0||next>viaCount()?'A':next===viaCount()?'B':'Stop '+(next+1)
  $('next').textContent=upcoming?destination+' · '+titleFor(upcoming):'Start'
  const target=next<0?'':next<viaCount()?String(next+1):next===viaCount()?'B':'A'
  $('modeName').textContent=modes[mode][0]+(loop?' · Lap '+(s.laps+1)+(limit?' of '+limit:''):'')+(target&&!s.wait&&!s.done?' → '+target:'')
  $('distance').textContent=distance(s.meters)+' / '+distance(s.length)
  $('eta').textContent=s.done?(loop?'Holding at A':'Holding at B'):routeTime(left,s.speed,s.remainingWait)+(loop?' to A':' left')
  $('progress').value=s.length?s.meters/s.length:1
  if($('pause').textContent!==(s.paused?'Resume':'Pause'))
    $('pause').replaceChildren(icon(s.paused?'play_arrow':'pause'),s.paused?'Resume':'Pause')
}
modeUI()
planRoute()
