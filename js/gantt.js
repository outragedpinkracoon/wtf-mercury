// The chart expands calendar highlights to their complete visits.
// One row can include several passes, separated by real gaps.
let focusMonth=null
function chartRows(){
  const rows=new Map()
  for(const p of people()){
    results[p].forEach(r=>{
      const t=transitFor(r)
      // Crossing times are refined to about a minute. Group visits
      // using the first day of the loop as its identifier.
      const key=[p,r.planet,r.z,r.body,r.target].join('/')
      const first=t.windows[0]
      const id=key+'/'+Math.floor(first.start/dayMs)
      if(!rows.has(id))rows.set(id,{p,r,t})
    })
  }
  const visibleStart=row=>row.t.windows.find(w=>w.end>Date.UTC(year,0,1)).start
  return [...rows.values()].sort((a,b)=>visibleStart(a)-visibleStart(b))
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
  const end=next?'This spell ends':j>0?'Final exit this cycle':'Ends'
  const back=next?' · Back '+date(next.start)+' · Final exit '+date(t.windows.at(-1).end):''
  return `<strong class="${r.tone}">${title}</strong>
    ${gap?'<div>'+gap+'</div>':''}
    ${peaks.map(h=>`<div>◆ Peak ${date(h.ms)} · ${h.backwards?'retrograde':'direct'}</div>`).join('')}
    <div><b>${end} ${date(w.end)}</b>${back}</div>`
}
// A calendar pick can span several months or return after a gap.
// Keep each spell separate and compare actual instants before rounding to dates.
let timingMonth=null
function monthSpells(rows,from,until){
  return rows.flatMap(({p,r,t})=>t.windows.map((w,j)=>({
    p,r,w,next:t.windows[j+1],last:t.windows.at(-1),returning:j>0
  }))).filter(({w})=>w.start<until&&w.end>from)
    .sort((a,b)=>a.w.end-b.w.end)
}

function monthTimeline(rows,i){
  const from=Date.UTC(year,i,1),until=Date.UTC(year,i+1,1)
  const spells=monthSpells(rows,from,until)
  const friction=spells.filter(s=>s.r.tone==='bad')
  const current=year===today.getFullYear()&&i===today.getMonth()
  const ref=current?today.getTime():from
  const active=friction.filter(({w})=>w.start<=ref&&ref<w.end)
  const upcoming=friction.filter(({w})=>w.start>ref).sort((a,b)=>a.w.start-b.w.start)[0]
  const first=active[0]||upcoming
  const subject=s=>nameOf(s.p)+' · '+reading(s.r).label
  const ended=ms=>ms<today.getTime()
  const exit=ms=>(ended(ms)?'Ended ':'Ends ')+shortDate(ms)
  let answer='No featured friction this month.'
  if(first){
    const when=current?'today':'on 1 '+names[i].slice(0,3)
    const end=first.w.end
    const last=active.at(-1)?.w.end
    const title=subject(first)
    if(active.length>1){
      answer=`${active.length} sources of friction ${!current&&ended(ref)?'overlapped':'overlap'} ${when}. `
      answer+=shortDate(end)===shortDate(last)?
        `They all ${ended(last)?'ended':'end'} on <strong>${shortDate(last)}</strong>.`:
        `First to ease · ${title} on <strong>${shortDate(end)}</strong>. Last to ease · ${subject(active.at(-1))} on <strong>${shortDate(last)}</strong>.`
    }else{
      const start=active.length?'Active '+when:(ended(first.w.start)?'Started ':'Starts ')+shortDate(first.w.start)
      answer=`<span class="bad">− ${title}</span><br>${start} · <strong>${exit(end)}</strong>`
    }
    if(first.next)answer+=`<br>${active.length>1?title+' · ':''}Back on <strong>${shortDate(first.next.start)}</strong>`
  }else if(friction.length)answer='This month’s friction ended on <strong>'+shortDate(friction.at(-1).w.end)+'</strong>.'
  const mixed=spells.filter(({r,w})=>r.tone==='mixed'&&w.start<=ref&&w.end>ref)
  if(!first&&mixed.length){
    const end=mixed.at(-1).w.end
    answer+=' The last mixed influence active '+(current?'today':'on 1 '+names[i].slice(0,3))+(ended(end)?' ended':' ends')+' on <strong>'+shortDate(end)+'</strong>.'
  }
  const pct=ms=>100*(Math.max(from,Math.min(ms,until))-from)/(until-from)
  const lines=spells.map(s=>{
    const {p,r,w,next,last,returning}=s
    const overlaps=spells.filter(o=>o!==s&&o.w.start<w.end&&w.start<o.w.end)
    const again=next?' · Back '+shortDate(next.start)+' · Final exit '+shortDate(last.end):''
    return `<details class="spell">
      <summary>
        <span><span class="muted">${nameOf(p)} · ${areas[r.area]}${returning?' · Return':''}</span>
        <b class="${r.tone}">${sign(r.tone)} ${reading(r).label}</b></span>
        <span class="duration ${r.tone}" aria-hidden="true"><i style="left:${pct(w.start)}%;width:${pct(w.end)-pct(w.start)}%"></i></span>
        <span class="exit">${exit(w.end)}${next?'<br>Back '+shortDate(next.start):''}</span>
      </summary>
      <p>${reading(r).meaning}</p>
      <p>${labels[r.tone]} · ${r.planet} in ${zodiac[r.z]}${r.hit?' '+verbs[r.relation]+' natal '+r.body:''}</p>
      <p>${dateLabel.format(w.start)} – ${dateLabel.format(w.end)}${again}</p>
      ${w.peaks.map(h=>'<p>◆ Peak '+dateLabel.format(h.ms)+'</p>').join('')}
      ${overlaps.length?'<h3>Overlaps this month</h3>'+overlaps.map(o=>{
        const a=shortDate(Math.max(from,w.start,o.w.start))
        const b=shortDate(Math.min(until,w.end,o.w.end)-1)
        return `<p><span class="${o.r.tone}">${sign(o.r.tone)} ${subject(o)}</span> · ${a===b?a:a+' – '+b}</p>`
      }).join(''):''}
    </details>`
  }).join('')
  return `<div class="flex"><h2>When does it end?</h2>
    <select id="timingMonth" aria-label="Timeline month">${names.map((name,n)=>`<option value="${n}" ${i===n?'selected':''}>${name}</option>`).join('')}</select></div>
    <p class="answer" aria-live="polite">${answer}</p>
    <p class="muted">Bars show when this year’s calendar picks overlap in ${names[i]} (UTC). Open a row for dates.</p>
    <div class="scaleDates" aria-hidden="true"><span>1 ${names[i].slice(0,3)}</span><span>15</span><span>${shortDate(until-1)}</span></div>
    ${lines||'<p>No featured transits this month.</p>'}`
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
    ${monthTimeline(data,timingMonth??defaultMonth())}
    <details class="more" ${expanded?'open':''}><summary>Explore the year by life area</summary>
    <div class="gLegend">${toneOrder.map(t=>'<span class="'+t+'">● '+labels[t]+'</span>').join('')}<span><i class="returning"></i> Return</span>${people().some(p=>natal[p])?'<span>◆ Personal peak</span>':''}</div>
    <p class="muted">Pick a month to filter. Tap a life area for sub-areas or a bar for dates and returns.</p>
    ${focusMonth===null?'':'<h3>'+names[focusMonth]+' · '+year+'</h3>'}
    <div class="gScroll"><div class="gPlot">
      <div class="gAxis"><div><button data-focus="all" aria-pressed="${focusMonth===null}">Full year</button></div><div class="scale">${axis}</div></div>
      ${rows||'<p>No featured transits this month.</p>'}
    </div></div></details>`
  $('timingMonth').onchange=e=>{
    timingMonth=Number(e.target.value)
    focusMonth=timingMonth
    renderGantt()
    $('timingMonth').focus({preventScroll:true})
  }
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
