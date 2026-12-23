const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const source=['app','timers'].map(name=>fs.readFileSync('src/main/assets/'+name+'.js','utf8')).join('\n')
const fn=name=>source.match(new RegExp('function '+name+'\\([^]*?\\n}'))[0]
const stored={points:[{name:'A',xy:[1,1]},{name:'B',xy:[2,2]}],path:[[1,1],[2,2],[1,1]],ends:[1000,2000],mode:3,loop:true}
let requests=0
const ctx={...stored,titleFor:p=>p.name,read:()=>stored,limit:2,traffic:0,waitB:0,waitA:600,
  running:true,rerouting:false,marker:{remove(){}},generation:1,clearTimeout,routing:null,
  document:{querySelector:()=>({classList:{toggle(){},remove(){}}})},$:()=>({setAttribute(){},replaceChildren(){}}),
  fields(){},draw(){},icon(){},summary(){},fold(){},fit(){},notify(){},sheet:{},planRoute(){requests++}}
vm.createContext(ctx)
vm.runInContext(['preferences','duration','routeTime','switchView','editFromHere'].map(fn).join('\n'),ctx)
assert.equal(ctx.preferences().waits.at(-1),600)
ctx.limit=1
assert.equal(ctx.preferences().waits.at(-1),0)
assert.equal(ctx.routeTime(1000,60,ctx.preferences().waits.at(-1)),'1 min')
ctx.switchView(false,{})
assert.equal(requests,0)
assert.deepEqual(ctx.path,stored.path)
ctx.running=true
ctx.editFromHere({done:true,meters:2000,length:2000,lat:1,lon:1})
assert.equal(ctx.points[1],null)
console.log('PASS: hidden wait, ETA, route preservation, completed loop')

// Exercise the same settings handler as the WebView with a stub Android bridge.
{
  const setup = {}
  function node() {
    return {dataset:{}, children:[], setAttribute(){}, append(...items){this.children.push(...items)}}
  }
  const list = node()
  const handler = source.match(/\$\('setup'\)\.onclick=\(\)=>\{[^]*?\n\}/)[0]
  vm.runInNewContext(fn('element')+'\n'+handler, {
    $:()=>setup, list, document:{createElement:node}, phone:{version:()=> '9.8.7'},
    showSheet(){}, item(){}, applyTheme(){}
  })
  setup.onclick()
  const about = list.children.find(el=>el.className==='about')
  assert.ok(about.children.some(el=>el.textContent==='PinShift 9.8.7'))
  assert.ok(about.children.some(el=>el.textContent==='Developed by Ayush Singh'))
  assert.ok(about.children.some(el=>el.href==='https://github.com/AYUSHOPBOLTE001/Location_emu'))
  console.log('PASS: About version, developer and repository')
}
