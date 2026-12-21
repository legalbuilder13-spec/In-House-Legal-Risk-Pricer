import { shape, check, textField, uniqueIds } from '../engine/research.mjs'
import { amount } from '../engine/events.mjs'

export function extension(input) {
  const {type,fictional,months,currency,basis} = input
  const common = ['type','fictional','months','currency','basis']
  check(typeof fictional === 'boolean' && months === 12 && currency === 'USD','scope')
  textField(basis,'basis')
  if (type === 'settlement') {
    shape(input,[...common,'offer','defense','adverse','bps','sunk','restriction'],'settlement')
    for (const k of ['offer','defense','adverse','sunk']) amount(input[k],k)
    if (input.restriction !== null) textField(input.restriction,'restriction')
    const {bps,defense,adverse,offer} = input
    check(bps === null || (Number.isInteger(bps) && bps >= 0 && bps <= 10000),'bps')
    const expected = bps === null ? null : defense+adverse*bps/10000
    return {type,expected,saving:expected === null ? null : expected-offer,excludedSunk:input.sunk,
      next:input.restriction ? 'Escalate nonmonetary restrictions for separate review.' :
        expected === null ? 'Confirm likelihood and timing.' : 'Review nonfinancial terms and cash timing.'}
  }
  check(type === 'budget','type')
  shape(input,[...common,'budget','losses','controls'],'budget')
  amount(input.budget,'budget')
  const ids = uniqueIds(input.losses,'losses')
  check(ids.size <= 100 && uniqueIds(input.controls,'controls').size <= 16,'budget','up to 100 loss items and 16 controls')
  for (const loss of input.losses) {
    shape(loss,['id','avoided'],loss.id)
    amount(loss.avoided,loss.id)
  }
  for (const c of input.controls) {
    shape(c,['id','cost','required','removes'],c.id)
    amount(c.cost,c.id)
    check(typeof c.required === 'boolean' && Array.isArray(c.removes) && c.removes.every(id => ids.has(id)),c.id)
  }
  const required = input.controls.filter(c => c.required)
  const optional = input.controls.filter(c => !c.required)
  const floor = required.reduce((n,c) => n+c.cost,0)
  check(floor <= input.budget,'budget','mandatory controls exceed budget. Escalate the shortfall.')
  const covered = new Set(required.flatMap(c => c.removes))
  const feasible = []
  for (let mask = 0;mask < 2**optional.length;mask++) {
    const selected = optional.filter((_,i) => mask & (1 << i))
    const cost = selected.reduce((n,c) => n+c.cost,0)
    if (cost+floor > input.budget) continue
    const removes = new Set(selected.flatMap(c => c.removes))
    const avoided = input.losses.filter(l => !covered.has(l.id) && removes.has(l.id)).reduce((n,l) => n+l.avoided,0)
    feasible.push({optional:selected.map(c => c.id),spend:floor+cost,avoided,net:avoided-cost})
  }
  feasible.sort((a,b) => b.net-a.net || a.spend-b.spend)
  return {type,required:required.map(c => c.id),floor,feasible,
    leaders:feasible.filter(f => f.net === feasible[0].net),unspent:input.budget-feasible[0].spend}
}
