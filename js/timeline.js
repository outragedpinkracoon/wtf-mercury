const planetStyle={Mercury:'a conversation',Venus:'a closer connection',Mars:'a burst of energy',Jupiter:'a bigger opportunity',Saturn:'a firm boundary',Uranus:'a sudden change',Neptune:'a new vision',Pluto:'a shift in power'}

const bodyTheme={Sun:'your sense of self',Moon:'your emotional needs',Mercury:'how you communicate',Venus:'what you value',Mars:'your drive',Jupiter:'your ambitions',Saturn:'your responsibilities',Uranus:'your independence',Neptune:'your imagination',Pluto:'your need for control'}
const focus=[
  ['Try out a side of yourself you rarely show.','Whose expectations are you trying to live up to?','A new role might feel exciting and a bit bloody awkward at first.'],
  ['Take another look at a skill you could charge for.','Which regular cost is squeezing out the things you enjoy?','A treat can be worth it and still need a spending limit.'],
  ['Say the thing you’ve been rehearsing in the shower.','Check what was actually agreed before firing off that email.','An honest conversation can clear the air and stir things up.'],
  ['Make one corner of the place feel properly yours.','Which household responsibility is taking more time than you have?','Changing your space can bring relief and a mountain of admin.'],
  ['Give the weird idea an afternoon to get somewhere.','What would you make if your inner critic took a day off?','Try a rough draft before committing to the whole project.'],
  ['Try a shortcut that gives you your lunch break back.','Which “quick favour” has become a second bloody job?','A new routine might save time once you’ve learnt the ropes.'],
  ['Tell someone what’s working between you.','Where could a one-to-one agreement use clearer boundaries?','A compromise can work for both people and still need tweaking.'],
  ['Compare notes on a shared goal worth saving for.','Are you both clear about who’s paying for what?','Pooling resources can help if everyone has a say.'],
  ['Give that long-postponed trip an actual date.','Check the small print before committing to an itinerary.','Leave room for a detour and a change of plan.'],
  ['Put your name forward for something a little bigger.','Does the extra responsibility come with any actual authority?','A new opportunity might be worth a few awkward questions.'],
  ['Make a plan with someone who gets your particular brand of weird.','Which group obligations have quietly stopped being fun?','A changing social circle can feel lonely and liberating.'],
  ['Claim an evening for doing absolutely sod all.','Who keeps getting first dibs on your downtime?','An empty diary can feel strange before it feels restful.']
]
const symbols={good:'+',bad:'−',mixed:'±'}
const labels={good:'Support',bad:'Friction',mixed:'Mixed'}
function personalLine(r,previous){
  const {planet,z,area,body,relation,tone}=r
  const same=previous.area===area
  const action={trine:'trines',square:'squares',opposition:'opposes',sextile:'sextiles',conjunction:'meets'}[relation]
  const lead=planet+' in '+zodiac[z]+' '+action+' your natal '+body+'. '
  const line=focus[area][{good:0,bad:1,mixed:2}[tone]]
  const {opening,followUp}=readings[areas[area]][planet]
  // The original house copy has a sign-based slant. Only reuse it when
  // it fits the aspect, otherwise keep the question open.
  const natural=[2,4,8,10].includes(area)?'good':[3,6,9].includes(area)?'bad':'mixed'
  if(tone===natural && (tone!=='mixed'||area===0))return lead+(same?followUp:opening)
  return lead+line
}

let results
function reading(p,i){
  const r=results[p][i]
  const prev=i?results[p][i-1]:picks(p,year-1)[11]
  if(r.hit)return personalLine(r,prev)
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
  return lead+'. '+(r.tone==='mixed'&&area!==0?focus[area][2]:line)
}
const current=()=>year+'-'+String((month??0)+1).padStart(2,'0')+'-01'
const inMonth=i=>shownEvents().filter(m=>m.date.startsWith(String(year))&&Number(m.date.slice(5,7))===i+1)
const people=()=>person==='Both'?['Val','Chris']:[person]
const sign=t=>symbols[t]
function story(p,i){
const {tone}=results[p][i]
const summary=reading(p,i)
return `<div><strong class="${tone}">${sign(tone)} ${p}</strong><p>${escapeText(summary)}</p></div>`
}
function aspectText(h){
  const d=new Date(h.ms)
  return d.getUTCDate()+' '+names[d.getUTCMonth()]+' UTC · '+h.planet+' in '+zodiac[h.z]+' '+h.relation+' natal '+h.body+' ('+h.angle+'°). '+h.planet+' at '+h.target.toFixed(2)+'°, natal '+h.body+' at '+h.degree.toFixed(2)+'°.'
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
const topic=areas[area]
return `<button class="${tone}" aria-expanded="${open}" data-month="${i}" aria-label="${name}, ${p}, ${labels[tone]} for ${topic}"><b>${sign(tone)}</b>${topic}</button>`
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
