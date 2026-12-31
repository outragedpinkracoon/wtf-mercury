describe('When does this end?',()=>{
  it('does not call a reversal inside Leo a return to Leo',()=>{
    const source=sky(2025)[6].get('Mercury4')
    const t=transitFor({...source,source})
    expect(phaseFor(t,2025,5)).to.equal('Starting')
    expect(phaseFor(t,2025,6)).to.equal('Ongoing')
    expect(phaseFor(t,2025,7)).to.equal('Ongoing')
    expect(phaseFor(t,2025,8)).to.equal('Ending')
    expect(phaseFor(t,2025,9)).to.equal(null)
  })
  it('joins three Mercury passes over 10° Leo and keeps inactive gaps',()=>{
    const windows=passages('Mercury',Date.UTC(2025,6,7),130,1,true)
    const peaks=windows.flatMap(w=>w.peaks)
    expect(peaks.map(p=>p.backwards)).to.eql([false,true,false])
    expect(windows).to.have.length(3)
    for(const w of windows){
      expect(w.start).to.be.below(w.peaks[0].ms)
      expect(w.end).to.be.above(w.peaks[0].ms)
      for(const t of [w.start,w.end]){
        expect(Math.abs(arc(130,longitude('Mercury',t)))).to.be.closeTo(1,0.002)
      }
    }
    expect(phaseFor({windows,peaks},2025,7,'bad')).to.equal(returnLabel)
    for(const tone of ['good','mixed'])expect(phaseFor({windows,peaks},2025,7,tone)).to.equal('Back again')
  })
  it('follows Saturn across New Year and its return to Pisces',()=>{
    const windows=passages('Saturn',Date.UTC(2025,0,1),345,15,false)
    const t={windows,peaks:[]}
    expect(phaseFor(t,2025,0)).to.equal('Ongoing')
    expect(phaseFor(t,2025,4)).to.equal('Ending')
    expect(phaseFor(t,2025,6)).to.equal(null)
    expect(phaseFor(t,2025,8,'mixed')).to.equal('Back again')
    expect(phaseFor(t,2026,1)).to.equal('Ending')
  })
  it('shows both boundaries for a short window and handles 0° Aries',()=>{
    const windows=passages('Venus',Date.UTC(2024,3,5),0,1,true)
    const t={windows,peaks:windows.flatMap(w=>w.peaks)}
    expect(phaseFor(t,2024,3)).to.equal('Starts & ends')
    expect(t.peaks).to.have.length(1)
  })
  it('shows this exit separately from the last return',()=>{
    const source=sky(2025)[4].get('Saturn11')
    const html=timing({...source,source},4)
    expect(html).to.include('May 2025').and.include('Feb 2026').and.include('Finally over on')
  })
  it('gives a repeated retrograde pass priority over an ongoing window',()=>{
    const windows=[{start:Date.UTC(2024,10,1),end:Date.UTC(2025,3,1)}]
    const peaks=[{ms:Date.UTC(2024,11,5)},{ms:Date.UTC(2025,0,10),backwards:true}]
    expect(phaseFor({windows,peaks},2025,0,'bad')).to.equal('Repeat peak')
    expect(phaseFor({windows,peaks},2025,1)).to.equal('Ongoing')
  })
  it('shows just the topic in each cell and keeps dates in full readings',()=>{
    render()
    expect(document.querySelectorAll('.month .monthTopic')).to.have.length(24)
    expect(document.querySelectorAll('.month .phase')).to.have.length(0)
    for(const topic of document.querySelectorAll('.month .monthTopic')){
      expect(topic.parentElement.textContent).to.equal(topic.textContent)
      expect(topic.parentElement.getAttribute('aria-label')).to.match(/Good shit|Mixed|Fuckery/)
    }
    for(const p of people())for(let i=0;i<12;i++){
      expect(story(p,i)).to.include('For the astrology nerds').and.not.include('undefined').and.not.include('>null<')
    }
  })
})

describe('Overlapping influences',()=>{
  beforeEach(()=>{
    year=2025
    person='Both'
    month=10
    render()
  })
  afterEach(()=>{
    delete natal.you
    month=null
    year=2025
    render()
  })
  it('tracks September’s Saturn in Pisces through its February exit',()=>{
    const rest=r=>r.planet==='Saturn'&&r.z===11&&areas[r.area]==='Rest'
    expect(rest(results.you[8])).to.be.true
    expect(otherInfluences('you',8).starting.some(rest)).to.be.false
    expect(otherInfluences('you',6).ongoing.some(rest)).to.be.false
    const saturn=otherInfluences('you',10).ongoing.find(rest)
    expect(shortDate(saturn.window.end)).to.equal('14 Feb 2026')
    year=2026
    render()
    expect(otherInfluences('you',0).ongoing.some(rest)).to.be.true
    expect(otherInfluences('you',1).ending.some(rest)).to.be.true
    expect(Object.values(otherInfluences('you',2)).flat().some(rest)).to.be.false
  })
  it('shows the interpretation immediately and expands the timeline on request',()=>{
    const panel=$('stageCards').querySelector('.personStory')
    expect(panel.querySelector('.otherInfluences')).to.equal(null)
    expect(panel.querySelector('.themeLine').textContent).to.equal(reading(results.you[10]).meaning)
    expect(panel.querySelector('.nerdy').textContent).to.include('Mercury')
    const details=panel.querySelector('details')
    details.querySelector('summary').click()
    expect(details.open).to.be.true
    expect(details.querySelector('.timing').textContent).to.match(/\d{4}/)
  })
  it('explains the red Jupiter in Cancer highlight before opening the timeline',()=>{
    month=5
    render()
    const panel=$('stageCards').querySelector('.personStory')
    expect(panel.querySelector('.mainTopic').textContent).to.include('Putting down roots')
    expect(panel.classList.contains('bad')).to.be.true
    expect(panel.querySelector('.nerdy').textContent).to.include('Jupiter enters Cancer')
    expect(panel.querySelector('.mainDates').open).to.be.false
    expect(panel.querySelector('.themeLine').textContent)
      .to.equal(timelineMeanings['Home & security']['Putting down roots'].bad)
  })
  it('keeps charts closed and one headline per person',()=>{
    expect($('stageCards').querySelectorAll('.mainDates')).to.have.length(2)
    expect($('stageCards').querySelectorAll('details[open]')).to.have.length(0)
  })
  it('uses the one-degree window for secondary birth-chart contacts',()=>{
    natal.you=birthSigns(new Date(0),52,0).degrees
    render()
    const list=Object.values(otherInfluences('you',10)).flat()
    expect(list).not.to.be.empty
    for(const r of list){
      expect(r.hit).to.exist
      expect(Math.abs(arc(r.target,longitude(r.planet,r.ms)))).to.be.at.most(orbDegrees)
      expect(r.window.start).to.be.below(Date.UTC(2025,11,1))
      expect(r.window.end).to.be.above(Date.UTC(2025,10,1))
    }
  })
})
describe('Published retrograde dates',()=>{
  it('match the calculated UK dates and signs',()=>{
    const ukDay=ms=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(ms)
    const backwards=ms=>movement('Mercury',ms)<0
    const sign=ms=>zodiac[Math.floor(longitude('Mercury',ms)/30)]
    const day=86400000,expected=[]
    const years=[...document.querySelectorAll('#retrogrades h3')].map(h=>+h.textContent.match(/\d{4}/)[0])
    let start=null
    for(let ms=Date.UTC(years[0],0,1);ms<Date.UTC(years.at(-1)+1,0,31);ms+=day){
      if(backwards(ms)===backwards(ms+day))continue
      let from=ms,to=ms+day
      while(to-from>30000){
        const mid=(from+to)/2
        if(backwards(mid)===backwards(from))from=mid
        else to=mid
      }
      if(backwards(to))start=to
      else if(start&&years.includes(+ukDay(start).slice(0,4))){
        const a=sign(start),b=sign(to)
        expected.push([ukDay(start),ukDay(to),a===b?`In ${a} throughout`:`Starts in ${a}, ends in ${b}`])
      }
    }
    const listed=[...document.querySelectorAll('#retrogrades li')].map(li=>[
      ...[...li.querySelectorAll('time')].map(t=>t.getAttribute('datetime')),li.querySelector('span').textContent])
    expect(listed).to.eql(expected)
  })
  it('agree with the answer at the top of the page, whatever time it is viewed',()=>{
    for(const hour of [0,16,23]){
      const {retrograde,until}=mercuryStatus(Date.UTC(2026,11,31,hour))
      expect(retrograde).to.be.false
      expect(dateLabel.format(until)).to.equal('9 Feb 2027')
    }
  })
})
