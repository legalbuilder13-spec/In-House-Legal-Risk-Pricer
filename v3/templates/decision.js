const byId = id => document.getElementById(id)
const initial = JSON.parse(byId('packet').textContent)
const legacy = initial.type === 'legacy'
const amounts = ['lowerCapCents','higherCapCents','lossCents','extraMarginCents','dealMarginCents']
let active = null

function add(parent, tag, text, className) {
  const el = document.createElement(tag)
  if (text !== undefined) el.textContent = text
  if (className) el.className = className
  parent.append(el)
  return el
}

function numberFrom(id, digits) {
  const raw = byId(id).value.trim()
  if (!raw) return null
  const pattern = digits === 2 ? /^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/ : /^\d+(?:\.\d{1,4})?$/
  if (!pattern.test(raw)) throw new Error(id + ' — check the number and decimal places.')
  const n = Number(raw.replaceAll(',',''))
  return digits === 2 ? Math.round(n * 100) : n
}

function readInputs() {
  if (legacy) return initial
  const x = structuredClone(initial)
  x.baseline = byId('baseline').value
  x.coverage = byId('coverage').value
  const walk = x.baseline === 'walk'
  byId('lowLabel').hidden = byId('extraLabel').hidden = walk
  byId('dealLabel').hidden = !walk
  for (const field of amounts) {
    if (!byId(field).closest('label').hidden) x[field] = numberFrom(field,2)
  }
  x.probabilityPct = numberFrom('probabilityPct',4)
  if (x.probabilityPct !== initial.probabilityPct) x.basis.probability =
    x.probabilityPct === null ? 'Unknown. Assumption removed.' : 'Exploratory probability selected in the report.'
  if (x.lossCents !== initial.lossCents) x.basis.loss = 'Exploratory single loss selected in the report.'
  if (x.coverage !== initial.coverage) x.basis.coverage = 'Exploratory interpretation. Confirm with counsel.'
  if (x.lowerCapCents !== initial.lowerCapCents || x.higherCapCents !== initial.higherCapCents)
    x.basis.caps = 'Exploratory terms. Only available options enter the comparison.'
  if (x.baseline !== initial.baseline || x.extraMarginCents !== initial.extraMarginCents || x.dealMarginCents !== initial.dealMarginCents)
    x.basis.margin = 'Exploratory comparison. Confirm available deal terms and net contribution.'
  if (initial.coverage === 'disputed' && x.coverage !== 'disputed' && x.constraint === 'eligible') {
    x.constraint = 'review'
    x.basis.constraint = 'The original carve-out is unresolved. Recheck the clause before relying on either path.'
  }
  return x
}

function metric(container, labelText, amount) {
  const box = add(container,'div')
  add(box,'span',labelText)
  add(box,'b',usd(amount))
}

function showPath(container, p, walk, conditional) {
  const block = add(container,'div',undefined,'path')
  add(block,'h2',conditional ? (p.coverage === 'capped' ? 'If the cap applies' : 'If the loss is uncapped') : 'Sensitivity to annual chance')
  add(block,'p',(walk ? 'Walk away ' : 'Lower cap ') + usd(p.baselineCents) + '  →  Proposed payout ' +
    usd(p.higherCents) + ' · Difference ' + usd(p.deltaCents),'sub')
  if (conditional) add(block,'p',p.marginCents === null ? thresholdNote(p) : 'Break-even ' + rate(p.breakEvenPct) + '. ' + thresholdNote(p))
  if (!p.rows.length) return
  const table = add(block,'table')
  const head = add(add(table,'thead'),'tr')
  for (const text of ['Chance',walk ? 'Margin for parity' : 'Extra margin for parity','Net difference']) add(head,'th',text)
  const body = add(table,'tbody')
  for (const s of p.rows) {
    const selected = s.pct === p.scenario?.pct
    const row = add(body,'tr',undefined,selected ? 'selected' : '')
    const first = add(row,'td',rate(s.pct))
    if (selected || s.direction === 'tie') add(first,'span',selected ? 'Selected' : 'Parity','chip')
    add(row,'td',usd(s.parityCents))
    add(row,'td',(s.netCents > 0 ? '+' : '') + usd(s.netCents),s.direction === 'tie' ? '' : s.direction === 'higher' ? 'positive' : 'negative')
  }
  add(block,'p','Illustrative scenarios only. Positive values favor the proposed cap.','sub')
}

function paint(run, changed) {
  const x = run.input
  const hero = byId('hero'), action = byId('action'), paths = byId('paths'), notes = byId('notes')
  for (const el of [hero,action,paths,notes]) el.replaceChildren()
  byId('state').textContent = changed ? 'Exploratory changes · review required' : 'Original inputs'
  const p = run.paths[0]
  const walk = x.baseline === 'walk'
  const allowed = run.status === 'comparison'
  const title = {comparison:'Negotiation guidance',excluded:'Excluded',review:'Review needed',escalate:'Exception required'}[run.status]
  add(hero,'div',legacy ? 'Legacy downside range' : allowed ? 'Break-even annual probability' : 'Decision status','eyebrow')
  add(hero,'div',legacy ? usd(x.D_mag_low*100) + ' – ' + usd(x.D_mag_high*100) :
    allowed ? rate(p.breakEvenPct) : title,'figure')
  add(hero,'p',legacy ? 'No probability inferred from v2 scores.' : allowed ? thresholdNote(p) :
    run.paths.length ? 'Conditional calculations only. No option ranking.' : 'No pricing result.')
  if (p && run.paths.length === 1) {
    const stats = add(hero,'div',undefined,'amounts')
    metric(stats,walk ? 'Total margin' : 'Extra margin',p.marginCents)
    metric(stats,'Extra payout if loss occurs',p.deltaCents)
    if (p.scenario) metric(stats,'Net at ' + rate(p.scenario.pct),p.scenario.netCents)
  }
  action.className = allowed ? '' : 'hold'
  add(action,'h3',allowed ? title : 'Next action')
  add(action,'p',nextStep(run))
  if (run.gaps.length) {
    const ul = add(action,'ul')
    for (const gap of run.gaps) add(ul,'li',gap)
  }
  paths.hidden = !p
  for (const path of run.paths) showPath(paths,path,walk,!allowed)
  byId('details').hidden = legacy
  if (!legacy) {
    add(notes,'p','One loss in 12 months. Parity margin equals the assumed chance times the additional payout. Net difference equals contribution less parity margin. Break-even divides contribution by additional payout when positive.')
    for (const p of run.paths) {
      if (p.breakEvenPct !== null)
        add(notes,'p',p.coverage.toUpperCase() + ' · ' + usd(p.marginCents) + ' ÷ ' + usd(p.deltaCents) + ' = ' + rate(p.breakEvenPct))
    }
    add(notes,'p','Supplied constraint · ' + x.constraint + '. The proposal may still exceed the seller’s tolerance for a single large payout.')
    for (const [key,value] of Object.entries(x.basis)) add(notes,'p',key.toUpperCase() + ' · ' + value)
  }
  byId('draft').textContent = (changed ? 'Exploratory changes · review required\n' : '') + businessDraft(run)
  byId('printout').textContent = (changed ? 'EXPLORATORY CHANGES · REVIEW REQUIRED\n' : '') + legalBrief(run)
}

function refresh() {
  active = null
  try {
    const input = readInputs()
    const changed = JSON.stringify(input) !== JSON.stringify(initial)
    const result = compare(input)
    paint(result,changed)
    active = { ...result, exploratory:changed, original:initial }
  } catch (err) {
    const [key,reason] = err.message.split(' — ')
    const names = {lowerCapCents:'Lower cap',higherCapCents:'Proposed cap',lossCents:'Loss',
      extraMarginCents:'Extra margin',dealMarginCents:'Total margin'}
    if (key === 'probabilityPct') byId('error').textContent = 'Use an annual chance from 0 to 100 with up to four decimals, or leave it blank.'
    else if (names[key]) {
      const hint = key.includes('Margin') ? 'Enter a dollar amount or leave it blank.' :
        'Enter a nonnegative dollar amount with up to two decimal places.'
      byId('error').textContent = names[key] + ' — ' + (reason?.startsWith('must') ? reason : hint)
    } else byId('error').textContent = err.message
    byId('state').textContent = 'Check inputs'
    byId('printout').textContent = 'Incomplete inputs. No current analysis.'
  }
  byId('results').hidden = byId('tools').hidden = !active
  byId('error').hidden = Boolean(active)
}

function reset() {
  if (!legacy) {
    for (const id of amounts) byId(id).value = initial[id] === null ? '' : usd(initial[id]).replace('$','')
    for (const id of ['baseline','coverage','probabilityPct']) byId(id).value = initial[id] ?? ''
  }
  refresh()
}

function download(file, content) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}))
  link.download = file
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href),1000)
}

byId('context').textContent = (initial.fictional ? 'Fictional case' : 'Supplied facts') + ' · Legal draft'
byId('question').textContent = legacy ? 'What can we infer from the old scores?' : initial.question
byId('meta').textContent = legacy ? initial.asOf : [initial.owner,initial.asOf,initial.jurisdiction,'12 months · USD'].join('  /  ')
if (legacy) {
  byId('inputs').hidden = true
  byId('results').parentElement.style.gridColumn = '1 / -1'
} else {
  byId('original').textContent = 'Starting point · ' +
    (initial.baseline === 'walk' ? 'Walk away' : usd(initial.lowerCapCents)) + ' vs ' + usd(initial.higherCapCents) +
    ' · ' + usd(initial.lossCents) + ' loss · ' +
    usd(initial.baseline === 'walk' ? initial.dealMarginCents : initial.extraMarginCents) + ' margin · ' + initial.coverage
}
byId('inputs').addEventListener('input',refresh)
byId('reset').onclick = reset
byId('save').onclick = () => active && download('legal-analysis.json',JSON.stringify(active,null,2))
byId('reply').onclick = () => active && download('business-draft.txt',byId('draft').textContent)
byId('print').onclick = () => active && window.print()
reset()
