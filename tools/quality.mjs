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
  for (const key of ['skills','plugins','tests', 'challenges']) {
    const required = plan[key]
    assert.ok(Array.isArray(required) && required.length && required.every(detail), key)
    assert.equal(new Set(required).size, required.length)
    for (const name of required) {
      const item = report[key]?.[name]
      assert.ok(detail(item?.evidence), key + ': ' + name)
      const expected = key === 'challenges' ? 'resolved' : key === 'tests' ? 'pass' :
        name.startsWith('不适用：') ? 'not-applicable' : 'used'
      assert.equal(item.status, expected)
      if (expected === 'used') assert.ok(detail(item.probe), 'missing tool probe')
    }
  }
  for (const role of ['Codex','Muse','WorkBuddy']) {
    assert.ok(plan.challenges.some(x=>x.startsWith(role+' ')), role)
  }
  assert.equal(new Set(plan.challenges.map(x=>report.challenges[x].evidence.trim())).size,plan.challenges.length)
  assert.equal(report.openIssues?.length,0)
  assert.ok(Array.isArray(report.openIssues))
  assert.ok(detail(report.risks))
  assert.equal(report.review?.head, head)
  assert.equal(report.review?.result, 'pass')
  assert.ok(detail(report.review?.evidence))
}
if (process.argv[2] === '--self-test') {
  const head = 'a'.repeat(40)
  const plan = {id:'WB-000',skills:['需求分析与复核'],plugins:['GitHub'],tests:['检查唯一派单']}
  plan.challenges=['Muse 质疑计划','WorkBuddy 质疑派单','Codex 质疑审核']
  const good = {head,id:plan.id,openIssues:[],risks:'仅覆盖单个仓库',review:{head,result:'pass',evidence:'复核唯一派单记录'}}
  good.challenges=Object.fromEntries(plan.challenges.map(k=>[k,{status:'resolved',evidence:k+'具体样例'}]))
  for (const key of ['skills','plugins','tests']) {
    good[key] = {[plan[key][0]]:{status:key==='tests'?'pass':'used',probe:'只读探测成功记录',evidence:'样例测试证据记录'}}
  }
  check(plan,good,head)
  for (const change of [r=>delete r.skills,r=>delete r.plugins,r=>delete r.tests,
    r=>delete r.plugins.GitHub.probe,r=>delete r.challenges,r=>r.openIssues.push('待查'),
    r=>r.challenges[plan.challenges[1]]=r.challenges[plan.challenges[0]],
    r=>r.challenges[plan.challenges[0]].status='pending',
    r=>r.tests['检查唯一派单'].status='fail',r=>r.plugins.GitHub.evidence='',
    r=>r.review.head='b'.repeat(40),r=>r.head='b'.repeat(40),r=>delete r.review,
    r=>r.review.result='reject',r=>delete r.risks]) {
    const bad = structuredClone(good)
    change(bad)
    assert.throws(()=>check(plan,bad,head))
  }
  console.log('PASS: 1 valid report, 15 rejected reports')
} else {
  const [plan,report,head] = process.argv.slice(2)
  const read = path => JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''))
  check(read(plan),read(report),head)
  console.log('PASS: evidence fields and revision match')
}
