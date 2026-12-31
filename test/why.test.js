describe('Fuckery and good shit views',()=>{
  beforeEach(()=>{
    year=2025
    month=null
    person='Both'
    render()
    $('whyTab').click()
  })
  afterEach(()=>{
    $('calendarTab').click()
    year=2025
    month=null
    person='Both'
    render()
  })
  it('shows only fuckery and counts repeated topics once per month',()=>{
    const red={area:6,planet:'Venus',tone:'bad'}
    results.you=[red,{...red,tone:'mixed'},red]
    results.other=[{...red,tone:'good'}]
    renderWhy()
    const [val,chris]=$('whyView').querySelectorAll('article')
    expect(val.querySelectorAll('.whyEntry')).to.have.length(1)
    expect(val.textContent).to.include('January, March').and.include('2 months').and.include(timelineMeanings.Relationships.Affection.bad)
    expect(chris.querySelector('.shrug')).to.exist
  })
  it('keeps the open month, year and person when moving between views',()=>{
    $('calendarTab').click()
    month=5
    person='you'
    render()
    $('whyTab').click()
    expect($('whyView').textContent).to.include('in 2025').and.include('Putting down roots')
    expect($('whyView').querySelectorAll('article')).to.have.length(1)
    $('calendarTab').click()
    expect(month).to.equal(5)
    $('goodTab').click()
    $('next').click()
    expect($('whyView').textContent).to.include('good shit in 2026')
    $('calendarTab').click()
    expect($('yearText').value).to.equal('2026')
    expect($('whyView').hidden).to.be.true
  })
  it('groups repeated green readings without including mixed or red months',()=>{
    const green={area:4,planet:'Venus',tone:'good'}
    results.you=[green,{...green,tone:'mixed'},green,{...green,tone:'bad'}]
    $('goodTab').click()
    const val=$('whyView').querySelector('article')
    expect(val.querySelectorAll('.whyEntry')).to.have.length(1)
    expect(val.textContent).to.include('January, March').and.include('2 months out of 12')
  })
  for(const tone of ['good','bad']){
    it('matches '+tone+' calendar picks for the whole year and every month',()=>{
      for(const p of people()){
        const months=results[p].map((r,i)=>r.tone===tone?i:null).filter(i=>i!==null)
        expect(groupsByTone(p,tone).flatMap(g=>g.months).sort((a,b)=>a-b)).to.eql(months)
      }
    })
  }
})
