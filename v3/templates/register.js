const $ = id => document.getElementById(id)
const {db,report:r} = JSON.parse($('packet').textContent)
const panel = $('panel')
const usd = n => n == null ? 'Unknown' : new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',
  minimumFractionDigits:n%100 ? 2 : 0}).format(n/100)
const pct = n => Number((n*100).toFixed(2))+'%'
const range = a => a?.map(usd).join(' – ') ?? 'Unknown'
function add(parent,tag,value,cls) {
  const node = document.createElement(tag)
  if (value !== undefined) node.textContent = value
  if (cls) node.className = cls
  parent.append(node)
  return node
}
function button(parent,text,click,cls) {
  const node = add(parent,'button',text,cls)
  node.onclick = click
  return node
}
function block(title,parent = panel,tag = 'section') {
  const node = add(parent,tag)
  add(node,tag === 'details' ? 'summary' : 'h2',title)
  return node
}
function metric(parent,title,value) {
  const row = add(parent,'div',undefined,'metric')
  add(row,'span',title)
  add(row,'b',value)
}
function select(parent,label,items) {
  const el = add(add(parent,'label',label),'select')
  for (const [key,value] of items) add(el,'option',value).value = key
  return el
}
function download(name,data) {
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href),1000)
}
function openVersion(parent,id,version,label = 'Inspect decision') {
  button(parent,label,() => view('History',id,version))
}
function overview() {
  if (!r.windows.length) add(panel,'p','No active choices in this snapshot. Inspect the history or record a supplied decision.','notice')
  for (const w of r.windows) {
    const hero = add(panel,'div',undefined,'hero')
    const left = add(hero,'div')
    add(left,'p','Annual expected loss','eyebrow')
    add(left,'p',usd(w.expected),'big')
    add(left,'p',w.start+' to '+w.end+' · '+w.count+' active')
    const side = add(hero,'div')
    add(side,'p','Coverage','eyebrow')
    add(side,'p',(w.count-w.unpriced)+' of '+w.count+' priced','big')
    add(side,'p',w.unpriced+' unpriced · '+r.omitted.length+' outside scope · '+w.otherWindows+' in other windows')
    const next = add(hero,'div')
    add(next,'p','Across all windows','eyebrow')
    add(next,'p',r.review.length+' to review','big')
    button(next,'Review source changes →',() => view('Review queue'))
    for (const shock of w.shocks) {
      const node = block(shock.shock+' · Shared exposure')
      add(node,'p',shock.matters.join(' + ')+' lose '+usd(shock.jointLoss)+' together if this event occurs.','notice')
      const bar = add(node,'div',undefined,'bar')
      add(bar,'span').style.width = shock.bps/100+'%'
      add(node,'p',pct(shock.bps/10000)+' assumed chance · '+usd(shock.expected)+' already included for '+
        shock.matters.length+' linked matters. Other causes are outside this scenario.','sub')
    }
    const list = add(panel,'div',undefined,'grid')
    for (const v of r.active.filter(a => a.start === w.start)) {
      const card = block(v.matter,list,'article')
      add(card,'p',v.label+' · Version '+v.version+' · '+v.product,'sub')
      metric(card,'Expected loss',usd(v.expected))
      metric(card,'Severe loss',usd(v.severe))
      add(card,'p',v.owner+' · Review by '+v.reviewOn)
      for (const gap of v.issues) add(card,'p',gap,'warn')
      openVersion(card,v.matter,v.version)
    }
    const details = block('Concentration by jurisdiction, product and control',panel,'details')
    add(details,'p','A matter can have multiple controls. Do not add these groups together.','sub')
    for (const c of w.concentrations) metric(details,c.key+' · '+c.name,usd(c.expected)+' · '+c.count+' matters · '+c.unpriced+' unpriced')
  }
  const excluded = block('What the totals exclude',panel,'details')
  add(excluded,'p',r.alternatives+' unchosen alternatives · '+r.replaced+' previous choices · '+r.legacy+' legacy estimates')
  for (const p of r.pending) openVersion(excluded,p.id,p.version,p.id+' · Unselected draft '+p.version)
  for (const v of r.omitted) metric(excluded,v.id,v.reason)
}
function review() {
  add(panel,'p','Check applicability before changing assumptions. Recorded choices stay in place.','notice')
  if (!r.review.length) add(panel,'p','No linked source changes in the supplied records.')
  for (const item of r.review) {
    const node = block(item.id+' · Version '+item.version)
    add(node,'p',item.owner+' · '+item.action,'sub')
    for (const {phase,prior,next} of item.reasons) {
      const row = add(node,'article')
      add(row,'h3',phase.toUpperCase()+' · '+next.destination+' / '+next.id+' · '+next.jurisdiction)
      add(row,'p',prior.version+' · '+prior.summary)
      add(row,'p',next.version+' · '+next.summary+' · Effective '+(next.effective || 'unconfirmed'),'warn')
    }
    if (item.draft) {
      add(node,'h3','Separate draft '+item.draft)
      add(node,'p','Recorded analysis · '+item.previous)
      add(node,'p','Draft analysis · '+item.proposed)
      if (!item.linkedToUpdate) add(node,'p','This draft does not include every new source version.','warn')
      const changes = block('Changed inputs · '+item.changes.length,node,'details')
      for (const d of item.changes) metric(changes,d.key,JSON.stringify(d.before)+' → '+JSON.stringify(d.after))
      add(node,'p','Expected loss on the recorded option · '+usd(item.before)+' → '+usd(item.after)+
        ' · Change '+usd(item.delta)+'. Verify whether the draft reflects the source change.')
      openVersion(node,item.id,item.draft,'Inspect draft')
    } else add(node,'p','No replacement calculation. Confirm scope and prepare a new draft if needed.')
    openVersion(node,item.id,item.version)
  }
  const gaps = block('Retrieval gaps · '+r.gaps.length)
  for (const g of r.gaps) add(gaps,'p',g.on+' · '+g.destination+' / '+g.id+' · '+g.state+' · '+g.summary,'warn')
  const due = block('Review dates reached · '+r.due.length,panel,'details')
  for (const d of r.due) metric(due,d.id+' · '+d.owner,d.on)
}
function calibration() {
  add(panel,'p','Only fully observed windows count toward the observed rate. Lost follow-up, changed exposure and reporting gaps can bias results. Rates stay unchanged.','notice')
  if (!r.calibration.length) add(panel,'p','No decisions with observation windows.')
  for (const g of r.calibration) {
    const node = block(g.event+' · '+g.cohort)
    const c = g.counts
    add(node,'p',[g.start+' to '+g.end,g.method,g.product,g.jurisdiction,g.option,...g.controls].join(' · '),'sub')
    add(node,'p',c.complete ? g.events+' of '+c.complete+' completed · '+pct(g.events/c.complete) : 'No completed windows','big')
    add(node,'p',c.open+' pending · '+c.lost+' lost to follow-up · '+c.changed+' changed exposures')
    if (g.small) add(node,'p','Small sample. Fewer than 30 completed windows.','warn')
    if (g.common) add(node,'p','Shared cause recorded. No independence-based interval.')
    if (g.interval) add(node,'p','Approximate 95% Wilson interval assuming independent cases · '+g.interval.map(pct).join(' – '))
    if (g.forecastCount) metric(node,'Predicted vs. observed events · '+g.forecastCount+' matched',Number(g.expectedEvents.toFixed(4))+' vs. '+g.matchedEvents)
    if (g.costCount) {
      metric(node,'Expected vs. actual loss · '+g.costCount+' matched',usd(g.expected)+' vs. '+usd(g.realized))
      metric(node,'Expected loss range per case',range(g.expectedRange))
      metric(node,'Actual loss range per case',range(g.realizedRange))
    }
    add(node,'p',(c.complete-g.forecastCount)+' completed cases missing rates · '+(c.complete-g.costCount)+' missing paired costs','sub')
  }
}
function history(id,version) {
  const controls = add(panel,'section',undefined,'fields')
  const ids = [...new Set(db.versions.map(v => v.id))]
  if (!ids.length) return add(controls,'p','No saved assessments.')
  const matter = select(controls,'Matter',ids.map(i => [i,i]))
  matter.value = id ?? ids.at(-1)
  const revisions = db.versions.filter(v => v.id === matter.value).reverse()
  const revision = select(controls,'Saved version',revisions.map(v => [v.version,
    v.version+' · '+(v.choice ? 'Decision' : v.restoredFrom ? 'Restored draft' : 'Draft')+' · '+v.saved]))
  revision.value = version ?? revisions[0].version
  matter.onchange = () => view('History',matter.value)
  revision.onchange = () => view('History',matter.value,Number(revision.value))
  const v = revisions.find(t => t.version === Number(revision.value))
  const x = v.run.input
  const node = block(x.question)
  add(node,'p',[v.id,'Version '+v.version,v.run.method,x.owner,x.jurisdiction].join(' · '),'sub')
  if (v.restoredFrom) add(node,'p','Restored from version '+v.restoredFrom+'. No decision or observations copied.','notice')
  const c = v.choice
  if (c) {
    add(node,'h3',v.exposure.label+' · '+c.by+' · '+c.role+' · '+c.on)
    for (const [label,key] of [['Why','why'],['Facts','facts'],['Conditions','conditions'],['Limits on reuse','limits'],
      ['Opposing view','opposing'],['Original record','record'],['Review by','reviewOn']]) metric(node,label,c[key])
  } else add(node,'p','Draft only. No choice recorded.','warn')
  for (const o of v.options) metric(node,o.label+' · '+o.status,'Expected loss '+usd(o.expected)+' · Severe '+usd(o.severe))
  const rows = add(node,'div',undefined,'row actions')
  button(rows,'Download analysis',() => download('analysis.json',v.run))
  button(rows,'Prepare restore as draft',() => download('restore.json',{fictional:db.fictional,asOf:db.asOf,
    actions:[{action:'restore',id:v.id,version:v.version}]}))
  add(node,'p','Downloads leave the register unchanged. Preview and apply restore.json locally to create a separate draft.','sub')
  const logs = block('Forecast and observations')
  const f = v.forecast
  add(logs,'p',f ? [f.event,f.start+' to '+f.end,f.bps === null ? 'Unknown rate' : pct(f.bps/10000),f.basis].join(' · ') : 'No forecast')
  for (const o of v.observations) add(logs,'p',[o.on,o.state,o.occurred === null ? 'Unknown' : o.occurred ? 'Event' : 'No event',usd(o.cost),o.note].join(' · '))
  if (v.supersededOn) add(logs,'p','Replacement effective '+v.supersededOn)
  if (c && (!v.supersededOn || v.supersededOn > db.asOf)) observationForm(v)
  if (!c && v === revisions[0] && !v.restoredFrom && !v.run.exploratory && f && f.start >= db.asOf &&
      v.options.some(o => o.id === f.option && o.status === 'eligible')) decisionForm(v)
  const evidence = block('Original inputs, version links and results',panel,'details')
  add(evidence,'pre',JSON.stringify(v,null,2))
}
function decisionForm(v) {
  const box = block('Prepare a decision record',panel,'details')
  add(box,'p','Record only a choice actually supplied by the decision owner. This form grants no approval.','notice')
  const form = add(box,'form')
  const grid = add(form,'div',undefined,'fields')
  const option = select(grid,'Confirmed choice',[['','Select the supplied choice'],
    [v.forecast.option,v.options.find(o => o.id === v.forecast.option).label]])
  option.required = true
  const fields = {}
  for (const [key,label] of Object.entries({by:'Decision maker',role:'Role',on:'Decision date',reviewOn:'Review date',
    why:'Rationale',facts:'Key facts',conditions:'Conditions',limits:'Limits on reuse',opposing:'Strongest objection',record:'Original record'})) {
    const date = key === 'on' || key === 'reviewOn'
    const field = add(add(grid,'label',label),date ? 'input' : 'textarea')
    if (date) field.type = 'date'
    field.required = true
    fields[key] = field
  }
  fields.on.min = v.saved
  fields.on.max = v.forecast.start
  fields.on.oninput = () => fields.reviewOn.min = fields.on.value
  add(form,'button','Download decision for preview','primary')
  form.onsubmit = e => {
    e.preventDefault()
    const action = {action:'choose',id:v.id,version:v.version,option:option.value}
    for (const [key,field] of Object.entries(fields)) action[key] = field.value.trim()
    download('decision.json',{fictional:db.fictional,asOf:action.on > db.asOf ? action.on : db.asOf,actions:[action]})
  }
}
function observationForm(v) {
  const box = block('Prepare an observation or correction',panel,'details')
  const form = add(box,'form')
  const fields = add(form,'div',undefined,'fields')
  const state = select(fields,'Follow-up',[['open','Open'],['complete','Fully observed'],['lost','Lost to follow-up'],['changed','Exposure changed']])
  const occurrence = select(fields,'Did the event occur?',[['','Unknown'],['yes','Yes'],['no','No']])
  function input(label,type) {
    const el = add(add(fields,'label',label),'input')
    el.type = type
    return el
  }
  const on = input('Observation date','date')
  on.required = true
  on.min = v.observations.at(-1)?.on ?? v.forecast.start
  const cost = input('Realized loss in USD, if known','number')
  cost.min = 0
  cost.step = '0.01'
  const note = add(add(form,'label','Evidence or correction reason'),'textarea')
  note.required = true
  add(form,'button','Download for local preview','primary')
  const msg = add(form,'p','','sub')
  msg.setAttribute('role','status')
  form.onsubmit = e => {
    e.preventDefault()
    if (state.value === 'complete' && (on.value < v.forecast.end || !occurrence.value)) {
      msg.textContent = 'Confirm an event or non-event after the window ends.'
      return
    }
    download('observation.json',{fictional:db.fictional,asOf:on.value > db.asOf ? on.value : db.asOf,
      actions:[{action:'observe',id:v.id,version:v.version,on:on.value,state:state.value,note:note.value,
        occurred:occurrence.value ? occurrence.value === 'yes' : null,cost:cost.value ? Math.round(Number(cost.value)*100) : null}]})
    msg.textContent = 'Preview the downloaded file locally before saving it to the register.'
  }
}
function imports() {
  add(panel,'p','Legacy estimates stay separate from forecasts, chosen exposures and actual losses.','notice')
  for (const [i,log] of db.imports.entries()) {
    const node = block('Import '+(i+1)+' · '+log.on)
    for (const entry of log.report) metric(node,'Row '+entry.row+' · '+entry.status,entry.reason)
  }
  const records = block('Historical rows · '+db.legacy.length,panel,'details')
  add(records,'pre',JSON.stringify(db.legacy,null,2))
  const sources = block('Imported source versions · '+db.sources.length,panel,'details')
  add(sources,'pre',JSON.stringify(db.sources,null,2))
}

const pages = {Portfolio:overview,'Review queue':review,Outcomes:calibration,History:history,Imports:imports}
const nav = document.querySelector('nav')
function view(name,...args) {
  for (const b of nav.children) b.setAttribute('aria-pressed',String(b.textContent === name))
  panel.replaceChildren()
  pages[name](...args)
  panel.focus({preventScroll:true})
  window.scrollTo(0,0)
}
$('mode').textContent = (db.fictional ? 'Fictional exercise' : 'Private register')+' · Legal only'
$('date').textContent = 'As of '+db.asOf+' · Snapshot '+db.generation
for (const name of Object.keys(pages)) button(nav,name,() => view(name))
view('Portfolio')
