const planetStyle={Mercury:'a conversation',Venus:'a closer connection',Mars:'a burst of energy',Jupiter:'a bigger opportunity',Saturn:'a firm boundary',Uranus:'a sudden change',Neptune:'a new vision',Pluto:'a shift in power'}

const bodyTheme={Sun:'your sense of self',Moon:'your emotional needs',Mercury:'how you communicate',Venus:'what you value',Mars:'your drive',Jupiter:'your ambitions',Saturn:'your responsibilities',Uranus:'your independence',Neptune:'your imagination',Pluto:'your need for control'}
const symbols={good:'+',bad:'−',mixed:'±'}
const labels={good:'Support',bad:'Friction',mixed:'Mixed'}
const houses=['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth']
const verbs={trine:'trines',square:'squares',opposition:'opposes',sextile:'sextiles',conjunction:'meets'}

let results
function placement(p,r){
  const {planet,z,area,events,hit}=r
  const turn=events.find(e=>e.type.startsWith('turns'))
  const event=turn||events.find(e=>e.type!=='leaves')||events[0]
  const position=hit?planet+' in '+zodiac[z]+' '+verbs[r.relation]+' your natal '+r.body:
    planet+' '+(event?.type||(r.backwards?'retrograde in':'in'))+' '+zodiac[z]
  // A Sun sign alone cannot establish an ascendant or a natal house.
  return rising[p]===''?position:position+' · '+houses[area]+' house'
}
function reading(p,i){
  const r=results[p][i]
  const previous=i?results[p][i-1]:picks(p,year-1)[11]
  const same=previous.area===r.area && previous.planet===r.planet
  const turn=r.events.find(e=>e.type.startsWith('turns'))
  const movesOn=turn?turn.type==='turns direct in':
    same||r.events.some(e=>e.type==='leaves')
  const copy=readings[areas[r.area]][r.planet]
  const themes=movesOn?copy.followUp:copy.opening
  return themes+' '+emphasisFor(copy,r.tone)
}
function emphasisFor(copy,tone){
  return tone==='mixed'?copy.good+' '+copy.bad:copy[tone]
}
const current=()=>year+'-'+String((month??0)+1).padStart(2,'0')+'-01'
const inMonth=i=>shownEvents().filter(m=>m.date.startsWith(String(year))&&Number(m.date.slice(5,7))===i+1)
const people=()=>person==='Both'?['Val','Chris']:[person]
const sign=t=>symbols[t]
function yearStrip(t,i){
  const from=Date.UTC(year,0,1),to=Date.UTC(year+1,0,1)
  const pct=ms=>Math.max(0,Math.min(100,100*(ms-from)/(to-from)))
  const bands=t.windows.filter(w=>w.start<to&&w.end>from).map(w=>
    `<i style="left:${pct(w.start)}%;width:${pct(w.end)-pct(w.start)}%"></i>`).join('')
  const peaks=t.peaks.filter(h=>h.ms>=from&&h.ms<to).map(h=>
    `<b style="left:${pct(h.ms)}%"></b>`).join('')
  const months=names.map((name,n)=>`<span class="${n===i?'selected':''}">${name[0]}</span>`).join('')
  return `<div class="yearStrip" aria-hidden="true">${months}${bands}${peaks}</div>`
}
function timing(r,i){
  const t=transitFor(r)
  const phase=phaseFor(t,year,i)
  const last=t.windows[t.windows.length-1]
  const date=ms=>dateLabel.format(ms)
  const current=r.window||t.current
  const later=current!==last
  const title=later?'This spell ends':r.hit?'When does this end?':'When does '+r.planet+' leave '+zodiac[r.z]+'?'
  const rows=t.windows.map(w=>{
    const active=w.start<Date.UTC(year,i+1,1)&&w.end>Date.UTC(year,i,1)
    const peaks=w.peaks.map(peak=>{
      const n=t.peaks.indexOf(peak)+1
      const label=t.peaks.length>1?'Pass '+n+' of '+t.peaks.length:'Exact'
      return `<div class="peak">◆ ${label} · ${date(peak.ms)} · ${peak.backwards?'retrograde':'direct'}</div>`
    }).join('')
    return `<div class="visit${active?' active':''}">${date(w.start)} – ${date(w.end)}${peaks}</div>`
  }).join('')
  const note=r.hit?'Within '+orbDegrees+'° of the aspect':'Time in this sign, not a personal forecast'
  return `<div class="timing"><strong>${phase}</strong>
    <div>${title} <b>${date(current.end)}</b></div>
    ${later?'<div>Final exit <b>'+date(last.end)+'</b></div>':''}
    ${yearStrip(t,i)}
    ${rows}<div class="timingNote">${note} · UTC${t.windows.length>1?' · Gaps are inactive.':''}</div></div>`
}
function shortDate(ms){
  const d=new Date(ms)
  return d.getUTCFullYear()===year?d.getUTCDate()+' '+names[d.getUTCMonth()].slice(0,3):dateLabel.format(ms)
}
function secondaryList(p,i){
  const groups=otherInfluences(p,i)
  const horizon=Date.UTC(year+1,i+1,1)
  const distant=r=>!r.hit&&r.window.end>horizon
  const background=Object.values(groups).flat().filter(distant).sort((a,b)=>a.window.end-b.window.end)
  function interpretation(r){
    const copy=readings[areas[r.area]][r.planet]
    const aspect=r.hit?' · '+r.relation+' natal '+r.body:''
    const label=r.window.start>=Date.UTC(year,i,1)?copy.opening:copy.followUp
    return `<div class="secondaryCopy"><strong>${r.planet} in ${zodiac[r.z]}${aspect}</strong>
      <p>${escapeText(label+' '+emphasisFor(copy,r.tone))}</p>
      ${timing(r,i)}</div>`
  }
  function rowsFor(items){
    // Combine concurrent mentions of the same theme. Keep every date inside.
    const groups=new Map()
    for(const item of items){
      if(!groups.has(item.area))groups.set(item.area,[])
      groups.get(item.area).push(item)
    }
    return [...groups.values()].map(rows=>{
      const last=rows[rows.length-1]
      const tone=rows.every(r=>r.tone===last.tone)?last.tone:'mixed'
      const duplicate=results[p][i].area===last.area||
        Object.values(groups).flat().some(r=>r.area===last.area&&!rows.includes(r))
      const count=rows.length>1?' ×'+rows.length:duplicate?' · '+last.planet:''
      return `<details class="secondary">
        <summary><span class="${tone}">${sign(tone)} ${escapeText(areas[last.area])}${count}</span>
          <span class="until">Until ${shortDate(last.window.end)}</span></summary>
        ${rows.map(interpretation).join('')}</details>`
    }).join('')
  }
  function group(title,rows){
    return rows.length?`<h3>${title}</h3>${rowsFor(rows)}`:''
  }
  const {ongoing,ending}=groups
  const starting=groups.starting.filter(r=>!distant(r))
  return `<div class="otherInfluences">
    ${group('Still going on',ongoing.filter(r=>!distant(r)))}
    ${group('Finally fucking off',ending)}
    ${starting.length?`<details class="newVisits"><summary>Also starting · ${starting.length}</summary>${rowsFor(starting)}</details>`:''}
    ${background.length?`<details class="newVisits"><summary>Long-term background · ${background.length}</summary><p class="timingNote">These dates track planets in signs, not how long a personal issue will last.</p>${rowsFor(background)}</details>`:''}
  </div>`
}
function story(p,i){
  const r=results[p][i]
  const t=transitFor(r)
  const status=phaseFor(t,year,i)
  return `<div class="personStory"><strong class="${r.tone}">${sign(r.tone)} ${p} · ${escapeText(areas[r.area])}</strong>
    <div class="placement">${escapeText(placement(p,r))}</div>
    <p>${escapeText(reading(p,i))}</p>
    <details class="mainDates"><summary>${status} · Until ${shortDate(t.current.end)}</summary>
      ${timing(r,i)}</details>
    ${secondaryList(p,i)}</div>`
}
function aspectText(h){
  const d=new Date(h.ms)
  return d.getUTCDate()+' '+names[d.getUTCMonth()]+' UTC · '+h.planet+' in '+zodiac[h.z]+' '+h.relation+' natal '+h.body+' ('+h.angle+'°). '+h.planet+' at '+h.target.toFixed(2)+'°, natal '+h.body+' at '+h.degree.toFixed(2)+'°.'
}
function debugDetails(i,search=window.location.search){
  if(new URLSearchParams(search).get('debug')!=='1')return ''
  return `<details><summary>Why these picks?</summary>${people().map(p=>evidence(p,i)).join('')}</details>`
}
function evidence(p,i){
  const r=results[p][i]
  const {planet,z,days,entryPoints,turn,relation,score,area,events,hit,counter}=r
  const basis=rising[p]===''?'solar sign area':'Whole Sign house'
  const head=p+' · '+basis+' '+(area+1)+' · '+areas[area]
  if(hit){
    const other=counter?'<br>Also in this area · '+aspectText(counter):''
    return '<p>'+head+'<br>'+aspectText(hit)+other+'<br>Symbolic themes · '+planetStyle[planet]+' and '+bodyTheme[hit.body]+'.</p>'
  }
  const motion=events.map(e=>e.day+' '+names[i]+' UTC · '+planet+' '+e.type+' '+zodiac[z]).join('<br>')
  const parts=[days+' sampled days',entryPoints?entryPoints+' for changing sign':'',turn?'60 for reversing direction':'',relation?'6 for '+relation:''].filter(Boolean)
  return '<p>'+head+'<br>'+planet+' in '+zodiac[z]+' · '+(relation||'no major sign aspect')+' to '+zodiac[baseSign(p)]+'.<br>'+parts.join(' + ')+' = '+score+' ranking points.<br>'+motion+'</p>'
}

const toneOrder=['good','mixed','bad']
function annualTopics(p){
  const counts=new Map()
  for(const {area,tone} of results[p]){
    if(!counts.has(area))counts.set(area,{good:0,bad:0,mixed:0})
    counts.get(area)[tone]++
  }
  const recurring=[]
  for(const [area,c] of counts){
    const total=c.good+c.bad+c.mixed
    if(total<2)continue
    const tone=c.good>total/2?'good':c.bad>total/2?'bad':'mixed'
    recurring.push({area,tone,total,...c})
  }
  return recurring.sort((a,b)=>toneOrder.indexOf(a.tone)-toneOrder.indexOf(b.tone)||b.total-a.total)
}
function renderVerdict(){
  $('verdict').innerHTML=people().map(p=>{
    const themes=annualTopics(p)
    const lines=themes.map(r=>{
      const counts=toneOrder.filter(t=>r[t]).map(t=>r[t]+' '+labels[t].toLowerCase()).join(' · ')
      return `<div class="topicList"><span class="${r.tone}">${symbols[r.tone]} ${areas[r.area]}</span><small>${r.total} months · ${counts}</small></div>`
    })
    return `<div class="annual"><h2>${p} · Recurring themes</h2>${lines.join('')||'<p>No topic came up twice.</p>'}</div>`
  }).join('')
}
function render(){
for(const p of Object.keys(suns)){
  $('profile'+p).textContent=zodiac[suns[p]]+' Sun'+(rising[p]===''?'':' · '+zodiac[rising[p]]+' rising')+(natal[p]?' · Natal aspects':' · Sign only')
}
results=Object.fromEntries(Object.keys(suns).map(p=>[p,picks(p,year)]))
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
const topic=escapeText(areas[area])
const phase=phaseFor(transitFor(results[p][i]),year,i)
return `<button class="${tone}" aria-expanded="${open}" data-month="${i}" aria-label="${name}, ${p}, ${labels[tone]} for ${topic}, ${phase}"><b>${sign(tone)}</b><span class="monthTopic">${topic}<span class="phase">${phase}</span></span></button>`
}).join('')}</div>
${open?`<div class="reading"><div class="flex"><h2>${name} ${year}</h2><button id="collapse">Close ×</button></div>
<div class="pair">${people().map(p=>story(p,i)).join('')}</div>
${debugDetails(i)}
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
