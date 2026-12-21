// This module also runs inline in the offline report. Keep it dependency-free.
export const method = 'release-a.1'
const scale = 1_000_000 // one part per million = 0.0001 percentage points
const moneyLimit = 1_000_000_000_000 // $10B per input

function requireField(ok, key, message) {
  if (!ok) throw new Error(key + ' — ' + message)
}

function fields(record, names, path = '') {
  requireField(record && typeof record === 'object' && !Array.isArray(record), path || 'input', 'expected a record')
  for (const key of Object.keys(record)) {
    requireField(names.includes(key), path + key, 'unsupported field. Review this assumption separately.')
  }
  for (const key of names) requireField(Object.hasOwn(record, key), path + key, 'required')
}

function label(value, key) {
  requireField(typeof value === 'string' && value.trim() && value.length <= 600 && !/[\x00-\x1f]/.test(value),
    key, 'supply one line of text, up to 600 characters')
}

function integer(value, key, min, max) {
  requireField(Number.isSafeInteger(value) && value >= min && value <= max,
    key, 'expected an integer from ' + min + ' through ' + max)
}

export function validate(x) {
  const common = ['type','id','revision','fictional','asOf','currency']
  const legacy = x?.type === 'legacy'
  fields(x, common.concat(legacy ? ['V','D','E','A','D_mag_low','D_mag_high'] : [
    'owner','question','jurisdiction','months','role','baseline','coverage','constraint',
    'lowerCapCents','higherCapCents','lossCents','extraMarginCents','dealMarginCents','probabilityPct','basis'
  ]))
  label(x.id,'id')
  integer(x.revision,'revision',1,1_000_000)
  requireField(typeof x.fictional === 'boolean','fictional','expected true or false')
  requireField(typeof x.asOf === 'string' && /^\d{4}-\d\d-\d\d$/.test(x.asOf) &&
    Number.isFinite(Date.parse(x.asOf)) && new Date(x.asOf).toISOString().startsWith(x.asOf),'asOf','use a valid YYYY-MM-DD')
  requireField(x.currency === 'USD','currency','only USD is supported')
  if (legacy) {
    for (const k of ['V','D','E','A']) integer(x[k],k,1,10)
    integer(x.D_mag_low,'D_mag_low',0,moneyLimit/100)
    integer(x.D_mag_high,'D_mag_high',x.D_mag_low,moneyLimit/100)
    return
  }
  for (const k of ['owner','question','jurisdiction']) label(x[k],k)
  const choices = { type:['cap'], role:['seller'], months:[12], baseline:['lower','walk'],
    coverage:['capped','uncapped','disputed'], constraint:['eligible','review','policy','prohibited'] }
  for (const [key, allowed] of Object.entries(choices)) {
    requireField(allowed.includes(x[key]),key,'expected ' + allowed.join(' or '))
  }
  const sources = ['caps','loss','margin','coverage','constraint','probability']
  fields(x.basis, sources, 'basis.')
  for (const k of sources) label(x.basis[k], 'basis.' + k)
  if (x.baseline === 'lower' || x.lowerCapCents !== null) integer(x.lowerCapCents,'lowerCapCents',0,moneyLimit)
  integer(x.higherCapCents,'higherCapCents',1,moneyLimit)
  if (x.baseline === 'lower') requireField(x.higherCapCents > x.lowerCapCents,'higherCapCents','must exceed the lower cap')
  for (const key of ['lossCents','extraMarginCents','dealMarginCents']) {
    if (x[key] !== null) integer(x[key],key,key === 'lossCents' ? 0 : -moneyLimit,moneyLimit)
  }
  const pct = x.probabilityPct
  requireField(pct === null || (typeof pct === 'number' && pct >= 0 && pct <= 100 &&
    Math.round(pct * 10000) / 10000 === pct),'probabilityPct','use null or 0 through 100 with up to four decimal places')
}

// No floating point rounding in the comparison. Round half cents away from zero only for display.
function roundedCents(product) {
  const magnitude = product < 0n ? -product : product
  return Number((magnitude + 500000n) / BigInt(scale)) * (product < 0n ? -1 : 1)
}

function scenario(pct, delta, margin) {
  const payout = BigInt(delta) * BigInt(Math.round(pct * 10000))
  const net = BigInt(margin) * BigInt(scale) - payout
  return { pct, parityCents: roundedCents(payout), netCents: roundedCents(net),
    direction: net > 0n ? 'higher' : net < 0n ? 'baseline' : 'tie' }
}

function path(x, coverage, margin) {
  const payout = cap => coverage === 'capped' ? Math.min(cap, x.lossCents) : x.lossCents
  const baselineCents = x.baseline === 'walk' ? 0 : payout(x.lowerCapCents)
  const higherCents = payout(x.higherCapCents)
  const deltaCents = higherCents - baselineCents
  const result = { coverage, baselineCents, higherCents, deltaCents, marginCents: margin,
    breakEvenPct: null, scenario: null, rows: [] }
  if (margin === null) return result
  if (deltaCents > 0) result.breakEvenPct = 100 * margin / deltaCents
  const row = pct => scenario(pct, deltaCents, margin)
  if (x.probabilityPct !== null) result.scenario = row(x.probabilityPct)
  const rates = new Set([1, 3, 5, 10])
  if (result.scenario) rates.add(result.scenario.pct)
  const threshold = result.breakEvenPct
  if (threshold !== null && threshold >= 0 && threshold <= 100 &&
      Math.round(threshold * 10000) / 10000 === threshold) rates.add(threshold)
  result.rows = [...rates].sort((a,b) => a-b).map(row)
  return result
}

export function compare(input) {
  validate(input)
  const x = structuredClone(input)
  const record = {method, input:x, status:'review', gaps:[], paths:[]}
  if (x.type === 'legacy') {
    record.gaps.push('Define the actual choice and time horizon.', 'Check which clauses cover the loss.',
      'Obtain evidence for event frequency independently of the four ratings.')
    return record
  }
  const margin = x.baseline === 'walk' ? x.dealMarginCents : x.extraMarginCents
  if (x.constraint === 'prohibited') {
    record.status = 'excluded'
    record.gaps.push('Remove the higher cap from consideration. Request a permissible alternative.')
    return record
  }
  if (x.constraint === 'policy') record.gaps.push('Check the exception route and obtain the required authority.')
  if (x.constraint === 'review') record.gaps.push('Ask counsel to resolve the open legal issue.')
  if (x.coverage === 'disputed') record.gaps.push('Check the carve-out and cap language for each option with counsel.')
  if (x.lossCents === null) record.gaps.push('Supply a single loss before applying either cap.')
  if (margin === null) record.gaps.push(x.baseline === 'walk' ?
    'Obtain total contribution after certain costs.' : 'Obtain incremental contribution after certain costs.')
  if (x.lossCents !== null) {
    const cases = x.coverage === 'disputed' ? ['capped','uncapped'] : [x.coverage]
    record.paths = cases.map(c => path(x,c,margin))
  }
  if (!record.gaps.length) record.status = 'comparison'
  else if (x.constraint === 'policy') record.status = 'escalate'
  if (x.probabilityPct === null) record.gaps.push('Annual probability unknown. Use the sensitivity cases only.')
  return record
}
export function usd(cents) {
  if (cents === null) return 'Unknown'
  return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',
    minimumFractionDigits:cents % 100 === 0 ? 0 : 2}).format(cents/100)
}

export function rate(n) {
  if (n === null) return 'None'
  if (n > 100) return 'Above 100%'
  if (n < 0) return 'Below 0%'
  const rounded = Number(n.toFixed(4))
  if (rounded === 0 && n > 0) return '<0.0001%'
  if (rounded === 100 && n < 100) return '>99.9999%'
  return (rounded === n ? '' : '≈') + rounded + '%'
}

export function thresholdNote(p) {
  const m = p.marginCents
  if (m === null) return 'Contribution is missing. No threshold available.'
  if (m < 0) return 'The proposal reduces value at every probability.'
  if (!p.deltaCents) return m === 0 ? 'The options tie at every probability.' :
    'Equal payouts. The proposal adds margin at every probability.'
  if (m > p.deltaCents) return 'The proposal adds value even if the loss is certain.'
  if (m === 0) return 'The options tie at zero. Any positive chance favors the baseline.'
  if (m === p.deltaCents) return 'The proposal adds value below certainty and ties at 100%.'
  return 'Below this point the proposal adds value. Above it the baseline wins.'
}

export function nextStep(run) {
  const x = run.input
  if (x.type === 'legacy') return 'Keep the downside visible. The ratings alone cannot establish likelihood or clearance.'
  if (run.status === 'excluded') return 'Exclude the proposed cap. Ask for a permitted alternative.'
  if (run.status === 'escalate') return 'Hold the proposal and confirm who can authorize an exception.'
  if (run.status === 'review') return 'Hold the proposal until the open questions are resolved.'
  const p = run.paths[0]
  const s = p.scenario
  if (s) {
    if (s.direction !== 'tie' && !s.netCents) return 'The difference is below one cent. Check the supplied assumptions.'
    if (s.direction === 'tie') return 'The options tie at this assumption. Compare the remaining downside and nonfinancial terms.'
    if (s.direction === 'baseline') {
      const gap = usd(s.parityCents - p.marginCents)
      return (x.baseline === 'walk' ? 'Walking away has better economics.' : 'Keep the lower cap as the fallback.') +
        ' At this assumption, seek ' + gap + ' more net contribution for parity (rounded to cents).'
    }
    return 'The proposal leads at this assumption. Check that the full payout is tolerable before deciding.'
  }
  if (!p.deltaCents || p.marginCents <= 0 || p.marginCents >= p.deltaCents) return thresholdNote(p)
  return 'Test whether the annual chance is below ' + rate(p.breakEvenPct) + ' and whether the seller can absorb the payout.'
}

// Use only approved numeric and enumerated fields. Never interpolate the matter text or evidence.
export function businessDraft(run) {
  const x = run.input
  const lines = ['DRAFT · ' + (x.fictional ? 'Fictional exercise' : 'For review') + ' · No approval recorded']
  if (x.type === 'legacy') return lines.concat('Please confirm the available options, timeframe and potential loss before deciding.').join('\n')
  const walk = x.baseline === 'walk'
  lines.push('Compare a ' + usd(x.higherCapCents) + ' cap with ' +
    (walk ? 'walking away.' : 'a ' + usd(x.lowerCapCents) + ' cap.'))
  lines.push(nextStep(run))
  if (run.status === 'comparison') {
    const p = run.paths[0]
    lines.push('On one ' + usd(x.lossCents) + ' loss, the proposal adds ' + usd(p.deltaCents) +
      ' of payout against ' + usd(p.marginCents) + (walk ? ' of total' : ' of extra') + ' annual contribution.')
    if (x.probabilityPct === null) lines.push('The annual chance is unknown.')
    if (x.coverage === 'uncapped') lines.push('This loss is outside the caps.')
    if (p.scenario) lines.push('Illustrative annual chance ' + rate(p.scenario.pct) +
      '. Modeled net difference ' + usd(p.scenario.netCents) + '.')
    if (p.breakEvenPct !== null && (p.scenario || p.breakEvenPct <= 0 || p.breakEvenPct >= 100))
      lines.push('Break-even ' + rate(p.breakEvenPct) + '. Actual frequency remains a separate question.')
  } else if (run.status !== 'excluded') {
    if (x.coverage === 'disputed') lines.push('Confirm whether this loss falls within each cap.')
    if (x.lossCents === null || (walk ? x.dealMarginCents : x.extraMarginCents) === null)
      lines.push('Confirm the single loss and the applicable contribution after costs.')
  }
  lines.push('The business owner decides after the applicable reviews.')
  return lines.join('\n')
}

export function legalBrief(run) {
  const x = run.input
  const lines = ['LEGAL DRAFT · ' + (x.fictional ? 'Fictional exercise' : 'Supplied facts only') +
    ' · ' + x.asOf + ' · ' + method, x.id + ' / revision ' + x.revision, '']
  if (x.type === 'legacy') {
    lines.push('Legacy stress range ' + usd(x.D_mag_low*100) + ' to ' + usd(x.D_mag_high*100),
      nextStep(run), ...run.gaps)
    return lines.join('\n')
  }
  lines.push(x.question, x.owner + ' · ' + x.jurisdiction,
    'Seller · 12 months · USD · One loss · ' + run.status.toUpperCase(),
    'Proposed ' + usd(x.higherCapCents) + ' vs ' +
      (x.baseline === 'walk' ? 'walk away' : usd(x.lowerCapCents)) + ' · Loss ' + usd(x.lossCents),
    'Coverage ' + x.coverage + ' · Constraint ' + x.constraint, nextStep(run), ...run.gaps)
  for (const p of run.paths) {
    lines.push('', 'If ' + p.coverage + ' · Net contribution difference ' + usd(p.marginCents),
      'Baseline payout ' + usd(p.baselineCents) + ' → proposed ' + usd(p.higherCents) +
        ' · Additional payout ' + usd(p.deltaCents),
      p.marginCents === null ? thresholdNote(p) : 'Break-even ' + rate(p.breakEvenPct) + '. ' + thresholdNote(p))
    if (p.scenario) lines.push('Selected assumption ' + rate(p.scenario.pct) + ' · Net difference ' + usd(p.scenario.netCents))
    if (p.rows.length) lines.push('Illustrative annual chance / contribution for parity / net difference',
      ...p.rows.map(s => [rate(s.pct),usd(s.parityCents),usd(s.netCents)].join('  /  ')))
  }
  lines.push('', 'Check the full payout, clause scope and any authority limit separately. No approval recorded.',
    'Source notes', ...Object.entries(x.basis).map(([k,v]) => k + ' — ' + v))
  return lines.join('\n')
}
