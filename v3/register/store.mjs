import { createHash, randomUUID } from 'node:crypto'
import { join, resolve, relative, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import { link, mkdir, readFile, readdir, realpath, unlink, writeFile, mkdtemp, lstat } from 'node:fs/promises'
import { check } from '../engine/research.mjs'
import { preview } from './history.mjs'
import { portfolio } from './portfolio.mjs'

const repo = fileURLToPath(new URL('../../',import.meta.url))
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const name = generation => 'register-'+String(generation).padStart(8,'0')+'.json'
const inside = (base,path) => {
  const rel = relative(base,path)
  return !isAbsolute(rel) && rel !== '..' && !rel.startsWith('../')
}

async function location(dir,fictional) {
  const base = await realpath(repo)
  const path = resolve(dir)
  let parent = path
  for (;;) {
    try {
      const actual = resolve(await realpath(parent),relative(parent,path))
      check(!inside(base,actual) || (fictional && inside(join(base,'outputs'),actual)),
        'register','use a private directory outside the checkout. Only fictional runs can use outputs.')
      return actual
    } catch (e) {
      if (e.code !== 'ENOENT' || parent === resolve(parent,'..')) throw e
      parent = resolve(parent,'..')
    }
  }
}

export async function load(dir) {
  let files
  try { files = await readdir(dir) } catch (e) {
    if (e.code === 'ENOENT') return null
    throw e
  }
  const logs = files.filter(f => /^register-\d{8}\.json$/.test(f)).sort()
  check(logs.length || files.length === 0,'register','start with an empty folder')
  let prior = null
  for (const [i,file] of logs.entries()) {
    const path = join(dir,file)
    check(file === name(i+1) && (await lstat(path)).isFile(),'register','missing or invalid generation')
    const {db,parent,digest} = JSON.parse(await readFile(path,'utf8'))
    check(db?.format === 'register-d.1' && db.generation === i+1 && parent === (prior?.digest ?? null) &&
      hash({parent,db}) === digest,'register','history changed. Recover the intact backup.')
    prior = {db,digest}
  }
  if (prior) await location(dir,prior.db.fictional)
  return prior
}

export async function plan(dir,batch) {
  const path = await location(dir,batch.fictional === true)
  const previous = await load(path)
  if (!batch.fictional) check(batch.asOf <= new Date().toISOString().slice(0,10),
    'asOf','do not record future observations in a private register')
  const {db,results} = preview(previous?.db,batch)
  const parent = previous?.digest ?? null
  const digest = hash({parent,db})
  const report = portfolio(db)
  return {path,db,parent,digest,summary:{path,generation:db.generation,results,review:report.review,
    active:report.active.length,token:hash({path,digest,batch})}}
}

// The destination name can be created only once, even with simultaneous writers.
export async function apply(dir,batch,token) {
  const {path,db,parent,digest,summary} = await plan(dir,batch)
  check(token === summary.token,'preview','input or register changed. Preview again.')
  await mkdir(path,{recursive:true,mode:0o700})
  check(await realpath(path) === path,'register','destination changed')
  const tmp = join(path,'.pending-'+randomUUID())
  await writeFile(tmp,JSON.stringify({parent,db,digest}),{flag:'wx',mode:0o600,flush:true})
  try { await link(tmp,join(path,name(db.generation))) }
  finally { await unlink(tmp) }
  return summary
}

export async function output(dir,files) {
  const current = await load(dir)
  check(current,'register','no saved versions')
  const destination = await mkdtemp(join(dir,'review-'))
  for (const [file,content] of Object.entries(files))
    await writeFile(join(destination,file),content,{flag:'wx',mode:0o600})
  return destination
}
