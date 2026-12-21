import { check, dateField, shape, textField } from '../engine/research.mjs'
import { businessDraft, legalBrief, nextStep } from '../engine/cap.mjs'
import { businessOptions, money } from '../engine/options.mjs'
import { legalAnalysis } from '../engine/advanced.mjs'

export const sameSource = (a,b) => a.destination === b.destination && a.id === b.id && a.jurisdiction === b.jurisdiction
export function sourceAt(db,link) {
  return db.sources.find(s => sameSource(s,link) && s.version === link.version)
}

export function sourceImport(db,record) {
  const {destination,id,jurisdiction,state,version,previous,effective,kind,summary} = record
  shape(record,['destination','id','jurisdiction','state','version','previous','effective','kind','summary'],'source')
  check(['git','notion','local'].includes(destination),'destination')
  for (const field of ['id','jurisdiction','summary']) textField(record[field],'source.'+field)
  check(['authority','policy','position','evidence','control','forecast'].includes(kind),'source.kind')
  check(['verified','proposal','failed','partial'].includes(state),'source.state')
  if (state === 'failed' || state === 'partial') {
    check(version === null && effective === null && previous === null,'gap','leave all version and effective fields null')
    if (db.gaps.some(g => sameSource(g,record) && g.on === db.asOf && g.state === state && g.summary === summary))
      return 'Duplicate gap skipped'
    db.gaps.push({...record,on:db.asOf})
    return 'Coverage gap logged. Verified history retained.'
  }
  textField(version,'source.version')
  if (effective !== null) dateField(effective,'source.effective')
  check(state === 'proposal' || effective !== null,'source.effective','verified records require an effective date')
  const existing = sourceAt(db,record)
  if (existing) {
    check(Object.keys(record).every(k => existing[k] === record[k]),id,'conflicting content for the same version')
    return 'Unchanged source skipped'
  }
  const prior = db.sources.findLast(s => sameSource(s,record) && s.state === 'verified')
  check(previous === (prior?.version ?? null),id,'concurrent change or wrong prior version')
  check(!prior || kind === prior.kind,id,'source type changed')
  check(!prior || state === 'proposal' || effective >= prior.effective,id,'review out-of-order effective dates separately')
  db.sources.push({...record,on:db.asOf})
  return state === 'proposal' ? 'Proposal tracked separately' : 'Verified snapshot imported locally'
}

function comparison(v) {
  const run = v.run
  return run.input.type === 'cap' ? nextStep(run) : run.recommendation
}

function changedInputs(before,after) {
  const result = []
  function visit(a,b,key) {
    if (a === b) return
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      for (const field of new Set([...Object.keys(a),...Object.keys(b)])) visit(a[field],b[field],key+'.'+field)
    } else result.push({key,before:a ?? null,after:b ?? null})
  }
  for (const key of ['input','edits']) visit(before.run[key],after.run[key],key)
  visit(before.links,after.links,'links')
  return result
}

// Fold repeated imports into one review task per affected decision, with all reasons.
export function reassess(db,versions) {
  const queue = []
  for (const v of versions) {
    const reasons = []
    for (const link of v.links) {
      const prior = sourceAt(db,link)
      const history = db.sources.filter(s => sameSource(link,s))
      const newer = history.slice(history.indexOf(prior)+1)
      const current = newer.findLast(s => s.state === 'verified' && s.effective <= db.asOf)
      for (const s of newer) {
        const phase = s.state === 'proposal' ? 'proposal' : s.effective > db.asOf ? 'future' : 'current'
        if (phase === 'current' && s !== current) continue
        if (phase === 'proposal' && newer.some(t => t.state === 'verified' && newer.indexOf(t) > newer.indexOf(s))) continue
        reasons.push({phase,prior,next:s})
      }
    }
    if (reasons.length) {
      const candidate = db.versions.findLast(t => t.id === v.id && t.version > v.version && !t.restoredFrom)
      const row = candidate?.options.find(o => o.id === v.choice.option)
      const before = v.exposure.expected
      const after = row?.expected ?? null
      const incorporates = candidate && reasons.every(r => candidate.links.some(l =>
        sameSource(l,r.next) && l.version === r.next.version))
      queue.push({id:v.id,version:v.version,owner:v.run.input.owner,reasons,
        previous:comparison(v),proposed:candidate ? comparison(candidate) : null,
        linkedToUpdate:Boolean(incorporates),changes:candidate ? changedInputs(v,candidate) : [],
        draft:candidate?.version ?? null,before,after,delta:before === null || after === null ? null : after-before,
        action:'Check applicability and timing with the owner. Review any draft assumptions before replacing the decision.'})
    }
  }
  return queue
}

export function drafts(db,v,destination) {
  check(['git','notion'].includes(destination),'destination','choose exactly one destination')
  const {run,choice,exposure} = v
  check(choice,'choice','a draft assessment has no human decision to export')
  const x = run.input
  const links = v.links.filter(l => l.destination === destination)
  check(links.length && !v.links.some(l => l.destination !== destination && l.destination !== 'local'),
    'destination','use the linked destination only')
  const cap = x.type === 'cap'
  const card = {destination,operation:'preview-only',kind:'Past decision',status:'Proposed',audience:'Legal only',
    title:x.question,question:x.question,answer:exposure.label,owner:x.owner,conditions:choice.conditions,
    date_advised:choice.on,re_check_by:choice.reviewOn,conversation_link:choice.record,
    sources:v.links,approved_by:null,approved_on:null,what_i_approved:null,
    decision:{id:v.id,version:v.version,by:choice.by,role:choice.role,why:choice.why,facts:choice.facts,
      limits:choice.limits,otherSide:choice.opposing},fictional:db.fictional,
    controls:v.controls,forecast:v.forecast,method:run.method,
    evidence:cap ? x.basis : x.sources.map(s => ({id:s.id,locator:s.locator,date:s.date,state:s.state})),
    alternatives:v.options,expectedLoss:money(exposure.expected),
    assessment:comparison(v),gaps:run.gaps,review:reassess(db,[v])[0] ?? null,
    coverageGaps:db.gaps.filter(g => v.links.some(l => sameSource(l,g)))}
  const warnings = []
  if (card.review) warnings.push('Linked records changed. Confirm applicability before reuse.')
  if (card.coverageGaps.length) warnings.push('Check logged source retrieval gaps.')
  if (db.versions.some(t => t.id === v.id && t.version > v.version && t.choice))
    warnings.push('Historical choice. A later decision exists.')
  const note = [...warnings,cap ? legalBrief(run) : legalAnalysis(run)].join('\n')
  // Use an allowlist of fixed language. A recorded choice can differ from the economic leader.
  const business = (warnings.length ? 'DRAFT · '+(db.fictional ? 'Fictional exercise' : 'For review')+
    '\nKeep the decision open. Confirm the current terms and requirements with Legal before proceeding.' :
    cap ? businessDraft(run) : businessOptions(run))+
    '\nThis comparison is for discussion. Confirm the chosen approach and conditions with the business owner.\nLegal information, not legal advice.'
  return {card,note,business}
}

function validLegacy(row) {
  for (const k of ['scenario_name','risk_type','bottom_line','top_mitigation']) textField(row?.[k],k)
  dateField(row.date,'date')
  check(['LOW','MEDIUM','HIGH','CRITICAL'].includes(row.consensus_tier),'tier')
  check(['High','Medium','Low'].includes(row.qa_confidence) && ['full','quick'].includes(row.mode),'confidence or mode')
  for (const k of ['V','D','E','A']) check(Number.isInteger(row.scores?.[k]) && row.scores[k]>=1 && row.scores[k]<=10,'scores.'+k)
  for (const k of ['f1','f2','f3']) check(Number.isFinite(row.formula_scores?.[k]),'formula_scores.'+k)
  for (const k of ['damage_range','expected_exposure']) {
    const range = row[k]
    check(Number.isFinite(range?.low) && Number.isFinite(range.high) && range.low >= 0 && range.high >= range.low,k)
  }
}

function canonical(item) {
  if (!item || typeof item !== 'object') return JSON.stringify(item)
  return JSON.stringify(Object.keys(item).sort().map(k => [k,canonical(item[k])]))
}

export function reconcile(db,rows) {
  check(Array.isArray(rows),'legacy','supply the original v2 array')
  return rows.map((row,i) => {
    const result = {row:i+1}
    try {
      validLegacy(row)
      const key = r => JSON.stringify([r.date,r.scenario_name.trim().toLowerCase(),r.risk_type.trim().toLowerCase()])
      const prior = db.legacy.find(r => key(r) === key(row))
      if (prior) {
        check(canonical(prior) === canonical(row),'legacy','conflicting row for the same scenario, type and date')
        return {...result,status:'skipped',reason:'Already imported'}
      }
      db.legacy.push(row)
      return {...result,status:'accepted',reason:'Historical estimate only'}
    } catch (e) {
      return {...result,status:'rejected',reason:e.message}
    }
  })
}

// Normalize a supplied position export. Review evidence is supplied by a person,
// never inferred from a status label, account name or commit.
export function positionSource(handoff,on) {
  shape(handoff,['destination','id','version','previous','jurisdiction','effective','position','reviewEvidence'],'position import')
  const {destination,id,version,previous,jurisdiction,effective,position:p,reviewEvidence} = handoff
  check(['git','notion'].includes(destination),'destination')
  check(p && ['Past decision','House position'].includes(p.kind),'position.kind')
  check(['Approved','Proposed'].includes(p.status) && !p.replaced_by,'position.status','follow the current record')
  for (const k of ['title','question','answer']) textField(p[k],'position.'+k)
  if (p.re_check_by) {
    dateField(p.re_check_by,'re_check_by')
    check(p.re_check_by >= on,'re_check_by','obtain a current review before importing')
  }
  if (p.status === 'Approved') textField(reviewEvidence,'reviewEvidence')
  return {destination,id,version,previous,jurisdiction,effective,kind:'position',
    state:p.status === 'Approved' ? 'verified' : 'proposal',
    summary:[p.kind,p.title,p.question,p.answer,p.conditions,reviewEvidence].filter(Boolean).join(' · ')}
}
