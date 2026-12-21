import { check, shape, textField, dateField, uniqueIds, evidence, missingFacts, intake, researchPlan } from './research.mjs'

export const amounts = ['contribution','cost','expected','severe']
export const optionTypes = {
  launch:'Launch as proposed', redesign:'Redesign', delay:'Delay', pilot:'Limited pilot',
  current:'Keep current process', automatic:'Automatic assignment', voluntary:'Voluntary selection'
}
export function money(n) {
  if (n === null) return 'Unknown'
  return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:n%100 ? 2 : 0}).format(n/100)
}

function cents(n,key,signed = false) {
  check(Number.isSafeInteger(n) && Math.abs(n) <= 1_000_000_000_000 && (signed || n >= 0),key,'invalid amount in cents')
}

function validateCase(x) {
  shape(x,['type','id','revision','fictional','asOf','currency','months','topic','question','owner','jurisdiction',
    'baseline','mode','scope','facts','sources','options'],'case')
  check(x.type === 'options','type')
  check(typeof x.fictional === 'boolean','fictional')
  check(Number.isSafeInteger(x.revision) && x.revision > 0,'revision')
  check(x.currency === 'USD' && x.months === 12,'currency/months','normalize all alternatives to 12 months in USD')
  check(['privacy','classification'].includes(x.topic),'topic')
  check(['quick','research'].includes(x.mode),'mode')
  for (const key of ['id','question','owner','jurisdiction']) textField(x[key],key)
  dateField(x.asOf,'asOf')
  shape(x.scope,['description','briefConfirmed','confirmed','external'],'scope')
  textField(x.scope.description,'scope.description')
  for (const key of ['briefConfirmed','confirmed','external']) check(typeof x.scope[key] === 'boolean','scope.'+key)
  check(x.facts && typeof x.facts === 'object' && !Array.isArray(x.facts),'facts')
  for (const [k,v] of Object.entries(x.facts)) if (v !== null) textField(v,'facts.'+k)
  const ids = uniqueIds(x.options,'options')
  check(ids.size >= 2 && ids.has(x.baseline),'baseline','choose an existing option and at least one alternative')
  check(ids.size <= 12,'options','at most twelve options')
}

function computeOption(x,o,coverage,edits,gaps,model) {
  shape(o,['id','label','kind','constraint','reason','requires','contribution','cost','expected','severe','controls'],o.id)
  textField(o.label,o.id+'.label')
  textField(o.reason,o.id+'.reason')
  check(Object.hasOwn(optionTypes,o.kind),o.id+'.kind')
  check(['eligible','review','policy','prohibited'].includes(o.constraint),o.id+'.constraint')
  check(Array.isArray(o.requires) && o.requires.every(id => typeof id === 'string'),o.id+'.requires')
  check(Array.isArray(o.controls) && o.controls.length <= 40,o.id+'.controls')
  uniqueIds(o.controls,o.id+'.controls')
  const usable = id => coverage.records.some(s => s.id === id && s.usable)
  const source = id => x.sources.find(s => s.id === id)
  const issues = []
  const basis = o.requires.map(source)
  if (x.mode === 'quick' && basis.some(s => s?.kind === 'authority')) issues.push('Quick review cannot verify current authority.')
  if (!basis.length || basis.some(s => !s || !usable(s.id) ||
      !['internal','policy','authority','judgment','enforcement'].includes(s.kind)))
    issues.push('Confirm applicable requirements and implementation evidence.')
  if (x.mode === 'research' && (!x.scope.confirmed || !x.scope.briefConfirmed ||
      !basis.some(s => s?.kind === 'authority' && usable(s.id))))
    issues.push('Confirm research scope and check applicable primary authority.')
  if (missingFacts(x).length) issues.push('Complete intake before selecting an option.')
  const hold = edits[o.id+'.constraint']
  const status = o.constraint === 'eligible' ? (hold || (issues.length ? 'review' : 'eligible')) : o.constraint
  if (status !== 'eligible') issues.push(hold ? 'Exploratory restriction. Confirm the factual and legal basis.' : o.reason)
  const reasons = [...issues]
  function readAmount(item,field) {
    const k = o.id+'.'+field
    if (item === null) {
      issues.push(field+' unknown')
      return null
    }
    shape(item,['cents','source'],k)
    cents(item.cents,k,field === 'contribution')
    textField(item.source,k+'.source')
    const doc = source(item.source)
    // Numbers require a traceable supplied estimate. Counts, settlements and news are never rates.
    const labels = {contribution:'contribution',cost:'implementation',expected:'expected loss',severe:'severe loss'}
    const token = labels[field] ?? (field.endsWith('.cost') ? 'control cost' : 'avoided loss')
    const entries = doc?.quote?.toLowerCase().match(/\b(?:implementation|contribution|expected loss|severe loss|control cost|avoided loss) -?\$\d+(?:,\d{3})*(?:\.\d{1,2})?(?![\dA-Za-z]|[.,]\d)/g) ?? []
    if (!doc || !usable(doc.id) || !['assumption','internal','judgment'].includes(doc.kind) ||
        !entries.includes(token+' '+money(item.cents))) {
      issues.push(field+' lacks a matching checked amount in '+item.source)
      return null
    }
    return item.cents
  }
  const base = Object.fromEntries(amounts.map(key => [key,
    model && ['expected','severe'].includes(key) ? model[key] : readAmount(o[key],key)]))
  if (model?.issue) issues.push(model.issue)
  const adjustments = Object.fromEntries(Object.entries(edits).filter(([key]) => key.startsWith(o.id+'.'))
    .map(([key,value]) => [key.split('.')[1],value]))
  for (const [key,value] of Object.entries(adjustments)) {
    if (value === null && base[key] !== null) issues.push(key+' removed for this scenario')
  }
  const values = {...base,...adjustments}
  const {contribution,cost,expected,severe} = values
  let spend = model ? model.spend : 0
  const avoided = new Map()
  for (const c of o.controls) {
    shape(c,['id','lossId','cost','avoided'],o.id+'.control')
    check(c.cost && c.avoided,c.id,'supply both control amounts')
    check(typeof c.lossId === 'string' && /^[a-z][a-z0-9-]{0,47}$/.test(c.lossId),'lossId','use a canonical lowercase ID')
    const price = readAmount(c.cost,c.id+'.cost')
    const saved = readAmount(c.avoided,c.id+'.avoided')
    spend = spend === null || price === null ? null : spend+price
    if (avoided.has(c.lossId)) check(avoided.get(c.lossId) === saved,c.lossId,'conflicting values for one avoided loss')
    avoided.set(c.lossId,saved)
  }
  const savings = [...avoided.values()].reduce((a,b) => a === null || b === null ? null : a+b,0)
  if (savings !== null && expected !== null) check(savings <= expected,o.id,'controls exceed modeled loss')
  const beforeLoss = [contribution,cost,spend].includes(null) ? null : contribution-cost-spend
  const residual = expected === null || savings === null ? null : expected-savings
  const net = beforeLoss === null || residual === null ? null : beforeLoss-residual
  if (issues.length) gaps.push(...issues.map(msg => o.label+' · '+msg))
  return {id:o.id,label:o.label,kind:o.kind,status,reasons,issues,base,adjustments,contribution,cost,
    expected,severe,spend,savings,residual,beforeLoss,net}
}

export function assess(x,edits = {},models = new Map()) {
  validateCase(x)
  const coverage = evidence(x)
  const gaps = [...coverage.gaps]
  for (const [key,value] of Object.entries(edits)) {
    if (x.options.some(o => key === o.id+'.constraint' && o.constraint === 'eligible')) {
      check(['review','policy','prohibited'].includes(value),key,'only additional restrictions are allowed')
      continue
    }
    check(x.options.some(o => amounts.some(field => key === o.id+'.'+field)),key,'unknown assumption')
    if (value !== null) cents(value,key,key.endsWith('.contribution'))
  }
  const rows = x.options.map(o => computeOption(x,o,coverage,edits,gaps,models.get(o.id)))
  check(new Set(rows.map(r => r.kind)).size === rows.length,'kind','choose distinct alternatives for the business brief')
  const baseline = rows.find(r => r.id === x.baseline)
  for (const r of rows) {
    r.delta = [r.net,baseline.net].includes(null) ? null : r.net-baseline.net
    r.requiredSavings = [r.beforeLoss,baseline.beforeLoss].includes(null) ? null : baseline.beforeLoss-r.beforeLoss
  }
  const eligible = rows.filter(r => r.status === 'eligible')
  const complete = eligible.length >= 2 && eligible.every(r => r.net !== null)
  const ranked = complete ? [...eligible].sort((a,b) => b.net-a.net) : []
  const [first,second] = ranked
  const tie = complete && first.net === second.net
  const winner = complete && !tie ? first.id : null
  const lead = complete ? first.net-second.net : null
  const recommendation = !complete ? 'No supported ranking' : tie ? 'Economic tie' : first.label
  const next = !complete ? (eligible.length < 2 ? 'Resolve the open constraints before comparing alternatives.' :
    'Obtain missing contribution, cost or loss estimates. Compare the savings needed in the meantime.') :
    tie ? 'Compare severe downside and operational conditions before deciding.' :
    'Confirm the implementation assumptions and downside before deciding.'
  const exploratory = Object.keys(edits).length > 0
  const interview = intake(x,models)
  const missing = eligible.find(r => r.net === null)
  if (missing && !interview.next) {
    const what = missing.contribution === null ? 'annual contribution' : missing.cost === null ? 'implementation cost' :
      missing.expected === null ? 'annual expected loss' : 'cost and savings for each control'
    interview.next = 'What supports the '+what+' for '+missing.label+'?'
    interview.questions.unshift(interview.next)
  }
  return {method:'release-b.1',input:structuredClone(x),edits:{...edits},exploratory,rows,coverage,gaps,
    intake:interview,research:researchPlan(x,'offline',{node:true},models),winner,recommendation,next,lead,
    runnerUp:winner ? second.id : null,switchCost:winner ? first.cost+lead : null,
    tied:tie ? ranked.filter(r => r.net === first.net).map(r => r.id) : []}
}

export function threshold(r,baseline) {
  if (r.id === baseline.id || r.requiredSavings === null) return ''
  if (r.status !== 'eligible' || baseline.status !== 'eligible') return 'Eligibility unresolved or restricted. No switch recommendation.'
  if (r.requiredSavings === 0) return 'Any reduction in expected loss beats the baseline.'
  return r.requiredSavings > 0 ? 'Needs more than '+money(r.requiredSavings)+' in avoided loss to beat the baseline.' :
    'Can absorb up to '+money(-r.requiredSavings)+' more loss before tying the baseline.'
}

// Never include free text, legal notes, source metadata or IDs in the business export.
export function businessOptions(run) {
  const byId = id => optionTypes[run.rows.find(r => r.id === id).kind]
  const result = ['DRAFT · '+(run.input.fictional ? 'Fictional exercise' : 'For review')+
    (run.exploratory ? ' · Exploratory changes' : '')]
  if (run.winner) result.push('Review the leading option ('+byId(run.winner)+') against the closest alternative ('+byId(run.runnerUp)+').')
  else result.push(run.tied.length ? 'The leading options are tied.' : 'Keep the decision open.')
  if (run.rows.some(r => r.status !== 'eligible')) result.push('Leave restricted or unresolved alternatives out of the decision.')
  if (run.models?.some(m => m.id)) result.push('Confirm the selected controls will operate as modeled before relying on any savings.')
  if (run.input.topic === 'privacy') result.push('Confirm the retention period, permissions and deletion test with Product.')
  else result.push('Confirm how workers decline assignments and whether declining affects future offers.')
  result.push(run.next,'The business owner decides after the required reviews. No approval recorded.')
  return result.join('\n')
}

export function legalOptions(run) {
  const x = run.input
  const baseline = run.rows.find(r => r.id === x.baseline)
  const lines = ['LEGAL DRAFT · '+run.method+' · '+x.asOf+' · '+x.mode+' · '+(x.fictional ? 'Fictional' : 'Supplied evidence'),
    x.question,x.owner+' · '+x.jurisdiction+' · 12 months · USD',
    (run.exploratory ? 'Exploratory only · ' : '')+run.recommendation,run.next]
  if (run.winner) lines.push('Lead over '+run.rows.find(r => r.id === run.runnerUp).label+' '+money(run.lead)+
    ' · Implementation cost at parity '+money(run.switchCost))
  if (run.tied.length) lines.push('Tied options · '+run.tied.join(', '))
  for (const r of run.rows) {
    lines.push('',r.label+' · '+r.status+' · '+(r.adjustments.constraint ? 'Exploratory restriction' : x.options.find(o => o.id === r.id).reason),
      'Contribution '+money(r.contribution)+' · Implementation '+money(r.cost)+' · Controls '+money(r.spend)+
      ' · Residual expected loss '+money(r.residual)+' · Net '+money(r.net)+' · Severe loss '+money(r.severe),
      threshold(r,baseline))
  }
  lines.push('Position · '+(x.facts.position || 'Unknown'),'Counterargument · '+(x.facts.objection || 'Unknown'),
    'Revisit if · '+(x.facts.reversal || 'Unknown'),...(run.intake.questions.length || run.gaps.length ?
      ['Open questions',...run.intake.questions,...run.gaps] : []),
    'Source index · See the evidence packet for passages and review limits.',
    ...x.sources.map(s => [s.id,s.locator,s.pinpoint,s.state].join(' · ')))
  return lines.join('\n')
}

export function changes(previous,current,old = assess(previous)) {
  check(current.input.id === previous.id && current.input.revision > previous.revision &&
    current.input.asOf >= previous.asOf && current.input.topic === previous.topic &&
    current.input.fictional === previous.fictional,'refresh','use a later revision of the same case')
  const diff = []
  function visit(before,after,path) {
    if (JSON.stringify(before) === JSON.stringify(after)) return
    if (before && after && typeof before === 'object' && typeof after === 'object') {
      if (Array.isArray(before) && [...before,...after].every(item => item?.id)) {
        const indexed = rows => Object.fromEntries(rows.map(row => [row.id,row]))
        visit(indexed(before),indexed(after),path)
      } else {
        for (const k of new Set([...Object.keys(before),...Object.keys(after)]))
          visit(before[k],after[k],path ? path+'.'+k : k)
      }
    } else diff.push({path,before:before ?? null,after:after ?? null})
  }
  visit(previous,current.input,'')
  return {from:previous.revision,to:current.input.revision,previous:old.recommendation,
    current:current.recommendation,inputs:diff,
    outputs:[old,current].map(r => r.rows.map(({id,status,net}) => ({id,status,net})))}
}
