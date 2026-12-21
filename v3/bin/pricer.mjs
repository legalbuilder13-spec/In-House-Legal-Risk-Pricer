import { mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { compare, legalBrief, businessDraft } from '../engine/cap.mjs'

const root = fileURLToPath(new URL('../',import.meta.url))
const read = name => readFile(join(root,name),'utf8')

export async function render(input) {
  const [template, engine, ui] = await Promise.all([
    read('templates/decision.html'), read('engine/cap.mjs'), read('templates/decision.js')
  ])
  const packet = JSON.stringify(input).replaceAll('<','\\u003c')
  return template.replace('SHARED_ENGINE',() => engine)
    .replace('REPORT_UI',() => ui).replace('INPUT_JSON',() => packet)
}

export async function generate(input, destination) {
  const result = compare(input)
  if (!input.fictional && !destination) throw new Error('Select a private output folder outside the repository.')
  const dir = resolve(destination || join(root,'../outputs'))
  const files = {
    'analysis.json': JSON.stringify(result,null,2),
    'legal-brief.txt': legalBrief(result),
    'business-draft.txt': businessDraft(result),
    'decision.html': await render(input)
  }
  await mkdir(dir,{recursive:true, mode:0o700})
  if (!input.fictional) {
    const path = await realpath(dir)
    const repo = await realpath(join(root,'..'))
    if (path === repo || path.startsWith(repo + '/')) throw new Error('Save private runs outside the repository.')
  }
  const run = await mkdtemp(join(dir,'release-a-'))
  for (const [name,content] of Object.entries(files))
    await writeFile(join(run,name),content + '\n',{mode:0o600,flag:'wx'})
  return run
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const [action,input,destination,...rest] = process.argv.slice(2)
    if (action !== 'compare' || !input || rest.length)
      throw new Error('Usage: node bin/pricer.mjs compare examples/cap.json [output-folder]')
    const packet = JSON.parse(await readFile(input,'utf8'))
    const run = await generate(packet,destination)
    console.log('Saved a new draft in ' + run)
  } catch (err) {
    console.error(err instanceof SyntaxError ? 'Invalid JSON input. Check the file.' : err.message)
    process.exitCode = 1
  }
}
