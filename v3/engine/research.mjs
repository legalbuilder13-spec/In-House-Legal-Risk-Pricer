// Host tools supply the captures. Offline checks never claim to have opened a URL.
export const routes = {
  authority: 'Check applicability, effective dates, exceptions and contrary authority in current primary text.',
  enforcement: 'Check official agency actions and orders. Separate allegations from findings.',
  outcome: 'Open the underlying docket, disposition or order. Include dismissals and defense outcomes.',
  comparator: 'Match actor, conduct, time, jurisdiction and population. Explain material differences.',
  frequency: 'Find a matched numerator, exposure denominator, observation window and selection limits.',
  proposal: 'Check bill history and effective dates. Keep pending changes separate.',
  news: 'Use reporting as a lead only. Link duplicate accounts to the same matter.'
}

const coreQuestions = {
  question: 'What decision must be made and by when?',
  jurisdiction: 'Which jurisdictions and operations are in scope?',
  owner: 'Who owns this decision?',
  population: 'Who is affected, and how many people or transactions are in scope?',
  position: 'What position does the company take, and on what facts?',
  safeguards: 'Which controls are implemented and what demonstrates that they work?',
  timing: 'When does each option start, and is delay reflected in contribution?',
  reversibility: 'How can the change be reversed and what survives rollback?',
  objection: 'What is the strongest competing interpretation?',
  reversal: 'Which finding would change the recommendation?'
}
const topicQuestions = {
  privacy: {
    data: 'What is recorded, for what purpose, and who receives it?',
    retention: 'Where are raw copies and backups kept? What proves deletion?',
    notice: 'Which notice, permissions and vendor terms cover that use?'
  },
  classification: {
    choice: 'Who assigns work and what happens when someone declines?',
    compensation: 'Who controls pay, deductions and changes to the rate?',
    control: 'How do supervision, exclusivity and actual practice differ from the terms?'
  }
}

export function intake(x,models = new Map()) {
  if (!Object.hasOwn(topicQuestions,x.topic)) throw new Error('topic — choose privacy or classification')
  const options = x.options || []
  const questions = []
  if (options.length < 2 || !options.some(o => o.id === x.baseline))
    questions.push('Which mutually exclusive options are feasible, and what is the baseline?')
  const prompts = {...coreQuestions,...topicQuestions[x.topic]}
  const missing = key => !String(x.facts?.[key] ?? x[key] ?? '').trim()
  const critical = ['question','jurisdiction',...Object.keys(topicQuestions[x.topic])]
  for (const k of critical) if (missing(k)) questions.push(prompts[k])
  for (const o of options) {
    if (o.constraint === 'prohibited') continue
    for (const id of o.requires || []) {
      const s = x.sources?.find(doc => doc.id === id)
      if (s?.state !== 'verified' || !s.checked)
        questions.push('Can we verify '+(s?.locator || id)+' for '+o.label+'?')
    }
    if (!o.requires?.length || o.constraint === 'review') questions.push('What evidence resolves eligibility for ' + o.label + '?')
    if (o.contribution == null || o.cost == null) questions.push('Confirm annual contribution and implementation cost for ' + o.label + '.')
  }
  for (const k of Object.keys(prompts)) if (!critical.includes(k) && missing(k)) questions.push(prompts[k])
  if (options.some(o => o.expected == null && models.get(o.id)?.expected == null && o.constraint !== 'prohibited'))
    questions.push('What supports each annual expected loss? Leave unsupported estimates unknown.')
  return {next:questions[0] ?? null, questions}
}

export function researchPlan(x, host = 'offline', tools = {}, models) {
  if (!['codex','claude','offline'].includes(host)) throw new Error('Unsupported host')
  const plan = intake(x,models)
  const scoped = x.scope?.external === true && x.mode === 'research' && x.scope?.confirmed === true && x.scope?.briefConfirmed === true &&
    typeof x.scope?.description === 'string' && x.scope.description.trim().length > 0
  const fallback = !tools.node ? 'Intake only. Calculation pending.' :
    !scoped ? 'Supplied material only. External work needs an expressly authorized source scope and confirmed brief.' :
    host === 'offline' || !tools.search || !tools.open ? 'Record a coverage gap. Retain supplied evidence only.' :
    'Use the host tools within the confirmed scope. Log every attempted source.'
  const subject = x.topic === 'privacy' ? 'Recording, disclosure, retention and deletion' :
    'Work allocation, worker choice, pay and actual control'
  return {...plan,host,subject,externalAllowed:Boolean(scoped && tools.node && tools.search && tools.open && host !== 'offline'),
    fallback, routes:Object.entries(routes).map(([kind,task]) => ({
      kind,task, recorded:(x.sources ?? []).filter(s => s.kind === kind).map(s => s.id)
    }))}
}

export function check(ok, field, explanation = 'invalid or missing value') {
  if (!ok) throw new Error(field + ' — ' + explanation)
}
export function shape(value, keys, path) {
  check(value && typeof value === 'object' && !Array.isArray(value),path)
  for (const key of keys) check(Object.hasOwn(value,key),path+'.'+key,'required')
  for (const key of Object.keys(value)) check(keys.includes(key),path+'.'+key,'unsupported field')
}
export function textField(v,key) {
  check(typeof v === 'string' && v.trim() && v.length <= 12000,key)
}
export function dateField(v,key) {
  check(typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString().startsWith(v),key)
}
export function uniqueIds(rows,key) {
  check(Array.isArray(rows),key)
  const ids = new Set()
  for (const row of rows) {
    check(typeof row?.id === 'string' && /^[a-z][a-z0-9-]{0,47}$/.test(row.id) && !ids.has(row.id),key+'.id','invalid or duplicate ID')
    ids.add(row.id)
  }
  return ids
}

export function evidence(x) {
  uniqueIds(x.sources,'sources')
  const matters = new Set()
  const gaps = []
  const records = x.sources.map(s => {
    const key = 'source.' + s.id
    shape(s,['id','kind','matter','locator','pinpoint','date','retrieved','expires','jurisdiction',
      'claim','quote','document','limits','state','checked'],key)
    for (const k of ['locator','claim','limits','jurisdiction']) textField(s[k],key+'.'+k)
    check(Object.hasOwn(routes,s.kind) || ['internal','assumption','judgment','policy'].includes(s.kind),key+'.kind')
    check(['verified','partial','inaccessible','stale','conflicting','no-match','pending'].includes(s.state),key+'.state')
    check(typeof s.checked === 'boolean',key+'.checked')
    dateField(s.retrieved,key+'.retrieved')
    for (const k of ['date','expires']) if (s[k] !== null) dateField(s[k],key+'.'+k)
    for (const k of ['document','quote','pinpoint']) if (s[k] !== null) textField(s[k],key+'.'+k)
    if (s.matter !== null) {
      textField(s.matter,key+'.matter')
      if (['verified','partial'].includes(s.state)) matters.add(s.matter.trim().toLowerCase())
    }
    const issues = []
    if (s.state !== 'verified') issues.push(s.state)
    if (s.state === 'verified' && (!s.quote || !s.document?.includes(s.quote) || !s.pinpoint)) issues.push('missing pinpoint or passage mismatch')
    if (s.state === 'verified' && !s.checked) issues.push('source cross-check pending')
    if (s.jurisdiction !== x.jurisdiction) issues.push('different jurisdiction')
    if (s.state === 'verified' && (!s.date || s.date > x.asOf || s.retrieved > x.asOf || s.date > s.retrieved)) issues.push('check dates')
    if (!s.expires || s.expires < x.asOf) issues.push('review date missing or passed')
    if (issues.length) gaps.push(s.id + ' · ' + issues.join(', ') + ' · ' + s.limits)
    return {id:s.id,usable:!issues.length,issues}
  })
  return {records,gaps,matterCount:matters.size}
}

export function missingFacts(x) {
  const prompts = {...coreQuestions,...topicQuestions[x.topic]}
  return Object.keys(prompts).filter(k => !['question','owner','jurisdiction'].includes(k) &&
    !x.facts[k]?.trim())
}
