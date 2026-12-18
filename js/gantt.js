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
    const phase=focusMonth===null?'':phaseFor(t,year,focusMonth,r.tone)
    if(phase===null)continue
    const area=areas[r.area]
    const topic=readings[area][r.planet].label
    const label=escapeText(topic)
    const meaning=timelineMeanings[area][topic][r.tone]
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
      return `<button class="${classes}" aria-expanded="false" aria-label="${p}, ${label}, ${labels[r.tone]}, ${description}, ${returning?'return, ':carried?'ongoing, ':''}${range}" style="left:${pct(w.start)}%;width:${pct(w.end)-pct(w.start)}%"></button>`
    }).join('')
    // Share a line in the overview only when all visible visits fit in the gaps.
    if(!groups.has(area))groups.set(area,{lanes:[],lines:[]})
    const {lanes,lines}=groups.get(area)
    const visits=t.windows.filter(w=>w.end>from&&w.start<until)
    let lane=lanes.findIndex(used=>visits.every(w=>used.every(u=>w.end<=u.start||w.start>=u.end)))
    if(lane<0)lane=lanes.push([])-1
    lanes[lane].push(...visits)
    lines.push(`<div class="gRow ${p.toLowerCase()}" style="--lane:${lane+1}">
      <button class="gLabel" aria-expanded="false"><strong>${label}</strong>${person==='Both'?' <span class="gName">'+p+'</span>':''}
      ${phase?'<em>'+phase+'</em>':''}</button>
      <div class="track">${selection}${ticks}${bars}${markers}</div>
      <div class="gInfo" hidden>
        <b class="${r.tone}">${labels[r.tone]}</b>
        <p class="gMeaning">${escapeText(meaning)}</p>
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
    <div class="flex"><h2>${person==='Both'?'Your shared timeline':person+'’s timeline'}</h2>
    <div class="key">${people().map(p=>'<b class="'+p.toLowerCase()+'">● '+p+'</b>').join('')}</div></div>
    <div class="gLegend">${toneOrder.map(t=>'<span class="'+t+'">● '+labels[t]+'</span>').join('')}<span><i class="returning"></i> Return</span>${people().some(p=>natal[p])?'<span>◆ Personal peak</span>':''}</div>
    <p class="muted">Pick a month to filter. Tap a life area for sub-areas or a bar for dates and returns.</p>
    ${focusMonth===null?'':'<h3>'+names[focusMonth]+' · '+year+'</h3>'}
    <div class="gScroll"><div class="gPlot">
      <div class="gAxis"><div><button data-focus="all" aria-pressed="${focusMonth===null}">Full year</button></div><div class="scale">${axis}</div></div>
      ${rows||'<p>No featured transits this month.</p>'}
    </div></div>`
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
