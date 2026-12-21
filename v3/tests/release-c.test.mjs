import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { analyze, legalAnalysis } from '../engine/advanced.mjs'
import { businessOptions } from '../engine/options.mjs'
import { generate, render } from '../bin/pricer.mjs'

const example = async name => JSON.parse(await readFile(new URL('../examples/'+name+'.json',import.meta.url)))
const tree = x => x.advanced.trees[0]
const source = (x,id) => x.sources.find(s => s.id === id)
function amend(x,id,update) {
  const s = source(x,id)
  s.document = s.quote = update(s.quote)
}
const model = (x,edits) => analyze(x,edits).models[0]

test('T12 defense on both outcomes, follow-on conditional on adverse only',async () => {
  const x = await example('inquiry')
  const m = model(x)
  assert.deepEqual(m.paths.map(p => [p.probability,p.net]),[[0.9,0],[0.07,5000000],[0.015,105000000],[0.015,125000000]])
  assert.equal(m.expected,500000+3000000+300000)
  assert.equal(m.severe,125000000)
  assert.equal(m.exact.p95,5000000)
  assert.equal(m.exact.worst5,71000000)
  assert.equal(analyze(x).lead,700000)
  assert.deepEqual(analyze(x).gaps,[])
})

test('one shared cap and recovery apply once to co-occurring losses',async () => {
  const x = await example('inquiry')
  tree(x).groups.push({id:'cover',cap:110000000,recovery:10000000})
  tree(x).costs[1].group = tree(x).costs[2].group = 'cover'
  amend(x,'model',q => q.replace('$1,000,000','$1,000,000 group cover').replace('$200,000','$200,000 group cover')+
    '\npilot.group.cover $1,100,000 / $100,000')
  const m = model(x)
  assert.deepEqual(m.paths.map(p => p.net),[0,5000000,95000000,105000000])
  assert.equal(m.paths[3].gross,125000000)
  assert.equal(m.packages.at(-1).avoided,150000)
})

test('T10 packages remove a shared loss once, including annual control costs',async () => {
  const x = await example('inquiry')
  const run = analyze(x,{'pilot.package':'both'})
  const m = run.models[0]
  assert.deepEqual(m.packages.map(p => p.savings),[0,150000,50000,-100000])
  assert.equal(m.breakEven,0.02)
  assert.equal(m.expected,3500000)
  assert.equal(m.spend,400000)
  assert.equal(run.lead,600000)
  assert.equal(run.rows[1].severe,105000000)
  assert.match(legalAnalysis(run),/Audit and training/)
  const higher = analyze(x,{'pilot.package':'both',scenario:'control-cost'})
  assert.equal(higher.lead,350000)
  assert.equal(higher.models[0].savings,-350000)
  tree(x).packages[2].controls.push('audit')
  assert.throws(() => analyze(x),/distinct existing IDs/)
})

test('sensitivity reruns joint assumptions, ranks reversals first and preserves restrictions',async () => {
  const x = await example('inquiry')
  const base = analyze(x)
  assert.deepEqual(base.sensitivity.slice(0,3).map(s => s.id),['more-inquiries','higher-stakes','slower'])
  const joint = analyze(x,{scenario:'higher-stakes'})
  assert.equal(joint.winner,'voluntary')
  assert.equal(joint.models[0].expected,6900000)
  assert.equal(joint.exploratory,true)
  assert.equal(base.sensitivity[1].impact,3100000)
  assert.equal(analyze(x,{scenario:'cheaper'}).lead,1200000)
  assert.equal(analyze(x,{'pilot.cost':3200000}).tied.length,2)
  assert.equal(analyze(x).winner,'pilot')
  x.options[1].constraint = 'prohibited'
  const held = analyze(x,{scenario:'cheaper','pilot.contribution':999999999})
  assert.equal(held.winner,null)
  assert.equal(held.simulation.status,'refused')
  assert.ok(held.sensitivity.every(s => s.changed === null))
  assert.throws(() => analyze(x,{'pilot.constraint':'eligible'}))
})

test('T14 value of perfect and imperfect findings vs deciding now, net of delay',async () => {
  const x = await example('study')
  const study = analyze(x).study
  assert.deepEqual([study.now,study.perfect,study.after,study.cost,study.net],[2000000,5000000,5000000,2500000,500000])
  assert.deepEqual(study.findings.map(f => f.actions),[['Limited opt-in pilot'],['Voluntary selection']])
  for (const s of x.advanced.study.states) s.signals = {high:5000,low:5000}
  amend(x,'study',q => q.replaceAll(/high \d+% \/ low \d+%/g,'high 50% / low 50%'))
  const noisy = analyze(x).study
  assert.equal(noisy.after,noisy.now)
  assert.equal(noisy.net,-2500000)
  assert.ok(noisy.after < noisy.perfect)
  x.advanced.study.states[0].bps = null
  amend(x,'study',q => q.replace('strong 50%','strong unknown'))
  const unknown = analyze(x).study
  assert.equal(unknown.net,undefined)
  assert.equal(unknown.bound,6000000)
})

test('T15 exact worst fraction includes the required share of tied losses',async () => {
  const x = await example('study')
  const m = model(x)
  assert.equal(m.exact.mean,1000000)
  assert.equal(m.exact.p95,0)
  assert.equal(m.exact.worst5,20000000)
  assert.equal(m.severe,100000000)
  tree(x).nodes[0].branches[0].bps = 9500
  tree(x).nodes[0].branches[1].bps = 500
  amend(x,'model',q => q.replace('99% / loss 1%','95% / loss 5%'))
  assert.equal(model(x).exact.p95,0)
  assert.equal(model(x).exact.worst5,100000000)
})

test('T16 frozen seeds reproduce and pass the four-standard-error benchmark',async () => {
  const x = await example('study')
  const sim = analyze(x).simulation
  assert.deepEqual(sim,analyze(x).simulation)
  assert.equal(sim.algorithm,'conditional-cdf/mulberry32-v1')
  assert.equal(sim.trials,100000)
  assert.deepEqual(sim.runs.map(r => r.seed),[17,42,2026])
  assert.deepEqual(sim.runs.map(r => r.counts[0]),[1031,1018,1028])
  assert.equal(sim.status,'checked')
  const limit = 4*Math.sqrt(0.01*0.99/100000)
  for (const r of sim.runs) {
    assert.ok(Math.abs(r.counts[0]/100000-0.01) <= limit)
    assert.ok(Math.abs(r.mean-1000000) <= limit*100000000)
    assert.ok(Math.abs(r.worst5-20000000) <= limit*100000000/0.05)
    assert.equal(r.p95,0)
  }
})

test('T16 retain diagnostics but suppress unstable estimates and flag close choices',async () => {
  const x = await example('study')
  const close = analyze(x,{'pilot.cost':9999999})
  assert.equal(close.lead,1)
  assert.equal(close.simulation.status,'suppressed')
  assert.match(close.simulation.reason,/leading option/)
  x.advanced.simulation.trials = 100
  const run = analyze(x)
  assert.match(run.simulation.reason,/Insufficient/)
  assert.equal(run.simulation.runs.length,3)
  assert.ok(run.simulation.runs.every(r => r.counts && !('worst5' in r) && !('p95' in r)))
  assert.equal(run.models[0].severe,100000000)
  x.advanced.simulation.seeds = [1,1,3]
  assert.throws(() => analyze(x),/simulation.seeds/)
  x.advanced.simulation = null
  assert.equal(analyze(x).simulation,null)
})

test('unknown rates allow stress cases only, and unresolved dependencies refuse sampling',async () => {
  const x = await example('unknown')
  const base = analyze(x)
  assert.equal(base.winner,null)
  assert.equal(base.models[0].expected,null)
  assert.equal(base.models[0].severe,100000000)
  assert.equal(base.simulation.status,'refused')
  assert.equal(analyze(x,{scenario:'higher'}).winner,'voluntary')
  const low = analyze(x,{scenario:'lower'})
  assert.equal(low.winner,'pilot')
  assert.match(low.simulation.reason,/Dependence/)
  assert.deepEqual(low.simulation.runs,[])
  assert.throws(() => analyze(x,{'pilot.expected':0}),/event model/)
})

test('T17 reject incoherent trees, duplicate costs and mismatched units',async () => {
  for (const [change,pattern] of [
    [t => t.nodes[0].branches[1].bps = -1,/basis points/],
    [t => t.nodes[0].branches[1].bps = 1001,/total 10000/],
    [t => t.nodes[2].branches[0].next = 'inquiry',/circular/],
    [t => t.nodes[2].branches[0].next = 'missing',/unknown child/],
    [t => t.costs.push(t.costs[0]),/duplicate ID/],
    [t => t.nodes[1].branches[0].costs.push('defense'),/duplicate cost/],
    [t => t.costs[0].currency = 'EUR',/currency/],
    [t => t.months = 3,/months/],
    [t => t.costs[0].cents = -1,/cents/]
  ]) {
    const x = await example('inquiry')
    change(tree(x))
    assert.throws(() => analyze(x),pattern)
  }
})

test('unverified inputs never provide a result or a second way to override one',async () => {
  const x = await example('study')
  source(x,'model').checked = false
  const broken = analyze(x)
  assert.equal(broken.winner,null)
  assert.equal(broken.models[0].exact,null)
  assert.equal(broken.study.net,undefined)
  assert.equal(broken.simulation.status,'refused')
  source(x,'model').checked = true
  tree(x).costs[0].cents++
  assert.equal(analyze(x).winner,null)
  tree(x).costs[0].cents--
  source(x,'stress').state = 'stale'
  assert.equal(analyze(x).study.net,undefined)
  assert.throws(() => analyze(x,{scenario:'weak'}),/supported case/)
  assert.throws(() => analyze(x,{'pilot.package':'fake'}),/package/)
  x.advanced.scenarios[0].changes['pilot.constraint'] = 'eligible'
  assert.throws(() => analyze(x),/choose an existing/)
})

test('C reports preserve evidence, safe business output, and prior revision on refresh',async () => {
  const x = await example('study')
  const note = 'PRIVATE</script><script>alert(0)</script>'
  tree(x).rationale = note
  const html = await render(x)
  assert.equal(html.match(/<script/g).length,2)
  assert.doesNotMatch(html,/innerHTML|fetch\(|XMLHttpRequest|localStorage|<script>alert|^import /m)
  assert.doesNotMatch(businessOptions(analyze(x)),/PRIVATE|pilot\.rate|work-rule/)
  const dir = await mkdtemp(join(tmpdir(),'release-c-'))
  const next = structuredClone(x)
  next.revision++
  next.advanced.simulation = null
  const folder = await generate(next,dir,x)
  const read = async file => JSON.parse(await readFile(join(folder,file),'utf8'))
  assert.equal((await read('analysis.json')).method,'release-c.1')
  assert.equal((await read('changes.json')).outputs[0][1].net,2000000)
  assert.ok((await read('evidence.json')).sources.some(s => s.id === 'study'))
  await assert.rejects(generate({...x,fictional:false}),/private output/)
})

test('conflicting rates, missing signal accuracy and unverified economics stay unresolved',async () => {
  const x = await example('study')
  amend(x,'model',q => q+'\npilot.rate.incident none 98% / loss 2%')
  assert.equal(analyze(x).winner,null)
  const y = await example('study')
  y.advanced.study.states[0].signals = {high:null,low:null}
  amend(y,'study',q => q.replace('high 100% / low 0%','high unknown / low unknown'))
  assert.equal(analyze(y).study.bound,6000000)
  assert.equal(analyze(y).study.net,undefined)
  source(y,'pilot-estimate').checked = false
  assert.equal(analyze(y).winner,null)
  assert.equal(analyze(y).study.bound,undefined)
})
