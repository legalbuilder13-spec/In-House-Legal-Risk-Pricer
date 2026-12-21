// Synthetic records only. This demo never reads an existing register or a connected service.
import { readFile } from 'node:fs/promises'

export const example = async id => JSON.parse(await readFile(new URL('../examples/'+id+'.json',import.meta.url)))
export const policy = {destination:'git',id:'cap-policy',version:'one',previous:null,kind:'policy',
  jurisdiction:'Fictional East',state:'verified',effective:'2025-01-01',summary:'Review any exception above the negotiated cap.'}
export const update = {...policy,version:'two',previous:'one',effective:'2026-04-01',
  summary:'A material increase in exposure now triggers a separate review of available coverage.'}
export const failed = {...policy,state:'failed',version:null,effective:null,summary:'The next capture was unavailable. Check the policy file.'}
export const sources = (...records) => ({action:'sources',records})
export const batch = (asOf,...actions) => ({fictional:true,asOf,actions})
export function save(input,start,selected,shock = null,links = []) {
  const f = {start,end:(Number(start.slice(0,4))+1)+start.slice(4),option:selected,cohort:'Renewals',
    event:'One covered loss',basis:'Fictional benchmark. No measured frequency.',bps:1000,shock}
  return {action:'save',input,edits:{},product:'Scheduling',controls:['Vendor review'],forecast:f,
    links:links.map(({id,version,destination,jurisdiction}) => ({id,version,destination,jurisdiction}))}
}
export function decision(id,on,version = 1,option = 'lower') {
  return {action:'choose',id,version,option,by:'Fictional owner',role:'Business lead',on,
    why:'Keep the downside within the supplied operating limits.',facts:'One covered incident in the exercise.',
    limits:'This decision applies only to the stated design and period.',conditions:'Verify the control before launch.',
    record:'Fictional meeting record',opposing:'The alternative may earn additional margin.',
    reviewOn:on.slice(0,4)+'-12-31'}
}
export async function demoBatches() {
  const cap = await example('cap')
  const make = (id,start,shock) => save({...cap,id,asOf:start,jurisdiction:policy.jurisdiction,
    question:'Which cap should we accept for '+id+'?',probabilityPct:10,
    basis:{...cap.basis,probability:'Fictional annual rate of 10% for one loss.'}},start,'lower',shock,shock ? [policy] : [])
  const initial = [sources(policy)]
  const past = '2025-01-01'
  const today = '2026-01-01'
  const close = []
  for (let i=1;i<=15;i++) {
    const id = 'renewal-'+String(i).padStart(2,'0')
    initial.push(make(id,past,null),decision(id,past))
    if (i<=10) close.push({action:'observe',id,version:1,state:'complete',on:today,occurred:i===1,
      cost:i===1 ? 100000000 : 0,note:'Fictional complete 12-month file.'})
  }
  const start = [make('north',today,'Shared outage'),decision('north',today),
    make('north',today,'Shared outage'),decision('north',today,2),
    make('south',today,'Shared outage'),decision('south',today)]
  const changed = make('north',today,'Shared outage')
  changed.input.revision = 2
  changed.input.extraMarginCents = 24000000
  changed.input.basis.margin = 'Changed fictional offer of $240,000 in net incremental margin.'
  changed.forecast = null
  const history = {action:'legacy',rows:await example('history')}
  return [batch(past,...initial),batch(today,...close,...start,history),
    batch('2026-03-01',history,changed,sources(update)),
    batch('2026-04-02',sources(update),sources(failed),{action:'restore',id:'north',version:2})]
}
