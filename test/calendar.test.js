describe('Calendar rules',()=>{
  beforeEach(()=>{
    year=2025
    month=null
    person='Both'
    delete natal.you
    rising.you=''
    render()
  })
  it('keeps the months chronological when filtering people',()=>{
    document.querySelector('[data-person="other"]').click()
    expect($('grid').querySelectorAll('.month')).to.have.length(12)
    expect($('grid').querySelectorAll('.month button:not(.when)')).to.have.length(12)
    expect($('grid').querySelector('.when').textContent).to.equal('Jan')
  })
  it('shows just the life area until a month opens, then names the subtopic',()=>{
    const rows=$('grid').querySelectorAll('.month')
    for(const [i,row] of rows.entries()){
      const cells=row.querySelectorAll('.monthTopic')
      people().forEach((p,j)=>{
        const area=areas[results[p][i].area]
        expect(cells[j].textContent).to.equal(area)
        expect(cells[j].parentElement.getAttribute('aria-label')).to.include(area)
      })
    }
    for(const [i,label] of [[8,'Discipline'],[0,'Enjoyment']]){
      const cell=$('grid').querySelectorAll('.month')[i].querySelectorAll('.monthTopic')[1]
      expect(cell.textContent).to.equal('Creativity')
      cell.click()
      expect($('grid').querySelectorAll('.mainTopic')[1].textContent).to.include(label).and.not.include('Creativity')
    }
  })
  for(const basis of ['', '8']){
    it('avoids blanket warnings for '+(basis?'Sagittarius rising':'Aries Sun')+' from 2026 to 2038',()=>{
      rising.you=basis
      for(year=2026;year<=2038;year++){
        render()
        for(const r of results.you){
          if(r.area===0)expect(r.tone).to.equal('mixed')
          if(slow.has(r.planet))expect(r.events.some(e=>['enters','backs into'].includes(e.type))).to.be.true
        }
        for(const topic of annualTopics('you'))expect(topic.total).to.be.at.least(2)
      }
    })
  }
  it('only includes the scoring details in debug mode',()=>{
    expect(debugDetails(0,'')).to.equal('')
    expect(debugDetails(0,'?debug=0')).to.equal('')
    expect(debugDetails(0,'?debug=1')).to.include('Why these picks?')
  })
  it('drops one-offs and treats an even split as mixed',()=>{
    results.you=[{area:0,tone:'bad'}]
    expect(annualTopics('you')).to.be.empty
    results.you.push({area:0,tone:'good'})
    expect(annualTopics('you')[0].tone).to.equal('mixed')
  })
  it('sorts support, mixed and friction, then by frequency',()=>{
    results.you=['bad','mixed','good','good'].flatMap((tone,area)=>
      Array([4,3,2,3][area]).fill({area,tone}))
    expect(annualTopics('you').map(r=>r.area)).to.eql([3,2,1,0])
  })
  it('checks every selected natal pass against its actual angular separation',()=>{
    const fixture=birthSigns(new Date(0),52,0)
    expect(Object.keys(fixture.degrees)).to.have.length(10)
    natal.you=fixture.degrees
    for(year=2025;year<=2026;year++){
      render()
      for(const [i,r] of results.you.entries()){
        expect(r.hit).to.exist
        expect(new Date(r.ms).getUTCMonth()).to.equal(i)
        expect(Math.abs(arc(longitude(r.planet,r.ms),r.degree))).to.be.closeTo(r.angle,0.002)
        expect(reading(r).meaning).not.to.include('undefined')
        expect(evidence('you',i)).to.include('natal '+r.body)
      }
    }
  })
  it('distinguishes Mercury entering Libra in September 2027 from its October return',()=>{
    year=2027
    render()
    const [sep,oct]=results.you.slice(8,10)
    expect([sep.area,oct.area]).to.eql([6,6])
    expect(placement('you',sep)).to.equal('Mercury enters Libra')
    expect(placement('you',oct)).to.equal('Mercury returns to Libra in retrograde and turns direct')
    expect(reading(sep).meaning).to.equal(timelineMeanings.Relationships.Understanding.bad)
    expect(reading(oct).meaning).to.equal(reading(sep).meaning)
  })
  for(const personal of [false,true]){
    it('matches calendar and timeline explanations for '+(personal?'natal contacts':'sign visits'),()=>{
      person='you'
      if(personal)natal.you=birthSigns(new Date(0),52,0).degrees
      year=2026
      render()
      for(const [i,r] of results.you.entries()){
        const panel=document.createElement('div')
        panel.innerHTML=story('you',i)
        const expected=timelineMeanings[areas[r.area]][subtopics[areas[r.area]][r.planet]][r.tone]
        expect(panel.querySelector('.themeLine').textContent).to.equal(expected)
        const saved=results.you
        try{
          results.you=[r]
          renderGantt()
          expect($('gantt').querySelector('.gMeaning').textContent).to.equal(expected)
        }finally{
          results.you=saved
        }
      }
    })
  }
  afterEach(()=>{
    delete natal.you
    rising.you=''
    year=2025
    person='Both'
    render()
  })
})

describe('Calendar navigation',()=>{
  it('keeps the same person’s cell focused and avoids automatic scrolling',()=>{
    const saved={year,person,month}
    const fixture=$('fixture')
    // A hidden fixture cannot receive focus. Keep it offscreen during this check.
    fixture.style.cssText='position:fixed;top:0;right:110%;width:390px'
    fixture.hidden=false
    const scroll=Element.prototype.scrollIntoView
    let calls=0
    try{
      Element.prototype.scrollIntoView=()=>calls++
      $('listBtn').click()
      person='Both'
      month=null
      render()
      const cell=i=>$('grid').querySelectorAll('.month')[i].children[2]
      for(const i of [5,7,7]){
        cell(i).click()
        expect(document.activeElement).to.equal(cell(i))
      }
      expect(calls).to.equal(0)
    }finally{
      $('wheelBtn').click()
      fixture.hidden=true
      fixture.removeAttribute('style')
      Element.prototype.scrollIntoView=scroll
      ;({year,person,month}=saved)
      render()
    }
  })
})
