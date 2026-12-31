describe('Remembering charts',()=>{
  let saved,stored
  const stores=[profiles,natal,suns,rising]
  const add=(remember,who='you')=>{
    $('birth-'+who).click()
    $('birthName').value=who==='you'?'Alex':'Jo'
    $('birthday').value='1990-06-15'
    $('birthtime').value='12:00'
    $('town').value='York'
    searchTown()
    $('place').selectedIndex=$('place').options[0].value===''?1:0
    $('rememberBirth').checked=remember
    $('cool').checked=true
    $('birthForm').requestSubmit()
  }
  const inStorage=()=>localStorage.getItem(memoryKey)
  beforeEach(()=>{
    stored=inStorage()
    saved=stores.map(s=>({...s}))
    clearPeople()
    setRemembering(false)
    render()
  })
  afterEach(()=>{
    setRemembering(false)
    clearPeople()
    stores.forEach((s,i)=>Object.assign(s,saved[i]))
    if(stored!==null)localStorage.setItem(memoryKey,stored)
    render()
  })
  it('is off by default and stores nothing without the tick',()=>{
    $('birth-you').click()
    expect($('rememberBirth').checked).to.be.false
    $('birth').close()
    add(false)
    expect(inStorage()).to.equal(null)
  })
  it('restores the same readings and stores no birth date, time or place',()=>{
    add(true)
    const before=$('stageCards').innerHTML
    expect(inStorage()).not.to.match(/1990|12:00|York/)
    expect(Object.keys(JSON.parse(inStorage()).you).sort()).to.eql(['degrees','name','rising','sun'])
    clearPeople()
    render()
    expect($('readings').hidden).to.be.true
    expect(restorePeople()).to.be.true
    render()
    expect($('stageCards').innerHTML).to.equal(before)
  })
  it('restores someone who has no birth time',()=>{
    $('birth-you').click()
    $('birthday').value='1990-06-15'
    $('noTime').click()
    $('rememberBirth').checked=true
    $('cool').checked=true
    $('birthForm').requestSubmit()
    const before=$('stageCards').innerHTML
    clearPeople()
    expect(restorePeople()).to.be.true
    render()
    expect(natal.you).not.to.have.property('Moon')
    expect($('stageCards').innerHTML).to.equal(before)
  })
  it('keeps the saved copy in step when someone is removed or a rising sign changes',()=>{
    add(true)
    add(true,'other')
    expect(JSON.parse(inStorage())).to.have.keys('you','other')
    $('removeOther').click()
    expect(JSON.parse(inStorage())).to.have.keys('you')
    $('rise-you').value='3'
    $('rise-you').onchange()
    expect(JSON.parse(inStorage()).you.rising).to.equal('3')
  })
  it('deletes the saved copy when unticked and everything when forgotten',()=>{
    add(true)
    $('rememberSetting').click()
    expect(inStorage()).to.equal(null)
    expect(profiles.you).to.equal('Alex')
    $('rememberSetting').click()
    expect(inStorage()).not.to.equal(null)
    $('forget').click()
    expect(inStorage()).to.equal(null)
    expect(profiles.you).to.equal(undefined)
    expect($('hero').hidden).to.be.false
  })
  it('ignores damaged saved data',()=>{
    for(const bad of ['{','null','{"you":{"name":"A","sun":99,"rising":"","degrees":{}}}']){
      localStorage.setItem(memoryKey,bad)
      expect(restorePeople()).to.be.false
      expect(profiles.you).to.equal(undefined)
    }
  })
  it('asks first-time visitors to accept the disclaimer, then stops asking',()=>{
    $('birth-you').click()
    $('birthday').value='1990-06-15'
    $('noTime').click()
    $('birthForm').requestSubmit()
    expect($('birth').open).to.be.true
    expect(profiles.you).to.equal(undefined)
    $('cool').checked=true
    $('birthForm').requestSubmit()
    expect(profiles.you).to.equal('You')
    $('birth-other').click()
    expect($('coolField').hidden).to.be.true
    expect($('cool').required).to.be.false
    $('birth').close()
  })
})
