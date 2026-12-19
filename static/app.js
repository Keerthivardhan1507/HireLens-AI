const $ = id => document.getElementById(id)
const el = (tag, text, cls='') => {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = cls
  return node
}
let results = [], busy = false
const say = msg => $('status').textContent = msg
function lock(value) {
  busy = value
  document.querySelectorAll('section:first-child input, section:first-child button, #jd, #demo').forEach(n => n.disabled=value)
}
function tab(post) {
  $('pool').hidden = post
  $('ad').hidden = !post
  $('matches').classList.toggle('active', !post)
  $('post').classList.toggle('active', post)
}
$('matches').onclick = () => tab(false)
$('post').onclick = () => tab(true)
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('copytext').value); say('Posting copied.') }
  catch { $('copytext').select(); say('Press Ctrl+C to copy.') }
}
const fields = () => [...$('weights').children]
function add(label='', weight=10) {
  if(fields().length>=8) return say('Maximum eight criteria. Clear a label to exclude it.')
  const row=el('div','','weight'), name=el('input',''), w=el('input','')
  name.value=label
  name.placeholder='Requirement'
  name.setAttribute('aria-label','Criterion')
  w.type='number'; w.min=0; w.max=100; w.value=weight
  w.setAttribute('aria-label','Weight')
  name.onchange=()=>{ results=[]; render(); say('Criteria changed. Screen again.') }
  w.oninput=render
  row.append(name,w)
  $('weights').append(row)
}
$('add').onclick=()=>add()
const weight = i => Math.max(0,Math.min(100,Number(fields()[i].lastChild.value)||0))
function score(r) {
  let total=0, points=0
  for(const e of r.evidence){
    total+=weight(e.id)
    points+=weight(e.id)*({demonstrated:1,mentioned:.5,unverified:0}[e.status])
  }
  return total ? Math.round(100*points/total) : null
}
function render() {
  const rows=$('rows')
  rows.replaceChildren()
  $('errors').textContent=results.filter(r=>r.error).length
  $('count').textContent=results.filter(r=>!r.error).length
  $('saved').textContent=results.filter(r=>r.saved).length
  const list=results.filter(r=>!$('only').checked||r.saved)
  const rank=r=>r.error?-1:score(r)
  list.sort((a,b)=>rank(b)-rank(a))
  if(!list.length) {
    const empty=el('div','','empty')
    empty.append(el('i','◒'),el('h2', $('only').checked?'No shortlisted candidates':'Your review queue is empty'),
      el('p','Load the sample role to explore the workflow, or screen your own files.'))
    rows.append(empty)
    return
  }
  rows.append(el('p','Weighted coverage · demonstrated 100%, mentioned 50%, unverified 0%. Verify excerpts before deciding.'))
  for(const r of list){
    const row=el('div','','row')
    rows.append(row)
    row.append(el('b',$('blind').checked?'Candidate '+r.num:r.name))
    if(r.error){row.append(el('p',r.error)); continue}
    const mark=el('button',r.saved?'✓ Shortlisted':'+ Shortlist',r.saved?'active':'')
    mark.onclick=()=>{r.saved=!r.saved;render()}
    const details=el('details','')
    details.append(el('summary','View evidence & interview question ↓'))
    for(const e of r.evidence){
      if(!weight(e.id))continue
      const card=el('article','')
      card.append(el('b',fields()[e.id].firstChild.value+' · '+e.status))
      if(e.quote)card.append(el('blockquote',e.quote))
      card.append(el('p',e.reason))
      details.append(card)
    }
    details.append(el('b','Ask at interview'),el('p',r.question))
    row.append(el('span',score(r)==null?'Set weights':score(r)+'% coverage','score'),mark,details)
  }
}
$('only').onchange=$('blind').onchange=render
function load(role) {
  $('title').textContent=role.title
  $('hint').textContent='Review the criteria, screen a batch and open each candidate’s evidence.'
  $('weights').replaceChildren()
  role.criteria.forEach(c=>add(c))
  $('copytext').value=role.posting
  $('channels').replaceChildren(...role.channels.map(c=>el('article',c)))
  $('rubric').hidden=false
  $('only').checked=false
  results=[]
  tab(false)
  render()
}
async function api(url,options){
  const res=await fetch(url,{method:'POST',...options})
  const data=await res.json()
  if(!res.ok)throw Error(typeof data.detail==='string'?data.detail:'Check input length and format.')
  return data
}
const replace=()=>!results.length||confirm('Replace the current results and shortlist?')
$('generate').onclick=async()=>{
  const jd=$('jd').value.trim()
  if(jd.length<15)return say('Enter at least 15 characters.')
  if(!replace())return
  lock(true);say('Analyzing job description…')
  try{
    load(await api('/role',{headers:{'Content-Type':'application/json'},body:JSON.stringify({jd})}))
    say('Review the extracted criteria and posting for accuracy.')
  }catch(e){say(e.message)}finally{lock(false)}
}
$('jd').oninput=()=>say('Analyze again to apply your revised brief.')
$('files').onchange=()=>say($('files').files.length+' files selected.')
$('run').onclick=async()=>{
  const files=[...$('files').files]
  if(!files.length||files.length>10)return say('Select 1–10 files.')
  const active=fields().filter((f,i)=>f.firstChild.value.trim()&&weight(i))
  if(!active.length)return say('Give at least one criterion a positive weight.')
  if(!replace())return
  $('weights').replaceChildren(...active)
  results=[];lock(true);tab(false);$('only').checked=false;render()
  try{
    for(const file of files){
      const r={name:file.name,num:results.length+1}
      say('Screening '+r.num+' of '+files.length+'…')
      const body=new FormData()
      body.append('file',file)
      active.forEach(f=>body.append('criteria',f.firstChild.value.trim()))
      try{
        if(file.size>5000000)throw Error('File exceeds 5 MB.')
        Object.assign(r,await api('/review',{body}))
      }catch(e){r.error=e.message}
      results.push(r);render()
    }
    say('Batch complete. Review any flagged files manually.')
  }finally{lock(false)}
}
$('demo').onclick=()=>{
  if(!replace())return
  $('jd').value='Python developer building REST APIs with FastAPI and SQL. Write automated tests. Remote within India.'
  const criteria=['Python','FastAPI','SQL','Automated tests']
  load({title:'Python Developer · Sample',criteria,posting:'Python Developer | Remote within India\n\nBuild REST APIs with Python and FastAPI, work with SQL and write automated tests.',channels:['LinkedIn · Reach developers with backend engineering experience.','Naukri · Focus the search on Python developers in India.']})
  const quotes=['Built Python services for order processing.','Implemented REST endpoints with FastAPI.','Optimized SQL queries for reporting.','Wrote automated tests for checkout failures.']
  results=['2222','2022','1110'].map((codes,i)=>({
    name:['Asha · Sample','Dev · Sample','Sam · Sample'][i],num:i+1,
    question:['How did you simulate checkout failures?','How would you migrate an endpoint to FastAPI?','How would you test an API timeout?'][i],
    evidence:[...codes].map((code,id)=>({id,status:['unverified','mentioned','demonstrated'][code],quote:['',criteria[id],quotes[id]][code],reason:['No supporting excerpt.','Listed as a skill.','Describes a specific task.'][code]}))
  }))
  render();say('Synthetic sample results. No API requests made.')
}
render()
