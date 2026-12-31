describe('Profiles',()=>{
  let saved
  const snapshot=()=>[profiles,natal,suns,rising].map(store=>({...store}))
  const restore=copy=>[profiles,natal,suns,rising].forEach((store,i)=>{
    for(const key of Object.keys(store))delete store[key]
    Object.assign(store,copy[i])
  })
  const submit=(who,name)=>{
    $('birth-'+who).click()
    $('birthName').value=name
    $('birthday').value='1990-06-15'
    $('birthtime').value='12:00'
    $('town').value='York'
    searchTown()
    $('place').selectedIndex=$('place').options[0].value===''?1:0
    $('cool').checked=true
    $('birthForm').requestSubmit()
  }
  beforeEach(()=>{
    saved=snapshot()
    restore([{},{},{},{}])
    person='Both'
    render()
  })
  afterEach(()=>{
    $('birth').close()
    restore(saved)
    person='Both'
    render()
  })
  it('hides readings until the visitor adds birth details',()=>{
    expect($('readings').hidden).to.be.true
    expect($('birth-other').hidden).to.be.true
    submit('you','')
    expect($('readings').hidden).to.be.false
    expect(profiles.you).to.equal('You')
    expect($('people').hidden).to.be.true
    expect($('grid').querySelectorAll('.monthTopic')).to.have.length(12)
  })
  it('works without a birth time or town, leaving out the Moon and rising sign',()=>{
    $('birth-you').click()
    $('birthday').value='1990-06-15'
    $('noTime').click()
    expect($('timeField').hidden&&$('townField').hidden).to.be.true
    $('cool').checked=true
    $('birthForm').requestSubmit()
    expect($('birth').open).to.be.false
    expect(zodiac[suns.you]).to.equal('Gemini')
    expect(rising.you).to.equal('')
    expect(natal.you).not.to.have.property('Moon')
    expect(results.you).to.have.length(12)
    expect($('signs-you').textContent).not.to.include('Moon')
    $('birth-you').click()
    expect($('noTime').checked||$('townField').hidden).to.be.false
  })
  it('explains the wheel and each pick in plain words',()=>{
    submit('you','')
    expect($('verdict').textContent).to.include('Your '+year)
    expect($('wheelHelp').textContent).not.to.include('ring')
    expect($('stageCards').querySelector('.because').textContent).to.match(/^It comes from .+ your .+\.$/)
    submit('other','Jo')
    expect($('wheelHelp').textContent).to.include('Outer ring is You, inner ring is Jo.')
  })
  it('compares a second named person and removes them again',()=>{
    submit('you','Alex')
    submit('other','<b>Jo</b>')
    expect($('grid').querySelectorAll('.monthTopic')).to.have.length(24)
    expect($('people').textContent).to.include('<b>Jo</b>')
    expect($('grid').querySelector('.heading b')).to.be.null
    $('people').querySelector('[data-person="other"]').click()
    $('removeOther').click()
    expect(person).to.equal('Both')
    expect($('grid').querySelectorAll('.monthTopic')).to.have.length(12)
    expect(natal.other).to.equal(undefined)
  })
})
