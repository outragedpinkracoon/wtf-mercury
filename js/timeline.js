const planetStyle={Mercury:'a conversation',Venus:'a closer connection',Mars:'a burst of energy',Jupiter:'a bigger opportunity',Saturn:'a firm boundary',Uranus:'a sudden change',Neptune:'a new vision',Pluto:'a shift in power'}

const bodyTheme={Sun:'your sense of self',Moon:'your emotional needs',Mercury:'how you communicate',Venus:'what you value',Mars:'your drive',Jupiter:'your ambitions',Saturn:'your responsibilities',Uranus:'your independence',Neptune:'your imagination',Pluto:'your need for control'}
const symbols={good:'+',bad:'−',mixed:'±'}
const labels={good:'Good shit',bad:'Fuckery',mixed:'Mixed'}
// Reads after a number of months, as in “4 fucked”.
const tallyWords={good:'good',bad:'fucked',mixed:'mixed'}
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

const people=()=>person==='Both'?ids.filter(p=>profiles[p]):[person]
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
const dateRange=w=>{
  const from=dateLabel.format(w.start),to=dateLabel.format(w.end)
  if(from===to)return from
  // Say the year once when both ends share it.
  return (from.slice(-4)===to.slice(-4)?from.slice(0,-5):from)+' to '+to
}
// The reason for a pick in everyday words. The exact terms follow in placement().
function because(p,r){
  const whose=p==='you'?'your':'their'
  const feel=r.relation==='conjunction'?'mixed':['trine','sextile'].includes(r.relation)?'good':'bad'
  if(r.hit){
    const cause=feel==='mixed'
      ?`It comes from ${r.planet} crossing the spot where ${whose} ${r.body} was at birth.`
      :`It comes from ${r.planet} making ${feel==='good'?'an easy':'an awkward'} angle to where ${whose} ${r.body} was at birth.`
    return cause+(r.counter?' Something else that month pulls the other way, so it’s mixed.':'')
  }
  const basis=zodiac[baseSign(p)]+(rising[p]===''?' Sun':' rising sign')
  const fit={good:'an easy match for',bad:'an awkward match for',mixed:'neither easy nor awkward for'}[r.tone]
  return `It comes from ${r.planet} being in ${zodiac[r.z]}. That’s ${fit} ${whose} ${basis}.`
}
function timing(r,i){
  const t=transitFor(r)
  const rows=t.windows.map(w=>{
    const active=w.start<Date.UTC(year,i+1,1)&&w.end>Date.UTC(year,i,1)
    const peaks=w.peaks.map(peak=>dateLabel.format(peak.ms))
    return `<div class="visit${active?' active':''}"><span>${dateRange(w)}</span>${peaks.length?`<span class="peak">◆ Strongest on ${peaks.join(' and ')}</span>`:''}</div>`
  }).join('')
  return `<div class="timing">${t.windows.length>1?`<div class="timingTop"><strong>It comes and goes ${t.windows.length} times</strong><span>Finally over on <b>${dateLabel.format(t.windows.at(-1).end)}</b></span></div>`:''}
    ${yearStrip(t,i)}
    ${rows}</div>`
}
function shortDate(ms){
  const d=new Date(ms)
  return d.getUTCFullYear()===year?d.getUTCDate()+' '+names[d.getUTCMonth()].slice(0,3):dateLabel.format(ms)
}
function story(p,i){
  const r=results[p][i]
  const {label,meaning}=reading(r)
  const t=transitFor(r)
  const from=shortDate(t.current.start),to=shortDate(t.current.end)
  return `<article class="personStory ${r.tone}">
    <div class="storyTop"><b>${nameOf(p)}</b><b>${symbols[r.tone]} ${labels[r.tone]}</b></div>
    <h3 class="mainTopic">${label}</h3>
    <div class="storyArea">${escapeText(areas[r.area])}</div>
    <p class="themeLine">${meaning}</p>
    <details class="mainDates"><summary>${from===to?from:from+' to '+to}<span>Why?</span></summary>
      <p class="because">${escapeText(because(p,r))}</p>
      ${timing(r,i)}
      <p class="nerdy">For the astrology nerds: ${escapeText(placement(p,r))}</p>
    </details>
  </article>`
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
  const head=nameOf(p)+' · '+basis+' '+(area+1)+' · '+areas[area]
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
  $('verdict').innerHTML=people().map(p=>{
    const themes=annualTopics(p)
    const lines=themes.map(r=>{
      return `<div class="topicList"><span class="${r.tone}">${symbols[r.tone]} ${areas[r.area]}</span><small>${r.total} months</small></div>`
    })
    const tally=toneOrder.map(t=>`<li class="${t}"><b>${results[p].filter(r=>r.tone===t).length}</b> ${tallyWords[t]}</li>`).join('')
    return `<div class="annual"><h2>${ownerOf(p)} ${year}</h2><ul class="tally" aria-label="Months of each">${tally}</ul>
      <h3>What kept coming up</h3>${lines.join('')||'<p>No topic came up twice.</p>'}</div>`
  }).join('')
}
let activeView='calendar'
const views={calendar:'calendarView',chart:'gantt',timeline:'endings',why:'whyView',good:'whyView'}
for(const view of Object.keys(views)){
  $(view+'Tab').onclick=()=>{
    if(view===activeView)return
    activeView=view
    for(const [key,id] of Object.entries(views)){
      $(id).hidden=id!==views[view]
      $(key+'Tab').setAttribute('aria-pressed',key===view)
    }
    if(view==='chart'){
      focusMonth=null
      renderGantt()
    }
    if(view==='timeline')renderEndings()
    if(view==='calendar')render()
    if(views[view]==='whyView')renderWhy()
  }
}

function render(){
const added=renderProfiles()
if(!added.length)return
results=Object.fromEntries(added.map(p=>[p,picks(p,year)]))
if(activeView==='chart')renderGantt()
if(activeView==='timeline')renderEndings()
if(views[activeView]==='whyView')renderWhy()
renderVerdict()
renderStage()
renderLayout()
$('yearText').value=year
$('prev').disabled=year===1900
$('next').disabled=year===2100
document.querySelectorAll('[data-person]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.person===person))
$('grid').style.setProperty('--people',people().length)
$('grid').innerHTML='<div class="line heading"><span>Month</span>'+people().map(p=>'<span>'+nameOf(p)+' <small>'+zodiac[rising[p]===''?suns[p]:rising[p]]+(rising[p]===''?' Sun':' rising')+'</small>'+'</span>').join('')+'</div>'+names.map((name,i)=>{
const open=i===month
return `<div class="line month"><button class="when" ${year===today.getFullYear()&&i===today.getMonth()?'aria-current="date"':''} data-month="${i}" aria-label="${name} ${year}" aria-expanded="${open}">${name.slice(0,3)}</button>
${people().map(p=>{
const {tone,area}=results[p][i]
const topic=escapeText(areas[area])
return `<button class="${tone}" aria-expanded="${open}" data-month="${i}" aria-label="${name}, ${nameOf(p)}, ${labels[tone]} for ${topic}"><b aria-hidden="true" data-sign="${sign(tone)}"></b><span class="monthTopic">${topic}</span></button>`
}).join('')}</div>
${open?`<div class="reading"><div class="flex"><h2>${name} ${year}</h2><button id="collapse">Close</button></div>
<div class="pair">${people().map(p=>story(p,i)).join('')}</div>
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
if(i!==undefined||b.id==='collapse')toggleMonth(b,i===undefined?month:Number(i))
})
render()
