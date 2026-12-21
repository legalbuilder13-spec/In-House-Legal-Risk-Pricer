import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { assess, businessOptions, legalOptions, changes } from '../engine/options.mjs'
import { intake, researchPlan } from '../engine/research.mjs'
import { generate, render } from '../bin/pricer.mjs'

const read = name => readFile(new URL('../'+name,import.meta.url),'utf8')
const sample = async name => JSON.parse(await read('examples/'+name+'.json'))
const privacy = () => sample('privacy')
const classification = () => sample('classification')

test('T07 contribution, closest alternative, tie and switch',async () => {
  const x = await privacy()
  const run = assess(x)
  assert.deepEqual(run.rows.map(r => r.net),[335000000,350000000,196000000])
  assert.deepEqual([run.winner,run.runnerUp,run.lead,run.switchCost],['modify','launch',15000000,27000000])
  assert.deepEqual(assess(x,{'modify.cost':27000000}).tied,['launch','modify'])
  assert.equal(assess(x,{'modify.cost':27000001}).winner,'launch')
  assert.equal(assess(x).winner,'modify')
  assert.deepEqual(run.gaps,[])
})

test('T08 prohibited option stays excluded, deletion evidence is decisive',async () => {
  const x = await privacy()
  x.options[0].constraint = 'prohibited'
  x.options[0].reason = 'Fictional non-waivable limit.'
  const edits = {'launch.contribution':1000000000}
  assert.equal(assess(x,edits).winner,'modify')
  x.sources.find(s=>s.id === 'deletion').checked = false
  const held = assess(x,edits)
  assert.deepEqual(held.rows.map(r=>r.status),['prohibited','review','eligible'])
  assert.equal(held.winner,null)
  assert.doesNotMatch(businessOptions(held),/Launch as proposed/)
  x.options[0].constraint = 'policy'
  assert.equal(assess(x,edits).rows[0].status,'policy')
})

test('T09 lost estimates preserve the economic hurdle and block a ranking',async () => {
  const x = await privacy()
  for (const o of x.options) o.expected = null
  const run = assess(x)
  assert.equal(run.winner,null)
  assert.equal(run.rows[1].requiredSavings,52000000)
  assert.match(legalOptions(run),/more than \$520,000/)
  assert.equal(run.rows[0].residual,null)
  assert.equal(assess(x,{'modify.expected':0}).rows[1].residual,0)
})

test('T10 overlapping controls charge both costs and avoid a loss once',async () => {
  const x = await privacy()
  const src = structuredClone(x.sources.at(-1))
  src.id = 'controls'
  src.quote = src.document = 'Control cost $30,000 and avoided loss $100,000. Second scenario avoided loss $30,000.'
  x.sources.push(src)
  const amt = cents => ({cents,source:src.id})
  const controls = ['one','two'].map(id=>({id,lossId:'shared',cost:amt(3000000),avoided:amt(10000000)}))
  const baseline = assess(x).rows[0].net
  x.options[0].controls = controls
  const r = assess(x).rows[0]
  assert.deepEqual([r.spend,r.savings,r.net-baseline],[6000000,10000000,4000000])
  controls[1].avoided = amt(3000000)
  assert.throws(()=>assess(x),/conflicting/)
})

test('T11 settlements leave frequency, annual loss and ranking unknown',async () => {
  const x = await classification()
  assert.equal(x.sources.filter(s=>s.kind === 'outcome').length,3)
  const run = assess(x)
  assert.equal(run.winner,null)
  assert.ok(run.rows.every(r=>r.net === null && r.expected === null))
  assert.match(legalOptions(run),/worker-years/)
  assert.doesNotMatch(legalOptions(run),/%/)
  assert.match(run.intake.next,/agency register/)
})

test('T13 distinguish blocked retrieval, no match and duplicate reports',async () => {
  const x = await classification()
  const r = assess(x)
  assert.equal(r.coverage.matterCount,3)
  assert.equal(x.sources.filter(s=>s.matter==='work-1').length,3)
  assert.equal(r.rows[1].status,'review')
  assert.match(r.gaps.join(' '),/inaccessible.*no-match/)
  assert.match(businessOptions(r),/Keep the decision open/)
})

test('T17 reject unsupported units, probabilities, malformed and duplicated records',async () => {
  const x = await privacy()
  for (const patch of [{months:2},{currency:'EUR'},{probability:-1},{branches:[0.8,0.9]},{asOf:'2026-02-31'}])
    assert.throws(()=>assess({...x,...patch}))
  assert.throws(()=>assess(x,{'launch.expected':-1}),/cents/)
  assert.throws(()=>assess(x,{'missing.cost':1}),/unknown assumption/)
  const [o] = x.options
  o.controls = [{id:'repeat'},{id:'repeat'}]
  assert.throws(()=>assess(x),/duplicate/)
  o.controls = []
  o.currency = 'GBP'
  assert.throws(()=>assess(x),/currency/)
  delete o.currency
  x.sources.push(x.sources[0])
  assert.throws(()=>assess(x),/duplicate/)
})

test('T20 private text stays out of the standalone reply and markup stays inert',async () => {
  const x = await privacy()
  const marker = 'PRIVATE-MARKER </script><script>alert("x")</script>'
  x.options[1].label = marker
  x.owner = marker
  x.facts.position = marker
  x.sources[0].limits = marker
  const run = assess(x)
  assert.match(legalOptions(run),/PRIVATE-MARKER/)
  assert.doesNotMatch(businessOptions(run),/PRIVATE-MARKER|rule|notice|modify-estimate|\$|script>/)
  const html = await render(x)
  assert.equal(html.match(/<script/g).length,2)
  assert.doesNotMatch(html,/innerHTML|fetch\(|XMLHttpRequest|localStorage|<script>alert/)
  assert.deepEqual(JSON.parse(html.match(/id="packet" type="application\/json">(.+?)<\/script>/)[1]),x)
})

test('cross-check passages, amount, status, geography, missing references and date', async () => {
  for (const patch of [{checked:false},{document:'unrelated'},{state:'conflicting'},{state:'partial'},
    {state:'stale'},{jurisdiction:'Elsewhere'},{expires:'2026-01-01'},{kind:'proposal'},{kind:'news'}]) {
    const x = await privacy()
    Object.assign(x.sources[0],patch)
    assert.equal(assess(x).winner,null)
  }
  const x = await privacy()
  x.options[0].requires.push('missing')
  // A different amount from the same finance memo must not count as the implementation cost.
  x.options[1].cost.cents = x.options[1].expected.cents
  const run = assess(x)
  assert.equal(run.rows[0].status,'review')
  assert.equal(run.rows[1].net,null)
  assert.equal(run.winner,null)
})

test('B1 intake changes by topic and evidence missing from the case', async () => {
  const x = await privacy()
  assert.deepEqual(intake(x).questions,[])
  x.facts.retention = null
  assert.match(intake(x).next,/backups/)
  assert.equal(assess(x).winner,null)
  const work = await classification()
  delete work.facts.choice
  assert.match(intake(work).next,/declines/)
  assert.match(intake({topic:'privacy'}).next,/baseline/)
})

test('B2 and B4 host instructions and tool fallbacks, no implicit external permission',async () => {
  for (const [host,folder] of [['codex','.agents'],['claude','.claude']]) {
    const entry = await read(folder+'/skills/legal-risk-pricer-v3/SKILL.md')
    assert.match(entry,/\.\.\/\.\.\/\.\.\/SKILL.md/)
    assert.match(entry,/If Node is missing/)
    const x = await privacy()
    const tools = {node:true,search:true,open:true}
    assert.equal(researchPlan(x,host,tools).externalAllowed,false)
    x.scope.external = true
    assert.equal(researchPlan(x,host,tools).externalAllowed,true)
    assert.match(researchPlan(x,host,{}).fallback,/Intake only/)
    assert.match(researchPlan(x,host,{node:true}).fallback,/coverage gap/)
    x.scope.confirmed = false
    assert.equal(researchPlan(x,host,tools).externalAllowed,false)
    x.scope.confirmed = true
    x.mode = 'quick'
    assert.equal(researchPlan(x,host,tools).externalAllowed,false)
    assert.equal(assess(x).winner,null)
  }
})

test('fresh output folders, new evidence, refresh and preserved prior result',async () => {
  const old = await privacy()
  const updated = structuredClone(old)
  updated.revision++
  updated.sources.find(s=>s.id === 'deletion').state = 'stale'
  const dir = await mkdtemp(join(tmpdir(),'release-b-test-'))
  const a = await generate(old,dir)
  const b = await generate(updated,dir,old)
  const saved = async (p,file) => JSON.parse(await readFile(join(p,file),'utf8'))
  assert.notEqual(a,b)
  assert.equal((await saved(a,'analysis.json')).winner,'modify')
  assert.equal((await saved(b,'analysis.json')).winner,'launch')
  assert.equal((await saved(b,'evidence.json')).coverage.gaps.length,1)
  const diff = await saved(b,'changes.json')
  assert.ok(diff.inputs.some(d=>d.path === 'sources.deletion.state' && d.before === 'verified' && d.after === 'stale'))
  assert.throws(()=>changes(updated,assess(old)),/later revision/)
  assert.throws(()=>changes({...old,id:'another'},assess(updated)),/same case/)
  await assert.rejects(generate({...old,fictional:false}),/private output/)
})
test('interactive edits ask the right question and can only strengthen restrictions',async () => {
  const x = await privacy()
  const missing = assess(x,{'modify.expected':null})
  assert.match(missing.intake.next,/expected loss for Delete/)
  assert.equal(missing.winner,null)
  assert.equal(assess(x,{'modify.constraint':'prohibited'}).winner,'launch')
  assert.throws(()=>assess(x,{'modify.constraint':'eligible'}))
  x.options[0].constraint = 'prohibited'
  assert.throws(()=>assess(x,{'launch.constraint':'review'}))
  assert.equal(assess(x,{'launch.contribution':1000000000}).winner,'modify')
})
