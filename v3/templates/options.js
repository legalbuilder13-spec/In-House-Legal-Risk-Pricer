const $ = id => document.getElementById(id)
const original = JSON.parse($('packet').textContent)
const starting = assess(original)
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
    for (const key of amounts) {
      const changed = Object.hasOwn(r.adjustments,key)
      metric(card,names[key]+(changed ? ' *' : ''),r[key],changed ? null : o[key]?.source)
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
    const run = assess(original,Object.fromEntries(edits))
    paintHero(run)
    paintOptions(run)
    paintEvidence(run)
    $('status').textContent = run.exploratory ? 'Exploratory changes · review required' : 'Original packet · '+original.mode
    $('paper').textContent = legalOptions(run)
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
  $('error').hidden = Boolean(current)
}

function loadInputs() {
  const r = starting.rows.find(r => r.id === $('choose').value)
  for (const key of amounts) {
    const field = r.id+'.'+key
    const value = edits.has(field) ? edits.get(field) : r.base[key]
    $(key).value = value === null ? '' : String(value/100)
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
  loadInputs()
  paint()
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
    assess(original,saved.edits)
    edits.clear()
    for (const [key,value] of Object.entries(saved.edits)) edits.set(key,value)
    loadInputs()
    paint()
    $('restoreStatus').textContent = 'Recomputed from saved inputs.'
  } catch {
    $('restoreStatus').textContent = 'Cannot restore this file. Choose an analysis saved from this exact packet.'
  }
}
$('reset').click()
