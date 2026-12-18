const planetStyle={Mercury:'a conversation',Venus:'a closer connection',Mars:'a burst of energy',Jupiter:'a bigger opportunity',Saturn:'a firm boundary',Uranus:'a sudden change',Neptune:'a new vision',Pluto:'a shift in power'}

const bodyTheme={Sun:'your sense of self',Moon:'your emotional needs',Mercury:'how you communicate',Venus:'what you value',Mars:'your drive',Jupiter:'your ambitions',Saturn:'your responsibilities',Uranus:'your independence',Neptune:'your imagination',Pluto:'your need for control'}
const symbols={good:'+',bad:'−',mixed:'±'}
const labels={good:'Support',bad:'Friction',mixed:'Mixed'}
const houses=['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth']
const verbs={trine:'trines',square:'squares',opposition:'opposes',sextile:'sextiles',conjunction:'meets'}

let results
function reading(r){
  const area=areas[r.area]
  const topic=subtopics[area][r.planet]
  return {label:escapeText(topic),meaning:escapeText(timelineMeanings[area][topic][r.tone])}
}

function placement(p,r){
  const {planet,z,area,events,hit}=r
  const moves=events.map(e=>e.type)
  let position
  if(hit)position=planet+' in '+zodiac[z]+' '+verbs[r.relation]+' your natal '+r.body
  else if(moves.includes('backs into')){
    position=planet+' returns to '+zodiac[z]+' in retrograde'
    if(moves.includes('turns direct in'))position+=' and turns direct'
  }else if(moves.includes('turns retrograde in')&&moves.includes('turns direct in')){
    position=planet+' turns retrograde and then direct in '+zodiac[z]
  }else{
    const event=events.find(e=>e.type.startsWith('turns'))||events.find(e=>e.type==='enters')||events[0]
    position=planet+' '+(event?.type||(r.backwards?'retrograde in':'in'))+' '+zodiac[z]
  }
  return rising[p]===''?position:position+' · '+houses[area]+' house'
}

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
  const phase=phaseFor(t,year,i,r.tone)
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
function story(p,i){
  const r=results[p][i]
  const {label,meaning}=reading(r)
  const t=transitFor(r)
  return `<div class="personStory">
    <details class="mainDates"><summary>
      <span class="personName ${p.toLowerCase()}">${p}</span>
      <span class="mainTopic ${r.tone}">${sign(r.tone)} ${label}</span>
      <span class="placement">${escapeText(placement(p,r))}</span>
      <span class="themeLine">${meaning}</span>
      <span class="openReading">${t.current.end<today.getTime()?'Ended':'Until'} ${shortDate(t.current.end)} <span class="readMore">Show dates</span><span class="readLess">Hide dates</span></span>
    </summary>
      ${timing(r,i)}
    </details>
  </div>`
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
function defaultMonth(){
  return year===today.getFullYear()?today.getMonth():0
}
function renderVerdict(){
  const i=month??defaultMonth()
  const picks=people().map(p=>{
    const {tone}=results[p][i]
    return `<span class="${tone}">${symbols[tone]} ${p} · ${labels[tone]}</span>`
  })
  $('blend').innerHTML=`<h2>${names[i]}</h2>${picks.join('')}<button id="seeTiming">When does it end? →</button>`
  $('seeTiming').onclick=()=>{
    $('timelineTab').click()
    $('timingMonth').focus({preventScroll:true})
  }
  $('verdict').innerHTML=people().map(p=>{
    const themes=annualTopics(p)
    const lines=themes.map(r=>{
      const counts=toneOrder.filter(t=>r[t]).map(t=>r[t]+' '+labels[t].toLowerCase()).join(' · ')
      return `<div class="topicList"><span class="${r.tone}">${symbols[r.tone]} ${areas[r.area]}</span><small>${r.total} months · ${counts}</small></div>`
    })
    return `<div class="annual"><h2>${p} · Recurring themes</h2>${lines.join('')||'<p>No topic came up twice.</p>'}</div>`
  }).join('')
}
let activeView='calendar'
const views={calendar:'calendarView',timeline:'gantt',why:'whyView',good:'whyView'}
for(const view of Object.keys(views)){
  $(view+'Tab').onclick=()=>{
    if(view===activeView)return
    const summary=views[view]==='whyView'
    if(summary&&views[activeView]!=='whyView'){
      const selected=activeView==='timeline'?timingMonth:month
      $('whyMonth').value=selected??''
    }
    const previous=activeView
    activeView=view
    for(const [key,id] of Object.entries(views)){
      $(id).hidden=id!==views[view]
      $(key+'Tab').setAttribute('aria-pressed',key===view)
    }
    $('year').hidden=summary
    $('whyDate').hidden=!summary
    if(view==='timeline'){
      const chosen=views[previous]==='whyView'?$('whyMonth').value:month
      focusMonth=chosen===''||chosen===null?null:Number(chosen)
      timingMonth=focusMonth??defaultMonth()
      renderGantt()
    }
    if(view==='calendar'){
      const selection=previous==='timeline'?timingMonth:$('whyMonth').value
      if(selection===''||selection===null)month=null
      else if(month!==null||Number(selection)!==defaultMonth())month=Number(selection)
      render()
    }
    if(summary)renderWhy()
  }
}

function render(){
for(const p of Object.keys(suns)){
  $('profile'+p).textContent=zodiac[suns[p]]+' Sun'+(rising[p]===''?'':' · '+zodiac[rising[p]]+' rising')+(natal[p]?' · Natal aspects':' · Sign only')
}
results=Object.fromEntries(Object.keys(suns).map(p=>[p,picks(p,year)]))
if(activeView==='timeline')renderGantt()
if(views[activeView]==='whyView')renderWhy()
renderVerdict()
$('yearText').value=year
$('prev').disabled=year===1900
$('next').disabled=year===2100
document.querySelectorAll('[data-person]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.person===person))
$('grid').style.setProperty('--people',people().length)
$('grid').innerHTML='<div class="line heading"><span>Month</span>'+people().map(p=>'<span>'+p+' <small>'+zodiac[rising[p]===''?suns[p]:rising[p]]+(rising[p]===''?' Sun':' rising')+'</small>'+'</span>').join('')+'</div>'+names.map((name,i)=>{
const open=i===month
return `<div class="line month"><button class="when" ${year===today.getFullYear()&&i===today.getMonth()?'aria-current="date"':''} data-month="${i}" aria-label="${name} ${year}" aria-expanded="${open}">${name.slice(0,3)}</button>
${people().map(p=>{
const {tone,area}=results[p][i]
const topic=escapeText(areas[area])
return `<button class="${tone}" aria-expanded="${open}" data-month="${i}" aria-label="${name}, ${p}, ${labels[tone]} for ${topic}"><b aria-hidden="true" data-sign="${sign(tone)}"></b><span class="monthTopic">${topic}</span></button>`
}).join('')}</div>
${open?`<div class="reading"><div class="flex"><h2>${name} ${year}</h2><button id="collapse">Close ×</button></div>
<div class="pair">${people().map(p=>story(p,i)).join('')}</div>
<button id="compareMonth">See what overlaps in ${name} →</button>
${debugDetails(i)}
</div>`:''}`
}).join('')
}
function toggleMonth(button,i){
  // Keep the chosen cell under the pointer when an earlier reading closes.
  const row=$('grid').querySelectorAll('.month')[i]
  const top=row.getBoundingClientRect().top
  const column=Math.max(0,[...row.children].indexOf(button))
  month=month===i?null:i
  render()
  const replacement=$('grid').querySelectorAll('.month')[i]
  replacement.children[column].focus({preventScroll:true})
  const shift=replacement.getBoundingClientRect().top-top
  if(shift)window.scrollBy({top:shift,behavior:'instant'})
}
$('yearText').onchange=()=>{
  year=Number($('yearText').value)
  month=null
  render()
}
$('prev').onclick=()=>{year--;month=null;render()}
$('next').onclick=()=>{year++;month=null;render()}
document.addEventListener('click',e=>{
const b=e.target.closest('button')
if(!b)return
const {person:p,month:i}=b.dataset
if(p){person=p;render()}
if(b.id==='compareMonth'){
  $('seeTiming').click()
  $('views').scrollIntoView({block:'start'})
}
if(i!==undefined||b.id==='collapse')toggleMonth(b,i===undefined?month:Number(i))
})
render()
