for(let y=1900;y<=2100;y++)$('yearText').add(new Option(y,y))

// Count each matching calendar month once, even when its transit has several visits.
function groupsByTone(p,tone){
  const groups=new Map()
  results[p].forEach((r,i)=>{
    if(r.tone!==tone)return
    const key=r.area+'/'+r.planet
    if(!groups.has(key))groups.set(key,{r,months:[]})
    groups.get(key).months.push(i)
  })
  return [...groups.values()].sort((a,b)=>b.months.length-a.months.length)
}

function renderWhy(){
  const tone=activeView==='good'?'good':'bad'
  const word=labels[tone].toLowerCase()
  $('whyView').innerHTML=people().map(p=>{
    const groups=groupsByTone(p,tone)
    const total=groups.reduce((count,g)=>count+g.months.length,0)
    const entries=groups.map(({r,months})=>{
      const {label,meaning}=reading(r)
      return `<div class="whyEntry">
        <div class="whyArea">${months.map(i=>names[i]).join(', ')} · ${escapeText(areas[r.area])}</div>
        <h3 class="${tone}">${label}</h3>
        <p>${meaning}</p>
      </div>`
    }).join('')
    return `<article><h2><span class="${p}">${ownerOf(p)}</span> ${word} in ${year}</h2>
      ${entries?`<p class="whyCount">${total} ${total===1?'month':'months'} out of 12</p>${entries}`:
        `<div class="shrug" aria-hidden="true">¯&#92;_(ツ)_/¯</div><p class="emptyNote">No ${word} in ${year}.</p>`}
    </article>`
  }).join('')
}
