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
    expect(rows[0].querySelector('.gInfo').hidden).to.be.true
    bands[0].click()
    expect(rows[0].querySelector('.gPlanet').textContent).to.equal('Venus in Libra · Friction')
    expect(rows[0].querySelector('.visitInfo:not([hidden])').textContent).to.include('Back 25 Oct 2026')
    expect(rows[0].textContent).not.to.include(reading('Val',7))
  })
  it('explains Saturn’s two visits to Pisces separately and shows the final exit',()=>{
    year=2025
    person='Val'
    render()
    const row=[...$('gantt').querySelectorAll('.gRow')].find(el=>el.textContent.includes('Saturn in Pisces'))
    const [first,back]=row.querySelectorAll('.band.mixed')
    expect(back.classList.contains('returning')).to.be.true
    const shown=()=>row.querySelector('.visitInfo:not([hidden])').textContent
    first.click()
    expect(shown()).to.include('This spell ends 25 May 2025').and.include('Back 1 Sept 2025')
    back.click()
    expect(shown()).to.include('Back again').and.include('returned in retrograde').and.include('Final exit this cycle 14 Feb 2026')
    back.click()
    expect(row.querySelector('.gInfo').hidden).to.be.true
    row.querySelector('.gLabel').click()
    expect(row.querySelectorAll('.visitInfo:not([hidden])')).to.have.length(2)
  })
  it('treats Neptune as ongoing in January 2025 and only marks the October return',()=>{
    year=2025
    person='Chris'
    render()
    const neptune=()=>[...$('gantt').querySelectorAll('.gRow')].find(row=>row.textContent.includes('Neptune in Pisces'))
    const row=neptune()
    row.querySelector('.gLabel').click()
    const [jan,oct]=row.querySelectorAll('.band')
    expect(jan.classList.contains('returning')).to.be.false
    expect(jan.getAttribute('aria-label')).not.to.include('return,')
    expect(oct.classList.contains('returning')).to.be.true
    const visits=row.querySelectorAll('.visitInfo')
    expect(visits[0].textContent).to.include('Ongoing').and.include('30 Mar 2025').and.include('Back 22 Oct 2025')
    expect(visits[0].textContent).not.to.include(returnLabel)
    expect(row.textContent).not.to.match(/2011|2012/)
    expect(visits[1].textContent).to.include('Back again').and.include('26 Jan 2026')
    for(const [i,phase] of [[0,'Ongoing'],[2,'Ending'],[9,'Back again']]){
      $('gantt').querySelector('[data-focus="'+i+'"]').click()
      expect(neptune().querySelector('.gLabel em').textContent).to.equal(phase)
    }
  })
  for(const [tone,degree] of [['bad',40],['good',10],['mixed',130]]){
    it('shows the correct '+tone+' wording on a real Mercury re-entry',()=>{
      year=2025
      person='Val'
      natal.Val={Sun:degree}
      render()
      const pass=natalPasses(year,natal.Val)[6].find(h=>h.planet==='Mercury'&&h.target===130)
      expect(pass.tone).to.equal(tone)
      results.Val=[{...pass,hit:pass,area:4}]
      renderGantt()
      const row=[...$('gantt').querySelectorAll('.gRow')].find(el=>el.textContent.includes('Mercury in Leo'))
      const bands=row.querySelectorAll('.band')
      expect(bands).to.have.length(3)
      expect(row.querySelectorAll('.gPeak')).to.have.length(3)
      expect(row.querySelectorAll('.returning')).to.have.length(2)
      expect(parseFloat(bands[0].style.left)+parseFloat(bands[0].style.width)).to.be.below(parseFloat(bands[1].style.left))
      bands[1].click()
      const shown=row.querySelector('.visitInfo:not([hidden])').textContent
      expect(shown).to.include(tone==='bad'?returnLabel:'Back again').and.include('Peak').and.include('Final exit')
      if(tone!=='bad')expect(row.textContent).not.to.include(returnLabel)
      bands[2].click()
      expect(row.querySelectorAll('.visitInfo:not([hidden])')).to.have.length(1)
      row.querySelector('.gLabel').click()
      row.querySelector('.gLabel').click()
      expect(row.querySelectorAll('.visitInfo:not([hidden])')).to.have.length(3)
      $('gantt').querySelector('[data-focus="7"]').click()
      expect($('gantt').querySelector('.gLabel em').textContent).to.equal(tone==='bad'?returnLabel:'Back again')
    })
  }
  it('labels each part of Creativity once under one heading for Chris in 2025',()=>{
    year=2025
    person='Chris'
    render()
    const groups=[...$('gantt').querySelectorAll('.gArea')].filter(g=>g.querySelector('h3').textContent==='Creativity')
    expect(groups).to.have.length(1)
    expect([...groups[0].querySelectorAll('.gLabel strong')].map(el=>el.textContent))
      .to.have.members(['Enjoyment','Discipline','Inspiration'])
    expect(groups[0].querySelectorAll('.band.good')).to.have.length(6)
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
