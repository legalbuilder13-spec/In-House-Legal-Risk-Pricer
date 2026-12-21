import { mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { compare, legalBrief, businessDraft } from '../engine/cap.mjs'

import { businessOptions, changes } from '../engine/options.mjs'
import { analyze, legalAnalysis } from '../engine/advanced.mjs'
import { intake, researchPlan } from '../engine/research.mjs'

const root = fileURLToPath(new URL('../',import.meta.url))
const read = name => readFile(join(root,name),'utf8')

export async function render(input) {
  const multi = input.type === 'options'
  const name = multi ? 'options' : 'decision'
  // The offline report embeds the same calculation modules as the CLI.
  const [template, ui] = await Promise.all([read('templates/'+name+'.html'),read('templates/'+name+'.js')])
  const modules = multi ? ['research','options','events','simulation','advanced'] : ['cap']
  const engine = (await Promise.all(modules.map(name => read('engine/'+name+'.mjs'))))
    .map(source => source.replace(/^import .* from '\.\/.*\.mjs'$/gm,'')).join('\n')
  const packet = JSON.stringify(input).replaceAll('<','\\u003c')
  return template.replace('SHARED_ENGINE',() => engine)
    .replace('REPORT_UI',() => ui).replace('INPUT_JSON',() => packet)
}

export async function generate(input, destination, previous) {
  const multi = input?.type === 'options'
  const result = multi ? analyze(input) : compare(input)
  if (previous !== undefined && !multi) throw new Error('Refresh requires an options packet.')
  if (!input.fictional && !destination) throw new Error('Select a private output folder outside the repository.')
  const dir = resolve(destination || join(root,'../outputs'))
  const files = {
    'analysis.json': JSON.stringify(result,null,2),
    'legal-brief.txt': multi ? legalAnalysis(result) : legalBrief(result),
    'business-draft.txt': multi ? businessOptions(result) : businessDraft(result),
    'decision.html': await render(input)
  }
  if (multi) {
    files['evidence.json'] = JSON.stringify({scope:input.scope,coverage:result.coverage,
      sources:input.sources,plan:result.research},null,2)
    if (previous !== undefined) files['changes.json'] = JSON.stringify(changes(previous,result,analyze(previous)),null,2)
  }
  await mkdir(dir,{recursive:true, mode:0o700})
  if (!input.fictional) {
    const path = await realpath(dir)
    const repo = await realpath(join(root,'..'))
    if (path === repo || path.startsWith(repo + '/')) throw new Error('Save private runs outside the repository.')
  }
  const run = await mkdtemp(join(dir,result.models ? 'release-c-' : multi ? 'release-b-' : 'release-a-'))
  for (const [name,content] of Object.entries(files))
    await writeFile(join(run,name),content + '\n',{mode:0o600,flag:'wx'})
  return run
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const [action,...args] = process.argv.slice(2)
    const load = async file => JSON.parse(await readFile(file,'utf8'))
    if (['intake','research'].includes(action) && args.length === 1) {
      const packet = await load(args[0])
      console.log(JSON.stringify(action === 'intake' ? intake(packet) : researchPlan(packet,'offline',{node:true}),null,2))
    } else if ((action === 'compare' && [1,2].includes(args.length)) ||
               (action === 'refresh' && [2,3].includes(args.length))) {
      const previous = action === 'refresh' ? await load(args.shift()) : undefined
      const run = await generate(await load(args[0]),args[1],previous)
      console.log('Saved a new draft in ' + run)
    } else throw new Error('Usage: compare packet [folder] | intake packet | research packet | refresh prior packet [folder]')
  } catch (err) {
    console.error(err instanceof SyntaxError ? 'Invalid JSON input. Check the file.' : err.message)
    process.exitCode = 1
  }
}
