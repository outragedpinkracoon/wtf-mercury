describe('Friction and support views',()=>{
  beforeEach(()=>{
    year=2025
    month=null
    person='Both'
    $('whyMonth').value=''
    render()
    $('whyTab').click()
  })
  afterEach(()=>{
    $('calendarTab').click()
    $('whyMonth').value=''
    year=2025
    month=null
    person='Both'
    render()
  })
  it('shows only friction and counts repeated topics once per month',()=>{
    const red={area:6,planet:'Venus',tone:'bad'}
    results.Val=[red,{...red,tone:'mixed'},red]
    results.Chris=[{...red,tone:'good'}]
    renderWhy()
    const [val,chris]=$('whyView').querySelectorAll('article')
    expect(val.querySelectorAll('.whyEntry')).to.have.length(1)
    expect(val.textContent).to.include('Jan · Mar').and.include('2 months').and.include(timelineMeanings.Relationships.Affection.bad)
    expect(chris.querySelector('.shrug')).to.exist
    $('whyMonth').value='1'
    $('whyMonth').onchange()
    expect($('whyView').querySelectorAll('.shrug')).to.have.length(2)
  })
  it('uses the open calendar month and preserves the selected year and person',()=>{
    $('calendarTab').click()
    month=5
    person='Val'
    render()
    $('whyTab').click()
    expect($('whyMonth').value).to.equal('5')
    expect($('whyView').textContent).to.include('June 2025').and.include('Putting down roots')
    expect($('whyView').querySelectorAll('article')).to.have.length(1)
    $('whyYear').value='2026'
    $('whyYear').onchange()
    expect($('whyView').textContent).to.include('June 2026')
    $('calendarTab').click()
    expect($('yearText').textContent).to.equal('2026')
    expect($('whyView').hidden).to.be.true
  })
  it('keeps the chosen month between views and handles supportive natal contacts',()=>{
    month=1
    $('whyMonth').value='0'
    results.Val=[{tone:'good',area:4,planet:'Venus',body:'Sun',relation:'trine',hit:true,ms:Date.UTC(2025,0,12)}]
    results.Chris=[{tone:'mixed'}]
    $('goodTab').click()
    const [val,chris]=$('whyView').querySelectorAll('article')
    expect($('whyView').hidden).to.be.false
    expect(val.querySelector('.good').textContent).to.equal('Enjoyment')
    expect(val.textContent).to.include('January 2025').and.include('a trine').and.include('as support')
    expect(val.textContent).to.include(timelineMeanings.Creativity.Enjoyment.good)
    expect(chris.querySelector('.shrug').getAttribute('aria-label')).to.include('green')
    $('whyTab').click()
    expect($('whyMonth').value).to.equal('0')
    expect($('whyView').querySelectorAll('.shrug')).to.have.length(2)
  })
  it('groups repeated green readings without including mixed or red months',()=>{
    const green={area:4,planet:'Venus',tone:'good'}
    results.Val=[green,{...green,tone:'mixed'},green,{...green,tone:'bad'}]
    $('goodTab').click()
    const val=$('whyView').querySelector('article')
    expect(val.querySelectorAll('.whyEntry')).to.have.length(1)
    expect(val.textContent).to.include('Jan · Mar').and.include('2 months of support')
  })
  for(const tone of ['good','bad']){
    it('matches '+tone+' calendar picks for the whole year and every month',()=>{
      for(const p of people()){
        const months=results[p].map((r,i)=>r.tone===tone?i:null).filter(i=>i!==null)
        expect(groupsByTone(p,null,tone).flatMap(g=>g.months).sort((a,b)=>a-b)).to.eql(months)
        for(let i=0;i<12;i++)expect(groupsByTone(p,i,tone)).to.have.length(months.includes(i)?1:0)
      }
    })
  }
})
