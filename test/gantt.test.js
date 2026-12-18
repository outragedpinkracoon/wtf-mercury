describe('Personal timeline',()=>{
  beforeEach(()=>{
    year=2025
    month=null
    person='Both'
    render()
    $('timelineTab').click()
  })
  afterEach(()=>{
    $('calendarTab').click()
    delete natal.Val
    delete natal.Chris
    year=2025
    month=null
    person='Both'
    render()
  })
  it('offers birth details instead of plotting sign-only stays',()=>{
    expect(chartRows()).to.be.empty
    expect($('gantt').querySelectorAll('[data-pick]')).to.have.length(24)
    expect($('gantt').querySelector('.gPeak,.returning,.visitInfo:not([hidden])')).to.be.null
    expect($('gantt').querySelectorAll('[data-birth]')).to.have.length(2)
    $('gantt').querySelector('[data-birth="Val"]').click()
    expect($('birth').open).to.be.true
    expect(target).to.equal('Val')
    $('birth').close()
  })
  it('expands Personal space in place and switches between January and February',()=>{
    const jan=$('gantt').querySelector('.val [data-pick="0"]')
    const row=jan.closest('.gRow')
    const label=row.querySelector('.gLabel')
    expect(label.textContent).to.include('Personal space')
    const shown=()=>[...row.querySelectorAll('.visitInfo:not([hidden])')].map(el=>el.textContent)
    jan.click()
    expect(shown()).to.eql(['January · Friction · '+placement('Val',results.Val[0])])
    const feb=row.querySelector('[data-pick="1"]')
    feb.click()
    expect(shown()).to.eql(['February · Friction · '+placement('Val',results.Val[1])])
    feb.click()
    expect(row.querySelector('.gInfo').hidden).to.be.true
    label.click()
    expect(shown()).to.have.length(2)
    expect(month).to.equal(null)
    expect($('calendarView').hidden).to.be.true
  })
  it('keeps the timeline open for both people and a filtered month',()=>{
    $('gantt').querySelector('[data-focus="3"]').click()
    for(const pick of $('gantt').querySelectorAll('[data-pick="3"]')){
      pick.click()
      expect(pick.getAttribute('aria-expanded')).to.equal('true')
      expect($('gantt').hidden).to.be.false
      expect(focusMonth).to.equal(3)
    }
  })
  it('shows the submitted chart even with a different person selected',()=>{
    const oldSign=suns.Val,oldRising=rising.Val
    const oldTitle=$('signsVal').textContent,oldButton=$('birthVal').querySelector('b').textContent
    try{
      document.querySelector('#people [data-person="Chris"]').click()
      $('birthVal').click()
      $('birthday').value='1970-01-01'
      $('birthtime').value='12:00'
      $('town').value='York'
      $('town').dispatchEvent(new Event('input'))
      $('birthForm').requestSubmit()
      expect($('birth').open).to.be.false
      expect(person).to.equal('Val')
      expect($('gantt').querySelector('[data-pick]')).to.be.null
      expect($('gantt').hidden).to.be.false
      expect($('gantt').querySelector('.gRow.val .band')).to.exist
      document.querySelector('#people [data-person="Chris"]').click()
      $('gantt').querySelector('[data-person="Val"]').click()
      expect($('gantt').querySelector('.gRow.val .band')).to.exist
    }finally{
      $('birth').close()
      suns.Val=oldSign
      $('Val').value=rising.Val=oldRising
      $('signsVal').textContent=oldTitle
      $('birthVal').querySelector('b').textContent=oldButton
    }
  })
  it('plots only the supplied chart, with exact peaks and no sign fallback',()=>{
    natal.Val=birthSigns(new Date(0),52,0).degrees
    render()
    expect($('gantt').querySelectorAll('[data-birth]')).to.have.length(1)
    expect($('gantt').querySelector('.gRow.chris')).to.be.null
    expect($('gantt').querySelectorAll('.gPeak').length).to.be.above(0)
    expect($('gantt').textContent).to.include('natal')
    for(const row of chartRows()){
      expect(row.r.hit).to.exist
      expect(row.p).to.equal('Val')
    }
    for(const band of $('gantt').querySelectorAll('.band')){
      expect(parseFloat(band.style.left)+parseFloat(band.style.width)).to.be.at.most(100.001)
    }
    results.Val=picks('Chris',year)
    expect(chartRows().every(row=>row.r.hit)).to.be.true
  })
  it('keeps a visit crossing New Year without repeating old peaks or return labels',()=>{
    person='Chris'
    natal.Chris=birthSigns(new Date(Date.UTC(1980,0,1)),52,0).degrees
    render()
    const band=$('gantt').querySelector('.band.before')
    expect(band).to.exist
    expect(band.classList.contains('returning')).to.be.false
    band.click()
    const panel=$('gantt').querySelector('.visitInfo:not([hidden])')
    expect(panel.textContent).to.include('Ongoing').and.not.include('2024')
    expect(panel.textContent).not.to.include(returnLabel)
  })
  for(const [tone,degree] of [['bad',40],['good',10],['mixed',130]]){
    it('shows the correct '+tone+' wording on a real Mercury re-entry',()=>{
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
  it('keeps the month and filters by person without changing the calendar',()=>{
    $('calendarTab').click()
    month=9
    natal.Val=birthSigns(new Date(0),52,0).degrees
    natal.Chris=birthSigns(new Date(Date.UTC(1980,0,1)),52,0).degrees
    render()
    $('timelineTab').click()
    expect(focusMonth).to.equal(9)
    document.querySelector('[data-person="Chris"]').click()
    expect($('gantt').querySelector('.gRow.val')).to.be.null
    $('gantt').querySelector('[data-focus="all"]').click()
    expect($('gantt').querySelectorAll('.gRow')).to.have.length(chartRows().length)
    $('calendarTab').click()
    expect($('calendarView').hidden).to.be.false
    expect(month).to.equal(9)
  })
})
