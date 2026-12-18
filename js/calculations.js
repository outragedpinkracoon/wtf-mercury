const names=['January','February','March','April','May','June','July','August','September','October','November','December']
const zodiac=['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces']


const ukClock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
function instants(day,time){
  const wall=day+'T'+time
  // Since 1900 the UK has used GMT, summer time and wartime double summer time.
  return [2,1,0].map(h=>new Date(Date.parse(wall+'Z')-h*3600000)).filter(t=>{
    const parts=Object.fromEntries(ukClock.formatToParts(t).map(x=>[x.type,x.value]))
    return wall===parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute
  })
}

function birthSigns(t,lat,lon){
  const rad=Math.PI/180
  const theta=(Astronomy.SiderealTime(t)*15+lon)*rad
  const tilt=Astronomy.e_tilt(Astronomy.MakeTime(t)).tobl*rad
  const asc=(Math.atan2(Math.cos(theta),-Math.sin(theta)*Math.cos(tilt)-Math.tan(lat*rad)*Math.sin(tilt))/rad+360)%360
  const degrees=Object.fromEntries(['Sun','Moon',...planets].map(body=>[body,longitude(body,+t)]))
  return {sun:Math.floor(degrees.Sun/30),moon:Math.floor(degrees.Moon/30),asc:Math.floor(asc/30),degrees}
}

const skyCache=new Map()
// Keep the ranking based on daily samples. For the story, bracket changes
// across month boundaries so a turn on the 31st belongs to the right month.
function longitude(planet,ms){
  return Astronomy.Ecliptic(Astronomy.GeoVector(planet,new Date(ms),true)).elon
}
function arc(a,b){return (b-a+540)%360-180}
function movement(planet,ms){
  const hour=3600000
  return arc(longitude(planet,ms-hour),longitude(planet,ms+hour))
}
function crossing(from,to,after){
  while(to-from>60000){
    const mid=(from+to)/2
    if(after(mid))to=mid
    else from=mid
  }
  return to
}
function recordMotion(months,y,planet){
  const samples=[]
  for(let i=-2;i<=368;i++){
    const ms=Date.UTC(y,0,i,12)
    const lon=dailyLongitude(planet,ms)
    samples.push({ms,lon,z:Math.floor(lon/30)})
  }
  months.paths.push({planet,samples})
  function note(ms,z,type){
    const d=new Date(ms)
    if(d.getUTCFullYear()!==y)return
    const item=months[d.getUTCMonth()].get(planet+z)
    if(item){
      item.events.push({type,day:d.getUTCDate()})
      if(type==='enters'||type==='backs into')item.anchor=ms+60000
    }
  }
  for(let i=2;i<samples.length;i++){
    const a=samples[i-2],b=samples[i-1],c=samples[i]
    const step=arc(b.lon,c.lon)
    const d=new Date(c.ms)
    if(d.getUTCFullYear()===y){
      const map=months[d.getUTCMonth()],key=planet+c.z
      if(!map.has(key))map.set(key,{planet,z:c.z,anchor:c.ms,days:0,events:[],backwards:step<0})
      const item=map.get(key)
      item.days++
    }
  }
  for(let i=2;i<samples.length;i++){
    const a=samples[i-2],b=samples[i-1],c=samples[i]
    const step=arc(b.lon,c.lon)
    if(b.z!==c.z){
      const ms=crossing(b.ms,c.ms,t=>Math.floor(longitude(planet,t)/30)===c.z)
      note(ms,b.z,'leaves')
      note(ms,c.z,step<0?'backs into':'enters')
    }
    if(arc(a.lon,b.lon)*step<0){
      const ms=crossing(a.ms,c.ms,t=>movement(planet,t)*step>0)
      note(ms,Math.floor(longitude(planet,ms)/30),step<0?'turns retrograde in':'turns direct in')
    }
  }
}
function sky(y){
  if(!skyCache.has(y)){
    const months=names.map(()=>new Map())
    months.paths=[]
    for(const planet of planets)recordMotion(months,y,planet)
    skyCache.set(y,months)
  }
  return skyCache.get(y)
}
// Direction of an aspect is an editorial cue, never a property of a planet.
const aspects = [
  [0,'conjunction','mixed'], [60,'sextile','good'], [90,'square','bad'],
  [120,'trine','good'], [180,'opposition','bad']
]
// Multi-year outer-planet sign stays are background. Keep their natal aspects.
const natalOnly = new Set(['Uranus','Neptune','Pluto'])
const slow = new Set(['Jupiter','Saturn',...natalOnly])
function baseSign(p){
  return rising[p]==='' ? suns[p] : Number(rising[p])
}

// Find actual passes rather than re-awarding points for every day inside a sign.
// All target angles are multiples of 30°. The daily step is well under 15°.
function natalPasses(y,chart){
  const months=names.map(()=>[])
  for(const {planet,samples} of sky(y).paths){
    for(let i=1;i<samples.length;i++){
      const a=samples[i-1], b=samples[i]
      const step=arc(a.lon,b.lon)
      for(const [body,degree] of Object.entries(chart)){
        const offset=30*Math.round(arc(degree,a.lon)/30)
        const aspect=aspects.find(([angle])=>angle===Math.abs(offset))
        if(!aspect)continue
        const target=(degree+offset+360)%360
        const distance=arc(a.lon,target)
        if(!step || distance/step<0 || distance/step>=1)continue
        const ms=crossing(a.ms,b.ms,t=>arc(target,longitude(planet,t))*step>=0)
        const date=new Date(ms)
        if(date.getUTCFullYear()!==y)continue
        const [angle,relation,tone]=aspect
        const personal=['Sun','Moon','Mercury','Venus','Mars'].includes(body)
        // Personal targets first, then less frequent passes. No bonus for red.
        const score=(personal?20:0)+(slow.has(planet)?10:0)+(['Sun','Moon'].includes(body)?3:0)
        months[date.getUTCMonth()].push({planet,body,degree,target,angle,relation,tone,
          score,ms,z:Math.floor(target/30),backwards:step<0})
      }
    }
  }
  return months
}

function signTone(area){
  const angle=Math.min(area,12-area)
  return angle===2||angle===4?'good':angle===3||angle===6?'bad':'mixed'
}
function highlight(p,positions,passes=[]){
  const base=baseSign(p)
  if(passes.length){
    const ranked=[...passes].sort((a,b)=>b.score-a.score||a.ms-b.ms)
    const hit=ranked[0]
    const area=(hit.z-base+12)%12
    const counter=ranked.find(h=>h.z===hit.z && h.score===hit.score && hit.tone!=='mixed' && h.tone!=='mixed' && h.tone!==hit.tone)
    const item=positions.get(hit.planet+hit.z)
    return {...hit,area,events:item?.events||[],hit,counter,
      tone:counter?'mixed':hit.tone}
  }

  // Sign-only mode. A station in a slow planet's long stay is background.
  let best
  for(const item of positions.values()){
    const {planet,z,days,events}=item
    const area=(z-base+12)%12
    const angle=Math.min(area,12-area)
    const relation=['same sign',null,'sextile','square','trine',null,'opposition'][angle]
    const tone=signTone(area)
    const ingress=events.some(e=>e.type==='enters'||e.type==='backs into')
    const turn=events.some(e=>e.type.startsWith('turns'))
    if(natalOnly.has(planet)||(slow.has(planet)&&!ingress))continue
    const entryPoints=ingress?(slow.has(planet)?80:40):0
    const score=(turn?60:0)+entryPoints+(relation?6:0)+days
    if(!best||score>best.score)best={...item,source:item,area,relation,tone,score,entryPoints,turn}
  }
  return best
}

// Keep derived personal data in memory only. Replacing a chart releases its cache.
const passCache=new WeakMap()
function picks(p,y){
  const chart=natal[p]
  let hits
  if(chart){
    if(!passCache.has(chart))passCache.set(chart,new Map())
    const cache=passCache.get(chart)
    if(!cache.has(y))cache.set(y,natalPasses(y,chart))
    hits=cache.get(y)
  }
  return sky(y).map((positions,i)=>highlight(p,positions,hits?.[i]))
}
