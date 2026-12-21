const $ = id => document.getElementById(id)
const original = JSON.parse($('packet').textContent)
const starting = analyze(original)
const edits = new Map()
const names = {contribution:'Contribution',cost:'Implementation',expected:'Expected loss',severe:'Severe loss'}
const statuses = {prohibited:'Excluded',eligible:'Eligible',review:'Review needed',policy:'Exception required'}
let current

function add(parent,tag,value,cls) {
  const el = document.createElement(tag)
  if (value !== undefined) el.textContent = value
  if (cls) el.className = cls
  parent.append(el)
  return el
}

function showSource(id) {
  $('evidence').open = true
  const target = $('source-'+id) || $('evidence').querySelector('summary')
  target.focus()
  target.scrollIntoView({block:'center'})
}

function metric(card,label,value,source,cls='') {
  const row = add(card,source ? 'button' : 'div',undefined,'metric '+cls)
  add(row,'span',label)
  add(row,'b',money(value))
  if (source) row.onclick = () => showSource(source)
}

function paintHero(run) {
  const hero = $('hero')
  hero.replaceChildren()
  hero.className = run.winner ? '' : 'hold'
  const lead = add(hero,'div')
  const side = add(hero,'div',undefined,'side')
  add(lead,'div',run.exploratory ? 'What-if scenario' : 'Economic comparison','eyebrow')
  add(lead,'h2',run.recommendation,'large')
  add(lead,'p',run.next)
  if (run.models && !run.edits.scenario) {
    const reversal = run.sensitivity.find(s => s.changed)
    if (reversal) add(lead,'p',reversal.label+' → '+reversal.recommendation,'signal')
  }
  if (run.winner) {
    const other = run.rows.find(r => r.id === run.runnerUp)
    add(side,'div','Lead over '+other.label,'eyebrow')
    add(side,'p',money(run.lead),'large')
    add(side,'p','The two tie if implementation for the leading option reaches '+money(run.switchCost)+'.')
  } else {
    add(side,'div',run.tied.length ? 'Tied options' : 'Next question','eyebrow')
    add(side,'p',run.tied.length ? run.rows.filter(r=>run.tied.includes(r.id)).map(r=>r.label).join(' · ') :
      run.intake.next || run.gaps[0] || 'Which alternatives are actually available?')
  }
}

function paintOptions(run) {
  const base = run.rows.find(r => r.id === original.baseline)
  $('options').replaceChildren()
  for (const [i,r] of run.rows.entries()) {
    const o = original.options[i]
    const card = add($('options'),'article',undefined,r.id === run.winner ? 'best' : '')
    add(card,'h3',r.label)
    const badge = [statuses[r.status]]
    if (r.id === base.id) badge.push('Baseline')
    if (r.id === run.winner) badge.push('Highest net')
    add(card,'div',badge.join(' · '),r.status === 'eligible' ? 'tag' : 'tag warn')
    const model = run.models?.find(m => m.option === r.id)
    const stress = run.sensitivity?.find(s => s.id === run.edits.scenario)
    for (const key of amounts) {
      const changed = Object.hasOwn(r.adjustments,key)
      const scenarioSource = stress?.changes[r.id+'.'+key] !== undefined ? stress.source : null
      const source = changed ? scenarioSource : (o[key]?.source ?? model?.source)
      metric(card,names[key]+(changed ? ' *' : ''),r[key],source)
    }
    if (model) {
      metric(card,'Control cost',r.spend,model.source)
      add(card,'p',model.label+' · '+(model.issue || 'Losses calculated from the event paths below.'),'sub')
    }
    if (o.controls.length) {
      metric(card,'Control cost',r.spend)
      metric(card,'Avoided once',r.savings)
      metric(card,'Residual loss',r.residual)
    }
    metric(card,r.status === 'eligible' ? 'Net value' : 'Conditional net',r.net,null,'net')
    if (r.id !== base.id) metric(card,'vs. baseline',r.delta)
    const note = threshold(r,base)
    if (note) add(card,'p',note,'sub')
    if (r.status !== 'eligible') add(card,'p',r.reasons.join(' '),'sub')
  }
}

function paintEvidence(run) {
  const rationale = $('rationale')
  rationale.replaceChildren()
  add(rationale,'h2','What could change the decision?')
  for (const [key,label] of [['position','Company position'],['objection','Strongest objection'],['reversal','Revisit if']]) {
    const p = add(rationale,'p')
    add(p,'b',label+' · ')
    add(p,'span',original.facts[key] || 'Unknown')
  }
  if (run.gaps.length || run.intake.questions.length) {
    add(rationale,'h3','Open items')
    const list = add(rationale,'ul')
    for (const gap of [...run.intake.questions,...run.gaps]) add(list,'li',gap)
  }
  $('sourceTitle').textContent = 'Evidence · '+original.sources.length+' records · '+run.coverage.matterCount+
    ' distinct matters · '+run.coverage.gaps.length+' source gaps'
  $('sources').replaceChildren()
  add($('sources'),'p',original.scope.description)
  for (const [i,s] of original.sources.entries()) {
    const record = run.coverage.records[i]
    const card = add($('sources'),'article')
    card.id = 'source-'+s.id
    card.tabIndex = -1
    add(card,'h3',s.locator+' · '+s.id)
    add(card,'p',[s.kind,s.matter,s.jurisdiction,s.pinpoint,s.date].filter(Boolean).join(' · '),'sub')
    add(card,'p',s.claim)
    if (s.quote) add(card,'blockquote',s.quote)
    add(card,'p',s.limits)
    add(card,'p','Retrieved '+s.retrieved+' · Review by '+(s.expires || 'unknown')+' · '+
      (record.usable ? 'Passage matched, supplied check recorded' : record.issues.join(' · ')),record.usable ? 'sub' : 'warn')
    if (s.document) {
      const d = add(card,'details')
      add(d,'summary','Captured material')
      add(d,'pre',s.document)
    }
  }
  const calc = $('calculation')
  calc.replaceChildren()
  add(calc,'p','Net = contribution − implementation − control spend − residual expected loss. Severe loss is a separate scenario. An asterisk marks a what-if input.')
  for (const [i,r] of run.rows.entries()) {
    const o = original.options[i]
    const card = add(calc,'article')
    add(card,'h3',r.label)
    add(card,'p',o.reason+' · Required sources '+o.requires.join(', '))
    add(card,'p',[r.contribution,r.cost,r.spend,r.residual].map(money).join(' − ')+' = '+money(r.net))
    for (const c of o.controls) add(card,'p',c.id+' · '+money(c.cost.cents)+' ('+c.cost.source+') · '+c.lossId+' avoided '+money(c.avoided.cents)+' ('+c.avoided.source+')')
    for (const [k,v] of Object.entries(r.adjustments)) {
      const diff = k === 'constraint' ? 'Restriction · '+statuses[v] : names[k]+' · '+money(r.base[k])+' → '+money(v)
      add(card,'p',diff+' · Exploratory')
    }
  }
}

function paint() {
  current = null
  try {
    const run = analyze(original,Object.fromEntries(edits))
    paintHero(run)
    paintOptions(run)
    paintEvidence(run)
    if (run.models) paintAdvanced(run)
    $('status').textContent = run.exploratory ? 'Exploratory changes · review required' : 'Original packet · '+original.mode
    $('paper').textContent = legalAnalysis(run)
    $('draft').textContent = businessOptions(run)
    current = run
  } catch (err) {
    const key = err.message.split(' — ')[0].split('.')[1]
    $('error').textContent = names[key] ? names[key]+' · Enter '+(key === 'contribution' ? 'a' : 'a nonnegative')+
      ' dollar amount with up to two decimals, or clear it for unknown.' : err.message
    $('status').textContent = 'Check the changed inputs'
    $('paper').textContent = 'Incomplete analysis'
  }
  for (const id of ['results','support','actions']) $(id).hidden = !current
  $('analysis').hidden = !current?.models
  $('error').hidden = Boolean(current)
}

function loadInputs() {
  const r = starting.rows.find(r => r.id === $('choose').value)
  for (const key of amounts) {
    const field = r.id+'.'+key
    const value = edits.has(field) ? edits.get(field) : r.base[key]
    const model = current?.models?.find(m => m.option === r.id)
    const derived = model && ['expected','severe'].includes(key)
    const fixed = current?.sensitivity?.find(s => s.id === edits.get('scenario'))?.changes[field] !== undefined
    const shown = derived ? model[key] : fixed ? current.rows.find(o => o.id === r.id)[key] : value
    $(key).readOnly = Boolean(derived || fixed)
    $(key).value = shown === null ? '' : String(shown/100)
  }
  $('constraint').disabled = original.options.find(o => o.id === r.id).constraint !== 'eligible'
  $('constraint').value = edits.get(r.id+'.constraint') || ''
  $('original').textContent = 'Original · '+statuses[r.status]+' · '+amounts.map(k => names[k]+' '+money(r.base[k])).join(' · ')
}

function edit(key) {
  const r = starting.rows.find(r => r.id === $('choose').value)
  const field = r.id+'.'+key
  const raw = $(key).value.trim()
  const value = !raw ? null : /^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(raw) ?
    Math.round(Number(raw.replaceAll(',',''))*100) : NaN
  if (value === r.base[key]) edits.delete(field)
  else edits.set(field,value)
  $('restoreStatus').textContent = ''
  paint()
}

function download(file,content) {
  if (!current) return
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}))
  link.download = file
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href),1000)
}

$('question').textContent = original.question
$('context').textContent = (original.fictional ? 'Fictional exercise' : 'Supplied facts')+' · Legal draft'
$('meta').textContent = [original.owner,original.jurisdiction,original.asOf,'12 months · USD'].join(' / ')
for (const o of original.options) add($('choose'),'option',o.label).value = o.id
for (const k of amounts) {
  const field = add(add($('terms'),'label',names[k]+' ($)'),'input')
  field.id = k
  field.inputMode = 'decimal'
  field.placeholder = 'Unknown'
  field.autocomplete = 'off'
  field.oninput = () => edit(k)
}
$('choose').onchange = loadInputs
$('constraint').onchange = () => {
  const key = $('choose').value+'.constraint'
  if ($('constraint').value) edits.set(key,$('constraint').value)
  else edits.delete(key)
  paint()
}
$('reset').onclick = () => {
  edits.clear()
  $('choose').value = starting.winner || original.baseline
  $('restoreStatus').textContent = ''
  $('restore').value = ''
  paint()
  loadInputs()
}
$('save').onclick = () => download('analysis.json',JSON.stringify(current,null,2))
$('business').onclick = () => download('business-draft.txt',$('draft').textContent)
$('print').onclick = () => current && window.print()
$('restore').onchange = async event => {
  const file = event.target.files[0]
  if (!file) return
  try {
    const saved = JSON.parse(await file.text())
    if (saved.method !== starting.method || JSON.stringify(saved.input) !== JSON.stringify(original))
      throw new Error('Different packet')
    analyze(original,saved.edits)
    edits.clear()
    for (const [key,value] of Object.entries(saved.edits)) edits.set(key,value)
    paint()
    loadInputs()
    $('restoreStatus').textContent = 'Recomputed from saved inputs.'
  } catch {
    $('restoreStatus').textContent = 'Cannot restore this file. Choose an analysis saved from this exact packet.'
  }
}

function choice(field,label,options,initial) {
  const select = add(add($('choices'),'label',label),'select')
  select.id = field
  if (initial) add(select,'option',initial).value = ''
  for (const item of options) {
    const o = add(select,'option',item.label)
    o.value = item.id
    o.disabled = item.available === false
  }
  select.onchange = () => {
    if (select.value) edits.set(field,select.value)
    else edits.delete(field)
    $('restoreStatus').textContent = ''
    paint()
    loadInputs()
  }
}

function inspect(parent,source) {
  const button = add(parent,'button','View source')
  button.onclick = () => showSource(source)
}

function paintPaths(run,m) {
  const tree = original.advanced.trees.find(t => t.id === m.option)
  const panel = add($('analysis'),'section')
  const heading = add(panel,'div',undefined,'row')
  add(heading,'h2',run.rows.find(r => r.id === m.option).label+' · Loss paths')
  inspect(heading,m.source)
  add(panel,'p',tree.rationale,'sub')
  if (m.issue) add(panel,'p',m.issue,'warn')
  else {
    const metrics = add(panel,'div',undefined,'terms')
    for (const [label,value] of [['Expected loss',m.expected],['95th percentile',m.exact.p95],
      ['Average worst 5%',m.exact.worst5],['Severe path',m.severe]]) {
      const card = add(metrics,'article')
      add(card,'div',label,'eyebrow')
      add(card,'h2',money(value))
    }
    add(panel,'p','Exact figures under the supplied assumptions. The worst 5% includes only the share of tied outcomes needed to fill that group.','sub')
  }
  const active = run.sensitivity.find(s => s.id === run.edits.scenario)
  if (active) {
    const row = add(panel,'div',undefined,'row')
    add(row,'p','Stress assumptions · '+active.label,'sub')
    inspect(row,active.source)
  }
  for (const path of m.paths) {
    const card = add(panel,'article')
    const line = add(card,'div',undefined,'row')
    add(line,'b',path.path.map(b => b.label).join(' → '))
    add(line,'b',chance(path.probability)+' · '+money(path.net))
    const bar = add(card,'div',undefined,'bar')
    bar.hidden = !m.severe
    add(bar,'span').style.width = (m.severe ? Math.min(100,100*path.net/m.severe) : 0)+'%'
    const costs = path.items.map(c => c.label+' '+money(c.cents)+(c.group ? ' ('+c.group+')' : ''))
    add(card,'p',path.path.map(b => percent(b.bps)).join(' × ')+' · '+(costs.join(' + ') || 'No cost')+
      (path.gross !== path.net ? ' · Gross '+money(path.gross)+' before limits and recoveries' : ''),'sub')
    if (m.exact) add(card,'p','Contribution to expected loss · '+money(path.net*path.probability),'sub')
  }
  for (const g of m.groups)
    add(panel,'p',g.id+' · '+(g.cap === null ? 'Uncapped' : 'Limit '+money(g.cap))+' · Recovery '+money(g.recovery),'sub')
  if (m.packages.length > 1) {
    const box = add(panel,'details')
    box.open = true
    add(box,'summary','What do the controls save?')
    add(box,'p','Each measure costs money. Removing the same loss twice gives no additional credit.','sub')
    const best = m.packages.reduce((a,b) => b.savings > a.savings ? b : a)
    if (best.savings !== null) add(box,'p',best.savings > 0 ?
      'Highest modeled savings · '+best.label+' · '+money(best.savings) : 'No tested package improves net value.')
    for (const p of m.packages.slice(1)) {
      const card = add(box,'article',undefined,m.id === p.id ? 'best' : '')
      add(card,'h3',p.label+' · Net savings '+money(p.savings))
      add(card,'p','Avoided '+money(p.avoided)+' less '+money(p.spend)+' in costs · Residual expected loss '+money(p.expected),'sub')
      add(card,'p','Removed once · '+p.removed.join(', '),'sub')
      if (p.breakEven !== null) add(card,'p',p.breakEven > 1 ? 'Cost exceeds the loss even at 100% probability.' :
        'Break-even reduction in the chance of that loss · '+chance(p.breakEven),'sub')
    }
  }
}

function paintAdvanced(run) {
  const panel = $('analysis')
  panel.replaceChildren()
  for (const select of $('choices').querySelectorAll('select')) select.value = edits.get(select.id) || ''
  const selected = run.sensitivity.find(s => s.id === edits.get('scenario'))
  $('summary').textContent = 'Original comparison · '+starting.recommendation+'. '+
    (selected ? selected.reason+' This case overrides the corresponding fields below.' : 'Change a selection to recalculate. ')+
    ' Event calculations are read-only in the assumption editor.'
  if (run.study) {
    const study = add(panel,'section')
    const row = add(study,'div',undefined,'row')
    add(row,'h2','Is more research worth it?')
    inspect(row,original.advanced.study.source)
    add(study,'p',studyText(run.study))
    add(study,'p',original.advanced.study.reason,'sub')
    add(study,'p','This compares the study states before the finding is known. Selecting a stress case does not change their weights.','sub')
    for (const f of run.study.findings || []) metricFinding(study,f)
  }
  const list = run.sensitivity
  if (list.length) {
    const block = add(panel,'section')
    add(block,'h2','What could change the choice?')
    const switches = list.filter(s => s.changed).length
    const unknown = list.some(s => s.changed === null)
    add(block,'p',switches ? switches+' tested cases change the leading choice or create a tie.' :
      unknown ? 'Some comparisons lack a supported ranking.' : 'No change across tested assumptions.')
    add(block,'p','Compared with '+run.reference+' before selecting a stress case. Changes in the leading choice come first, then the largest shift in the difference between eligible options.','sub')
    for (const s of list) {
      const card = add(block,'article',undefined,selected === s ? 'best' : '')
      const row = add(card,'div',undefined,'row')
      add(row,'b',s.label+' · '+s.recommendation)
      if (s.impact !== null) add(row,'span',money(s.impact)+' shift',s.changed ? 'tag warn' : 'tag')
      add(card,'p',s.reason,'sub')
      inspect(card,s.source)
    }
  }
  for (const model of run.models) paintPaths(run,model)
  const sim = run.simulation
  if (sim) {
    const block = add(panel,'section')
    add(block,'h2','Simulation · '+sim.status+' · '+run.rows.find(r => r.id === sim.option).label)
    add(block,'p',sim.stable ? 'The sampled losses agree with the exact model within the stated tolerances.' :
      sim.reason+' Use explicit stress cases.',sim.stable ? '' : 'warn')
    add(block,'p',sim.rationale+' Rankings always use exact calculations.','sub')
    const detail = add(block,'details')
    add(detail,'summary','Reproducibility and checks')
    add(detail,'p',sim.algorithm+' · '+sim.trials.toLocaleString('en-US')+' trials requested per seed · '+sim.seeds.join(', '))
    if (sim.stable) {
      add(detail,'p','Four standard errors · Mean ±'+money(sim.limits.mean)+' · Worst 5% ±'+money(sim.limits.worst5),'sub')
      for (const sample of sim.runs) add(detail,'p','Seed '+sample.seed+' · Mean '+money(sample.mean)+
        ' · 95th percentile '+money(sample.p95)+' · Average worst 5% '+money(sample.worst5))
    }
  }
}

function metricFinding(parent,f) {
  const row = add(parent,'div',undefined,'metric')
  add(row,'span',f.signal+' · '+chance(f.probability))
  add(row,'b',f.actions.join(' or '))
}

if (starting.models) {
  $('version').textContent = 'v3 / C'
  $('scenarios').hidden = false
  $('resetScenario').onclick = () => $('reset').click()
  if (starting.sensitivity.length) choice('scenario','Stress case',starting.sensitivity,'Original assumptions')
  for (const m of starting.models) {
    if (m.packages.length > 1) choice(m.option+'.package',starting.rows.find(r => r.id === m.option).label+' · Controls',m.packages)
  }
}
$('reset').click()
