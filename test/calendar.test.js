describe('Calendar rules',()=>{
  beforeEach(()=>{
    year=2025
    month=null
    person='Both'
    delete natal.Val
    rising.Val=''
    render()
  })
  it('keeps the months chronological when filtering people',()=>{
    document.querySelector('[data-person="Chris"]').click()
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
    for(const [i,label] of [[8,'Discipline'],[9,'Inspiration']]){
      const cell=$('grid').querySelectorAll('.month')[i].querySelectorAll('.monthTopic')[1]
      expect(cell.textContent).to.equal('Creativity')
      cell.click()
      expect($('grid').querySelectorAll('.mainTopic')[1].textContent).to.include(label).and.not.include('Creativity')
    }
  })
  for(const basis of ['', '8']){
    it('avoids blanket warnings for '+(basis?'Sagittarius rising':'Aries Sun')+' from 2026 to 2038',()=>{
      rising.Val=basis
      for(year=2026;year<=2038;year++){
        render()
        for(const r of results.Val){
          if(r.area===0)expect(r.tone).to.equal('mixed')
          if(slow.has(r.planet))expect(r.events.some(e=>['enters','backs into'].includes(e.type))).to.be.true
        }
        for(const topic of annualTopics('Val'))expect(topic.total).to.be.at.least(2)
      }
    })
  }
  it('only includes the scoring details in debug mode',()=>{
    expect(debugDetails(0,'')).to.equal('')
    expect(debugDetails(0,'?debug=0')).to.equal('')
    expect(debugDetails(0,'?debug=1')).to.include('Why these picks?')
  })
  it('drops one-offs and treats an even split as mixed',()=>{
    results.Val=[{area:0,tone:'bad'}]
    expect(annualTopics('Val')).to.be.empty
    results.Val.push({area:0,tone:'good'})
    expect(annualTopics('Val')[0].tone).to.equal('mixed')
  })
  it('sorts support, mixed and friction, then by frequency',()=>{
    results.Val=['bad','mixed','good','good'].flatMap((tone,area)=>
      Array([4,3,2,3][area]).fill({area,tone}))
    expect(annualTopics('Val').map(r=>r.area)).to.eql([3,2,1,0])
  })
  it('checks every selected natal pass against its actual angular separation',()=>{
    const fixture=birthSigns(new Date(0),52,0)
    expect(Object.keys(fixture.degrees)).to.have.length(10)
    natal.Val=fixture.degrees
    for(year=2025;year<=2026;year++){
      render()
      for(const [i,r] of results.Val.entries()){
        expect(r.hit).to.exist
        expect(new Date(r.ms).getUTCMonth()).to.equal(i)
        expect(Math.abs(arc(longitude(r.planet,r.ms),r.degree))).to.be.closeTo(r.angle,0.002)
        expect(reading('Val',i)).not.to.include('undefined')
        expect(evidence('Val',i)).to.include('natal '+r.body)
      }
    }
  })
  it('distinguishes Mercury entering Libra in September 2027 from its October return',()=>{
    year=2027
    render()
    const [sep,oct]=results.Val.slice(8,10)
    expect([sep.area,oct.area]).to.eql([6,6])
    expect(placement('Val',sep)).to.equal('Mercury enters Libra')
    expect(placement('Val',oct)).to.equal('Mercury returns to Libra in retrograde and turns direct')
    expect(reading('Val',8)).to.include(readings.Relationships.Mercury.bad)
    expect(reading('Val',9)).to.equal(readings.Relationships.Mercury.review)
  })
  function checkVariety(){
    let last
    for(year=2025;year<=2038;year++){
      results.Val=picks('Val',year)
      const seen=new Set()
      for(let i=0;i<12;i++){
        const line=reading('Val',i)
        const end=line.split('. ').pop()
        expect(end,year+' month '+(i+1)).not.to.equal(last)
        expect(seen.has(line),year+' '+line).to.be.false
        seen.add(line)
        last=end
      }
    }
  }
  it('varies sign readings within each year and across adjacent months',function(){
    this.timeout(15000)
    for(let sign=0;sign<12;sign++){
      rising.Val=String(sign)
      checkVariety()
    }
  })
  it('varies natal contacts even when they repeat across the year boundary',function(){
    this.timeout(15000)
    for(let j=0;j<3;j++){
      rising.Val=String(j)
      natal.Val=birthSigns(new Date(Date.UTC(1970+j*10,0,1)),52,0).degrees
      checkVariety()
    }
  })
  afterEach(()=>{
    delete natal.Val
    rising.Val=''
    year=2025
    person='Both'
    render()
  })
})
