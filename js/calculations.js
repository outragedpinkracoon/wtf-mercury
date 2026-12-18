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
  const signOf=body=>Math.floor(Astronomy.Ecliptic(Astronomy.GeoVector(body,t,true)).elon/30)
  return {sun:signOf('Sun'),moon:signOf('Moon'),asc:Math.floor(asc/30)}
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
    const lon=longitude(planet,ms)
    samples.push({ms,lon,z:Math.floor(lon/30)})
  }
  function note(ms,z,type){
    const d=new Date(ms)
    if(d.getUTCFullYear()!==y)return
    const item=months[d.getUTCMonth()].get(planet+z)
    if(item)item.events.push({type,day:d.getUTCDate()})
  }
  for(let i=2;i<samples.length;i++){
    const a=samples[i-2],b=samples[i-1],c=samples[i]
    const step=arc(b.lon,c.lon),turn=arc(a.lon,b.lon)*step<0
    const d=new Date(c.ms)
    if(d.getUTCFullYear()===y){
      const map=months[d.getUTCMonth()],key=planet+c.z
      if(!map.has(key))map.set(key,{planet,z:c.z,days:0,entry:false,turn:false,events:[],backwards:step<0})
      const item=map.get(key)
      item.days++
      if(b.z!==c.z)item.entry=true
      if(turn)item.turn=true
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
    for(const planet of planets)recordMotion(months,y,planet)
    skyCache.set(y,months)
  }
  return skyCache.get(y)
}
function highlight(p,positions){
  const base=rising[p]===''?suns[p]:Number(rising[p])
  let best
  for(const item of positions.values()){
    const {planet,z,days,entry,turn}=item
    const area=(z-base+12)%12
    const angle=Math.min(area,12-area)
    const relation=['same sign',null,'sextile','square','trine',null,'opposition'][angle]
    const tone=angle===0||!relation?(['Mercury','Venus','Jupiter'].includes(planet)?'good':'bad'):
      (angle===2||angle===4?'good':'bad')
    const score=days+14*entry+20*turn+8*Boolean(relation)
    if(!best||score>best.score)best={...item,score,area,relation,tone}
  }
  return best
}
