// The year as a wheel. Months run clockwise from January at the top, one ring per person.
// The wheel is a pointer shortcut. Buttons, arrow keys and the list view cover the same ground.
const shortAreas={'Identity & self-expression':'Identity','Home & security':'Home'}
let layout='wheel'
const shownMonth=()=>month??defaultMonth()

function polar(r,degrees){
  const a=(degrees-90)*Math.PI/180
  return (r*Math.cos(a)).toFixed(2)+' '+(r*Math.sin(a)).toFixed(2)
}
function slice(r0,r1,centre){
  // Trim by distance, not angle, so the gaps between slices stay parallel.
  const outer=15-330/r1,inner=15-330/r0
  return `M${polar(r0,centre-inner)}L${polar(r1,centre-outer)}A${r1} ${r1} 0 0 1 ${polar(r1,centre+outer)}L${polar(r0,centre+inner)}A${r0} ${r0} 0 0 0 ${polar(r0,centre-inner)}Z`
}
function wheelText(cls,r,centre,text){
  const flip=centre>90&&centre<270?' rotate(180)':''
  return `<text class="${cls}" transform="rotate(${centre}) translate(0 ${-r})${flip}"><tspan>${text}</tspan></text>`
}
function wheelSvg(selected){
  const who=people()
  const solo=who.length===1
  const depth=solo?134:65
  // Names sit nearer the rim on a single ring, where the slice is widest.
  const markAt=solo?-24:15,topicAt=solo?20:-9
  const slices=names.map((name,i)=>{
    const centre=i*30
    const rings=who.map((p,n)=>{
      const {tone,area}=results[p][i]
      const outer=280-n*(depth+9),middle=outer-depth/2
      const topic=areas[area]
      return `<g class="slice ${tone}"><title>${name}, ${nameOf(p)}. ${labels[tone]}, ${escapeText(topic)}</title><path d="${slice(outer-depth,outer,centre)}"/>${
        wheelText('mark'+(centre>90&&centre<270?' flip':''),middle+markAt,centre,symbols[tone])}${wheelText('topic ring'+n,middle+topicAt,centre,escapeText(shortAreas[topic]||topic))}</g>`
    }).join('')
    const now=year===today.getFullYear()&&i===today.getMonth()
    const [dx,dy]=polar(13,centre).split(' ')
    return `<g class="spoke${i===selected?' chosen':''}${now?' now':''}" data-wheel="${i}" style="--dx:${dx}px;--dy:${dy}px;--i:${i}">${rings}${wheelText('monthName',298,centre,name.slice(0,3))}</g>`
  }).join('')
  return `<svg class="wheel${solo?' solo':''}" viewBox="-312 -312 624 624" aria-hidden="true">${slices}</svg>`
}

function renderStage(){
  const i=shownMonth()
  const tones=people().map(p=>results[p][i].tone)
  // Two different moods in one month average out to a shrug.
  const mood=tones.every(t=>t===tones[0])?tones[0]:'mixed'
  $('wheel').innerHTML=wheelSvg(i)
  if($('mercuryBtn').dataset.mood!==mood){
    $('mercuryBtn').dataset.mood=mood
    $('mercuryBtn').innerHTML=mercurySvg(mood)
  }
  const [x,y]=polar(8,i*30).split(' ')
  $('mercuryBtn').style.setProperty('--look',`translate(${x}px,${y}px)`)
  $('quip').hidden=true
  const now=year===today.getFullYear()&&i===today.getMonth()
  $('monthTitle').innerHTML=`${names[i]}${now?' <small>You are here</small>':''}`
  $('prevMonth').disabled=year===1900&&i===0
  $('nextMonth').disabled=year===2100&&i===11
  $('stageCards').innerHTML=people().map(p=>story(p,i)).join('')+debugDetails(i)
}
function renderLayout(){
  const who=people()
  $('wheelHelp').innerHTML=layout==='list'?'Pick a month to read it.':
    'Each slice is a month. Pick one to read it.'+(who.length>1?` Outer ring is ${nameOf(who[0])}, inner ring is ${nameOf(who[1])}.`:'')
  $('stage').hidden=layout!=='wheel'
  $('list').hidden=layout!=='list'
  // The colour key and switch sit under the wheel, or above the list.
  $('wheelBtn').hidden=layout==='wheel'
  $('listBtn').hidden=layout==='list'
  if(layout==='list')$('list').prepend($('key'))
  else $('wheelSide').append($('key'))
}
function stepMonth(by){
  const next=shownMonth()+by
  if(next<0||next>11){
    if(year+by<1900||year+by>2100)return
    year+=by
  }
  month=(next+12)%12
  render()
}
for(const kind of ['wheel','list'])$(kind+'Btn').onclick=()=>{
  layout=kind
  renderLayout()
  // The button just used is now hidden, so hand focus to its partner.
  $(kind==='wheel'?'listBtn':'wheelBtn').focus({preventScroll:true})
}
$('prevMonth').onclick=()=>stepMonth(-1)
$('nextMonth').onclick=()=>stepMonth(1)
$('wheel').onclick=e=>{
  const spoke=e.target.closest('[data-wheel]')
  if(!spoke)return
  month=Number(spoke.dataset.wheel)
  render()
}
$('stage').onkeydown=e=>{
  const by={ArrowLeft:-1,ArrowRight:1}[e.key]
  if(!by||e.altKey||e.ctrlKey||e.metaKey)return
  e.preventDefault()
  stepMonth(by)
}
$('mercuryBtn').onclick=()=>{
  const drawing=$('mercuryBtn').firstElementChild
  $('quip').textContent=poke($('mercuryBtn').dataset.mood)
  $('quip').hidden=false
  drawing.classList.remove('poked')
  drawing.getBoundingClientRect()
  drawing.classList.add('poked')
}
