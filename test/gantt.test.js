describe('Shared timeline',()=>{
  beforeEach(()=>{
    year=2026
    month=null
    person='Both'
    render()
    $('timelineTab').click()
  })
  afterEach(()=>{
    $('calendarTab').click()
    delete natal.Val
    year=2025
    month=null
    person='Both'
    render()
  })
  it('combines repeat visits, keeping the gap without repeating calendar readings',()=>{
    const rows=[...$('gantt').querySelectorAll('.gRow')].filter(el=>el.matches('.val')&&el.textContent.includes('Venus in Libra'))
    expect(rows).to.have.length(1)
    const bands=rows[0].querySelectorAll('.band')
    expect(bands).to.have.length(2)
    expect(parseFloat(bands[0].style.left)+parseFloat(bands[0].style.width)).to.be.below(parseFloat(bands[1].style.left))
    rows[0].querySelector('summary').click()
    expect(rows[0].querySelector('.gPlanet').textContent).to.equal('Venus in Libra')
    expect(rows[0].textContent).not.to.match(/UTC|25 Oct|September|November/)
  })
  it('labels each part of Creativity once under one heading for Chris in 2025',()=>{
    year=2025
    person='Chris'
    render()
    const groups=[...$('gantt').querySelectorAll('.gArea')].filter(g=>g.querySelector('h3').textContent==='Creativity')
    expect(groups).to.have.length(1)
    expect([...groups[0].querySelectorAll('.gLabel strong')].map(el=>el.textContent))
      .to.have.members(['Enjoyment','Discipline','Inspiration'])
    expect(groups[0].querySelectorAll('.gLabel .good')).to.have.length(3)
  })
  it('filters by month and person and preserves the open calendar month',()=>{
    $('calendarTab').click()
    month=9
    render()
    $('timelineTab').click()
    expect($('gantt').textContent).to.include(returnLabel).and.include('Ongoing').and.include('Ending')
    document.querySelector('[data-person="Chris"]').click()
    expect($('gantt').querySelector('.gRow.val')).to.be.null
    $('gantt').querySelector('[data-focus="all"]').click()
    expect($('gantt').querySelectorAll('.gRow')).to.have.length(chartRows().length)
    $('calendarTab').click()
    expect($('calendarView').hidden).to.be.false
    expect(month).to.equal(9)
  })
  it('plots natal passes and clips bands to the displayed year',()=>{
    person='Val'
    natal.Val=birthSigns(new Date(0),52,0).degrees
    render()
    expect($('gantt').textContent).to.include('natal')
    for(const band of $('gantt').querySelectorAll('.band')){
      expect(parseFloat(band.style.left)+parseFloat(band.style.width)).to.be.at.most(100.001)
    }
  })
})
