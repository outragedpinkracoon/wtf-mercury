describe('Birth details stay out of GoatCounter',()=>{
  const parse=source=>new DOMParser().parseFromString(source,'text/html')
  const policy=doc=>doc.querySelector('meta[http-equiv="Content-Security-Policy"]').content
  it('gives the calendar no permission to contact another site',()=>{
    const rules=policy(parse(pageSource))
    expect(rules).to.include("default-src 'none'")
    expect(rules).to.include("img-src 'self';").and.include("frame-src 'self';")
    expect(rules).not.to.match(/https?:|\*|connect-src/)
    expect(pageSource).not.to.match(/goatcounter|gc\.zgo\.at/i)
  })
  it('keeps the counter to one fixed image and no scripts',()=>{
    const doc=parse(counterSource)
    expect(policy(doc)).to.include("default-src 'none'").and.not.include('script-src')
    expect(doc.querySelectorAll('script,iframe,form,link').length).to.equal(0)
    expect([...doc.images].map(i=>i.getAttribute('src'))).to.eql(
      ['https://outragedpinkracoon.goatcounter.com/count?p=/wtf-mercury/&t=WTF%20Mercury'])
  })
})
