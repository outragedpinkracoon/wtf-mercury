describe('When does this end?',()=>{
  it('does not call a reversal inside Leo a return to Leo',()=>{
    const source=sky(2025)[6].get('Mercury4')
    const t=transitFor({...source,source})
    expect(t.windows).to.have.length(1)
    expect(dateLabel.format(t.current.start)).to.include('Jun 2025')
    expect(dateLabel.format(t.current.end)).to.include('Sept 2025')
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
  })
  it('follows Saturn across New Year and its return to Pisces',()=>{
    const windows=passages('Saturn',Date.UTC(2025,0,1),345,15,false)
    expect(windows).to.have.length(2)
    expect(dateLabel.format(windows[0].end)).to.equal('25 May 2025')
    expect(dateLabel.format(windows[1].start)).to.equal('1 Sept 2025')
    expect(dateLabel.format(windows[1].end)).to.equal('14 Feb 2026')
  })
  it('shows both boundaries for a short window and handles 0° Aries',()=>{
    const windows=passages('Venus',Date.UTC(2024,3,5),0,1,true)
    const t={windows,peaks:windows.flatMap(w=>w.peaks)}
    for(const ms of [windows[0].start,windows[0].end])expect(dateLabel.format(ms)).to.include('Apr 2024')
    expect(t.peaks).to.have.length(1)
  })
  it('shows this exit separately from the last return',()=>{
    const source=sky(2025)[4].get('Saturn11')
    const html=timing({...source,source},4)
    expect(html).to.include('May 2025').and.include('Feb 2026').and.include('Finally over on')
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
      expect(story(p,i)).to.include('Nerd version:').and.not.include('undefined').and.not.include('>null<')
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
  it('says whose birth chart it means on each person’s card',()=>{
    const hit={planet:'Venus',body:'Sun',relation:'conjunction'}
    const r={...results.you[0],...hit,hit}
    expect(placement('you',r)).to.include('meets your natal Sun')
    expect(placement('other',r)).to.include('meets their natal Sun')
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
describe('Retrograde dates',()=>{
  const listed=()=>[...$('retroYears').querySelectorAll('ul')].map(ul=>[...ul.children].map(li=>li.textContent))
  const tagged=()=>[...$('retroYears').querySelectorAll('[data-tag]')].map(li=>li.dataset.tag+' '+li.textContent)
  const years=()=>[...$('retroYears').querySelectorAll('h3')].map(h=>Number(h.textContent.match(/\d{4}/)[0]))
  afterEach(()=>renderRetrogrades(Date.now()))
  it('match the known UK dates for 2027 and 2028',()=>{
    renderRetrogrades(Date.UTC(2026,11,31))
    expect(years()).to.eql([2027,2028])
    expect(listed()).to.eql([
      ['9 Feb to 3 Mar','10 Jun to 4 Jul','7 Oct to 28 Oct'],
      ['24 Jan to 14 Feb','21 May to 14 Jun','19 Sept to 11 Oct']])
    expect(tagged()).to.eql(['Next 9 Feb to 3 Mar'])
  })
  it('mark one that is happening now, and move on a year after the last one',()=>{
    renderRetrogrades(Date.UTC(2027,5,20))
    expect(tagged()).to.eql(['Now 10 Jun to 4 Jul'])
    renderRetrogrades(Date.UTC(2028,10,1))
    expect(years()).to.eql([2029,2030])
  })
  it('always have one current or next date that agrees with the yellow strip',()=>{
    for(let y=2026;y<2040;y++)for(const m of [0,3,6,9,11]){
      const now=Date.UTC(y,m,28)
      const {next,years}=upcomingRetrogrades(now)
      const {retrograde,until}=mercuryStatus(now)
      expect(ukLong.format(retrograde?next.end:next.start)).to.equal(ukLong.format(until))
      expect(next.start<=now).to.equal(retrograde)
      for(const {spells} of years)expect(spells.length).to.be.within(3,4)
    }
  })
})
