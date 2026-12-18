describe('When does this end?',()=>{
  it('does not call a reversal inside Leo a return to Leo',()=>{
    const source=sky(2025)[6].get('Mercury4')
    const t=transitFor({...source,source})
    expect(phaseFor(t,2025,5)).to.equal('Starting')
    expect(phaseFor(t,2025,6)).to.equal('Ongoing')
    expect(phaseFor(t,2025,7)).to.equal('Ongoing')
    expect(phaseFor(t,2025,8)).to.equal('Ending')
    expect(phaseFor(t,2025,9)).to.equal(null)
  })
  it('joins three Mercury passes over 10° Leo and keeps inactive gaps',()=>{
    const windows=passages('Mercury',Date.UTC(2025,6,7),130,1,true)
    const peaks=windows.flatMap(w=>w.peaks)
    expect(peaks.map(p=>p.backwards)).to.eql([false,true,false])
    expect(windows).to.have.length(3)
    for(const w of windows){
      expect(w.start).to.be.below(w.peaks[0].ms)
      expect(w.end).to.be.above(w.peaks[0].ms)
      for(const t of [w.start,w.end]){
        expect(Math.abs(arc(130,longitude('Mercury',t)))).to.be.closeTo(1,0.002)
      }
    }
    expect(phaseFor({windows,peaks},2025,7)).to.equal(returnLabel)
  })
  it('follows Saturn across New Year and its return to Pisces',()=>{
    const windows=passages('Saturn',Date.UTC(2025,0,1),345,15,false)
    const t={windows,peaks:[]}
    expect(phaseFor(t,2025,0)).to.equal('Ongoing')
    expect(phaseFor(t,2025,4)).to.equal('Ending')
    expect(phaseFor(t,2025,6)).to.equal(null)
    expect(phaseFor(t,2025,8)).to.equal(returnLabel)
    expect(phaseFor(t,2026,1)).to.equal('Ending')
  })
  it('shows both boundaries for a short window and handles 0° Aries',()=>{
    const windows=passages('Venus',Date.UTC(2024,3,5),0,1,true)
    const t={windows,peaks:windows.flatMap(w=>w.peaks)}
    expect(phaseFor(t,2024,3)).to.equal('Starts & ends')
    expect(t.peaks).to.have.length(1)
  })
  it('shows this exit separately from the last return',()=>{
    const source=sky(2025)[4].get('Saturn11')
    const html=timing({...source,source},4)
    expect(html).to.include('May 2025').and.include('Feb 2026').and.include('Final exit')
  })
  it('gives a repeated retrograde pass priority over an ongoing window',()=>{
    const windows=[{start:Date.UTC(2024,10,1),end:Date.UTC(2025,3,1)}]
    const peaks=[{ms:Date.UTC(2024,11,5)},{ms:Date.UTC(2025,0,10),backwards:true}]
    expect(phaseFor({windows,peaks},2025,0)).to.equal(returnLabel)
    expect(phaseFor({windows,peaks},2025,1)).to.equal('Ongoing')
  })
  it('shows a phase per calendar cell and dates in expanded readings',()=>{
    render()
    expect(document.querySelectorAll('.month .phase')).to.have.length(24)
    for(const p of people())for(let i=0;i<12;i++){
      expect(story(p,i)).to.include('UTC').and.not.include('undefined').and.not.include('>null<')
    }
  })
})
