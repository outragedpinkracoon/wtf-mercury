names.forEach((name,i)=>$('whyMonth').add(new Option(name,i)))
for(let y=1900;y<=2100;y++){
  $('whyYear').add(new Option(y,y))
  $('yearText').add(new Option(y,y))
}
$('whyMonth').onchange=renderWhy
$('whyYear').onchange=()=>{
  year=Number($('whyYear').value)
  month=null
  render()
}

// Count each matching calendar month once, even when its transit has several visits.
function groupsByTone(p,selected,tone){
  const groups=new Map()
  results[p].forEach((r,i)=>{
    if(r.tone!==tone||(selected!==null&&i!==selected))return
    const key=r.area+'/'+r.planet
    if(!groups.has(key))groups.set(key,{r,months:[]})
    groups.get(key).months.push(i)
  })
  return [...groups.values()].sort((a,b)=>b.months.length-a.months.length)
}

function whyPlacement(p,r){
  const angle=r.relation==='opposition'?'an opposition':'a '+r.relation
  const interpretation=labels[r.tone].toLowerCase()
  if(r.hit)return `${r.planet} formed ${angle} to your natal ${r.body} on ${dateLabel.format(r.ms)}. The calendar reads that angle as ${interpretation}.`
  const basis=rising[p]===''?'Sun':'rising'
  return `${r.planet} was in ${zodiac[r.z]}. That sign forms ${angle} with your ${zodiac[baseSign(p)]} ${basis}, which the calendar reads as ${interpretation}.`
}

function renderWhy(){
  $('whyYear').value=year
  const value=$('whyMonth').value
  const selected=value===''?null:Number(value)
  const tone=activeView==='good'?'good':'bad'
  const colour=tone==='good'?'green':'red'
  const annual=selected===null
  const period=annual?year:names[selected]+' '+year
  $('whyView').innerHTML=people().map(p=>{
    const groups=groupsByTone(p,selected,tone)
    const total=groups.reduce((count,g)=>count+g.months.length,0)
    const count=annual&&total?` · ${total} ${total===1?'month':'months'} of ${labels[tone].toLowerCase()}`:''
    const entries=groups.map(({r,months})=>{
      const {label,meaning}=reading(r)
      const dates=months.map(i=>names[i].slice(0,3)).join(' · ')
      return `<div class="whyEntry">
        <div class="whyArea">${escapeText(areas[r.area])}${annual?' · '+dates:''}</div>
        <h3 class="${tone}">${label}</h3>
        <p>${meaning}</p>
        ${annual?'':'<div class="muted">'+escapeText(whyPlacement(p,r))+'</div>'}
      </div>`
    }).join('')
    return `<article><h2><span class="${p.toLowerCase()}">${nameOf(p)}</span> · ${period}${count}</h2>
      ${entries||`<div class="shrug" role="img" aria-label="Shrug. No ${colour} calendar readings.">¯&#92;_(ツ)_/¯</div><p class="emptyNote">No ${labels[tone].toLowerCase()} in ${nameOf(p)}’s calendar ${annual?'this year':'this month'}.</p>`}
    </article>`
  }).join('')
}
