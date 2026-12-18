const $=id=>document.getElementById(id)
$('settingsBtn').onclick=$('method').onclick=()=>$('settings').showModal()
$('done').onclick=()=>$('settings').close()

for(let i=1;i<270;i++) $('stars').insertAdjacentHTML('beforeend',`<i style="left:${i*37.13%100}%;top:${i*i*3.31%100}%;width:${1+i%2}px;aspect-ratio:1;opacity:${i%6/10}"></i>`)
for(let j=-78;j<70;j+=3) $('bands').insertAdjacentHTML('beforeend',`<path d="M-80 ${j}q80 23 160 0" stroke-width="${j%5===0?4:1}" opacity=".27"/>`)
let memories=[]
const date=d=>new Date(d+'T00:00:00Z')
const fmt=d=>date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})

const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const shownEvents=()=>memories.filter(m=>person==='Both'||m.person==='Both'||m.person===person).sort((a,b)=>a.date.localeCompare(b.date))
let person='Both',year=2025,month=null,editing=null

const natal={}
const suns={Val:0,Chris:7}
let rising={Val:'',Chris:''}

for(const p of Object.keys(suns)){
  $(p).innerHTML='<option value="">Use Sun sign</option>'+zodiac.map((z,i)=>'<option value="'+i+'">'+z+' rising</option>').join('')
  $(p).onchange=()=>{rising[p]=$(p).value;render()}
}
// GeoNames cities500, GB settlements in Europe/London. District labels from admin2Codes.
// Filtered and rounded to four decimal places. CC BY 4.0, https://www.geonames.org/
const towns=JSON.parse($('ukTowns').textContent)
const normal=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')
const searchNames=towns.map(t=>normal(t[0].split(',')[0]))
let target
function searchTown(){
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
  $('matches').textContent=q.length<2?'Enter at least two letters.':!matches.length?'No match. Try a nearby town.':matches.length>60?'Showing 60 matches. Keep typing to narrow the list.':''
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
for(const p of Object.keys(suns)){
  $('birth'+p).onclick=$('calc'+p).onclick=()=>{
    target=p
    resetBirth()
    $('birthTitle').textContent=p+'’s signs'
    $('birthday').max=new Date().toISOString().slice(0,10)
    $('birth').showModal()
  }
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
  natal[target]=signs.degrees
  suns[target]=signs.sun
  rising[target]=String(signs.asc)
  $(target).value=rising[target]
  $('signs'+target).textContent=target+' · '+zodiac[signs.sun]+' Sun · '+zodiac[signs.moon]+' Moon'
  $('birth'+target).querySelector('b').textContent='Recalculate signs ↗'
  resetBirth()
  $('birth').close()
  // A single-person filter must not hide the chart just calculated.
  if(person!=='Both')person=target
  if(timelineOpen)focusMonth=null
  render()
  if(timelineOpen)$('views').scrollIntoView({block:'start'})
}
