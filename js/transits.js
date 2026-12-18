// Group visits to a single longitude along a local arc, never a whole orbit.
// All bounds are UTC. The one-degree orb is an editorial setting.
const orbDegrees=1
const dayMs=86400000
const returnLabel="Oh for fuck’s sake, it’s back"
const passageCache=new WeakMap()
const dateLabel=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})

// Cache public sky positions only. Nearby calendar rows often share the same path.
const dailyPositions=new Map()
function dailyLongitude(planet,ms){
  if(!dailyPositions.has(planet))dailyPositions.set(planet,new Map())
  const cache=dailyPositions.get(planet)
  if(!cache.has(ms))cache.set(ms,longitude(planet,ms))
  return cache.get(ms)
}

function passages(planet,anchor,centre,radius,personal){
  const distance=ms=>arc(centre,longitude(planet,ms))
  const sample=ms=>arc(centre,dailyLongitude(planet,ms))
  const noon=Math.floor(anchor/dayMs)*dayMs+dayMs/2
  // Look beyond exits for a reversal. Stop well before a new orbit, or
  // after a full annual retrograde season outside the window.
  function edge(direction){
    let outside=0
    for(let i=1;i<=20000;i++){
      const ms=noon+i*direction*dayMs
      const d=Math.abs(sample(ms))
      outside=d<=radius?0:outside+1
      if(d>radius+30||outside>370)return ms
    }
    throw new Error('Unable to bracket transit')
  }
  const first=edge(-1), last=edge(1)
  const windows=[]
  let open=null
  // Split at changes of direction so a near-station crossing is not counted
  // as a continuous spell just because the two noon samples agree.
  function segment(a,b,x,y){
    if(x===y)return
    const forward=y>x
    const levels=personal?[-radius,0,radius]:[-radius,radius]
    if(!forward)levels.reverse()
    for(const level of levels){
      if(forward?level<=x||level>y:level>=x||level<y)continue
      const ms=crossing(a,b,t=>forward?distance(t)>=level:distance(t)<=level)
      if(level===0){
        if(open)open.peaks.push({ms,backwards:!forward})
      }else if((level<0)===forward){
        open={start:ms,peaks:[]}
      }else if(open){
        windows.push({...open,end:ms})
        open=null
      }
    }
  }
  const stations=[]
  for(let b=first+dayMs;b<last;b+=dayMs){
    const x=sample(b-dayMs),y=sample(b),z=sample(b+dayMs)
    if((y-x)*(z-y)<0){
      stations.push(crossing(b-dayMs,b+dayMs,t=>movement(planet,t)*(z-y)>0))
    }
  }
  let a=first,x=sample(a)
  for(let b=first+dayMs;b<=last;b+=dayMs){
    const y=sample(b)
    while(stations.length && stations[0]<=b){
      const ms=stations.shift(),d=distance(ms)
      segment(a,ms,x,d)
      a=ms
      x=d
    }
    segment(a,b,x,y)
    a=b
    x=y
  }
  return windows
}

function transitFor(r){
  const key=r.hit||r.source
  if(passageCache.has(key))return passageCache.get(key)
  const anchor=r.hit?r.ms:r.source.anchor
  const windows=passages(r.planet,anchor,r.hit?r.target:r.z*30+15,r.hit?orbDegrees:15,!!r.hit)
  const current=windows.find(w=>w.start<=anchor && anchor<=w.end)
  if(!current)throw new Error('No transit around the selected date')
  const transit={windows,current,peaks:windows.flatMap(w=>w.peaks)}
  passageCache.set(key,transit)
  return transit
}

const returnText=tone=>tone==='bad'?returnLabel:'Back again'
function phaseFor(transit,y,m,tone){
  const from=Date.UTC(y,m,1),until=Date.UTC(y,m+1,1)
  const within=ms=>ms>=from&&ms<until
  const {windows,peaks}=transit
  const active=windows.filter(w=>w.start<until&&w.end>from)
  if(!active.length)return null
  if(windows.slice(1).some(w=>within(w.start)))return returnText(tone)
  // A second exact pass inside one continuous window isn't a re-entry.
  if(peaks.slice(1).some(peak=>peak.backwards&&within(peak.ms)))return 'Repeat peak'
  const starts=active.some(w=>within(w.start)),ends=active.some(w=>within(w.end))
  if(starts&&ends)return 'Starts & ends'
  if(starts)return 'Starting'
  if(ends)return 'Ending'
  return 'Ongoing'
}

// A month can have a new headline while older visits are still in progress.
// Sample the edges independently of the ranking, including across New Year.
// The cache lives on the chart (or the public sky for sign-only readings).
const overlapCache=new WeakMap()
function boundaryVisits(p,y,i){
  const chart=natal[p]
  const owner=chart||sky(y)
  const key=y*12+i
  if(!overlapCache.has(owner))overlapCache.set(owner,new Map())
  const cache=overlapCache.get(owner)
  if(cache.has(key))return cache.get(key)
  const visits=new Map()
  for(const ms of [Date.UTC(y,i,1),Date.UTC(y,i+1,1)-1]){
    for(const planet of planets){
      if(!chart&&natalOnly.has(planet))continue
      const lon=longitude(planet,ms)
      if(!chart){
        const z=Math.floor(lon/30)
        const id=planet+z
        if(!visits.has(id))visits.set(id,{planet,z,source:{anchor:ms}})
        continue
      }
      for(const [body,degree] of Object.entries(chart)){
        const offset=30*Math.round(arc(degree,lon)/30)
        const aspect=aspects.find(([angle])=>angle===Math.abs(offset))
        const target=(degree+offset+360)%360
        if(!aspect||Math.abs(arc(target,lon))>orbDegrees)continue
        const id=planet+body+target
        if(visits.has(id))continue
        const [angle,relation,tone]=aspect
        const hit={planet,body,degree,target,angle,relation,tone,ms,z:Math.floor(target/30)}
        visits.set(id,{...hit,hit})
      }
    }
  }
  cache.set(key,[...visits.values()])
  return cache.get(key)
}

function otherInfluences(p,i){
  const main=results[p][i]
  const from=Date.UTC(year,i,1),until=Date.UTC(year,i+1,1)
  const groups={ongoing:[],ending:[],starting:[]}
  for(const r of boundaryVisits(p,year,i)){
    if(r.planet===main.planet && r.z===main.z && r.body===main.body)continue
    const t=transitFor(r)
    const active=t.windows.filter(w=>w.start<until&&w.end>from)
    if(!active.length)continue
    const window=active[active.length-1]
    const area=(r.z-baseSign(p)+12)%12
    const group=window.end<until?'ending':window.start>=from?'starting':'ongoing'
    const item={...r,area,tone:r.tone||signTone(area),events:[],window}
    groups[group].push(item)
  }
  for(const list of Object.values(groups))list.sort((a,b)=>a.window.end-b.window.end)
  return groups
}
