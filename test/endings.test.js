describe('Sign-only picks',()=>{
  it('leaves out long outer-planet sign stays',()=>{
    const before=year
    for(year=2024;year<=2026;year++){
      render()
      for(const p of people())for(const r of results[p])expect(natalOnly.has(r.planet)).to.be.false
    }
    year=before
    render()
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
    expect(clear.detail).to.include('last of it').and.include('15 Dec').and.include('Next big one starts <b>20 Dec')
    expect(fuckeryNow([spell(1,15),spell(12,25)],now).detail).to.include('More turns up on <b>12 Dec')
    expect(fuckeryNow([spell(1,11)],now).title).to.equal('1 more day of fuckery.')
    const last=spell(1,11)
    last.w.end=now+3600000
    expect(fuckeryNow([last],now).title).to.equal('Last day of fuckery.')
  })
  it('says so when there is no fuckery, ignoring good shit and mixed spells',()=>{
    const quiet=fuckeryNow([spell(1,15,'mixed'),spell(1,15,'good'),spell(18,22)],now)
    expect(quiet.mood).to.equal('good')
    expect(quiet.title).to.equal('No headline fuckery right now.')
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
  it('only rules out headline fuckery for a year without any',()=>{
    year=2028
    expect(fuckeryInYear([spell(1,15,'good')],now)).to.eql({mood:'good',title:'No headline fuckery in 2028.',detail:''})
  })
  it('greets returning fuckery properly and keeps other returns plain',()=>{
    year=2026
    render()
    const r=results.you[0]
    const row=(tone,returning)=>spellRow({p:'you',r:{...r,tone},w:transitFor(r).current,returning})
    const card=(tone,returning)=>nowCard({p:'you',r:{...r,tone},w:transitFor(r).current,returning},now)
    for(const html of [row('bad',true),card('bad',true)])expect(html).to.include('Oh for fuck’s sake, it’s back')
    for(const html of [row('bad',false),row('good',true),row('mixed',true),card('good',true)])expect(html).not.to.include('Oh for fuck’s sake')
    expect(row('good',true)).to.include('Back</small>')
    expect(row('bad',true)).not.to.include('Back</small>')
  })
  it('returns to the month that was open',()=>{
    month=9
    render()
    $('timelineTab').click()
    $('calendarTab').click()
    expect(month).to.equal(9)
  })
})
