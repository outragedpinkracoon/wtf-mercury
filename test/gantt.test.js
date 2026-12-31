describe('Shared timeline',()=>{
  beforeEach(()=>{
    year=2026
    month=null
    person='Both'
    render()
    $('chartTab').click()
  })
  afterEach(()=>{
    $('calendarTab').click()
    delete natal.you
    year=2025
    month=null
    person='Both'
    render()
  })
  it('expands areas independently and opens dates directly from the overview',()=>{
    const [area,other]=$('gantt').querySelectorAll('.gArea')
    const toggle=area.querySelector('.gToggle')
    const band=area.querySelector('.band')
    const info=band.closest('.gRow').querySelector('.gInfo')
    expect(toggle.getAttribute('aria-expanded')).to.equal('false')
    toggle.click()
    expect(toggle.getAttribute('aria-expanded')).to.equal('true')
    expect(other.querySelector('.gToggle').getAttribute('aria-expanded')).to.equal('false')
    expect(info.hidden).to.be.true
    toggle.click()
    band.click()
    expect(toggle.getAttribute('aria-expanded')).to.equal('true')
    expect(info.hidden).to.be.false
    toggle.click()
    expect(info.hidden).to.be.true
    expect(band.getAttribute('aria-expanded')).to.equal('false')
  })
  it('combines repeat visits, keeping the gap without repeating calendar readings',()=>{
    const rows=[...$('gantt').querySelectorAll('.gRow')].filter(el=>el.matches('.you')&&el.textContent.includes('Venus in Libra'))
    expect(rows).to.have.length(1)
    const bands=rows[0].querySelectorAll('.band')
    expect(bands).to.have.length(2)
    expect(parseFloat(bands[0].style.left)+parseFloat(bands[0].style.width)).to.be.below(parseFloat(bands[1].style.left))
    expect(rows[0].querySelector('.gInfo').hidden).to.be.true
    bands[0].click()
    expect(rows[0].querySelector('.gPlanet').textContent).to.equal('Venus in Libra')
    expect(rows[0].querySelector('.gMeaning').textContent).to.equal(timelineMeanings.Relationships.Affection.bad)
    expect(rows[0].querySelector('.gMeaning').textContent).to.include('taken for granted')
    expect(rows[0].querySelector('.visitInfo:not([hidden])').textContent).to.include('Back on 25 Oct 2026')
    expect(rows[0].querySelectorAll('.gMeaning')).to.have.length(1)
  })
  it('explains Saturn’s two visits to Pisces separately and shows the final exit',()=>{
    year=2025
    person='you'
    render()
    const row=[...$('gantt').querySelectorAll('.gRow')].find(el=>el.textContent.includes('Saturn in Pisces'))
    const [first,back]=row.querySelectorAll('.band.mixed')
    expect(back.classList.contains('returning')).to.be.true
    const shown=()=>row.querySelector('.visitInfo:not([hidden])').textContent
    first.click()
    expect(shown()).to.include('Ends for now on 25 May 2025').and.include('Back on 1 Sept 2025')
    back.click()
    expect(shown()).to.include('Back again').and.include('returned in retrograde').and.include('Finally over on 14 Feb 2026')
    back.click()
    expect(row.querySelector('.gInfo').hidden).to.be.true
    row.querySelector('.gLabel').click()
    expect(row.querySelectorAll('.visitInfo:not([hidden])')).to.have.length(2)
  })
  it('keeps carried visits unstriped and marks only this year’s returns',()=>{
    year=2025
    person='you'
    render()
    const saturn=()=>[...$('gantt').querySelectorAll('.gRow')].find(row=>row.textContent.includes('Saturn in Pisces'))
    const [jan,sep]=saturn().querySelectorAll('.band')
    expect(jan.classList.contains('returning')).to.be.false
    expect(jan.getAttribute('aria-label')).not.to.include('return,')
    expect(sep.classList.contains('returning')).to.be.true
    for(const [i,phase] of [[0,'Ongoing'],[4,'Ending'],[8,'Back again']]){
      $('gantt').querySelector('[data-focus="'+i+'"]').click()
      expect(saturn().querySelector('.gLabel em').textContent).to.equal(phase)
    }
  })
  it('excludes long outer-planet sign stays from calendar and timeline',()=>{
    for(year=2024;year<=2026;year++){
      render()
      for(const {r} of chartRows())expect(r.planet).not.to.be.oneOf(['Uranus','Neptune','Pluto'])
      for(const p of people())for(const r of results[p])expect(natalOnly.has(r.planet)).to.be.false
    }
  })
  it('keeps personal Neptune peaks and the full contact window',()=>{
    person='you'
    const ms=Date.UTC(year,5,1)
    const target=longitude('Neptune',ms)
    natal.you={Sun:target}
    const hit={planet:'Neptune',body:'Sun',ms,target,z:Math.floor(target/30),relation:'conjunction',tone:'mixed'}
    const r={...hit,hit,area:0}
    results.you=[r]
    renderGantt()
    const w=transitFor(r).current
    const from=Date.UTC(year,0,1),until=Date.UTC(year+1,0,1)
    const band=[...$('gantt').querySelectorAll('.band')].find(b=>b.getAttribute('aria-label').includes(dateLabel.format(w.start)))
    const width=100*(Math.min(w.end,until)-Math.max(w.start,from))/(until-from)
    expect(parseFloat(band.style.width)).to.be.closeTo(width,0.001)
    expect($('gantt').querySelector('.gPeak')).to.exist
    band.click()
    expect($('gantt').querySelector('.visitInfo:not([hidden])').textContent).to.include('Strongest on 1 Jun 2026')
  })
  for(const [tone,degree] of [['bad',40],['good',10],['mixed',130]]){
    it('shows the correct '+tone+' wording on a real Mercury re-entry',()=>{
      year=2025
      person='you'
      natal.you={Sun:degree}
      render()
      const pass=natalPasses(year,natal.you)[6].find(h=>h.planet==='Mercury'&&h.target===130)
      expect(pass.tone).to.equal(tone)
      results.you=[{...pass,hit:pass,area:4}]
      renderGantt()
      const row=[...$('gantt').querySelectorAll('.gRow')].find(el=>el.textContent.includes('Mercury in Leo'))
      const bands=row.querySelectorAll('.band')
      expect(bands).to.have.length(3)
      expect(row.querySelectorAll('.gPeak')).to.have.length(3)
      expect(row.querySelectorAll('.returning')).to.have.length(2)
      expect(parseFloat(bands[0].style.left)+parseFloat(bands[0].style.width)).to.be.below(parseFloat(bands[1].style.left))
      bands[1].click()
      const topic=subtopics.Creativity.Mercury
      expect(row.querySelector('.gMeaning').textContent).to.equal(timelineMeanings.Creativity[topic][tone])
      const shown=row.querySelector('.visitInfo:not([hidden])').textContent
      expect(shown).to.include(tone==='bad'?returnLabel:'Back again').and.include('Strongest on').and.match(/finally over/i)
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
  it('labels each part of Creativity once under one heading for a Scorpio Sun in 2025',()=>{
    year=2025
    person='other'
    render()
    const groups=[...$('gantt').querySelectorAll('.gArea')].filter(g=>g.querySelector('h3').textContent==='Creativity')
    expect(groups).to.have.length(1)
    expect([...groups[0].querySelectorAll('.gLabel strong')].map(el=>el.textContent))
      .to.have.members(['Enjoyment','Discipline'])
    expect(groups[0].querySelectorAll('.band.good')).to.have.length(4)
  })
  it('filters by month and person and preserves the open calendar month',()=>{
    $('calendarTab').click()
    month=9
    render()
    $('chartTab').click()
    expect($('gantt').querySelector('h2').textContent).to.equal('All of 2026')
    $('gantt').querySelector('[data-focus="9"]').click()
    expect($('gantt').textContent).to.include(returnLabel).and.include('Ongoing').and.include('Ending')
    document.querySelector('[data-person="other"]').click()
    expect($('gantt').querySelector('.gRow.you')).to.be.null
    $('gantt').querySelector('[data-focus="all"]').click()
    expect($('gantt').querySelectorAll('.gRow')).to.have.length(chartRows().length)
    $('calendarTab').click()
    expect($('calendarView').hidden).to.be.false
    expect(month).to.equal(9)
  })
  it('plots natal passes and clips bands to the displayed year',()=>{
    person='you'
    natal.you=birthSigns(new Date(0),52,0).degrees
    render()
    expect($('gantt').textContent).to.include('natal')
    for(const band of $('gantt').querySelectorAll('.band')){
      expect(parseFloat(band.style.left)+parseFloat(band.style.width)).to.be.at.most(100.001)
    }
  })
})

describe('When does it end?',()=>{
  const now=Date.UTC(2026,11,10,12)
  const spell=(from,to,tone='bad',p='you')=>({p,r:{tone,area:1,planet:'Mars'},w:{start:Date.UTC(2026,11,from),end:Date.UTC(2026,11,to),peaks:[]}})
  let before
  beforeEach(()=>{before=[year,month,person];year=2026;person='Both'})
  afterEach(()=>{
    $('calendarTab').click();
    [year,month,person]=before
    render()
  })
  it('keeps each visit separate and leaves out finished ones',()=>{
    const visit=(start,end)=>({start,end})
    const visits=[visit(0,10),visit(15,25),visit(30,45)]
    const rows=[{p:'you',t:{windows:visits}},{p:'other',t:{windows:[visit(7,20)]}}]
    const spells=spellsBetween(rows,10,30)
    expect(spells.map(s=>s.p)).to.eql(['other','you'])
    expect(spells[1].returning).to.be.true
    expect(spells[1].next).to.equal(visits[2])
    expect(spellsBetween(rows,25,30)).to.be.empty
  })
  it('counts down to the last of the current fuckery and says when more is due',()=>{
    const clear=fuckeryNow([spell(1,12),spell(5,15),spell(20,25)],now)
    expect(clear.mood).to.equal('bad')
    expect(clear.title).to.equal('5 more days of fuckery.')
    expect(clear.detail).to.include('last of it').and.include('15 Dec').and.include('clear until <b>20 Dec')
    expect(fuckeryNow([spell(1,15),spell(12,25)],now).detail).to.include('More turns up on <b>12 Dec')
    expect(fuckeryNow([spell(1,11)],now).title).to.equal('1 more day of fuckery.')
    const last=spell(1,11)
    last.w.end=now+3600000
    expect(fuckeryNow([last],now).title).to.equal('Last day of fuckery.')
  })
  it('says so when there is no fuckery, ignoring good shit and mixed spells',()=>{
    const quiet=fuckeryNow([spell(1,15,'mixed'),spell(1,15,'good'),spell(18,22)],now)
    expect(quiet.mood).to.equal('good')
    expect(quiet.title).to.equal('No fuckery right now.')
    expect(quiet.detail).to.include('18 Dec').and.include('22 Dec')
    expect(fuckeryNow([],now).detail).to.include('None on the way')
  })
  it('answers for this year, past years and future years',()=>{
    for(const y of [today.getFullYear()-2,today.getFullYear(),today.getFullYear()+2]){
      year=y
      render()
      $('timelineTab').click()
      expect($('endings').querySelector('.answer h2').textContent).not.to.be.empty
      expect($('endings').querySelectorAll('.spell')).not.to.be.empty
      if(y!==today.getFullYear())expect($('endings').querySelector('.nowCards')).to.be.null
      $('calendarTab').click()
    }
  })
  it('returns to the month that was open',()=>{
    month=9
    render()
    $('chartTab').click()
    $('calendarTab').click()
    expect(month).to.equal(9)
  })
})
