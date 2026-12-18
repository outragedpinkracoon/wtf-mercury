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
function renderGantt(){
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
  for(const {p,r,t} of chartRows()){
    const phase=focusMonth===null?'':phaseFor(t,year,focusMonth)
    if(phase===null)continue
    const area=areas[r.area]
    const label=readings[area][r.planet].label
    const description=r.planet+' in '+zodiac[r.z]+(r.hit?' '+verbs[r.relation]+' natal '+r.body:'')
    const ranges=[]
    const bars=t.windows.map(w=>{
      if(w.end<=from||w.start>=until)return ''
      ranges.push(dateLabel.format(w.start)+' – '+dateLabel.format(w.end))
      const classes=['band',w.start<from?'before':'',w.end>until?'after':''].join(' ')
      return '<span class="'+classes+'" style="left:'+pct(w.start)+'%;width:'+(pct(w.end)-pct(w.start))+'%"></span>'
    }).join('')
    if(!groups.has(area))groups.set(area,[])
    groups.get(area).push(`<details class="gRow ${p.toLowerCase()}"><summary aria-label="${p}, ${label}, ${labels[r.tone]}, ${phase||''} ${ranges.join(', ')}">
      <span class="gLabel"><span class="${r.tone}">●</span> <strong>${label}</strong>${person==='Both'?' <span class="gName">'+p+'</span>':''}
      ${phase?'<em>'+phase+'</em>':''}</span>
      <span class="track">${selection}${ticks}${bars}</span></summary>
      <div class="gPlanet">${description}</div></details>`)
  }
  const rows=[...groups].map(([area,lines])=>
    `<div class="gArea"><h3>${area}</h3>${lines.join('')}</div>`
  ).join('')
  $('gantt').innerHTML=`
    <div class="flex"><h2>${person==='Both'?'Your shared timeline':person+'’s timeline'}</h2>
    <div class="key">${people().map(p=>'<b class="'+p.toLowerCase()+'">● '+p+'</b>').join('')}</div></div>
    <div class="gLegend">${toneOrder.map(t=>'<span class="'+t+'">● '+labels[t]+'</span>').join('')}</div>
    <p class="muted">Pick a month to filter this year’s highlights. Tap a bar for the planet.</p>
    ${focusMonth===null?'':'<h3>'+names[focusMonth]+' · '+year+'</h3>'}
    <div class="gScroll"><div class="gPlot">
      <div class="gAxis"><div><button data-focus="all" aria-pressed="${focusMonth===null}">Full year</button></div><div class="scale">${axis}</div></div>
      ${rows||'<p>No featured transits this month.</p>'}
    </div></div>`
}
$('gantt').onclick=e=>{
  const b=e.target.closest('[data-focus]')
  if(!b)return
  const value=b.dataset.focus
  focusMonth=value==='all'||focusMonth===Number(value)?null:Number(value)
  const scroll=$('gantt').querySelector('.gScroll').scrollLeft
  renderGantt()
  $('gantt').querySelector('.gScroll').scrollLeft=scroll
  $('gantt').querySelector('[data-focus="'+value+'"]').focus({preventScroll:true})
}
