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
    it(topic+' · covers every planet, tone and follow-up',()=>{
      const saved=results.Val
      try{
        for(const planet of planets){
          const pick={planet,area,z:area,events:[],tone:'good'}
          results.Val=[{area:-1},pick,pick]
          const copy=readings[topic][planet]
          expect(reading('Val',1)).to.equal(copy.opening+' '+copy.good)
          pick.tone='bad'
          expect(reading('Val',2)).to.equal(copy.followUp+' '+copy.bad)
          pick.tone='mixed'
          expect(reading('Val',1)).to.equal(copy.opening+' '+copy.good+' '+copy.bad)
          rising.Val=''
          expect(placement('Val',pick)).not.to.include('house')
          rising.Val='0'
          expect(placement('Val',pick)).to.include('house')
        }
      }finally{
        results.Val=saved
        rising.Val=''
      }
    })
  }
})
