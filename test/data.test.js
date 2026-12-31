describe('Places and readings',()=>{
  it('includes searchable UK settlements and valid coordinates',()=>{
    expect(towns.length).to.be.above(5900)
    expect(searchNames).to.include.members(['broxburn','frimley'])
    for(const [name,lat,lon] of towns){
      expect(name).to.be.a('string').and.not.empty
      expect(lat).to.be.within(49,61)
      expect(lon).to.be.within(-9,2)
    }
  })
  it('clears the birth form and search results when reset',()=>{
    $('birthday').value='2000-01-01'
    $('birthtime').value='08:30'
    $('town').value='York'
    searchTown()
    expect($('place').options.length).to.be.above(0)
    resetBirth()
    for(const field of ['birthday','birthtime','town','place'])expect($(field).value).to.equal('')
    expect($('place').options.length).to.equal(0)
  })
  for(const [area,topic] of areas.entries()){
    it(topic+' · covers every planet and tone',()=>{
      try{
        for(const planet of planets){
          const pick={planet,area,z:area,events:[],tone:'good'}
          const label=subtopics[topic][planet]
          for(const tone of ['good','bad','mixed']){
            const expected=timelineMeanings[topic][label][tone]
            expect(expected).to.be.a('string').and.not.empty
            expect(reading({...pick,tone})).to.eql({label:escapeText(label),meaning:escapeText(expected)})
          }
          rising.you=''
          expect(placement('you',pick)).not.to.include('house')
          rising.you='0'
          expect(placement('you',pick)).to.include('house')
        }
      }finally{
        rising.you=''
      }
    })
  }
})
