import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Read only data. Never execute commands supplied by an issue or pull request.
const detail = value => typeof value === 'string' && value.trim().length >= 6 &&
  !/^(todo|tbd|待补|待定|略|暂无|未执行)/i.test(value.trim())
function check(plan, report, head) {
  assert.match(head, /^[a-f0-9]{40}$/)
  assert.match(plan.id, /^WB-\d+$/)
  assert.equal(report.id, plan.id)
  assert.equal(report.head, head)
  for (const key of ['skills','plugins','tests']) {
    const required = plan[key]
    assert.ok(Array.isArray(required) && required.length && required.every(detail), key)
    assert.equal(new Set(required).size, required.length)
    for (const name of required) {
      const item = report[key]?.[name]
      assert.ok(detail(item?.evidence), key + ': ' + name)
      assert.equal(item.status, key === 'tests' ? 'pass' : 'used')
    }
  }
  assert.ok(detail(report.risks))
  assert.equal(report.review?.head, head)
  assert.equal(report.review?.result, 'pass')
  assert.ok(detail(report.review?.evidence))
}
if (process.argv[2] === '--self-test') {
  const head = 'a'.repeat(40)
  const plan = {id:'WB-000',skills:['需求分析与复核'],plugins:['GitHub'],tests:['检查唯一派单']}
  const good = {head,id:plan.id,risks:'仅覆盖单个仓库',review:{head,result:'pass',evidence:'复核唯一派单记录'}}
  for (const key of ['skills','plugins','tests']) {
    good[key] = {[plan[key][0]]:{status:key==='tests'?'pass':'used',evidence:'样例测试证据记录'}}
  }
  check(plan,good,head)
  for (const change of [r=>delete r.skills,r=>delete r.plugins,r=>delete r.tests,
    r=>r.tests['检查唯一派单'].status='fail',r=>r.plugins.GitHub.evidence='',
    r=>r.review.head='b'.repeat(40),r=>r.head='b'.repeat(40),r=>delete r.review,
    r=>r.review.result='reject',r=>delete r.risks]) {
    const bad = structuredClone(good)
    change(bad)
    assert.throws(()=>check(plan,bad,head))
  }
  console.log('PASS: 1 valid report, 10 rejected reports')
} else {
  const [plan,report,head] = process.argv.slice(2)
  const read = path => JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))
  check(read(plan),read(report),head)
  console.log('PASS: evidence fields and revision match')
}
