import { check, shape, textField, uniqueIds } from './research.mjs'
import { money } from './options.mjs'

// A conditional distribution in basis points. Missing weights never get a midpoint.
export function distribution(values,key) {
  check(Array.isArray(values) && values.length > 0,key)
  let sum = 0
  for (const value of values) {
    if (value === null) continue
    check(Number.isInteger(value) && value >= 0 && value <= 10000,key,'use 0–10000 basis points or null')
    sum += value
  }
  check(values.includes(null) ? sum <= 10000 : sum === 10000,key,'conditional weights must total 10000 basis points')
  return !values.includes(null)
}

export function amount(value,key,signed = false) {
  check(Number.isSafeInteger(value) && Math.abs(value) <= 1e12 && (signed || value >= 0),key,'enter integer USD cents')
}

export function percent(bps) {
  return bps === null ? 'unknown' : bps/100+'%'
}

// Match each assumption to an entire labeled line, never a nearby number.
export function supported(run,source,lines) {
  const doc = run.input.sources.find(s => s.id === source)
  if (!doc || !['assumption','judgment','internal'].includes(doc.kind) ||
      !run.coverage.records.some(r => r.id === source && r.usable)) return false
  const entries = doc.quote.split(/\r?\n/).map(line => line.trim())
  return lines.every(line => {
    const key = line.split(' ').slice(0,line.split(' ')[0].includes('.') ? 1 : 2).join(' ')
    return entries.includes(line) && entries.filter(v => v.startsWith(key+' ')).length === 1
  })
}

function refs(ids,allowed,key) {
  check(Array.isArray(ids) && ids.every(id => allowed.has(id)) && new Set(ids).size === ids.length,
    key,'use distinct existing IDs')
}

function netLoss(costs,groups) {
  const subtotals = new Map()
  let gross = 0
  for (const c of costs) {
    gross += c.cents
    subtotals.set(c.group,(subtotals.get(c.group) || 0)+c.cents)
  }
  let net = 0
  for (const [id,total] of subtotals) {
    const group = groups.get(id)
    const limited = Math.min(total,group?.cap ?? total)
    net += Math.max(0,limited-(group?.recovery ?? 0))
  }
  return {gross,net}
}

// Fixed denominator for all paths, including early exits. This preserves exact
// probability mass at the percentile boundary even with multiple tied outcomes.
const mass = 10000n ** 8n
// The denominators here divide 10^32. Convert to Number once, after weighting.
const ratio = (a,b) => Number(String(a*(mass/b))+'e-32')

function summarize(leaves) {
  const bins = new Map()
  let total = 0n
  for (const {weight,net} of leaves) {
    if (!weight) continue
    total += BigInt(net)*weight
    bins.set(net,(bins.get(net) || 0n)+weight)
  }
  let tail = mass/20n
  let worst = 0n
  let p95 = null
  const outcomes = []
  for (const [loss,w] of [...bins].sort(([a],[b]) => b-a)) {
    if (w > tail && p95 === null) p95 = loss
    const portion = w < tail ? w : tail
    worst += BigInt(loss)*portion
    tail -= portion
    outcomes.push({loss,probability:ratio(w,mass)})
  }
  return {mean:ratio(total,mass),p95,worst5:ratio(worst,mass/20n),outcomes}
}

export function eventModel(tree,run,changes = {},selected = '') {
  const key = tree.id
  shape(tree,['id','source','rationale','root','nodes','costs','groups','controls','packages'],key)
  for (const k of ['source','rationale']) textField(tree[k],key+'.'+k)
  const option = run.input.options.find(o => o.id === key)
  check(option && option.expected === null && option.severe === null && !option.controls.length,key,
    'model an existing option with blank expected and severe amounts and no separate controls')
  const sets = {}
  for (const k of ['nodes','costs','groups','controls','packages']) {
    sets[k] = uniqueIds(tree[k],key+'.'+k)
    check(sets[k].size <= 40,key+'.'+k,'use at most 40 entries')
  }
  const lines = []
  const groups = new Map()
  for (const g of tree.groups) {
    shape(g,['id','cap','recovery'],key+'.groups')
    if (g.cap !== null) amount(g.cap,key+'.'+g.id+'.cap')
    amount(g.recovery,key+'.'+g.id+'.recovery')
    groups.set(g.id,{...g,cap:changes[key+'.cap.'+g.id] ?? g.cap,
      recovery:changes[key+'.recovery.'+g.id] ?? g.recovery})
    lines.push(key+'.group.'+g.id+' '+(g.cap === null ? 'uncapped' : money(g.cap))+' / '+money(g.recovery))
  }
  const costs = new Map()
  for (const c of tree.costs) {
    const field = key+'.loss.'+c.id
    shape(c,['id','label','cents','group'],field)
    textField(c.label,field+'.label')
    check(c.group === null || groups.has(c.group),field+'.group')
    amount(c.cents,field)
    lines.push(field+' '+money(c.cents)+(c.group ? ' group '+c.group : ''))
    costs.set(c.id,{...c,cents:changes[field] ?? c.cents})
  }
  const nodes = new Map()
  let known = true
  for (const n of tree.nodes) {
    const field = key+'.rate.'+n.id
    shape(n,['id','branches'],field)
    check(uniqueIds(n.branches,field).size >= 2 && n.branches.length <= 20,field,'supply 2–20 exclusive branches')
    for (const b of n.branches) {
      shape(b,['id','label','bps','costs','next'],field+'.'+b.id)
      textField(b.label,field+'.label')
      refs(b.costs,sets.costs,field+'.costs')
      check(b.next === null || sets.nodes.has(b.next),field+'.next','unknown child event')
    }
    const weights = n.branches.map(b => b.bps)
    distribution(weights,field)
    lines.push(field+' '+n.branches.map(b => b.id+' '+percent(b.bps)).join(' / '))
    const rates = changes[field] ?? weights
    check(rates.length === weights.length,field,'one weight per branch')
    if (!distribution(rates,field)) known = false
    nodes.set(n.id,n.branches.map((b,i) => ({...b,bps:rates[i]})))
  }
  for (const c of tree.controls) {
    shape(c,['id','label','cost','removes'],key+'.controls')
    textField(c.label,c.id+'.label')
    amount(c.cost,c.id+'.cost')
    refs(c.removes,sets.costs,c.id+'.removes')
    check(c.removes.length,c.id+'.removes')
    lines.push(key+'.control.'+c.id+' '+money(c.cost)+' removes '+c.removes.join(', '))
  }
  for (const p of tree.packages) {
    shape(p,['id','label','controls'],key+'.packages')
    textField(p.label,p.id+'.label')
    refs(p.controls,sets.controls,p.id+'.controls')
    check(p.controls.length,p.id+'.controls')
  }
  check(selected === '' || sets.packages.has(selected),key+'.package')
  check(nodes.has(tree.root),key+'.root')
  const visited = new Set()
  const used = new Set()
  const leaves = []
  function visit(id,ancestors,path,incurred,weight) {
    check(!ancestors.includes(id),key+'.'+id,'circular event path')
    check(ancestors.length < 8 && leaves.length < 512,key,'limit to eight levels and 512 paths')
    visited.add(id)
    for (const b of nodes.get(id)) {
      const next = [...path,{id,branch:b.id,label:b.label,bps:b.bps}]
      const ids = [...incurred,...b.costs]
      check(new Set(ids).size === ids.length,key+'.'+id,'duplicate cost on this path')
      b.costs.forEach(c => used.add(c))
      const w = weight === null || b.bps === null ? null : weight*BigInt(b.bps)/10000n
      if (b.next) visit(b.next,[...ancestors,id],next,ids,w)
      else {
        check(leaves.length < 512,key,'limit to 512 paths')
        leaves.push({path:next,ids,weight:w})
      }
    }
  }
  visit(tree.root,[],[],[],mass)
  check(visited.size === nodes.size && used.size === costs.size,key,'remove unreachable nodes or costs')
  const verified = supported(run,tree.source,lines)
  const issue = !verified ? 'Check the labeled amounts and rates in '+tree.source+'.' :
    !known ? 'Supply the missing conditional rates or use explicit stress cases.' : null
  const packages = []
  let active, untreated
  for (const p of [{id:'',label:'No added controls',controls:[]},...tree.packages]) {
    const controls = tree.controls.filter(c => p.controls.includes(c.id))
    const removed = new Set(controls.flatMap(c => c.removes))
    const spend = controls.reduce((sum,c) => sum+(changes[key+'.control.'+c.id] ?? c.cost),0)
    const paths = leaves.map(({path,ids,weight}) => {
      const items = ids.filter(id => !removed.has(id)).map(id => costs.get(id))
      return {path,items,weight,probability:weight === null ? null : ratio(weight,mass),...netLoss(items,groups)}
    })
    const exact = issue ? null : summarize(paths)
    const severe = verified ? Math.max(...paths.filter(t => t.weight !== 0n).map(t => t.net)) : null
    if (!p.id) untreated = paths
    const reductions = new Set(paths.map((t,i) => untreated[i].net-t.net).filter(Boolean))
    const reduction = reductions.size === 1 ? [...reductions][0] : null
    const avoided = exact ? (packages[0]?.expected ?? exact.mean)-exact.mean : null
    const item = {id:p.id,label:p.label,removed:[...removed],spend:verified ? spend : null,
      breakEven:verified && reduction > 0 ? spend/reduction : null,expected:exact?.mean ?? null,
      severe,avoided,savings:exact ? avoided-spend : null}
    packages.push(item)
    if (p.id === selected) active = {...item,exact,paths:verified ? paths.map(({weight,...rest}) => rest) : []}
  }
  return {...active,option:key,source:tree.source,issue,packages,groups:verified ? [...groups.values()] : []}
}
