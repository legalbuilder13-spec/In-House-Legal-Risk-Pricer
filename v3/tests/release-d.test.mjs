import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { dashboard, demo } from '../bin/register.mjs'
import { lookup, preview } from '../register/history.mjs'
import { drafts, positionSource } from '../register/exchange.mjs'
import { portfolio } from '../register/portfolio.mjs'
import { extension } from '../register/extensions.mjs'
import { load, plan, apply } from '../register/store.mjs'
import { example, demoBatches, decision, save, batch, policy, sources, update, failed } from '../register/demo.mjs'

const dir = () => mkdtemp(join(tmpdir(),'register-d-'))
const run = (db,...actions) => preview(db,batch(db.asOf,...actions)).db
const replay = async (n = 4) => (await demoBatches()).slice(0,n).reduce((db,b) => preview(db,b).db,null)
const date = '2026-01-01'

test('T18 shared binary exposure counts only the active choice per matter and aligned window',async () => {
  const db = await replay()
  const report = portfolio(db)
  assert.deepEqual(report.active.map(v => [v.matter,v.version,v.id]),[['north',2,'lower'],['south',1,'lower']])
  assert.equal(report.omitted.length,15)
  assert.equal(report.replaced,1)
  assert.equal(report.windows.length,1)
  const w = report.windows[0]
  assert.equal(w.expected,20000000)
  assert.deepEqual(w.shocks,[{shock:'Shared outage',bps:1000,jointLoss:200000000,expected:20000000,matters:['north','south']}])
  assert.deepEqual(w.concentrations.map(c => c.count),[2,2,2])
  const v = lookup(db,'south',1)
  v.forecast.bps = 2000
  assert.throws(() => portfolio(db),/inconsistent rates/)
})

test('unpriced matters are visible and shifted observation periods do not pool',async () => {
  const db = await replay(2)
  const x = await example('cap')
  x.asOf = date
  const a = save(x,date,'higher')
  a.forecast.bps = null
  const added = run(db,a,decision(x.id,date,1,'higher'))
  const w = portfolio(added).windows[0]
  assert.deepEqual([w.count,w.unpriced,w.expected],[3,1,20000000])
  a.input.id = 'later'
  const on = '2026-02-01'
  a.forecast.start = on
  a.forecast.end = '2027-02-01'
  const later = preview(added,batch(on,a,decision('later',on,1,'higher'))).db
  assert.deepEqual(portfolio(later).windows.map(t => t.expected),[20000000,null])
  a.forecast.shock = 'Shared outage'
  assert.throws(() => run(later,a),/entire modeled loss/)
})

test('T19 repeating the source update does not duplicate tasks or replace the reviewed source on failure',async () => {
  const original = await replay(2)
  const before = structuredClone(original)
  const changed = preview(original,batch('2026-04-02',sources(update,update,failed,failed))).db
  assert.deepEqual(original,before)
  assert.equal(changed.sources.length,2)
  assert.equal(changed.gaps.length,1)
  assert.deepEqual(changed.versions,original.versions)
  assert.deepEqual(portfolio(changed).review.map(t => [t.id,t.reasons.length]),[['north',1],['south',1]])
  assert.equal(changed.sources[1].summary,update.summary)
  assert.throws(() => run(changed,sources({...update,summary:'conflicting edit'})),/conflicting content/)
  assert.throws(() => run(changed,sources({...update,version:'three'})),/concurrent/)
  assert.equal(portfolio(run(original,sources({...failed,state:'partial'}))).review.length,0)
})

test('T20 legal-only content is inert. Business artifacts and destinations remain separate',async () => {
  const db = await replay()
  const v = lookup(db,'north',2)
  const marker = 'INTERNAL-ONLY</script><script>alert(1)</script>'
  v.choice.facts = marker
  v.run.input.basis.loss = marker
  const html = await dashboard(db)
  assert.equal(html.match(/<script/g).length,2)
  assert.doesNotMatch(html,/innerHTML|fetch\(|XMLHttpRequest|localStorage|<script>alert/)
  assert.deepEqual(JSON.parse(html.match(/id="packet" type="application\/json">(.+?)<\/script>/)[1]).db,db)
  const {card,note,business} = drafts(db,v,'git')
  assert.ok(note.includes(marker))
  assert.equal(card.status,'Proposed')
  assert.equal(card.approved_by,null)
  assert.equal(card.decision.facts,marker)
  assert.doesNotMatch(business,/INTERNAL-ONLY|cap-policy|Fictional owner|<script>/)
  assert.throws(() => drafts(db,v,'notion'),/destination/)
  assert.throws(() => drafts(db,lookup(db,'north',4),'git'),/no human decision/)
})

test('D4 product and compliance snapshots use selected options and the linked destination only',async () => {
  for (const [name,option] of [['privacy','modify'],['classification','pilot'],['study','pilot']]) {
    const input = await example(name)
    const on = input.asOf
    const s = {...policy,destination:'notion',jurisdiction:input.jurisdiction}
    const a = save(input,on,option,null,[s])
    a.forecast.bps = null
    const db = preview(null,batch(on,sources(s),a,decision(input.id,on,1,option))).db
    const v = db.versions[0]
    const draft = drafts(db,v,'notion')
    assert.equal(draft.card.answer,input.options.find(o => o.id === option).label)
    assert.ok(draft.card.evidence.length)
    assert.equal(draft.card.sources[0].destination,'notion')
    assert.throws(() => drafts(db,v,'git'))
    assert.equal(portfolio(db).windows[0].unpriced,name === 'classification' ? 1 : 0)
  }
})

test('T21 observed events and non-events use matched, complete observations only',async () => {
  const db = await replay()
  const g = portfolio(db).calibration[0]
  assert.deepEqual(g.counts,{complete:10,open:5,changed:0,lost:0})
  assert.deepEqual([g.events,g.expectedEvents,g.small],[1,1,true])
  assert.ok(g.interval[0]<0.1 && g.interval[1]>0.1)
  assert.deepEqual([g.expected,g.realized],[100000000,100000000])
  const correction = {action:'observe',id:'renewal-01',version:1,state:'complete',occurred:false,
    cost:0,on:db.asOf,note:'Correction from a fictional audit'}
  const next = run(db,correction,{...correction,id:'renewal-11',state:'lost',occurred:null,cost:null},
    {...correction,id:'renewal-12',state:'changed',occurred:null,cost:null})
  const result = portfolio(next).calibration[0]
  assert.deepEqual(result.counts,{complete:10,open:3,changed:1,lost:1})
  assert.equal(result.events,0)
  assert.equal(next.versions[0].observations.length,2)
  assert.deepEqual(next.versions[0].forecast,db.versions[0].forecast)
  assert.throws(() => run(db,{...correction,id:'north',version:2}),/finished window/)
  assert.throws(() => run(db,{...correction,id:'north',version:3}),/choose an exposure/)
})

test('T22 reopen an edited draft after restoration. No copied choice, outcome or permission',async () => {
  const x = await example('privacy')
  const one = save(x,x.asOf,'modify')
  one.forecast.bps = null
  const original = preview(null,batch(x.asOf,one,decision(x.id,x.asOf,1,'modify'))).db
  const draft = run(original,{...one,edits:{'modify.cost':29000000},forecast:null})
  const restored = run(draft,{action:'restore',id:x.id,version:1})
  assert.deepEqual(restored.versions.map(v => v.run.winner),['modify','launch','modify'])
  assert.equal(lookup(restored,x.id,2).run.edits['modify.cost'],29000000)
  assert.deepEqual(restored.versions[0],original.versions[0])
  assert.deepEqual(restored.versions[2].run,original.versions[0].run)
  assert.equal(restored.versions[2].choice,null)
  assert.equal(portfolio(restored).active[0].version,1)
  assert.throws(() => run(restored,decision(x.id,x.asOf,3,'modify')),/restored/)
  const history = await replay()
  assert.equal(history.legacy.length,1)
  assert.deepEqual(history.imports.map(i => i.report.map(r => r.status)),[['accepted','rejected'],['skipped','rejected']])
  const collision = {...history.legacy[0],bottom_line:'Contradiction'}
  assert.equal(run(history,{action:'legacy',rows:[collision]}).imports.at(-1).report[0].status,'rejected')
})

test('T23 only future litigation cash flows count and restrictions remain separate',async () => {
  const x = await example('settlement')
  const result = extension(x)
  assert.deepEqual([result.expected,result.saving,result.excludedSunk],[45000000,5000000,10000000])
  assert.match(result.next,/Escalate/)
  assert.equal(extension({...x,sunk:0}).saving,result.saving)
  assert.equal(extension({...x,bps:null}).saving,null)
})

test('T24 fund mandatory controls before maximizing nonduplicated incremental savings',async () => {
  const x = await example('budget')
  const result = extension(x)
  assert.deepEqual(result.required,['mandatory'])
  assert.deepEqual(result.leaders[0].optional,['b'])
  assert.equal(result.unspent,10000000)
  assert.deepEqual(result.feasible.slice(0,3).map(t => t.net),[15000000,10000000,7000000])
  assert.throws(() => extension({...x,budget:100}),/mandatory/)
})

test('T25 proposals, future effective dates and jurisdictions stay distinct',async () => {
  const db = await replay(2)
  const west = {...policy,jurisdiction:'Fictional West'}
  const other = save({...db.versions.at(-1).run.input,id:'west',jurisdiction:west.jurisdiction},date,'lower',null,[west])
  const base = run(db,sources(west),other,decision('west',date))
  const proposal = run(base,sources({...update,state:'proposal',version:'proposed'}))
  assert.deepEqual(portfolio(proposal).review.map(t => t.reasons[0].phase),['proposal','proposal'])
  const future = run(proposal,sources(update))
  assert.deepEqual(portfolio(future).review.map(t => t.reasons[0].phase),['future','future'])
  const effective = preview(future,batch(update.effective,{action:'advance'})).db
  const report = portfolio(effective)
  assert.deepEqual(report.review.map(t => [t.id,t.reasons[0].phase]),[['north','current'],['south','current']])
  assert.deepEqual(effective.versions,base.versions)
})

test('local preview performs no writes, refuses stale tokens and detects altered history',async () => {
  const folder = await dir()
  const first = batch(date,sources(policy))
  const prepared = await plan(folder,first)
  assert.deepEqual(await readdir(folder),[])
  await apply(folder,first,prepared.summary.token)
  const original = await readFile(join(folder,'register-00000001.json'),'utf8')
  await assert.rejects(apply(folder,first,prepared.summary.token),/Preview again/)
  const second = batch(date,sources(update))
  const {summary} = await plan(folder,second)
  const writes = await Promise.allSettled([apply(folder,second,summary.token),apply(folder,second,summary.token)])
  assert.equal(writes.filter(w => w.status === 'fulfilled').length,1)
  assert.equal((await load(folder)).db.generation,2)
  const path = join(folder,'register-00000001.json')
  assert.equal(await readFile(path,'utf8'),original)
  await writeFile(path,original.replace('Fictional East','Different'))
  await assert.rejects(load(folder),/history changed/)
})

test('register isolation, constrained choices and no unverified stored analysis',async () => {
  const folder = await dir()
  const {dir:where,report} = await demo(folder)
  const db = (await load(where)).db
  assert.equal(db.generation,4)
  assert.equal(JSON.parse(await readFile(join(report,'portfolio.json'),'utf8')).active.length,2)
  assert.throws(() => preview(db,{fictional:false,asOf:date,actions:[]}),/separate/)
  const input = await example('classification')
  assert.throws(() => preview(null,batch(input.asOf,save(input,input.asOf,'assign'),
    decision(input.id,input.asOf,1,'assign'))),/restricted/)
  await assert.rejects(plan(decodeURIComponent(new URL('../../outputs/private-test',import.meta.url).pathname),
    {fictional:false,asOf:date,actions:[{action:'advance'}]}),/outside/)
})

test('position exchange does not infer approval from status and keeps proposals separate',async () => {
  const [raw] = await example('position')
  const proposed = positionSource(raw,date)
  assert.equal(proposed.state,'proposal')
  const db = preview(null,batch(date,sources(proposed))).db
  const input = {...await example('cap'),asOf:date,jurisdiction:proposed.jurisdiction}
  assert.throws(() => run(db,save(input,date,'lower',null,[proposed])),/verified version/)
  raw.position.status = 'Approved'
  assert.throws(() => positionSource(raw,date),/reviewEvidence/)
  raw.reviewEvidence = 'Fictional test attestation only'
  assert.equal(positionSource(raw,date).state,'verified')
  raw.position.replaced_by = 'replacement'
  assert.throws(() => positionSource(raw,date),/current record/)
})

test('changed offer is shown separately from changed policy, with stale drafts labeled',async () => {
  const db = await replay()
  const [north,south] = portfolio(db).review
  assert.equal(north.linkedToUpdate,false)
  assert.notEqual(north.previous,north.proposed)
  assert.ok(north.changes.some(c => c.key === 'input.extraMarginCents' && c.after === 24000000))
  assert.equal(south.draft,null)
  assert.match(drafts(db,lookup(db,'north',2),'git').business,/Keep the decision open/)
})

test('prospective forecasts, conditional choices and explicit non-events with defense costs',async () => {
  const db = await replay()
  const v = lookup(db,'north',2)
  assert.throws(() => run(db,save(v.run.input,date,'lower')),/freeze before/)
  const corrected = run(db,{action:'observe',id:'renewal-01',version:1,on:db.asOf,state:'complete',
    occurred:false,cost:5000000,note:'Successful defense still cost $50,000.'})
  assert.equal(portfolio(corrected).calibration[0].realized,5000000)
  const x = await example('privacy')
  const a = save(x,x.asOf,'modify')
  a.edits = {'modify.cost':0}
  assert.throws(() => preview(null,batch(x.asOf,a,decision(x.id,x.asOf,1,'modify'))),/exploratory/)
})
