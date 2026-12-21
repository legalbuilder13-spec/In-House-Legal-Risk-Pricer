import { check } from '../engine/research.mjs'
import { chosen } from './history.mjs'
import { reassess } from './exchange.mjs'

function grouped(rows,key) {
  const groups = new Map()
  for (const row of rows) {
    const name = key(row)
    if (!groups.has(name)) groups.set(name,[])
    groups.get(name).push(row)
  }
  return [...groups.values()]
}

const observation = v => v.observations.at(-1)
function progress(v,on) {
  return v.supersededOn && v.supersededOn <= on ? 'changed' : observation(v)?.state ?? 'open'
}

// Wilson score interval, descriptive only. Overlapping causes can invalidate independence.
function interval(events,total) {
  if (!total) return null
  const z = 1.96
  const p = events/total
  const d = 1+z*z/total
  const center = (p+z*z/(2*total))/d
  const width = z*Math.sqrt((p*(1-p)+z*z/(4*total))/total)/d
  return [Math.max(0,center-width),Math.min(1,center+width)]
}

function calibration(rows,on) {
  const groups = grouped(rows,v => JSON.stringify([v.run.method,v.run.input.jurisdiction,v.product,
    v.forecast.cohort,v.forecast.event,v.forecast.option,v.forecast.start,v.forecast.end,[...v.controls].sort()]))
  return groups.map(set => {
    const first = set[0]
    const {event,cohort,start,end,option} = first.forecast
    const counts = {complete:0,open:0,changed:0,lost:0}
    for (const v of set) counts[progress(v,on)]++
    const complete = set.filter(v => progress(v,on) === 'complete')
    const events = complete.filter(v => observation(v).occurred).length
    const rates = complete.filter(v => v.forecast.bps !== null)
    const costs = complete.filter(v => observation(v).cost !== null && v.exposure.expected !== null)
    const range = values => values.length ? [Math.min(...values),Math.max(...values)] : null
    const common = set.some(v => v.forecast.shock !== null)
    return {event,cohort,start,end,option,method:first.run.method,product:first.product,controls:first.controls,
      jurisdiction:first.run.input.jurisdiction,counts,events,small:counts.complete < 30,common,
      interval:common ? null : interval(events,counts.complete),
      forecastCount:rates.length,expectedEvents:rates.reduce((sum,v) => sum+v.forecast.bps,0)/10000,
      matchedEvents:rates.filter(v => observation(v).occurred).length,
      costCount:costs.length,expected:costs.reduce((n,v) => n+v.exposure.expected,0),
      realized:costs.reduce((n,v) => n+observation(v).cost,0),
      expectedRange:range(costs.map(v => v.exposure.expected)),realizedRange:range(costs.map(v => observation(v).cost))}
  })
}

function totals(rows) {
  const priced = rows.filter(r => r.expected !== null)
  const expected = priced.reduce((sum,r) => sum+r.expected,0)
  check(expected <= Number.MAX_SAFE_INTEGER,'portfolio','amount exceeds the supported range')
  return {count:rows.length,expected:priced.length ? expected : null,unpriced:rows.length-priced.length}
}

export function portfolio(db) {
  const choices = db.versions.filter(v => v.choice)
  const active = []
  const omitted = []
  const pending = []
  for (const group of grouped(db.versions,v => v.id)) {
    const v = group.findLast(t => t.choice && t.forecast.start <= db.asOf)
    const latest = group.at(-1)
    if (!latest.choice && v) pending.push({id:latest.id,version:latest.version})
    const reason = !v ? (group.some(t => t.choice) ? 'Starts later' : 'Draft only') :
      v.forecast.end <= db.asOf ? 'Window ended' : progress(v,db.asOf) !== 'open' ? progress(v,db.asOf) : null
    if (reason) {
      omitted.push({id:latest.id,reason})
      continue
    }
    const f = v.forecast
    active.push({version:v.version,product:v.product,controls:v.controls,jurisdiction:v.run.input.jurisdiction,
      owner:v.run.input.owner,question:v.run.input.question,reviewOn:v.choice.reviewOn,
      start:f.start,end:f.end,shock:f.shock,bps:f.bps,issues:v.run.gaps,...v.exposure,matter:v.id})
  }
  const windows = grouped(active,r => r.start).map(rows => {
    const shocks = grouped(rows.filter(r => r.shock),r => r.shock).map(group => {
      const {shock,bps} = group[0]
      check(group.every(r => r.bps === bps),'shock','inconsistent rates for '+shock)
      const jointLoss = group.reduce((n,r) => n+r.severe,0)
      check(jointLoss <= Number.MAX_SAFE_INTEGER,'shock','amount exceeds supported range')
      return {shock,bps,jointLoss,expected:jointLoss*bps/10000,matters:group.map(r => r.matter)}
    })
    const concentrations = []
    for (const key of ['jurisdiction','product','control']) {
      const entries = key === 'control' ? rows.flatMap(r => (r.controls.length ? r.controls : ['Unspecified']).map(control => ({...r,control}))) : rows
      for (const items of grouped(entries,r => r[key])) concentrations.push({key,name:items[0][key],...totals(items)})
    }
    return {start:rows[0].start,end:rows[0].end,...totals(rows),otherWindows:active.length-rows.length,shocks,concentrations}
  })
  const reviewed = chosen(db)
  const review = reassess(db,reviewed)
  const due = reviewed.filter(v => v.choice.reviewOn <= db.asOf).map(v => ({id:v.id,on:v.choice.reviewOn,owner:v.run.input.owner}))
  return {asOf:db.asOf,active,windows,omitted,pending,review,due,calibration:calibration(choices,db.asOf),
    legacy:db.legacy.length,gaps:db.gaps,alternatives:choices.reduce((n,v) => n+v.options.length-1,0),
    replaced:choices.length-reviewed.length}
}
