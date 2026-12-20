import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
// Inspect the candidate diff before importing. Run in an isolated checkout.
const verify = fn => {
  const pairs=[]
  for(let a=0;a<6;a++) for(let b=a+1;b<=6;b++) pairs.push([a,b])
  let count=0
  function run(xs) {
    const expected=new Set()
    for(const [a,b] of xs) for(let i=a;i<b;i++) expected.add(i)
    assert.equal(fn(Object.freeze(xs.map(x=>Object.freeze([...x])))),expected.size,JSON.stringify(xs))
    count++
  }
  run([])
  run([[0,1440],[1,1439]])
  for(const a of pairs) for(const b of pairs) for(const c of pairs) run([a,b,c])
  const invalid=[undefined,{},null,'1',[[1]],[[1,2,3]],[[1,1]],[[2,1]],[[0,1441]],
    [[-1,2]],[[1.1,2]],[[0,'3']],[[0,NaN]],[[1,3],null],Array(1)]
  for(const x of invalid) assert.throws(()=>fn(x),TypeError)
  return {valid:count,invalid:invalid.length}
}
if(process.argv[2]==='--self-test'){
  assert.throws(()=>verify(xs=>xs.reduce((n,[a,b])=>n+b-a,0)))
  console.log('PASS: double counting rejected')
} else {
  const {occupiedMinutes}=await import(pathToFileURL(process.argv[2]))
  console.log(verify(occupiedMinutes))
}
