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
const wing='<path d="M0 6C-10-30-42-56-82-52q4 14 16 18-10 2-14-1 4 16 18 18-8 4-12 2 8 18 32 18 18 8 42 3Z"/>'
function mercurySvg(mood){
  return `<svg class="mercury ${mood}" viewBox="-150 -135 300 265" aria-hidden="true">
    <g class="wings"><g transform="translate(-68 -52)">${wing}</g><g transform="translate(68 -52) scale(-1 1)">${wing}</g></g>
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
function renderHero(){
  const {retrograde,until}=mercuryStatus(Date.now())
  $('heroMercury').innerHTML=mercurySvg(retrograde?'bad':'good')
  $('verdictNow').textContent=retrograde?'Yes.':'Nope.'
  $('verdictUntil').textContent=(retrograde?'Expect nonsense until ':'Next one starts on ')+dateLabel.format(until)+'.'
  // Point out the current or next spell in the published list. Its dates are UK dates.
  const ukToday=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(Date.now())
  const spells=[...document.querySelectorAll('#retrogrades li')]
  const starts=li=>li.querySelector('time').getAttribute('datetime')
  const spell=retrograde?spells.findLast(li=>starts(li)<=ukToday):spells.find(li=>starts(li)>=ukToday)
  if(spell)spell.dataset.tag=retrograde?'Now':'Next'
}
