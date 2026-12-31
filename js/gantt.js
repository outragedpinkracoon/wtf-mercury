// The chart expands calendar highlights to their complete visits.
// One row can include several passes, separated by real gaps.
let focusMonth=null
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
function chartRows(){
  const visibleStart=row=>row.t.windows.find(w=>w.end>Date.UTC(year,0,1)).start
  return visitRows(results).sort((a,b)=>visibleStart(a)-visibleStart(b))
}
function visitDetails(r,t,j,carried,peaks){
  const w=t.windows[j],previous=carried?null:t.windows[j-1],next=t.windows[j+1]
  const date=ms=>dateLabel.format(ms)
  const phase=focusMonth===null?null:phaseFor({windows:[w],peaks:w.peaks},year,focusMonth,r.tone)
  const title=previous?returnText(r.tone):phase||(carried?'Ongoing':next?'First visit':'This visit')
  const returnMotion=previous&&movement(r.planet,w.start)<0?' in retrograde':''
  const gap=previous?(r.hit
    ?r.planet+' moved out of range on '+date(previous.end)+' and came back within 1° on '+date(w.start)+'.'
    :r.planet+' left '+zodiac[r.z]+' on '+date(previous.end)+' and returned'+returnMotion+' on '+date(w.start)+'.')
    :carried?'':'Started '+date(w.start)+'.'
  const end=next?'Ends for now on':j>0?'Finally over on':'Ends on'
  const back=next?'. Back on '+date(next.start)+', finally over on '+date(t.windows.at(-1).end):''
  return `<strong class="${r.tone}">${title}</strong>
    ${gap?'<div>'+gap+'</div>':''}
    ${peaks.map(h=>`<div>◆ Strongest on ${date(h.ms)}</div>`).join('')}
    <div><b>${end} ${date(w.end)}</b>${back}</div>`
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
    mood:'good',title:'No fuckery right now.',
    detail:next?nextUp(next,'Next up'):'None on the way either. Enjoy it.'
  }
  const end=active.at(-1).w.end
  const left=daysBetween(now,end)
  const after=!next?'':next.w.start<end
    ?` More turns up on <b>${shortDate(next.w.start)}</b>. Sorry.`
    :` Then you’re clear until <b>${shortDate(next.w.start)}</b>.`
  return {
    mood:'bad',title:left?plural(left,'more day')+' of fuckery.':'Last day of fuckery.',
    detail:(active.length>1?'The last of it ends on ':(people().length>1?'For '+nameOf(active[0].p)+', ':'')+reading(active[0].r).label+' ends on ')+`<b>${shortDate(end)}</b>.`+after
  }
}
function fuckeryInYear(spells,now){
  const bad=spells.filter(s=>s.r.tone==='bad')
  if(!bad.length)return {mood:'good',title:`No fuckery in ${year}.`,detail:'Not one bit.'}
  if(year<new Date(now).getUTCFullYear()){
    const end=Math.max(...bad.map(s=>s.w.end))
    return end>now?{mood:'bad',title:`${year} isn’t done with you.`,detail:`The last of its fuckery ends on <b>${dateLabel.format(end)}</b>.`}
      :{mood:'good',title:`You survived ${year}.`,detail:`The last of its fuckery ended on <b>${shortDate(end)}</b>.`}
  }
  const first=bad[0]
  return {mood:'mixed',title:`${plural(bad.length,'lot')} of fuckery in ${year}.`,
    detail:nextUp(first,'First up')}
}
function spellNotes({r,w}){
  return `${w.peaks.map(h=>'<p>◆ Strongest on '+dateLabel.format(h.ms)+'</p>').join('')}
    <p class="nerdy">For the astrology nerds: ${r.planet} in ${zodiac[r.z]}${r.hit?' '+verbs[r.relation]+' natal '+r.body:''}</p>`
}
function nowCard(s,now){
  const {p,r,w,next}=s
  const {label,meaning}=reading(r)
  const left=daysBetween(now,w.end)
  const done=100*(now-w.start)/(w.end-w.start)
  return `<article class="personStory ${r.tone}">
    <div class="storyTop"><b>${nameOf(p)}</b><b>${sign(r.tone)} ${labels[r.tone]}</b></div>
    <h3 class="mainTopic">${label}</h3>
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
      <span class="starts"><small>${returning?'Back':w.start<today?'Started':'Starts'}</small> ${shortDate(w.start)}</span>
      <span class="ends"><small>${w.end<today?'Ended':'Ends'}</small> ${shortDate(w.end)}</span>
      <span class="what"><b class="${r.tone}">${sign(r.tone)} ${label}</b>
      <span class="muted">${nameOf(p)} · ${escapeText(areas[r.area])} · ${length?plural(length,'day'):'Under a day'}</span></span>
    </summary>
    <p>${meaning}</p>${next?`<p>Back again on ${shortDate(next.start)}.</p>`:''}${spellNotes(s)}
  </details>`
}
function endings(){
  const now=today.getTime()
  const live=year===today.getFullYear()
  // Look into next year too, so December still has something to say.
  const rows=visitRows(live?Object.fromEntries(people().map(p=>[p,[...results[p],...picks(p,year+1)]])):results)
  const spells=spellsBetween(rows,live?now:Date.UTC(year,0,1),live?Infinity:Date.UTC(year+1,0,1))
  const {mood,title,detail}=live?fuckeryNow(spells,now):fuckeryInYear(spells,now)
  const active=live?spells.filter(({w})=>w.start<=now)
    .sort((a,b)=>(b.r.tone==='bad')-(a.r.tone==='bad')||a.w.end-b.w.end):[]
  const listed=live?spells.filter(({w})=>w.start>now).slice(0,6):spells
  return `<div class="answer ${mood}">
      <div class="answerMercury">${mercurySvg(mood)}</div>
      <div><h2>${title}</h2><p>${detail}</p></div>
    </div>
    ${active.length?`<h3 class="endingsTitle">Going on now</h3><div class="nowCards">${active.map(s=>nowCard(s,now)).join('')}</div>`:''}
    ${listed.length?`<h3 class="endingsTitle">${live?'Coming up':'Everything in '+year}</h3>${listed.map(spellRow).join('')}`:''}`
}

function renderGantt(){
  const expanded=$('gantt').querySelector('.more')?.open
  const data=chartRows()
  const from=Date.UTC(year,0,1),until=Date.UTC(year+1,0,1)
  const pct=ms=>100*(Math.min(until,Math.max(from,ms))-from)/(until-from)
  const axis=names.map((n,i)=>{
    const left=pct(Date.UTC(year,i,1))
    const width=pct(Date.UTC(year,i+1,1))-left
    return '<button style="left:'+left+'%;width:'+width+'%" data-focus="'+i+'" aria-label="'+n+'" aria-pressed="'+(focusMonth===i)+'">'+n.slice(0,3)+'</button>'
  }).join('')
  const ticks=names.map((_,i)=>'<i class="tick" style="left:'+pct(Date.UTC(year,i,1))+'%"></i>').join('')
  const selection=focusMonth===null?'':`<i class="selectedColumn" style="left:${pct(Date.UTC(year,focusMonth,1))}%;right:${100-pct(Date.UTC(year,focusMonth+1,1))}%"></i>`
  const groups=new Map()
  for(const {p,r,t} of data){
    const phase=focusMonth===null?'':phaseFor(t,year,focusMonth,r.tone)
    if(phase===null)continue
    const area=areas[r.area]
    const {label,meaning}=reading(r)
    const description=r.planet+' in '+zodiac[r.z]+(r.hit?' '+verbs[r.relation]+' natal '+r.body:'')
    let panels='',markers=''
    const bars=t.windows.map((w,j)=>{
      if(w.end<=from||w.start>=until)return ''
      // A visit already underway on 1 January is carried over, even if
      // it was a return in a previous year.
      const carried=w.start<from
      const returning=j>0&&!carried
      const classes=['band',r.tone,returning?'returning':'',carried?'before':'',w.end>until?'after':''].join(' ')
      const range=dateLabel.format(w.start)+' – '+dateLabel.format(w.end)
      const peaks=w.peaks.filter(h=>h.ms>=from&&h.ms<until)
      markers+=peaks.map(h=>`<span aria-hidden="true" class="gPeak" style="left:${pct(h.ms)}%">◆</span>`).join('')
      panels+=`<div class="visitInfo" hidden>${visitDetails(r,t,j,carried,peaks)}</div>`
      return `<button class="${classes}" aria-expanded="false" aria-label="${nameOf(p)}, ${label}, ${labels[r.tone]}, ${description}, ${returning?'return, ':carried?'ongoing, ':''}${range}" style="left:${pct(w.start)}%;width:${pct(w.end)-pct(w.start)}%"></button>`
    }).join('')
    // Share a line in the overview only when all visible visits fit in the gaps.
    if(!groups.has(area))groups.set(area,{lanes:[],lines:[]})
    const {lanes,lines}=groups.get(area)
    const visits=t.windows.filter(w=>w.end>from&&w.start<until)
    let lane=lanes.findIndex(used=>visits.every(w=>used.every(u=>w.end<=u.start||w.start>=u.end)))
    if(lane<0)lane=lanes.push([])-1
    lanes[lane].push(...visits)
    lines.push(`<div class="gRow ${p.toLowerCase()}" style="--lane:${lane+1}">
      <button class="gLabel" aria-expanded="false"><strong>${label}</strong>${people().length>1?' <span class="gName">'+nameOf(p)+'</span>':''}
      ${phase?'<em>'+phase+'</em>':''}</button>
      <div class="track">${selection}${ticks}${bars}${markers}</div>
      <div class="gInfo" hidden>
        <b class="${r.tone}">${labels[r.tone]}</b>
        <p class="gMeaning">${meaning}</p>
        <div class="gPlanet">${description}</div>${panels}
      </div></div>`)
  }
  const rows=[...groups].map(([area,{lines,lanes}])=>
    `<div class="gArea" style="--lanes:${lanes.length}">
      <h3><button class="gToggle" aria-expanded="false">${area==='Identity & self-expression'?'Identity & self':area}</button></h3>
      <div class="gGrid" aria-hidden="true">${selection}${ticks}</div>
      ${lines.join('')}</div>`
  ).join('')
  $('gantt').innerHTML=`
    ${endings()}
    <details class="more" ${expanded?'open':''}><summary>See the whole year on one chart</summary>
    <div class="gLegend">${toneOrder.map(t=>'<span class="'+t+'">● '+labels[t]+'</span>').join('')}<span><i class="returning"></i> Back again</span>${people().some(p=>natal[p])?'<span>◆ Strongest day</span>':''}</div>
    <p class="muted">Pick a month to narrow it down. Open a part of life, or a bar, for the details.</p>
    ${focusMonth===null?'':'<h3>'+names[focusMonth]+' · '+year+'</h3>'}
    <div class="gScroll"><div class="gPlot">
      <div class="gAxis"><div><button data-focus="all" aria-pressed="${focusMonth===null}">Full year</button></div><div class="scale">${axis}</div></div>
      ${rows||'<p>Nothing going on this month.</p>'}
    </div></div></details>`
}
$('gantt').onclick=e=>{
  const area=e.target.closest('.gArea')
  if(area){
    const toggle=area.querySelector('.gToggle')
    if(e.target.closest('.gToggle')){
      const collapse=toggle.getAttribute('aria-expanded')==='true'
      toggle.setAttribute('aria-expanded',!collapse)
      if(collapse){
        area.querySelectorAll('.gInfo,.visitInfo').forEach(panel=>panel.hidden=true)
        area.querySelectorAll('.gRow [aria-expanded]').forEach(b=>b.setAttribute('aria-expanded',false))
      }
      return
    }
    if(e.target.closest('.band'))toggle.setAttribute('aria-expanded',true)
  }
  const row=e.target.closest('.gRow')
  if(row && e.target.closest('button')){
    const info=row.querySelector('.gInfo')
    const bands=[...row.querySelectorAll('.band')]
    const clicked=e.target.closest('.band')
    // The label opens all visible visits, including bars too small to tap.
    const close=e.target.closest('button').getAttribute('aria-expanded')==='true'
    info.hidden=close
    row.querySelector('.gLabel').setAttribute('aria-expanded',!close)
    const panels=row.querySelectorAll('.visitInfo')
    bands.forEach((band,i)=>{
      band.setAttribute('aria-expanded',!close&&band===clicked)
      panels[i].hidden=close||!!clicked&&band!==clicked
    })
    if(!close)info.scrollIntoView({block:'nearest'})
    return
  }
  const b=e.target.closest('[data-focus]')
  if(!b)return
  const value=b.dataset.focus
  focusMonth=value==='all'||focusMonth===Number(value)?null:Number(value)
  const scroll=$('gantt').querySelector('.gScroll').scrollLeft
  renderGantt()
  $('gantt').querySelector('.gScroll').scrollLeft=scroll
  $('gantt').querySelector('[data-focus="'+value+'"]').focus({preventScroll:true})
}
