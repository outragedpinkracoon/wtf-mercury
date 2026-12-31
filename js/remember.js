// Opt-in only. Nothing is written to this device unless the visitor ticks the box.
// Keep privacy-template.html accurate when changing what is saved here.
const memoryKey='wtf-mercury'
const bodies=['Sun','Moon',...planets]
let remembering=false

function savePeople(){
  if(!remembering)return
  const saved=Object.fromEntries(ids.filter(p=>profiles[p]).map(p=>
    [p,{name:profiles[p],sun:suns[p],rising:rising[p],degrees:natal[p]}]))
  try{
    if(Object.keys(saved).length)localStorage.setItem(memoryKey,JSON.stringify(saved))
    else localStorage.removeItem(memoryKey)
  }catch{setRemembering(false)}
}
function setRemembering(on){
  remembering=on
  if(on)savePeople()
  else try{localStorage.removeItem(memoryKey)}catch{}
  // Saving can fail, for example when the browser blocks storage.
  $('rememberSetting').checked=$('rememberBirth').checked=remembering
}
function validPerson(p){
  const sign=n=>Number.isInteger(n)&&n>=0&&n<12
  return !!p&&typeof p.name==='string'&&!!p.name&&p.name.length<=20&&sign(p.sun)&&
    (p.rising===''||typeof p.rising==='string'&&/^\d+$/.test(p.rising)&&sign(Number(p.rising)))&&
    !!p.degrees&&bodies.every(b=>Number.isFinite(p.degrees[b])||b==='Moon'&&p.degrees[b]===undefined)
}
function restorePeople(){
  let saved
  try{saved=JSON.parse(localStorage.getItem(memoryKey))}catch{}
  if(!validPerson(saved?.you))return false
  for(const p of ids){
    const person=saved[p]
    if(!validPerson(person))continue
    profiles[p]=person.name
    suns[p]=person.sun
    rising[p]=person.rising
    natal[p]=Object.fromEntries(bodies.filter(b=>b in person.degrees).map(b=>[b,person.degrees[b]]))
  }
  setRemembering(true)
  return true
}
function clearPeople(){
  for(const store of [profiles,natal,suns,rising])for(const p of ids)delete store[p]
  person='Both'
  month=null
}
function forgetEverything(){
  setRemembering(false)
  clearPeople()
  $('settings').close()
  render()
  window.scrollTo(0,0)
}
$('rememberSetting').onchange=()=>setRemembering($('rememberSetting').checked)
$('forget').onclick=forgetEverything
// Forgetting in one tab must not be undone by another tab that is still open.
window.addEventListener('storage',e=>{
  if((e.key===memoryKey||e.key===null)&&e.newValue===null&&remembering)setRemembering(false)
})
