import { check, shape, textField, uniqueIds } from './research.mjs'
import { assess, money, legalOptions } from './options.mjs'
import { amount, distribution, eventModel, percent, supported } from './events.mjs'
import { simulate } from './simulation.mjs'

function scenarioLines(s,trees,options) {
  shape(s,['id','label','source','reason','changes'],s.id)
  for (const field of ['label','source','reason']) textField(s[field],s.id+'.'+field)
  check(s.changes && typeof s.changes === 'object' && Object.keys(s.changes).length,s.id+'.changes')
  return Object.entries(s.changes).map(([key,value]) => {
    const [id,field,item] = key.split('.')
    const tree = trees.find(t => t.id === id)
    const prefix = s.id+' '+key+' '
    if (key === id+'.rate.'+item && tree?.nodes.some(n => n.id === item)) {
      check(distribution(value,key),key,'use complete stress weights')
      const branches = tree.nodes.find(n => n.id === item).branches
      check(value.length === branches.length,key,'one weight per branch')
      return prefix+branches.map((b,i) => b.id+' '+percent(value[i])).join(' / ')
    }
    check((key === id+'.loss.'+item && tree?.costs.some(c => c.id === item)) ||
      (key === id+'.control.'+item && tree?.controls.some(c => c.id === item)) ||
      (['cap','recovery'].includes(field) && key === id+'.'+field+'.'+item && tree?.groups.some(g => g.id === item)) ||
      (key === id+'.'+field && ['cost','contribution'].includes(field) && options.some(o => o.id === id)),
      key,'choose an existing rate, loss, control, limit, recovery, contribution or implementation cost')
    amount(value,key,field === 'contribution')
    return prefix+money(value)
  })
}

function sensitivity(base,scenarios) {
  const eligible = base.rows.filter(r => r.status === 'eligible')
  const margins = run => eligible.map(r => run.rows.find(o => o.id === r.id).net)
  const leaders = run => run.winner ? [run.winner] : run.tied
  const values = margins(base)
  return scenarios.map(({scenario,run}) => {
    const entry = {id:scenario.id,label:scenario.label,reason:scenario.reason,changes:scenario.changes,source:scenario.source}
    if (!run) return {...entry,available:false,recommendation:'Check scenario evidence',changed:null,impact:null}
    const shifts = margins(run).map((value,i) => value-values[i])
    const comparable = leaders(base).length > 0 && leaders(run).length > 0
    return {...entry,recommendation:run.recommendation,lead:run.lead,
      changed:comparable ? leaders(base).join() !== leaders(run).join() : null,
      // Largest movement in the margin between any two eligible options.
      impact:comparable ? Math.max(...shifts)-Math.min(...shifts) : null}
  }).sort((a,b) => Number(b.changed)-Number(a.changed) || (b.impact ?? -1)-(a.impact ?? -1))
}

// A finding can be noisy. Choose one eligible action for everyone receiving
// the same signal, even when the underlying states favor different actions.
function information(study,base,scenarios) {
  shape(study,['source','reason','fee','delay','states'],'study')
  for (const k of ['reason','source']) textField(study[k],'study.'+k)
  for (const k of ['fee','delay']) amount(study[k],'study.'+k)
  check(uniqueIds(study.states,'study.states').size >= 2,'study.states')
  const actions = base.rows.filter(r => r.status === 'eligible')
  const lines = ['study.fee '+money(study.fee),'study.delay '+money(study.delay)]
  let known = distribution(study.states.map(s => s.bps),'study.states')
  let signals
  const states = study.states.map(s => {
    shape(s,['id','bps','signals'],s.id)
    const match = scenarios.find(t => t.scenario.id === s.id)
    check(match,s.id,'reference a tested scenario')
    check(s.signals && typeof s.signals === 'object' && !Array.isArray(s.signals),s.id+'.signals')
    const keys = Object.keys(s.signals).sort()
    check(keys.length && keys.every(k => /^[a-z][a-z0-9-]{0,47}$/.test(k)) &&
      (!signals || keys.join() === signals.join()),s.id+'.signals','use the same named findings in each state')
    signals = keys
    if (!distribution(Object.values(s.signals),s.id+'.signals')) known = false
    lines.push('study.'+s.id+' '+percent(s.bps)+' '+keys.map(k => k+' '+percent(s.signals[k])).join(' / '))
    return {...s,values:actions.map(a => match.run?.rows.find(r => r.id === a.id)?.net ?? null)}
  })
  if (!supported(base,study.source,lines) || actions.length < 2 || states.some(s => s.values.includes(null)))
    return {issue:'Check the study evidence, eligible alternatives and complete state economics.'}
  const cost = study.fee+study.delay
  const best = states.map(s => Math.max(...s.values))
  if (!known) {
    // For any prior, perfect information cannot save more than the largest
    // regret of the best fixed action under this worst-case criterion.
    const bound = Math.min(...actions.map((_,i) => Math.max(...states.map((s,j) => best[j]-s.values[i]))))
    return {issue:'Finding probabilities are unknown. Compare the state decisions first.',bound,cost}
  }
  const weighted = weights => actions.map((_,i) => states.reduce((v,s,j) => v+s.values[i]*weights[j],0))
  const prior = states.map(s => s.bps/10000)
  const now = Math.max(...weighted(prior))
  const perfect = best.reduce((v,b,j) => v+b*prior[j],0)
  let after = 0
  const findings = []
  for (const signal of signals) {
    const joint = states.map((s,j) => prior[j]*s.signals[signal]/10000)
    const probability = joint.reduce((a,b) => a+b,0)
    if (!probability) continue
    const choices = weighted(joint)
    const value = Math.max(...choices)
    after += value
    findings.push({signal,probability,actions:actions.filter((_,i) => choices[i] === value).map(a => a.label)})
  }
  return {now,perfect,after,cost,net:after-now-cost,findings}
}

export function analyze(input,edits = {}) {
  if (!Object.hasOwn(input,'advanced')) return assess(input,edits)
  const {advanced,...packet} = input
  shape(advanced,['trees','scenarios','study','simulation'],'advanced')
  const {trees,study,simulation} = advanced
  check(simulation === null || typeof simulation === 'object','simulation','supply settings or null')
  const ids = uniqueIds(trees,'trees')
  check(ids.size && ids.size <= 12,'trees')
  check(uniqueIds(advanced.scenarios,'scenarios').size <= 32,'scenarios')
  const {scenario = '',...manual} = edits
  const selections = new Map()
  for (const id of ids) {
    for (const field of ['expected','severe'])
      check(!Object.hasOwn(manual,id+'.'+field),id+'.'+field,'use the event model to change this amount')
    selections.set(id,manual[id+'.package'])
    delete manual[id+'.package']
  }
  const reference = assess(packet,manual)
  function calculate(changes) {
    const terms = {...manual}
    for (const [key,value] of Object.entries(changes)) {
      if (key.split('.').length === 2) terms[key] = value
    }
    const models = new Map(trees.map(tree => [tree.id,eventModel(tree,reference,changes,selections.get(tree.id))]))
    const result = assess(packet,terms,models)
    result.models = [...models.values()]
    return result
  }
  const base = calculate({})
  const scenarios = advanced.scenarios.map(s => {
    const lines = scenarioLines(s,trees,input.options)
    return {scenario:s,run:supported(base,s.source,lines) ? calculate(s.changes) : null}
  })
  const selected = scenarios.find(s => s.scenario.id === scenario)
  check(scenario === '' || selected?.run,'scenario','choose a supported case')
  const run = selected?.run ?? base
  const sensitivityRows = sensitivity(base,scenarios)
  const researchValue = study === null ? null : information(study,base,scenarios)
  let sampling = null
  if (simulation !== null) {
    const target = run.rows.find(r => r.id === simulation.option)
    const others = run.rows.filter(r => r !== target && r.status === 'eligible')
    const margin = run.lead === null || !others.length ? null :
      Math.abs(target.net-Math.max(...others.map(r => r.net)))
    sampling = simulate(run.models.find(t => t.option === simulation.option),simulation,target?.status,margin)
  }
  return {...run,method:'release-c.1',input:structuredClone(input),edits:{...edits},
    exploratory:Object.keys(edits).length > 0,reference:base.recommendation,
    sensitivity:sensitivityRows,study:researchValue,simulation:sampling}
}

export function studyText(study) {
  if (study.issue) return study.issue+(study.bound === undefined ? '' :
    ' Gross benefit is at most '+money(study.bound)+' before '+money(study.cost)+' in costs.')
  const verdict = study.net > 0 ? 'The study adds '+money(study.net)+' after costs.' :
    study.net < 0 ? 'The study costs '+money(-study.net)+' more than it adds.' : 'The study breaks even.'
  return verdict+' Best value today '+money(study.now)+' · After findings '+money(study.after)+
    ' · Perfect information ceiling '+money(study.perfect)+' · Research and delay '+money(study.cost)+
    '.'
}

export function eventText(m) {
  if (m.issue) return m.issue
  return 'Expected loss '+money(m.expected)+' · 95th percentile '+money(m.exact.p95)+
    ' · Average worst 5% '+money(m.exact.worst5)+' · Severe path '+money(m.severe)
}

export function legalAnalysis(run) {
  if (!run.models) return legalOptions(run)
  const lines = [legalOptions(run),'','Conditional paths · Supplied assumptions']
  for (const m of run.models) {
    lines.push(m.option+' · '+m.label+' · '+m.source,eventText(m))
    for (const path of m.paths) lines.push(path.path.map(b => b.label).join(' → ')+
      ' · '+chance(path.probability)+' · Gross '+money(path.gross)+' · Net '+money(path.net))
    for (const p of m.packages) lines.push(p.label+' · Spend '+money(p.spend)+' · Net savings '+money(p.savings))
  }
  lines.push('Selected stress case · '+(run.edits.scenario || 'None'),'Sensitivity vs. '+run.reference)
  for (const s of run.sensitivity) lines.push(s.label+' · '+s.recommendation+' · Margin movement '+money(s.impact)+' · '+s.reason)
  if (run.study) {
    lines.push('Study across the supplied states',studyText(run.study))
    for (const finding of run.study.findings || [])
      lines.push(finding.signal+' · '+chance(finding.probability)+' · '+finding.actions.join(' or '))
  }
  if (run.simulation) lines.push(['Simulation',run.simulation.status,run.simulation.reason].filter(Boolean).join(' · '))
  return lines.join('\n')
}

export function chance(p) {
  return p === null ? 'Unknown' : p > 0 && p < 0.000001 ? '<0.0001%' : Number((p*100).toFixed(4))+'%'
}
