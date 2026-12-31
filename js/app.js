const $=id=>document.getElementById(id)
$('method').onclick=()=>$('guide').showModal()
$('closeGuide').onclick=()=>$('guide').close()
$('settingsBtn').onclick=()=>$('settings').showModal()
$('done').onclick=()=>$('settings').close()

const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const today=new Date()
let person='Both',year=today.getFullYear(),month=null

const natal={}
// Visitors, keyed 'you' and 'other'. Filled by the birth form, in memory only.
const ids=['you','other']
const profiles={},suns={},rising={}
const nameOf=p=>escapeText(profiles[p])
// Someone who skipped the name field is stored as “You”.
const ownerOf=p=>p==='you'&&profiles[p]==='You'?'Your':nameOf(p)+'’s'

for(const p of ids){
  $('rise-'+p).innerHTML='<option value="">Don’t know (use Sun sign)</option>'+zodiac.map((z,i)=>'<option value="'+i+'">Rising sign: '+z+'</option>').join('')
  $('rise-'+p).onchange=()=>{rising[p]=$('rise-'+p).value;savePeople();render()}
}
// GeoNames cities500, GB settlements in Europe/London. District labels from admin2Codes.
// Filtered and rounded to four decimal places. CC BY 4.0, https://www.geonames.org/
const towns=JSON.parse($('ukTowns').textContent)
const normal=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')
const searchNames=towns.map(t=>normal(t[0].split(',')[0]))
let target
function searchTown(){
  $('birthError').textContent=''
  const q=normal($('town').value)
  const matches=[]
  $('place').replaceChildren()
  if(q.length>=2){
    searchNames.forEach((name,i)=>{if(name.startsWith(q))matches.push(i)})
    matches.sort((a,b)=>Number(searchNames[b]===q)-Number(searchNames[a]===q))
    if(matches.length>1 && (searchNames[matches[1]]===q || searchNames[matches[0]]!==q))
      $('place').add(new Option('Choose a town',''))
    for(const i of matches.slice(0,60))$('place').add(new Option(towns[i][0],i))
  }
  $('place').disabled=!matches.length
  renderSuggestions()
  $('matches').textContent=!q?'':q.length<2?'Enter at least two letters.':!matches.length?'No match. Try a nearby town.':matches.length>60?'Loads of those. Keep typing to narrow it down.':''
}
// Suggestions mirror the hidden select, which stays the source of truth.
function renderSuggestions(){
  $('suggest').replaceChildren(...[...$('place').options].filter(o=>o.value!=='').map(o=>{
    const b=document.createElement('button')
    b.type='button'
    b.textContent=o.text
    b.setAttribute('aria-pressed',o.selected)
    b.onclick=()=>{
      $('place').value=o.value
      $('town').value=o.text
      $('birthError').textContent=''
      $('matches').textContent=''
      $('suggest').replaceChildren()
      $('town').focus()
    }
    return b
  }))
}
$('town').oninput=searchTown

function checkClock(){
  $('birthError').textContent=''
  $('clock').value=''
  const ambiguous=$('birthday').value&&$('birthtime').value&&instants($('birthday').value,$('birthtime').value).length===2
  $('clockField').hidden=!ambiguous
  $('clock').required=!!ambiguous
}
// Without a birth time there is no rising sign, so the town isn't needed either.
function checkTime(){
  const unknown=$('noTime').checked
  $('timeField').hidden=$('townField').hidden=unknown
  $('noTimeNote').hidden=!unknown
  $('birthtime').required=$('town').required=!unknown
  if(unknown){
    $('birthtime').value=$('town').value=''
    searchTown()
  }
  checkClock()
}
$('noTime').onchange=checkTime
$('birthday').oninput=$('birthtime').oninput=checkClock

function resetBirth(){
  $('birthForm').reset()
  $('rememberBirth').checked=remembering
  searchTown()
  checkTime()
}
for(const p of ids){
  $('birth-'+p).onclick=$('calc-'+p).onclick=()=>{
    target=p
    resetBirth()
    $('birthTitle').textContent=p==='you'?'Your birth details':'Their birth details'
    $('nameLabel').textContent=p==='you'?'Your name (optional)':'Their name'
    $('noTimeLabel').textContent=p==='you'?'I don’t know my birth time':'I don’t know their birth time'
    $('birthName').value=profiles[p]||''
    $('birthName').required=p==='other'
    // Asked once, before the first reading. It stays linked in the footer.
    $('cool').required=!profiles.you
    $('coolField').hidden=$('coolNote').hidden=!!profiles.you
    $('birthday').max=new Date().toISOString().slice(0,10)
    $('birth').showModal()
  }
}
$('removeOther').onclick=()=>{
  for(const store of [profiles,natal,suns,rising])delete store.other
  savePeople()
  person='Both'
  render()
}
function renderProfiles(){
  const added=ids.filter(p=>profiles[p])
  if(!added.includes(person))person='Both'
  $('readings').hidden=$('settingsBtn').hidden=!added.length
  document.body.classList.toggle('ready',!!added.length)
  $('hero').hidden=!!added.length
  $('birth-other').hidden=!profiles.you||!!profiles.other
  for(const p of ids){
    const has=!!profiles[p]
    $('settings-'+p).hidden=!has
    if(!has)continue
    $('rise-'+p).value=rising[p]
    $('signs-'+p).textContent=profiles[p]+' · '+zodiac[suns[p]]+' Sun'+(natal[p]?.Moon!==undefined?' · '+zodiac[Math.floor(natal[p].Moon/30)]+' Moon':'')
    $('calc-'+p).textContent='Change birth details'
  }
  $('people').hidden=added.length<2
  $('people').innerHTML=added.length<2?'':'<button data-person="Both">Both</button>'+added.map(p=>'<button data-person="'+p+'"><span class="'+p+'">●</span> '+nameOf(p)+'</button>').join('')
  return added
}
$('cancelBirth').onclick=()=>$('birth').close()
$('birth').onclose=resetBirth
$('birthForm').onsubmit=e=>{
  e.preventDefault()
  const unknown=$('noTime').checked
  if(!unknown&&!$('place').value){$('birthError').textContent='Pick a town from the list.';$('town').focus();return}
  const times=instants($('birthday').value,unknown?'12:00':$('birthtime').value)
  if(!times.length){$('birthError').textContent='The clocks skipped that time. Check your local birth time.';return}
  if(times.length>1&&!$('clock').value){checkClock();return}
  const [,lat,lon]=unknown?['',52,0]:towns[Number($('place').value)]
  const signs=birthSigns(times[Number($('clock').value)],lat,lon)
  profiles[target]=$('birthName').value.trim()||(target==='you'?'You':'Someone else')
  // The Moon covers about 13° a day, so a midday guess would give false dates.
  if(unknown)delete signs.degrees.Moon
  natal[target]=signs.degrees
  suns[target]=signs.sun
  rising[target]=unknown?'':String(signs.asc)
  person='Both'
  setRemembering($('rememberBirth').checked)
  resetBirth()
  $('birth').close()
  $('settings').close()
  render()
  reveal()
}
// Send visitors straight to the finished wheel and let it unfurl once.
function reveal(){
  window.scrollTo(0,0)
  $('views').focus({preventScroll:true})
  $('wheel').classList.remove('unfurl')
  $('wheel').getBoundingClientRect()
  $('wheel').classList.add('unfurl')
  setTimeout(()=>$('wheel').classList.remove('unfurl'),1500)
}
renderHero()
$('blameBtn').innerHTML=mercurySvg('bad')
$('blameBtn').onclick=()=>{
  $('blameQuip').textContent=poke('bad')
  for(const [el,name] of [[$('blameBtn').firstElementChild,'poked'],[$('blameQuip'),'pop']]){
    el.classList.remove(name)
    el.getBoundingClientRect()
    el.classList.add(name)
  }
}
