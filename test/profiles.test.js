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
