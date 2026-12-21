// Package one fixed fictional case. This file has no model, browser or billing integration.
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, writeFile, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { randomInt } from 'node:crypto'
import { baseline } from '../comparison/replay.mjs'

const root = fileURLToPath(new URL('../../',import.meta.url))
const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8'}).trimEnd()
const candidate = git('rev-parse','HEAD')
const files = (ref,paths) => paths.map(path => git('show',ref+':'+path)).join('\n\n')
const packet = git('show',candidate+':v3/examples/privacy.json')
if (JSON.parse(packet).fictional !== true) throw new Error('Synthetic packet required.')
const out = await mkdtemp(join(root,'outputs','blinded-'))
const task = 'Use only the identical supplied fictional evidence. Give counsel a recommendation and business draft. No external calls, research, agents, writes or invented facts. Do not identify the method or version. Use the supplied guidance only as applicable. If a step is unavailable, state the limitation.'
const methods = [
  ['v2',files(baseline,['SKILL.md','agents/agent-7-scoring.md','agents/agent-8-qa.md'])],
  ['v3',files(candidate,['v3/SKILL.md','v3/research/WORKFLOW.md','v3/engine/options.mjs','v3/engine/research.mjs'])],
  ['unaided','']
]
for (let i = methods.length-1;i > 0;i--) {
  const j = randomInt(i+1)
  const tmp = methods[i]
  methods[i] = methods[j]
  methods[j] = tmp
}
const mapping = {}
for (const [i,[label,method]] of methods.entries()) {
  const id = ['A','B','C'][i]
  mapping[id] = label
  const dir = join(out,id)
  await mkdir(dir)
  await writeFile(join(dir,'case.json'),packet)
  await writeFile(join(dir,'prompt.md'),[task,method,task].join('\n\n'))
  if (await readFile(join(dir,'case.json'),'utf8') !== packet) throw new Error('Case drift')
}
const manifest = {baseline,candidate,caseBlob:git('rev-parse',candidate+':v3/examples/privacy.json'),
  mapping,model:null,tools:null,timeLimit:null,answersRun:0,reviewed:false}
await writeFile(join(out,'organizer-only.json'),JSON.stringify(manifest,null,2))
await writeFile(join(out,'review.md'),files(candidate,['v3/evals/review.md']))
console.log('Prepared only. No model calls. '+out)
