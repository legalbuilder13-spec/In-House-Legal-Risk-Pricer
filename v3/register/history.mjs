import { check, shape, dateField, textField } from '../engine/research.mjs'
import { compare } from '../engine/cap.mjs'
import { analyze } from '../engine/advanced.mjs'
import { sourceAt, sourceImport, sameSource, reconcile } from './exchange.mjs'

export function empty(fictional) {
  check(typeof fictional === 'boolean','fictional')
  return {format:'register-d.1',fictional,asOf:null,generation:0,versions:[],legacy:[],sources:[],gaps:[],imports:[]}
}

export function lookup(db,id,version) {
  const item = db.versions.find(v => v.id === id && v.version === version)
  check(item,'version','select an existing matter and revision')
  return item
}

export function chosen(db) {
  const selected = new Map()
  for (const v of db.versions) if (v.choice) selected.set(v.id,v)
  return [...selected.values()]
}

function alternatives(run) {
  if (run.rows) return run.rows.map(r => ({id:r.id,label:r.label,status:r.status,expected:r.residual,severe:r.severe,net:r.net}))
  const x = run.input
  const p = run.paths.length === 1 ? run.paths[0] : null
  const status = run.status === 'comparison' ? 'eligible' : run.status
  return [x.baseline,'higher'].map(id => {
    const severe = id === 'walk' ? 0 : (id === 'higher' ? p?.higherCents : p?.baselineCents) ?? null
    const expected = severe === 0 ? 0 : x.probabilityPct === null || severe === null ? null : severe*x.probabilityPct/100
    return {id,label:{lower:'Lower cap',walk:'Walk away',higher:'Higher cap'}[id],status,expected,severe,net:null}
  })
}

function validateForecast(f,options,run,on) {
  shape(f,['event','cohort','option','start','end','bps','basis','shock'],'forecast')
  for (const k of ['event','cohort','basis']) textField(f[k],'forecast.'+k)
  for (const k of ['start','end']) dateField(f[k],'forecast.'+k)
  const end = new Date(f.start)
  end.setUTCFullYear(end.getUTCFullYear()+1)
  check(f.start >= on && f.end === end.toISOString().slice(0,10),'forecast.window','freeze before the 12-month window starts')
  check(f.bps === null || (Number.isInteger(f.bps) && f.bps >= 0 && f.bps <= 10000),'forecast.bps')
  const option = options.find(o => o.id === f.option)
  check(option,'forecast.option')
  if (run.input.type === 'cap' && f.option !== 'walk')
    check(f.bps === null || (run.input.probabilityPct !== null && f.bps/100 === run.input.probabilityPct),
      'forecast.bps','reconcile with the supplied cap scenario')
  if (f.shock !== null) {
    textField(f.shock,'forecast.shock')
    check(f.bps !== null && option.severe > 0 && option.expected !== null &&
      Math.abs(option.expected-option.severe*f.bps/10000) < 0.00001,
      'forecast.shock','a common shock must explain the entire modeled loss')
    const model = run.models?.find(m => m.option === option.id)
    check(!model || model.exact?.outcomes.every(o => o.loss === 0 || o.loss === option.severe),
      'forecast.shock','only a single binary loss is supported')
  }
}

function save(db,a) {
  shape(a,['action','input','edits','product','controls','links','forecast'],'save')
  const {input,edits,product,controls,links,forecast} = a
  check(input && input.fictional === db.fictional && ['options','cap'].includes(input.type),'input','use a matching comparison packet')
  check(edits && typeof edits === 'object' && !Array.isArray(edits) &&
    (input.type === 'options' || !Object.keys(edits).length),'edits')
  const run = input.type === 'options' ? analyze(input,edits) : compare(input)
  const {id,jurisdiction} = input
  const prior = db.versions.findLast(v => v.id === id)
  check(!prior || (prior.run.input.type === input.type && prior.run.input.topic === input.topic &&
    prior.run.input.jurisdiction === jurisdiction),'id','use a new ID for a different matter or jurisdiction')
  check(input.asOf <= db.asOf && (!prior || input.asOf >= prior.run.input.asOf),'input.asOf')
  textField(product,'product')
  check(Array.isArray(controls) && new Set(controls).size === controls.length,'controls')
  controls.forEach(c => textField(c,'controls'))
  check(Array.isArray(links),'links')
  for (const [i,link] of links.entries()) {
    shape(link,['id','version','destination','jurisdiction'],'links')
    const s = sourceAt(db,link)
    check(s?.state === 'verified' && s.jurisdiction === jurisdiction && s.effective <= input.asOf,
      'link','require an effective, verified version matching this jurisdiction')
    check(links.findIndex(other => sameSource(other,link)) === i,'link','duplicate dependency')
  }
  const options = alternatives(run)
  if (forecast !== null) validateForecast(forecast,options,run,db.asOf)
  const version = (prior?.version ?? 0)+1
  db.versions.push({id,version,parent:prior?.version ?? null,saved:db.asOf,run,options,
    product,controls,links,forecast,choice:null,exposure:null,observations:[]})
  return {id,version,status:'New draft',method:run.method,options,product,controls,forecast,links}
}

function choose(db,v,a) {
  shape(a,['action','id','version','option','by','role','on','why','facts','limits','conditions','record','opposing','reviewOn'],'choose')
  check(!v.choice && !v.restoredFrom && db.versions.findLast(t => t.id === v.id) === v,
    'choice','use the latest fresh draft. Never overwrite a decision or promote a restored copy.')
  for (const k of ['by','role','why','facts','limits','conditions','record','opposing']) textField(a[k],'choice.'+k)
  dateField(a.on,'choice.on')
  dateField(a.reviewOn,'choice.reviewOn')
  check(v.forecast && v.forecast.option === a.option && a.on >= v.saved && a.on <= db.asOf &&
    db.asOf <= v.forecast.start,'choice','choose the forecast option before exposure starts')
  check(a.reviewOn >= a.on,'choice.reviewOn','review date cannot precede decision')
  if (v.run.input.sources) {
    const required = v.run.input.options.find(o => o.id === a.option).requires
    check(!v.run.input.sources.some(s => required.includes(s.id) && s.expires < a.on),
      'choice.sources','check expired sources in a fresh draft')
  }
  const option = v.options.find(o => o.id === a.option)
  check(option?.status === 'eligible','choice.option','unresolved or restricted choice')
  check(!v.run.exploratory,'choice','move exploratory assumptions into a supported packet first')
  for (const link of v.links) {
    const latest = db.sources.findLast(s => sameSource(s,link) && s.state === 'verified' && s.effective <= db.asOf)
    check(latest?.version === link.version,'links','review the changed source in a fresh draft')
  }
  const prior = chosen(db).find(t => t.id === v.id)
  if (prior) {
    check(prior.choice.on <= a.on,'choice.on')
    if (v.forecast.start < prior.forecast.end) {
      check(v.forecast.start >= prior.forecast.start,'forecast.start')
      check(!prior.observations.length || prior.observations.at(-1).state !== 'complete','observation','overlapping completed exposure')
      prior.supersededOn = v.forecast.start
    }
  }
  v.choice = a
  v.exposure = option
  return {id:v.id,version:v.version,status:'Supplied choice',choice:a,option:option.label,prior:prior?.version ?? null}
}

function observe(db,v,a) {
  shape(a,['action','id','version','state','occurred','cost','on','note'],'observe')
  check(v.choice && (!v.supersededOn || v.supersededOn > db.asOf),'observation','choose an exposure first or use its replacement')
  dateField(a.on,'observe.on')
  textField(a.note,'observe.note')
  const last = v.observations.at(-1)
  check(a.on >= (last?.on ?? v.forecast.start) && a.on <= db.asOf,'observe.on')
  check(['open','complete','lost','changed'].includes(a.state),'observe.state')
  check(a.occurred === null || typeof a.occurred === 'boolean','observe.occurred')
  check(a.cost === null || (Number.isSafeInteger(a.cost) && a.cost >= 0 && a.cost <= 1e12),'observe.cost')
  if (a.state === 'complete') check(a.on >= v.forecast.end && a.occurred !== null,
    'observation','require a finished window and explicit event or non-event')
  // A non-event can still incur costs, for example a successful defense.
  v.observations.push({...a,entered:db.asOf})
  return {id:v.id,version:v.version,status:a.state,prior:last ?? null,observation:a}
}

export function preview(current,batch) {
  shape(batch,['fictional','asOf','actions'],'batch')
  dateField(batch.asOf,'asOf')
  const db = current ? structuredClone(current) : empty(batch.fictional)
  check(db.format === 'register-d.1' && db.fictional === batch.fictional,'register','keep fictional and private registers separate')
  check(!db.asOf || batch.asOf >= db.asOf,'asOf','cannot backdate the register')
  check(Array.isArray(batch.actions) && batch.actions.length,'actions')
  db.asOf = batch.asOf
  const results = []
  for (const action of batch.actions) {
    const a = structuredClone(action)
    if (a.action === 'save') results.push(save(db,a))
    else if (a.action === 'sources') {
      shape(a,['action','records'],'sources')
      check(Array.isArray(a.records),'sources.records')
      for (const s of a.records) results.push({record:s,status:sourceImport(db,s)})
    } else if (a.action === 'legacy') {
      shape(a,['action','rows'],'legacy')
      const report = reconcile(db,a.rows)
      db.imports.push({on:db.asOf,report})
      results.push({reconciliation:report})
    } else if (a.action === 'advance') {
      shape(a,['action'],'advance')
      results.push({asOf:db.asOf})
    } else {
      const v = lookup(db,a.id,a.version)
      if (a.action === 'choose') results.push(choose(db,v,a))
      else if (a.action === 'observe') results.push(observe(db,v,a))
      else {
        check(a.action === 'restore','action')
        shape(a,['action','id','version'],'restore')
        const latest = db.versions.findLast(t => t.id === v.id)
        const restored = {...structuredClone(v),saved:db.asOf,version:latest.version+1,parent:latest.version,
          restoredFrom:v.version,choice:null,exposure:null,observations:[]}
        delete restored.supersededOn
        db.versions.push(restored)
        results.push({id:v.id,version:restored.version,restoredFrom:v.version,status:'Restored as draft only'})
      }
    }
  }
  db.generation++
  return {db,results}
}
