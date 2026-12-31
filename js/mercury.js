// Mercury, the character. One drawing with three moods, matched to the reading tones.
const hands={
  good:'<rect x="-22" y="-34" width="16" height="46" rx="8"/><rect x="-22" y="-6" width="46" height="40" rx="13"/><path d="M6 4h16M6 14h16M6 24h15"/>',
  bad:'<rect x="-7" y="-46" width="15" height="56" rx="7.5"/><rect x="-23" y="-10" width="16" height="26" rx="8"/><rect x="8" y="-10" width="16" height="26" rx="8"/><rect x="-23" y="0" width="47" height="36" rx="13"/><path d="M-20 16q18 8 26-2"/>',
  mixed:'<rect x="-25" y="-26" width="12" height="40" rx="6" transform="rotate(-14 -19 10)"/><rect x="-12" y="-34" width="12" height="46" rx="6" transform="rotate(-4 -6 10)"/><rect x="2" y="-34" width="12" height="46" rx="6" transform="rotate(5 8 10)"/><rect x="15" y="-26" width="12" height="40" rx="6" transform="rotate(16 21 10)"/><rect x="-23" y="-2" width="47" height="37" rx="14"/>'
}
const faces={
  good:'<path d="M-44-31q16-13 31-3M13-34q15-10 31 3"/><path class="mouth" d="M-30 24q30 9 60-2q-5 34-31 34q-23 0-29-32Z"/><path class="tongue" d="M-17 48q17-16 33-1q-7 9-17 9q-10 0-16-8Z"/>',
  mixed:'<path d="M-44-24h30M14-40q16-9 30 2"/><path d="M-24 36q10-9 20 0t22-5"/>',
  bad:'<path d="M-48-38l36 15M48-38l-36 15"/><path d="M-27 45q27-24 54 0"/>'
}
// Three chunky feathers, drawn from the root. The angle follows the mood: up, one of each, or drooping.
const wing='<path d="M10 16C-4-12-28-44-72-50C-86-51-88-37-77-32C-88-29-85-15-73-14C-81-7-74 5-61 4C-42 20-14 26 10 16Z"/>'
const wingAngles={good:[22,22],mixed:[20,-24],bad:[-26,-26]}
function mercurySvg(mood){
  const [left,right]=wingAngles[mood]
  return `<svg class="mercury ${mood}" viewBox="-150 -135 300 265" aria-hidden="true">
    <g class="wings"><g transform="translate(-82 -26) rotate(${left}) scale(.8)">${wing}</g><g transform="translate(82 -26) scale(-1 1) rotate(${right}) scale(.8)">${wing}</g></g>
    <circle class="body" r="92"/>
    <path class="shade" d="M62-68A92 92 0 1 1-68 62A104 104 0 0 0 62-68Z"/>
    <g class="crater"><circle cx="-62" cy="28" r="11"/><circle cx="-44" cy="58" r="6"/><circle cx="66" cy="22" r="8"/></g>
    <path class="hat" d="M-82-42A92 92 0 0 1 82-42Q0-68-82-42Z"/><circle class="hat" cy="-96" r="9"/>
    <g class="eyes"><circle cx="-28" cy="-3" r="19"/><circle cx="28" cy="-3" r="19"/></g>
    <g class="pupils"><circle cx="-28" cy="-3" r="9"/><circle cx="28" cy="-3" r="9"/></g>
    <g class="face">${faces[mood]}</g>
    <g class="hand" transform="translate(98 62) rotate(${mood==='bad'?8:14})"><g>${hands[mood]}</g></g>
  </svg>`
}

const quips={
  good:['Don’t get used to it.','You’re welcome.','Even I have good days.','Go on, enjoy it.'],
  mixed:['Bit of both, soz.','Could go either way.','Don’t look at me.','I contain multitudes.'],
  bad:['Not sorry.','Wasn’t me.','Have you tried Saturn?','It’s not personal. Well.']
}
let quipCount=0
function poke(mood){
  return quips[mood][quipCount++%quips[mood].length]
}

// Is Mercury retrograde at this moment, and which day does that change?
function mercuryStatus(ms){
  const retrograde=movement('Mercury',ms)<0
  const same=t=>(movement('Mercury',t)<0)===retrograde
  let until=ms
  do until+=86400000
  while(same(until)&&until-ms<150*86400000)
  // Narrow the last day-long step to the minute, so the date is right.
  let before=until-86400000
  while(until-before>60000){
    const mid=(before+until)/2
    if(same(mid))before=mid
    else until=mid
  }
  return {retrograde,until}
}
// UK dates, because a late-night change can fall on the next day in summer time.
const ukFormat=options=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',day:'numeric',month:'short',...options})
const ukShort=ukFormat(),ukLong=ukFormat({year:'numeric'})
const ukYear=ms=>Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric'}).format(ms))

// Every retrograde that starts in the given years, in order.
function retrogrades(first,last){
  const found=[]
  let ms=Date.UTC(first,0,1),start=null
  while(ukYear(ms)<=last||start!==null){
    const {retrograde,until}=mercuryStatus(ms)
    if(!retrograde)start=ukYear(until)<=last?until:null
    else if(start!==null){
      found.push({start,end:until})
      start=null
    }
    ms=until
  }
  return found
}
// Show the year of the current or next retrograde, and the one after.
function upcomingRetrogrades(now){
  const thisYear=ukYear(now)
  const all=retrogrades(thisYear-1,thisYear+2)
  const next=all.find(({end})=>end>now)
  const year=ukYear(next.start)
  return {next,years:[year,year+1].map(y=>({year:y,spells:all.filter(({start})=>ukYear(start)===y)}))}
}
function renderRetrogrades(now){
  const {next,years}=upcomingRetrogrades(now)
  $('retroYears').innerHTML=years.map(({year,spells})=>`<div><h3><span>Mercury retrograde</span> ${year}</h3><ul>${spells.map(s=>
    `<li${s===next?` data-tag="${s.start<=now?'Now':'Next'}"`:''}><b>${ukShort.format(s.start)} to ${ukShort.format(s.end)}</b></li>`).join('')}</ul></div>`).join('')
}
function renderHero(){
  const now=Date.now()
  const {retrograde,until}=mercuryStatus(now)
  $('heroMercury').innerHTML=mercurySvg(retrograde?'bad':'good')
  $('verdictNow').textContent=retrograde?'Yes.':'Nope.'
  $('verdictUntil').textContent=(retrograde?'Expect nonsense until ':'Next one starts on ')+ukLong.format(until)+'.'
  renderRetrogrades(now)
}
