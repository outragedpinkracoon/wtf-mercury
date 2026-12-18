// The chart expands calendar highlights to their complete visits.
// One row can include several passes, separated by real gaps.
let timelineOpen=false,focusMonth=null
function setViewVisibility(){
  $('calendarView').hidden=timelineOpen
  $('gantt').hidden=!timelineOpen
  $('calendarTab').setAttribute('aria-pressed',!timelineOpen)
  $('timelineTab').setAttribute('aria-pressed',timelineOpen)
}
$('calendarTab').onclick=()=>{timelineOpen=false;setViewVisibility()}
$('timelineTab').onclick=()=>{
  if(!timelineOpen){
    timelineOpen=true
    focusMonth=month
    setViewVisibility()
    renderGantt()
  }
}
function chartRows(){
  const rows=new Map()
  for(const p of people()){
    if(!natal[p])continue
    // Include visits that cross New Year even when the exact contact was
    // selected in the adjoining year. Never substitute a whole sign stay.
    const picksToShow=[...results[p],...picks(p,year-1),...picks(p,year+1)]
    picksToShow.forEach(r=>{
      if(!r.hit)return
      const t=transitFor(r)
      if(!t.windows.some(w=>w.start<Date.UTC(year+1,0,1)&&w.end>Date.UTC(year,0,1)))return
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
function visitDetails(r,t,j,carried){
  const w=t.windows[j],previous=carried?null:t.windows[j-1],next=t.windows[j+1]
  const date=ms=>dateLabel.format(ms)
  const phase=focusMonth===null?null:phaseFor({windows:[w],peaks:w.peaks},year,focusMonth,r.tone)
  const title=previous?returnText(r.tone):phase||(carried?'Ongoing':next?'First visit':'This visit')
  const gap=previous
    ?r.planet+' moved out of range on '+date(previous.end)+' and came back within 1° on '+date(w.start)+'.'
    :carried?'':'Started '+date(w.start)+'.'
  const peaks=w.peaks.filter(h=>h.ms>=Date.UTC(year,0,1)).map(peak=>'◆ Peak '+date(peak.ms)+(peak.backwards?' · Retrograde':'')).join('<br>')
  const end=next?'This spell ends':j>0?'Final exit this cycle':'Ends'
  const back=next?' · Back '+date(next.start)+' · Final exit '+date(t.windows.at(-1).end):''
  return `<strong class="${r.tone}">${title}</strong>
    ${gap?'<div>'+gap+'</div>':''}${peaks?'<div>'+peaks+'</div>':''}<div><b>${end} ${date(w.end)}</b>${back}</div>`
}
function renderGantt(){
  const ready=people().filter(p=>natal[p])
  const missing=people().filter(p=>!natal[p])
  const prompts=missing.map(p=>`<button data-birth="${p}" aria-haspopup="dialog">＋ Add ${p}’s birth details</button>`).join(' ')
  const overview=!ready.length
  const shown=overview?people():ready
  const available=overview&&Object.keys(natal).find(p=>natal[p])
  const switchChart=available?`<button data-person="${available}">Show ${available}’s timeline</button>`:''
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
  // The overview plots calendar selections by month, never sign durations.
  if(overview){
    const picksByTopic=new Map()
    names.forEach((name,i)=>{
      for(const p of shown){
        const r=results[p][i]
        const key=[p,r.area,r.planet].join('/')
        if(!picksByTopic.has(key))picksByTopic.set(key,{p,r,months:[]})
        picksByTopic.get(key).months.push(i)
      }
    })
    for(const {p,r,months} of picksByTopic.values()){
      if(focusMonth!==null&&!months.includes(focusMonth))continue
      const area=areas[r.area],label=subtopic(r)
      const blocks=months.map(i=>{
        const left=pct(Date.UTC(year,i,1)),right=pct(Date.UTC(year,i+1,1))
        const tone=results[p][i].tone
        return `<button class="band ${tone}" data-pick="${i}" aria-expanded="false" aria-label="Show details for ${names[i]}, ${p}, ${label}, ${labels[tone]}" style="left:${left}%;width:${right-left}%"></button>`
      }).join('')
      const panels=months.map(i=>{
        const pick=results[p][i]
        return `<div class="visitInfo" hidden><b class="${pick.tone}">${names[i]} · ${labels[pick.tone]}</b> · ${escapeText(placement(p,pick))}</div>`
      }).join('')
      if(!groups.has(area))groups.set(area,[])
      groups.get(area).push(`<div class="gRow ${p.toLowerCase()}">
        <button class="gLabel" aria-expanded="false"><strong>${label}</strong>${person==='Both'?' <span class="gName">'+p+'</span>':''}</button>
        <div class="track">${selection}${ticks}${blocks}</div>
        <div class="gInfo" hidden>${panels}</div></div>`)
    }
  }
  const contacts=chartRows()
  for(const {p,r,t} of contacts){
    const phase=focusMonth===null?'':phaseFor(t,year,focusMonth,r.tone)
    if(phase===null)continue
    const area=areas[r.area]
    const repeated=contacts.some(x=>x.p===p&&x.r!==r&&x.r.area===r.area&&x.r.planet===r.planet)
    const label=subtopic(r)+(repeated?' · '+bodyTheme[r.body]:'')
    const description=r.planet+' in '+zodiac[r.z]+' '+verbs[r.relation]+' natal '+r.body
    let panels=''
    const bars=t.windows.map((w,j)=>{
      if(w.end<=from||w.start>=until)return ''
      // A visit already underway on 1 January is carried over, even if
      // it was a return in a previous year.
      const carried=w.start<from
      const returning=j>0&&!carried
      const classes=['band',r.tone,returning?'returning':'',carried?'before':'',w.end>until?'after':''].join(' ')
      const range=dateLabel.format(w.start)+' – '+dateLabel.format(w.end)
      panels+=`<div class="visitInfo" hidden>${visitDetails(r,t,j,carried)}</div>`
      return `<button class="${classes}" aria-expanded="false" aria-label="${p}, ${label}, ${labels[r.tone]}, ${description}, ${returning?'return, ':carried?'ongoing, ':''}${range}" style="left:${pct(w.start)}%;width:${pct(w.end)-pct(w.start)}%"></button>`
    }).join('')
    const peaks=t.peaks.filter(h=>h.ms>=from&&h.ms<until).map(h=>
      `<span aria-hidden="true" class="gPeak" style="left:${pct(h.ms)}%">◆</span>`).join('')
    if(!groups.has(area))groups.set(area,[])
    groups.get(area).push(`<div class="gRow ${p.toLowerCase()}">
      <button class="gLabel" aria-expanded="false"><strong>${label}</strong>${person==='Both'?' <span class="gName">'+p+'</span>':''}
      ${phase?'<em>'+phase+'</em>':''}</button>
      <div class="track">${selection}${ticks}${bars}${peaks}</div>
      <div class="gInfo" hidden><div class="gPlanet">${description} · <b class="${r.tone}">${labels[r.tone]}</b></div>${panels}</div></div>`)
  }
  const rows=[...groups].map(([area,lines])=>
    `<div class="gArea"><h3>${area}</h3>${lines.join('')}</div>`
  ).join('')
  $('gantt').innerHTML=`
    <div class="flex"><h2>${overview?'Monthly highlights':ready.length===2?'Your shared timeline':ready[0]+'’s timeline'}</h2>
    <div class="key">${shown.map(p=>'<b class="'+p.toLowerCase()+'">● '+p+'</b>').join('')}</div></div>
    ${switchChart}${prompts}
    <div class="gLegend">${toneOrder.map(t=>'<span class="'+t+'">● '+labels[t]+'</span>').join('')}${overview?'':'<span><i class="returning"></i> Return</span><span>◆ Peak</span>'}</div>
    <p class="muted">${overview?'Tap a block for details or a label for all its months. Add birth details for personal dates and peaks. Charts clear on refresh.':'Calendar highlights within 1° of a birth-chart contact. Pick a month to filter or tap a bar for dates.'}</p>
    ${focusMonth===null?'':'<h3>'+names[focusMonth]+' · '+year+'</h3>'}
    <div class="gScroll"><div class="gPlot">
      <div class="gAxis"><div><button data-focus="all" aria-pressed="${focusMonth===null}">Full year</button></div><div class="scale">${axis}</div></div>
      ${rows||'<p>No featured transits this month.</p>'}
    </div></div>`
}
$('gantt').onclick=e=>{
  const add=e.target.closest('[data-birth]')
  if(add){$('birth'+add.dataset.birth).click();return}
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
