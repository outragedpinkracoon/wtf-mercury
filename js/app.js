const $=id=>document.getElementById(id)
$('method').onclick=()=>$('guide').showModal()
$('closeGuide').onclick=()=>$('guide').close()
$('settingsBtn').onclick=()=>$('settings').showModal()
$('done').onclick=()=>$('settings').close()

for(let i=1;i<270;i++) $('stars').insertAdjacentHTML('beforeend',`<i style="left:${i*37.13%100}%;top:${i*i*3.31%100}%;width:${1+i%2}px;aspect-ratio:1;opacity:${i%6/10}"></i>`)
for(let j=-78;j<70;j+=3) $('bands').insertAdjacentHTML('beforeend',`<path d="M-80 ${j}q80 23 160 0" stroke-width="${j%5===0?4:1}" opacity=".27"/>`)
const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const today=new Date()
let person='Both',year=today.getFullYear(),month=null

const natal={}
// Visitors, keyed 'you' and 'other'. Filled by the birth form, in memory only.
const ids=['you','other']
const profiles={},suns={},rising={}
const nameOf=p=>escapeText(profiles[p])

for(const p of ids){
  $('rise-'+p).innerHTML='<option value="">Use Sun sign</option>'+zodiac.map((z,i)=>'<option value="'+i+'">'+z+' rising</option>').join('')
  $('rise-'+p).onchange=()=>{rising[p]=$('rise-'+p).value;render()}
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
  $('placeField').hidden=!matches.length
  $('place').disabled=!matches.length
  $('matches').textContent=!q?'':q.length<2?'Enter at least two letters.':!matches.length?'No match. Try a nearby town.':matches.length>60?'Showing 60 matches. Keep typing to narrow the list.':''
}
$('town').oninput=searchTown

function checkClock(){
  $('birthError').textContent=''
  $('clock').value=''
  const ambiguous=$('birthday').value&&$('birthtime').value&&instants($('birthday').value,$('birthtime').value).length===2
  $('clockField').hidden=!ambiguous
  $('clock').required=!!ambiguous
}
$('birthday').oninput=$('birthtime').oninput=checkClock

function resetBirth(){
  $('birthForm').reset()
  searchTown()
  checkClock()
}
for(const p of ids){
  $('birth-'+p).onclick=$('calc-'+p).onclick=()=>{
    target=p
    resetBirth()
    $('birthTitle').textContent=p==='you'?'Your birth details':'Their birth details'
    $('nameLabel').textContent=p==='you'?'Your name (optional)':'Their name'
    $('birthName').value=profiles[p]||''
    $('birthName').required=p==='other'
    $('birthday').max=new Date().toISOString().slice(0,10)
    $('birth').showModal()
  }
}
$('removeOther').onclick=()=>{
  for(const store of [profiles,natal,suns,rising])delete store.other
  person='Both'
  render()
}
function renderProfiles(){
  const added=ids.filter(p=>profiles[p])
  if(!added.includes(person))person='Both'
  $('readings').hidden=$('settingsBtn').hidden=!added.length
  $('jumpDown').href=added.length?'#views':'#start'
  $('jumpDown').textContent=added.length?'Jump to readings ↓':'Get your readings ↓'
  $('birth-other').hidden=!profiles.you
  for(const p of ids){
    const has=!!profiles[p]
    $('name-'+p).textContent=profiles[p]||(p==='you'?'You':'Someone else')
    $('profile-'+p).textContent=!has?'':zodiac[suns[p]]+' Sun'+(rising[p]===''?'':' · '+zodiac[rising[p]]+' rising')+(natal[p]?' · Natal aspects':' · Sign only')
    $('birth-'+p).querySelector('b').textContent=has?'Recalculate signs ↗':p==='you'?'＋ Add birth details':'＋ Add someone else'
    $('settings-'+p).hidden=!has
    if(!has)continue
    $('rise-'+p).value=rising[p]
    $('signs-'+p).textContent=profiles[p]+' · '+zodiac[suns[p]]+' Sun'+(natal[p]?' · '+zodiac[Math.floor(natal[p].Moon/30)]+' Moon':'')
    $('calc-'+p).textContent='✦ Recalculate '+profiles[p]+'’s signs'
  }
  $('people').hidden=added.length<2
  $('people').innerHTML=added.length<2?'':'<button data-person="Both">Both</button>'+added.map(p=>'<button data-person="'+p+'"><span class="'+p+'">●</span> '+nameOf(p)+'</button>').join('')
  return added
}
$('cancelBirth').onclick=()=>$('birth').close()
$('birth').onclose=resetBirth
$('birthForm').onsubmit=e=>{
  e.preventDefault()
  if(!$('place').value){$('birthError').textContent='Choose a listed town first.';return}
  const times=instants($('birthday').value,$('birthtime').value)
  if(!times.length){$('birthError').textContent='The clocks skipped that time. Check your local birth time.';return}
  if(times.length>1&&!$('clock').value){checkClock();return}
  const [,lat,lon]=towns[Number($('place').value)]
  const signs=birthSigns(times[Number($('clock').value)],lat,lon)
  profiles[target]=$('birthName').value.trim()||(target==='you'?'You':'Someone else')
  natal[target]=signs.degrees
  suns[target]=signs.sun
  rising[target]=String(signs.asc)
  person='Both'
  resetBirth()
  $('birth').close()
  render()
}
