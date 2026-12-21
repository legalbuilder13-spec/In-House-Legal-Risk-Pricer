import { check, shape, textField } from './research.mjs'

// Mulberry32. The CDF represents one complete conditional path per trial.
// Rates are fixed within a run. They vary only in explicit sensitivity cases.
function random(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) >>> 0
    let t = Math.imul(seed ^ seed >>> 15,1 | seed)
    t ^= t + Math.imul(t ^ t >>> 7,61 | t)
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

export function simulate(model,settings,status,margin = null) {
  shape(settings,['option','trials','seeds','dependencies','rationale'],'simulation')
  check(model && model.option === settings.option,'simulation.option')
  const {trials,seeds,dependencies,rationale} = settings
  check(Number.isInteger(trials) && trials >= 20 && trials <= 1000000 && trials % 20 === 0,
    'simulation.trials','use 20–1000000 trials per seed in multiples of 20')
  check(Array.isArray(seeds) && seeds.length >= 3 && seeds.length <= 8 && new Set(seeds).size === seeds.length &&
    seeds.every(n => Number.isInteger(n) && n >= 0 && n <= 0xffffffff),'simulation.seeds','use 3–8 distinct unsigned 32-bit seeds')
  check(['conditional','unknown'].includes(dependencies),'simulation.dependencies')
  textField(rationale,'simulation.rationale')
  const result = {...settings,algorithm:'conditional-cdf/mulberry32-v1',runs:[],stable:false}
  if (status !== 'eligible' || !model.exact || dependencies !== 'conditional')
    return {...result,status:'refused',reason:status !== 'eligible' ? 'Resolve eligibility first.' :
      model.issue || 'Dependence is unknown. Use joint stress cases.'}

  const {mean,p95,worst5,outcomes} = model.exact
  const tolerance = p => 4*Math.sqrt(p*(1-p)/trials)
  const error = fn => {
    const avg = outcomes.reduce((s,o) => s+o.probability*fn(o.loss),0)
    return 4*Math.sqrt(outcomes.reduce((s,o) => s+o.probability*(fn(o.loss)-avg)**2,0)/trials)
  }
  const meanLimit = error(x => x)
  const tailLimit = error(x => Math.max(0,x-p95)*20)
  const bins = outcomes.map(o => ({...o,tolerance:tolerance(o.probability)}))
  const failures = new Set()
  if (margin !== null && meanLimit > 0 && margin <= meanLimit)
    failures.add('Sampling error could change the leading option.')
  const close = (a,b,limit) => Math.abs(a-b) <= limit + 1e-6
  for (const seed of seeds) {
    const draw = random(seed)
    const counts = bins.map(() => 0)
    const cumulative = []
    for (const bin of bins) cumulative.push((cumulative.at(-1) ?? 0)+bin.probability)
    for (let n = 0;n < trials;n++) {
      const u = draw()
      let i = 0
      let end = bins.length-1
      while (i < end) {
        const mid = (i+end) >>> 1
        if (u < cumulative[mid]) end = mid
        else i = mid+1
      }
      counts[i]++
    }
    let left = trials/20
    let avg = 0
    let tail = 0
    let threshold = null
    for (const [i,{loss,probability,tolerance}] of bins.entries()) {
      const count = counts[i]
      if (count < 30 || trials*probability < 30) failures.add('Insufficient observations for a loss outcome.')
      if (Math.abs(count/trials-probability) > tolerance) failures.add('Frequency outside tolerance.')
      avg += loss*(count/trials)
      const take = Math.min(left,count)
      tail += loss*(take/(trials/20))
      if (count > left && threshold === null) threshold = loss
      left -= take
    }
    if (!close(avg,mean,meanLimit)) failures.add('Mean outside tolerance.')
    if (threshold !== p95 || !close(tail,worst5,tailLimit)) failures.add('Unstable tail.')
    result.runs.push({seed,counts,mean:avg,p95:threshold,worst5:tail})
  }
  result.bins = bins
  result.limits = {mean:meanLimit,worst5:tailLimit}
  result.stable = !failures.size
  result.status = result.stable ? 'checked' : 'suppressed'
  result.reason = [...failures].join(' ')
  if (!result.stable) result.runs = result.runs.map(({seed,counts}) => ({seed,counts}))
  return result
}
