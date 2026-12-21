import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir, mkdtemp } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { compare, legalBrief, businessDraft, rate } from '../engine/cap.mjs'
import { generate, render } from '../bin/pricer.mjs'
import { baseline, replay, report } from '../comparison/replay.mjs'

const root = fileURLToPath(new URL('../',import.meta.url))
const read = path => readFile(join(root,path),'utf8')
const cap = JSON.parse(await read('examples/cap.json'))
const run = patch => compare({...cap,...patch})
const path = patch => run(patch).paths[0]

test('T01 unknown chance still gives the concession threshold',() => {
  const p = path()
  assert.deepEqual([p.baselineCents,p.higherCents,p.deltaCents,p.breakEvenPct,p.scenario],
    [100000000,300000000,200000000,3.25,null])
  assert.match(legalBrief(run()),/probability unknown/)
})

test('T02 exact gain, tie, shortfall and parity ask',() => {
  for (const [probabilityPct,netCents,parityCents,direction] of [
    [1,4500000,2000000,'higher'],[3.25,0,6500000,'tie'],[5,-3500000,10000000,'baseline']
  ]) {
    const p = path({probabilityPct})
    assert.deepEqual(p.scenario,{pct:probabilityPct,netCents,parityCents,direction})
    assert.deepEqual(p.rows.filter(s => s.pct === probabilityPct),[p.scenario])
  }
  assert.match(businessDraft(run({probabilityPct:5})),/\$35,000 more/)
})

test('T03 below both caps and above both caps',() => {
  const low = path({lossCents:50000000})
  assert.equal(low.deltaCents,0)
  assert.equal(low.breakEvenPct,null)
  const high = path({lossCents:600000000})
  assert.equal(high.deltaCents,400000000)
  assert.equal(high.breakEvenPct,1.625)
})

test('T04 no lower offer, use the whole deal against zero',() => {
  const p = path({baseline:'walk',lowerCapCents:null,extraMarginCents:null})
  assert.deepEqual([p.baselineCents,p.marginCents,p.deltaCents,p.breakEvenPct],[0,24000000,300000000,8])
  assert.equal(path({baseline:'walk',coverage:'uncapped',lossCents:600000000}).breakEvenPct,4)
  assert.equal(run({baseline:'walk',dealMarginCents:null}).status,'review')
})

test('T05 disputed coverage, escalation, confirmed exclusion and uncapped loss',() => {
  const held = run({coverage:'disputed',probabilityPct:1})
  assert.equal(held.status,'review')
  assert.deepEqual(held.paths.map(p => p.breakEvenPct),[3.25,null])
  assert.match(businessDraft(held),/Hold/)
  assert.doesNotMatch(businessDraft(held),/proposal leads/)
  const p = path({coverage:'uncapped',lossCents:600000000})
  assert.deepEqual([p.baselineCents,p.higherCents],[600000000,600000000])
  assert.equal(run({constraint:'policy'}).status,'escalate')
  assert.equal(run({constraint:'review'}).status,'review')
  const excluded = run({constraint:'prohibited',extraMarginCents:99999999999})
  assert.equal(excluded.status,'excluded')
  assert.deepEqual(excluded.paths,[])
  assert.match(businessDraft(excluded),/Exclude/)
})

test('T06 original report output and v3 gap handling from identical legacy input',async () => {
  const {v2,candidate} = replay()
  assert.deepEqual(v2,{scores:[2,65,25],consensus:'LOW',displayedExposureUSD:[240000,480000]})
  assert.equal(candidate.status,'review')
  assert.deepEqual(candidate.paths,[])
  assert.match(legalBrief(candidate),/\$10,000,000 to \$20,000,000/)
  assert.doesNotMatch(legalBrief(candidate),/%|LOW/)
  assert.equal(report(),await read('comparison/README.md'))
  const manifest = execFileSync('git',['ls-tree','--full-tree','-r',baseline],{cwd:root,encoding:'utf8'})
  assert.equal(manifest,await read('comparison/baseline.txt'))
})

test('sub-cent calculations use exact sign, zero is a supplied rate',() => {
  assert.equal(path({probabilityPct:0}).scenario.netCents,6500000)
  assert.equal(path({probabilityPct:100}).scenario.netCents,-193500000)
  const p = path({lowerCapCents:0,lossCents:1,extraMarginCents:0,probabilityPct:0.0001})
  assert.equal(p.scenario.direction,'baseline')
  assert.equal(path({extraMarginCents:0}).breakEvenPct,0)
  assert.equal(rate(path({extraMarginCents:-1}).breakEvenPct),'Below 0%')
  assert.equal(rate(path({extraMarginCents:200000001}).breakEvenPct),'Above 100%')
})

test('missing loss or contribution never masquerades as zero',() => {
  assert.deepEqual(run({lossCents:null}).paths,[])
  assert.equal(run({extraMarginCents:null}).status,'review')
  assert.deepEqual(path({extraMarginCents:null}).rows,[])
  assert.equal(path({lossCents:0}).deltaCents,0)
})

test('invalid records and unsupported assumptions fail with a field name',() => {
  for (const [key,value] of Object.entries({months:24,currency:'EUR',role:'buyer',asOf:'2026-02-30',
    lossCents:-1,extraMarginCents:0.5,coverage:'maybe',constraint:'approved',baseline:'unknown',
    higherCapCents:400,basis:{},probabilityPct:101,secondLoss:0,owner:'  '}))
    assert.throws(() => run({[key]:value}),new RegExp(key))
  for (const pct of [-1,0.00001,NaN,'3',Infinity]) assert.throws(() => run({probabilityPct:pct}),/probabilityPct/)
  assert.throws(() => compare({}),/type/)
})

test('private notes stay out of business draft and embedded markup stays inert', async () => {
  const text = 'PRIVATE-MARKER </script><script>alert(1)</script>'
  const input = {...cap,owner:text,question:text,basis:{...cap.basis,caps:text}}
  const result = compare(input)
  assert.ok(legalBrief(result).includes(text))
  assert.doesNotMatch(businessDraft(result),/PRIVATE-MARKER/)
  const html = await render(input)
  assert.equal(html.match(/<script/g).length,2)
  assert.ok(!html.includes(text))
  assert.deepEqual(JSON.parse(html.match(/id="packet">(.+?)<\/script>/)[1]),input)
  assert.doesNotMatch(html,/innerHTML|https?:\/\/|fetch\(|localStorage|XMLHttpRequest/)
})

test('repeat runs preserve snapshots, isolate business output and use the same engine',async () => {
  const dir = await mkdtemp(join(tmpdir(),'pricer-test-'))
  const a = await generate(cap,dir)
  const b = await generate({...cap,lossCents:600000000},dir)
  assert.notEqual(a,b)
  assert.deepEqual((await readdir(a)).sort(),['analysis.json','business-draft.txt','decision.html','legal-brief.txt'])
  assert.deepEqual(JSON.parse(await readFile(join(a,'analysis.json'),'utf8')),run())
  assert.equal(await readFile(join(a,'business-draft.txt'),'utf8'),businessDraft(run())+'\n')
  assert.ok((await readFile(join(a,'decision.html'),'utf8')).includes(await read('engine/cap.mjs')))
  await assert.rejects(generate({...cap,fictional:false}),/private output/)
  await assert.rejects(generate({...cap,fictional:false},root),/outside the repository/)
})

test('payouts increase monotonically and the higher cap never adds more than the cap gap',() => {
  let last = -1
  for (let lossCents=0;lossCents<=700000000;lossCents+=1000000) {
    const p = path({lossCents})
    assert.ok(p.deltaCents >= last && p.deltaCents <= 400000000)
    last = p.deltaCents
  }
})
