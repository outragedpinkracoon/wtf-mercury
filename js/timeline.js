const signStyle=['initiative','stability','curiosity','care','self-expression','precision','fairness','trust','exploration','discipline','independence','imagination']
const planetStyle={Mercury:'communication',Venus:'connection',Mars:'drive',Jupiter:'growth',Saturn:'limits',Uranus:'change',Neptune:'dreams',Pluto:'power'}

let results
function reading(p,i){
  const r=results[p][i]
  const prev=i?results[p][i-1]:highlight(p,sky(year-1)[11])
  const {planet,z,area,events}=r
  const repeat=prev.area===area
  const same=repeat&&prev.planet===planet
  const turn=events.find(e=>e.type.startsWith('turns'))
  const action=turn||events.find(e=>e.type!=='leaves')||events[0]
  let lead=planet+' '+(action?action.type:r.backwards?'is retrograde in':same?'is still in':'is in')+' '+zodiac[z]
  if(repeat&&!same)lead=areas[area]+' again. '+lead
  const {opening,followUp}=readings[areas[area]][planet]
  const revisiting=action?.type==='turns retrograde in'||action?.type==='backs into'
  const developing=action?.type==='turns direct in'||action?.type==='leaves'||same
  const line=developing&&!revisiting?followUp:opening
  return lead+'. '+line
}
const current=()=>year+'-'+String((month??0)+1).padStart(2,'0')+'-01'
const inMonth=i=>shownEvents().filter(m=>m.date.startsWith(String(year))&&Number(m.date.slice(5,7))===i+1)
const people=()=>person==='Both'?['Val','Chris']:[person]
const sign=t=>t==='good'?'+':'−'
function story(p,i){
const {tone}=results[p][i]
const summary=reading(p,i)
return `<div><strong class="${tone}">${sign(tone)} ${p}</strong><p>${escapeText(summary)}</p></div>`
}
function evidence(p,i){
  const {planet,z,days,entry,turn,relation,score,area,events}=results[p][i]
  const motion=events.map(e=>e.day+' '+names[i]+' UTC · '+planet+' '+e.type+' '+zodiac[z]).join('<br>')
  const meaning=planet+' suggests '+planetStyle[planet]+'. '+zodiac[z]+' adds '+signStyle[z]+'. The '+(rising[p]===''?'Sun-sign reading':'house')+' points to '+areas[area].toLowerCase()+'.'
  const basis=rising[p]===''?'solar sign area':'Whole Sign house'
  const parts=[days+' sampled days',entry?'14 for changing sign':'',turn?'20 for reversing direction':'',relation?'8 for '+relation:''].filter(Boolean)
  return '<p>'+p+' · '+planet+' in '+zodiac[z]+' · '+basis+' '+(area+1)+'<br>'+parts.join(' + ')+' = '+score+' points.<br>'+(motion?motion+'<br>':'')+meaning+'</p>'
}
function annualTopics(p,tone){
  const topics=new Map()
  results[p].forEach((r,i)=>{
    if(r.tone!==tone)return
    const topic=areas[r.area]
    if(!topics.has(topic))topics.set(topic,[])
    topics.get(topic).push(names[i].slice(0,3))
  })
  return [...topics].sort((a,b)=>b[1].length-a[1].length)
}
function renderVerdict(){
  $('verdict').innerHTML=['bad','good'].map(tone=>{
    const groups=people().map(p=>({p,topics:annualTopics(p,tone)}))
    const lists=groups.map(({p,topics})=>{
      const label=person==='Both'?'<strong>'+p+'</strong>':''
      const text=topics.map(([topic])=>topic).join(', ')||'Nothing this year'
      return `<div class="topicList">${label}<span>${text}</span></div>`
    }).join('')
    return `<div class="${tone}"><h2>${sign(tone)} ${tone==='bad'?'Fucked for':'Good for'}</h2>
      ${lists}</div>`
  }).join('')
}
function render(){
for(const p of Object.keys(suns)){
  $('profile'+p).textContent=zodiac[suns[p]]+' Sun'+(rising[p]===''?'':' · '+zodiac[rising[p]]+' rising')
}
const months=sky(year)
results=Object.fromEntries(Object.keys(suns).map(p=>[p,months.map(m=>highlight(p,m))]))
renderVerdict()
$('yearText').textContent=year
$('prev').disabled=year===1900
$('next').disabled=year===2100
document.querySelectorAll('[data-person]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.person===person))
$('grid').style.setProperty('--people',people().length)
$('grid').innerHTML='<div class="line heading"><span>Month</span>'+people().map(p=>'<span>'+p+' <small>'+zodiac[rising[p]===''?suns[p]:rising[p]]+(rising[p]===''?' Sun':' rising')+'</small>'+'</span>').join('')+'</div>'+names.map((name,i)=>{
const open=i===month,events=inMonth(i)
return `<div class="line month"><button class="when" data-month="${i}" aria-label="${name} ${year}" aria-expanded="${open}">${name.slice(0,3)}${events.length?'<i>●</i>':''}</button>
${people().map(p=>{
const {tone,area}=results[p][i]
const topic=areas[area]
return `<button class="${tone}" aria-expanded="${open}" data-month="${i}" aria-label="${name}, ${p}, ${tone==='good'?'benefit':'disaster'} for ${topic}"><b>${sign(tone)}</b>${topic}</button>`
}).join('')}</div>
${open?`<div class="reading"><div class="flex"><h2>${name} ${year}</h2><button id="collapse">Close ×</button></div>
<div class="pair">${people().map(p=>story(p,i)).join('')}</div>
<details><summary>Why these picks?</summary>${people().map(p=>evidence(p,i)).join('')}</details>
${events.map(m=>`<button class="memory" data-edit="${memories.indexOf(m)}">${fmt(m.date)} · ${m.person} · ${escapeText(m.text)} ${m.sample?'(sample)':''} ✎</button>`).join('')}
<div><button class="memory" id="newMemory">＋ Add a memory</button></div></div>`:''}`
}).join('')
}
function reveal(){
const row=document.querySelector('.when[aria-expanded=true]')
if(row&&row.getBoundingClientRect().bottom+340>innerHeight)row.scrollIntoView({block:'start'})
}
function viewEvent(m){
year=Number(m.date.slice(0,4));month=Number(m.date.slice(5,7))-1
render();document.querySelector('.when[aria-expanded=true]').scrollIntoView({block:'start'})
}
$('prev').onclick=()=>{year--;month=null;render()}
$('next').onclick=()=>{year++;month=null;render()}
document.addEventListener('click',e=>{
const b=e.target.closest('button')
if(!b)return
const {person:p,month:i,event:m,edit}=b.dataset
if(p){person=p;render()}
if(i!==undefined||b.id==='collapse'){
const n=i===undefined?month:Number(i)
month=month===n?null:n
render();document.querySelector('.when[data-month="'+n+'"]').focus({preventScroll:true});reveal()
}
if(m!==undefined){$('eventList').close();viewEvent(memories[m])}
if(edit!==undefined)openEditor(memories[edit])
if(b.id==='newMemory')openEditor(null)
})
function openEditor(m){
editing=m
$('formTitle').textContent=m?'Edit memory':'What happened?'
$('when').value=m?.date||current()
$('who').value=m?.person||person
$('memory').value=m?.text||''
$('remove').hidden=!m
$('editor').showModal()
}
$('add').onclick=()=>openEditor(null)
$('cancel').onclick=()=>$('editor').close()
$('remove').onclick=()=>{memories=memories.filter(m=>m!==editing);$('editor').close();render()}
$('form').onsubmit=e=>{
e.preventDefault()
if(!$('memory').value.trim())return
const m={date:$('when').value,text:$('memory').value.trim(),person:$('who').value}
if(editing)memories[memories.indexOf(editing)]=m
else memories.push(m)
if(m.person!==person)person='Both'
$('editor').close();viewEvent(m)
}
$('list').onclick=()=>{
$('events').innerHTML=shownEvents().map(m=>`<button data-event="${memories.indexOf(m)}">${fmt(m.date)} · ${m.person} · ${escapeText(m.text)}</button>`).join('')||'No memories yet.'
$('eventList').showModal()
}
$('closeList').onclick=()=>$('eventList').close()
render()
