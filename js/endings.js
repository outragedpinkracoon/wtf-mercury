// Answers “When does it end?” by expanding calendar picks to their complete visits.
function visitRows(picked){
  const rows=new Map()
  for(const p of people()){
    picked[p].forEach(r=>{
      const t=transitFor(r)
      // Crossing times are refined to about a minute. Group visits
      // using the first day of the loop as its identifier.
      const key=[p,r.planet,r.z,r.body,r.target].join('/')
      const first=t.windows[0]
      const id=key+'/'+Math.floor(first.start/dayMs)
      if(!rows.has(id))rows.set(id,{p,r,t})
    })
  }
  return [...rows.values()]
}
// A calendar pick can span several months or return after a gap.
// Keep each spell separate and compare actual instants before rounding to dates.
function spellsBetween(rows,from,until){
  return rows.flatMap(({p,r,t})=>t.windows.map((w,j)=>({p,r,w,next:t.windows[j+1],returning:j>0})))
    .filter(({w})=>w.start<until&&w.end>from)
    .sort((a,b)=>a.w.start-b.w.start||a.w.end-b.w.end)
}
const daysBetween=(a,b)=>Math.floor(b/dayMs)-Math.floor(a/dayMs)
const plural=(n,word)=>n+' '+word+(n===1?'':'s')
// Name the person only when two people are showing.
const nextUp=(s,lead)=>`${lead}${people().length>1?' for '+nameOf(s.p):''}: ${reading(s.r).label}, from <b>${shortDate(s.w.start)}</b> to <b>${shortDate(s.w.end)}</b>.`

// One plain answer about fuckery at this moment: how long is left, or when more is due.
function fuckeryNow(spells,now){
  const bad=spells.filter(s=>s.r.tone==='bad')
  const active=bad.filter(({w})=>w.start<=now&&now<w.end).sort((a,b)=>a.w.end-b.w.end)
  const next=bad.filter(({w})=>w.start>now).sort((a,b)=>a.w.start-b.w.start)[0]
  if(!active.length)return {
    mood:'good',title:'No headline fuckery right now.',
    detail:next?nextUp(next,'Next up'):'None on the way either. Enjoy it.'
  }
  const end=active.at(-1).w.end
  const left=daysBetween(now,end)
  const after=!next?'':next.w.start<end
    ?` More turns up on <b>${shortDate(next.w.start)}</b>. Sorry.`
    :` Next big one starts <b>${shortDate(next.w.start)}</b>.`
  return {
    mood:'bad',title:left?plural(left,'more day')+' of fuckery.':'Last day of fuckery.',
    detail:(active.length>1?'The last of it ends on ':(people().length>1?'For '+nameOf(active[0].p)+', ':'')+reading(active[0].r).label+' ends on ')+`<b>${shortDate(end)}</b>.`+after
  }
}
function fuckeryInYear(spells,now){
  const bad=spells.filter(s=>s.r.tone==='bad')
  if(!bad.length)return {mood:'good',title:`No headline fuckery in ${year}.`,detail:''}
  if(year<new Date(now).getUTCFullYear()){
    const end=Math.max(...bad.map(s=>s.w.end))
    return end>now?{mood:'bad',title:`${year} isn’t done with you.`,detail:`The last of its fuckery ends on <b>${dateLabel.format(end)}</b>.`}
      :{mood:'good',title:`You survived ${year}.`,detail:`The last of its fuckery ended on <b>${shortDate(end)}</b>.`}
  }
  const first=bad[0]
  return {mood:'mixed',title:`${plural(bad.length,'lot')} of fuckery in ${year}.`,
    detail:nextUp(first,'First up')}
}
function spellNotes({r,w},intro=''){
  return `${w.peaks.map(h=>'<p>◆ Strongest on '+dateLabel.format(h.ms)+'</p>').join('')}
    <p class="nerdy">${intro}${r.planet} in ${zodiac[r.z]}${r.hit?' '+verbs[r.relation]+' natal '+r.body:''}</p>`
}
// Returning fuckery gets a proper greeting. Other returns just say “Back”.
const itsBack=({r,returning})=>returning&&r.tone==='bad'?'<span class="itsBack">Oh for fuck’s sake, it’s back</span>':''
function nowCard(s,now){
  const {p,r,w,next}=s
  const {label,meaning}=reading(r)
  const left=daysBetween(now,w.end)
  const done=100*(now-w.start)/(w.end-w.start)
  return `<article class="personStory ${r.tone}">
    <div class="storyTop"><b>${nameOf(p)}</b><b>${sign(r.tone)} ${labels[r.tone]}</b></div>
    ${itsBack(s)}<h3 class="mainTopic">${label}</h3>
    <p class="themeLine">${meaning}</p>
    <div class="countdown"><strong>Ends ${shortDate(w.end)}</strong><b>${left?plural(left,'day')+' left':'Last day'}</b></div>
    <div class="progress" aria-hidden="true"><i style="width:${done}%"></i></div>
    <div class="progressEnds"><span>Started ${shortDate(w.start)}</span>${next?`<span>Back ${shortDate(next.start)}</span>`:''}</div>
    <details class="mainDates"><summary>The nerdy bit</summary>${spellNotes(s)}</details>
  </article>`
}
function spellRow(s){
  const {p,r,w,next,returning}=s
  const {label,meaning}=reading(r)
  const length=daysBetween(w.start,w.end)
  return `<details class="spell">
    <summary>
      <span class="starts"><small>${returning&&r.tone!=='bad'?'Back':w.start<today?'Started':'Starts'}</small> ${shortDate(w.start)}</span>
      <span class="ends"><small>${w.end<today?'Ended':'Ends'}</small> ${shortDate(w.end)}</span>
      <span class="what">${itsBack(s)}<b class="${r.tone}">${sign(r.tone)} ${label}</b>
      <span class="muted">${nameOf(p)} · ${escapeText(areas[r.area])} · ${length?plural(length,'day'):'Under a day'}</span></span>
    </summary>
    <p>${meaning}</p>${next?`<p>Back again on ${shortDate(next.start)}.</p>`:''}${spellNotes(s,'<b>Nerd version:</b> ')}
  </details>`
}
function renderEndings(){
  const now=today.getTime()
  const live=year===today.getFullYear()
  // Look into next year too, so December still has something to say.
  const rows=visitRows(live?Object.fromEntries(people().map(p=>[p,[...results[p],...picks(p,year+1)]])):results)
  const spells=spellsBetween(rows,live?now:Date.UTC(year,0,1),live?Infinity:Date.UTC(year+1,0,1))
  const {mood,title,detail}=live?fuckeryNow(spells,now):fuckeryInYear(spells,now)
  const active=live?spells.filter(({w})=>w.start<=now)
    .sort((a,b)=>(b.r.tone==='bad')-(a.r.tone==='bad')||a.w.end-b.w.end):[]
  const listed=live?spells.filter(({w})=>w.start>now).slice(0,6):spells
  $('endings').innerHTML=`<div class="answer ${mood}">
      <div class="answerMercury">${mercurySvg(mood)}</div>
      <div><h2>${title}</h2>${detail?`<p>${detail}</p>`:''}<p class="answerNote">We only track the biggest thing each month.</p></div>
    </div>
    ${active.length?`<h3 class="endingsTitle">Going on now</h3><div class="nowCards">${active.map(s=>nowCard(s,now)).join('')}</div>`:''}
    ${listed.length?`<h3 class="endingsTitle">${live?'Coming up':'Everything in '+year}</h3>${listed.map(spellRow).join('')}`:''}`
}
