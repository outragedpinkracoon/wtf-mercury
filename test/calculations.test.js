describe('UK birth times',()=>{
  it('accounts for summer and winter offsets',()=>{
    expect(instants('2000-07-01','08:30')[0].toISOString()).to.equal('2000-07-01T07:30:00.000Z')
    expect(instants('2000-01-01','08:30')[0].toISOString()).to.equal('2000-01-01T08:30:00.000Z')
  })
  it('rejects the missing spring hour',()=>{
    expect(instants('2025-03-30','01:30')).to.be.empty
  })
  it('offers both occurrences of the autumn hour in time order',()=>{
    expect(instants('2025-10-26','01:30').map(t=>t.getUTCHours())).to.eql([0,1])
  })
})

describe('Planetary positions',()=>{
  it('matches the JPL Horizons Saturn reference within one arcminute',()=>{
    // Earth centre, observer quantity 31, 1 Jan 2025 12:00 UTC.
    expect(longitude('Saturn',Date.UTC(2025,0,1,12))).to.be.closeTo(344.5620292,1/60)
  })
  it('measures both directions across zero degrees',()=>{
    expect(arc(359,1)).to.equal(2)
    expect(arc(1,359)).to.equal(-2)
  })
  it('distinguishes Mercury going retrograde in July from direct in August 2025',()=>{
    const months=sky(2025)
    expect(months[6].get('Mercury4').events).to.deep.include({day:18,type:'turns retrograde in'})
    expect(months[7].get('Mercury4').events).to.deep.include({day:11,type:'turns direct in'})
  })
  it('samples every day of a leap February',()=>{
    const days=[...sky(2024)[1].values()].reduce((sum,item)=>sum+item.days,0)
    expect(days).to.equal(29*planets.length)
  })
})
