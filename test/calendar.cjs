const fs=require('fs'),assert=require('node:assert/strict')
const html=fs.readFileSync('index.html','utf8')
const nodes={ukTowns:{textContent:html.split('id="ukTowns">')[1].split('</script>')[0]}}
const document={getElementById:id=>nodes[id]??={insertAdjacentHTML(){},style:{setProperty(){}},querySelector(){return {}}},querySelectorAll:()=>[],addEventListener(){}}
const code=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].slice(1).map(m=>m[1]).join('\n')
// Run the generated app with a minimal document. No personal fixtures or network.
new Function('document','Astronomy','assert',code+`
for (const sign of ['', '8']) {
  rising.Val=sign
  for(year=2026;year<=2038;year++){
    render()
    for (const r of results.Val) {
      if (r.area===0) assert.equal(r.tone,'mixed')
      if (slow.has(r.planet)) assert(r.events.some(e=>['enters','backs into'].includes(e.type)))
    }
    for(const topic of annualTopics('Val'))assert(topic.total>=2)
  }
}
results.Val=[{area:0,tone:'bad'}]
assert.equal(annualTopics('Val').length,0)
results.Val.push({area:0,tone:'good'})
assert.equal(annualTopics('Val')[0].tone,'mixed')
results.Val=['bad','mixed','good','good'].flatMap((tone,area)=>
  Array([4,3,2,3][area]).fill({area,tone}))
assert.deepEqual(annualTopics('Val').map(r=>r.area),[3,2,1,0])
const fixture=birthSigns(new Date(0),52,0)
assert.equal(Object.keys(fixture.degrees).length,10)
natal.Val=fixture.degrees
for(year=2025;year<=2026;year++){
  render()
  for(const [i,r] of results.Val.entries()){
    assert(r.hit)
    assert.equal(new Date(r.ms).getUTCMonth(),i)
    assert(Math.abs(Math.abs(arc(longitude(r.planet,r.ms),r.degree))-r.angle)<0.002)
    assert(!reading('Val',i).includes('undefined'))
    assert(evidence('Val',i).includes('natal '+r.body))
  }
}
console.log('Sign-only, annual summary and natal aspect checks passed.')
`)(document,require('../vendor/astronomy-engine.js'),assert)
