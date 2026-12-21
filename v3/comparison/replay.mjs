// Offline comparison against the exact v2 template, without launching research agents.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runInNewContext } from 'node:vm'
import { compare, legalBrief } from '../engine/cap.mjs'

export const baseline = 'b6d113ec4889dfdb1e93073e020158ef18909046'
const cwd = fileURLToPath(new URL('../../',import.meta.url))
const git = (...args) => execFileSync('git',args,{cwd,encoding:'utf8'})
const example = name => JSON.parse(readFileSync(new URL('../examples/'+name+'.json',import.meta.url),'utf8'))

export function replay() {
  const packet = example('legacy')
  const candidate = compare(packet)
  const template = git('show',baseline + ':templates/report.html')
  function between(start, end) {
    const from = template.indexOf(start)
    const to = template.indexOf(end,from)
    if (from < 0 || to <= from) throw new Error('Missing v2 report calculation')
    return template.slice(from,to)
  }
  const code = [
    between('function computeFromDeltas(', 'function sumDeltas('),
    between('function tierOf(', 'function tierColor('),
    'const res = computeFromDeltas(0,0,0,0,0,0)',
    between('const ts = [tierOf(res.f1)', 'const consEl ='),
    '({ scores:[res.f1,res.f2,res.f3], consensus, exposure:res.exposure })'
  ].join(';\n')
  const old = runInNewContext(code,{ORIGINAL:packet},{timeout:1000})
  const v2 = {scores:[...old.scores],consensus:old.consensus,
    displayedExposureUSD:[Math.round(old.exposure.low),Math.round(old.exposure.high)]}
  return {baseline, packet, v2, candidate}
}

export function report() {
  const {v2,candidate} = replay()
  const cap = example('cap')
  const rows = [
    ['Lower cap available',{}],
    ['Higher loss',{lossCents:600000000}],
    ['Lower cap unavailable',{baseline:'walk'}],
    ['Unresolved carve-out',{coverage:'disputed'}]
  ].map(([name,patch]) => {
    const run = compare({...cap,...patch})
    return '| '+[name,run.status,run.paths.map(p => p.breakEvenPct === null ? 'none' : p.breakEvenPct + '%').join(' / ')].join(' | ')+' |'
  })
  return [
    '# Release A comparison', '',
    'Baseline commit ['+baseline+'](https://github.com/legalbuilder13-spec/In-House-Legal-Risk-Pricer/tree/'+baseline+').',
    'Run `node comparison/replay.mjs` from v3 in a clone with this commit. The pinned file inventory is in [baseline.txt](baseline.txt).','',
    '## Same legacy packet', '',
    'Both calculations receive [the same fictional scores and damage range](../examples/legacy.json).',
    'The replay extracts the original score, tier and consensus functions from Git and runs them with zero mitigation changes.',
    'Scores are 9 for vulnerability, 2 for detection, 2 for enforcement and 6 for adverse outcome. Damage is $10M–$20M.','',
    '| Output | v2 report calculation | Release A |','|---|---|---|',
    '| Formula scores | '+v2.scores.join(', ')+' | No conversion from scores |',
    '| Consensus | '+v2.consensus+' | Hold for review |',
    '| Estimated loss | '+v2.displayedExposureUSD.map(v => '$'+v.toLocaleString('en-US')).join('–')+' | Unknown |','',
    '### Candidate response','','~~~text',legalBrief(candidate),'~~~','',
    '## Separate commercial demonstration','',
    'The v2 report requires ratings. The commercial packet supplies dollar terms and no ratings, so only the candidate runs here.',
    'The input is [cap.json](../examples/cap.json), with one change per row after the first. The last row shows capped and uncapped cases in order.','',
    '| Scenario | Status | Break-even annual chance |','|---|---|---|',...rows,'',
    'These are arithmetic and missing-data checks. Neither the full v2 agent workflow nor a blind legal-quality evaluation ran. No measured improvement in forecast accuracy is claimed.',''
  ].join('\n')
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) process.stdout.write(report())
