import { readFile, mkdir, mkdtemp } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { check } from '../engine/research.mjs'
import { drafts, positionSource } from '../register/exchange.mjs'
import { portfolio } from '../register/portfolio.mjs'
import { lookup } from '../register/history.mjs'
import { plan, apply, load, output } from '../register/store.mjs'
import { demoBatches } from '../register/demo.mjs'
import { extension } from '../register/extensions.mjs'

const json = x => JSON.stringify(x,null,2)
const read = async path => JSON.parse(await readFile(path,'utf8'))
const root = fileURLToPath(new URL('../',import.meta.url))

export async function dashboard(db) {
  const template = file => readFile(join(root,'templates',file),'utf8')
  const ui = await template('register.js')
  const payload = JSON.stringify({db,report:portfolio(db)}).replaceAll('<','\\u003c')
  return (await template('register.html')).replace('REGISTER_UI',() => ui)
    .replace('REGISTER_DATA',() => payload)
}
async function report(dir,db) {
  return output(dir,{'register.html':await dashboard(db),'portfolio.json':json(portfolio(db)),
    'reconciliation.json':json(db.imports)})
}

export async function demo(parent = join(root,'../outputs')) {
  await mkdir(parent,{recursive:true,mode:0o700})
  const dir = await mkdtemp(join(parent,'release-d-'))
  for (const batch of await demoBatches()) {
    const {summary} = await plan(dir,batch)
    await apply(dir,batch,summary.token)
  }
  const {db} = await load(dir)
  return {dir,report:await report(dir,db)}
}

async function main([action,dir,...args]) {
  if (action === 'demo' && !args.length) return demo(dir && resolve(dir))
  check(dir,'register','specify a register directory')
  if (action === 'extension' && !args.length) return extension(await read(dir))
  if (['import-os','import-v2'].includes(action) && args.length === 2) {
    const [asOf,scope] = args
    check(['fictional','private'].includes(scope),'scope','choose fictional or private')
    const data = await read(dir)
    check(Array.isArray(data),'input','supply a JSON array')
    const item = action === 'import-os' ? {action:'sources',records:data.map(row => positionSource(row,asOf))} :
      {action:'legacy',rows:data}
    return {fictional:scope === 'fictional',asOf,actions:[item]}
  }
  if (action === 'prepare' && args.length === 1) {
    const {input,edits = {}} = await read(dir)
    return {fictional:input.fictional,asOf:args[0],actions:[{action:'save',input,edits,
      product:'',controls:[],links:[],forecast:{event:'',cohort:'',option:'',start:'',end:'',bps:null,basis:'',shock:null}}]}
  }
  if (action === 'preview' && args.length === 1) return (await plan(dir,await read(args[0]))).summary
  if (action === 'apply' && args.length === 2) return apply(dir,await read(args[0]),args[1])
  const current = await load(dir)
  check(current,'register','no saved versions')
  const {db} = current
  if (action === 'report' && !args.length) return {report:await report(dir,db)}
  if (action === 'reopen' && args.length === 2) {
    const v = lookup(db,args[0],Number(args[1]))
    return {snapshot:await output(dir,{'snapshot.json':json(v),'analysis.json':json(v.run)})}
  }
  if (action === 'draft' && args.length === 3) {
    const v = lookup(db,args[0],Number(args[1]))
    const {card,note,business} = drafts(db,v,args[2])
    return {destination:args[2],mode:'Local preview only',
      folder:await output(dir,{'decision-card.json':json(card),'legal-note.txt':note,'business-draft.txt':business})}
  }
  throw new Error('Choose demo, extension, prepare, import-os, import-v2, preview, apply, report, reopen or draft. See REGISTER.md.')
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main(process.argv.slice(2)).then(result => console.log(json(result))).catch(err => {
    console.error(err instanceof SyntaxError ? 'Invalid JSON. Check the supplied file.' : err.message)
    process.exitCode = 1
  })
}
