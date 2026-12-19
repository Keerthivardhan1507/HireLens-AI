const $ = id => document.getElementById(id)
const el = (tag, text, cls='') => {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = cls
  return node
}
let results = [], busy = false
const icons={
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 star:'M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1z',
 doc:'M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6 M9 16h5',
 tune:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',
 play:'M5 3v18l15-9z',plus:'M5 12h14M12 5v14',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 0-1 2M12 17v.2',
 brief:'M2 7h20v14H2z M8 7V3h8v4M2 12q10 4 20 0 M12 13v3',
 upload:'M12 16V3m-6 6 6-6 6 6M3 15v6h18v-6',
 users:'M15 21v-2q0-5-6-5t-6 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4q6 3 0 7M18 15q4 1 3 6',
 alert:'M12 3 2 21h20zM12 10v4m0 3v.1',
 chart:'M4 20v-7m7 7V4m7 16V9',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6'
}
function icon(key){
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg')
  s.setAttribute('viewBox','0 0 24 24')
  s.setAttribute('aria-hidden','true')
  const path=document.createElementNS(s.namespaceURI,'path')
  path.setAttribute('d',icons[key])
  s.append(path)
  return s
}
document.querySelectorAll('[data-i]').forEach(n=>n.prepend(icon(n.dataset.i)))
let view='matches', sample=true, draft=false
const say=msg=>{ $('status').textContent=$('feedback').textContent=msg }
function lock(value){
  busy=value
  document.querySelectorAll('#setup input,#setup textarea,#setup button:not([data-close]),#new,#demo').forEach(n=>n.disabled=value)
}
function tab(post,short=false){
  view=post?'post':short?'short':'matches'
  $('pool').hidden=post
  $('ad').hidden=!post
  $('heading').textContent=short?'Shortlist':'Candidates'
  $('crumb').textContent=post?'Job posting':short?'Shortlist':'Overview'
  for(const id of ['matches','post','short'])$(id).classList.toggle('active',view===id)
  $('search').value=''
  render()
}
$('matches').onclick=()=>tab(false)
$('short').onclick=()=>tab(false,true)
$('post').onclick=()=>tab(true)
$('help').onclick=$('guide').onclick=()=>$('info').showModal()
document.querySelectorAll('[data-close]').forEach(n=>n.onclick=()=>n.closest('dialog').close())
function openSetup(upload=false){
  $('setup').showModal()
  $('setup').scrollTop=upload?$('setup').scrollHeight:0
}
$('edit').onclick=()=>openSetup()
$('upload').onclick=()=>openSetup(true)
$('new').onclick=()=>{
  if(!replace())return
  results=[];sample=false;draft=true
  $('title').textContent='New role'
  $('sample').hidden=$('upload').hidden=$('rubric').hidden=true
  $('jd').value=$('files').value=$('copytext').value=''
  $('channels').replaceChildren()
  $('weights').replaceChildren()
  $('hint').textContent='Open role settings to analyze a job description.'
  say('');tab(false);openSetup()
}
function display(r){return $('blind').checked?'Candidate '+r.num:r.name}
function report(r){
  $('person').textContent=display(r)
  const target=$('report')
  target.replaceChildren()
  if(r.error)target.append(el('p',r.error))
  else{
    target.append(el('p',score(r)==null?'Set weights':score(r)+'% weighted coverage'))
    for(const e of r.evidence){
      if(!weight(e.id))continue
      const a=el('article','')
      a.append(el('b',fields()[e.id].firstChild.value+' · '+e.status))
      if(e.quote)a.append(el('blockquote',e.quote))
      a.append(el('p',e.reason))
      target.append(a)
    }
    target.append(el('h3','Interview question'),el('p',r.question))
  }
  $('drawer').showModal()
}
function render(){
  const good=results.filter(r=>!r.error)
  const saved=good.filter(r=>r.saved).length
  const values=good.map(score).filter(v=>v!=null)
  const avg=values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length):null
  $('count').textContent=good.length
  $('errors').textContent=results.length-good.length
  $('saved').textContent=$('badge').textContent=saved
  $('avg').textContent=avg==null?'—':avg+'%'
  const total=results.length||1
  for(const [id,v] of Object.entries({done:good.length/total,selected:saved/total,flagged:(results.length-good.length)/total,average:avg/100}))
    $(id).style.width=v*100+'%'
  const rows=$('rows')
  rows.replaceChildren()
  const q=$('search').value.trim().toLowerCase()
  const list=results.filter(r=>(view!=='short'||r.saved)&&display(r).toLowerCase().includes(q))
  const order=$('sort').value
  list.sort((a,b)=>order==='name'?display(a).localeCompare(display(b)):
    a.error||b.error?Number(!!a.error)-Number(!!b.error):(score(b)-score(a))*(order==='low'?-1:1))
  if(!list.length)rows.append(el('p',q?'No matching candidates.':draft?'Open role settings to get started.':view==='short'?'Star a candidate to add them here.':'Upload resumes to begin reviewing.','empty'))
  for(const r of list){
    const row=el('div','','row')
    const who=el('button','','who')
    const initials=$('blind').checked?'C'+r.num:r.name.split(/[ ._-]+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()
    who.append(el('span',initials,'avatar tone'+r.num%5),el('b',display(r)))
    who.onclick=()=>report(r)
    const n=r.error?null:score(r)
    const coverage=el('div',n==null?'—':n+'%','coverage')
    if(n!=null){
      const bar=el('div','','track'),fill=el('i','')
      fill.style.width=n+'%'
      bar.append(fill);coverage.append(bar)
    }
    const active=r.error?[]:r.evidence.filter(e=>weight(e.id))
    const skills=el('span',active.length?active.filter(e=>e.status==='demonstrated').length+' of '+active.length:'—','skills')
    const state=el('span',r.error?'Check file':r.saved?'Shortlisted':'Reviewed','pill '+(r.error?'warn':r.saved?'green':''))
    const mark=el('button','',r.saved?'marked':'mark')
    mark.append(icon('star'))
    mark.disabled=!!r.error
    mark.title=(r.saved?'Remove from shortlist: ':'Shortlist: ')+display(r)
    mark.setAttribute('aria-label',mark.title)
    mark.setAttribute('aria-pressed',!!r.saved)
    mark.onclick=()=>{r.saved=!r.saved;render()}
    row.append(who,coverage,skills,state,mark)
    rows.append(row)
  }
}
$('blind').onchange=()=>{$('search').value='';render()}
$('search').oninput=$('sort').onchange=render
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
function load(role) {
  $('files').value=''
  $('sample').hidden=!sample
  $('fileinfo').textContent='PDF, DOCX or TXT · 4 MB per file'
  $('title').textContent=role.title
  $('hint').textContent='Review the criteria, screen a batch and open each candidate’s evidence.'
  $('weights').replaceChildren()
  role.criteria.forEach(c=>add(c))
  $('copytext').value=role.posting
  $('channels').replaceChildren(...role.channels.map(c=>el('article',c)))
  $('rubric').hidden=false
  $('upload').hidden=false;draft=false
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
const replace=()=>sample||!results.length||confirm('Replace the current results and shortlist?')
$('generate').onclick=async()=>{
  const jd=$('jd').value.trim()
  if(jd.length<15)return say('Enter at least 15 characters.')
  if(!replace())return
  lock(true);say('Analyzing job description…')
  try{
    const role=await api('/role',{headers:{'Content-Type':'application/json'},body:JSON.stringify({jd})});sample=false;load(role)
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
  sample=false;$('sample').hidden=true;results=[];lock(true);tab(false);$('upload').hidden=false;draft=false;render()
  try{
    for(const file of files){
      const r={name:file.name,num:results.length+1}
      say('Screening '+r.num+' of '+files.length+'…')
      const body=new FormData()
      body.append('file',file)
      active.forEach(f=>body.append('criteria',f.firstChild.value.trim()))
      try{
        if(file.size>4000000)throw Error('File exceeds 4 MB.')
        Object.assign(r,await api('/review',{body}))
      }catch(e){r.error=e.message}
      results.push(r);render()
    }
    $('setup').close();say('Batch complete. Review any flagged files manually.')
  }finally{lock(false)}
}
$('demo').onclick=()=>{
  if(!replace())return
  sample=true;$('jd').value='Python developer building REST APIs with FastAPI and SQL. Write automated tests. Remote within India.'
  const criteria=['Python','FastAPI','SQL','Automated tests']
  load({title:'Python Developer',criteria,posting:'Python Developer | Remote within India\n\nBuild REST APIs with Python and FastAPI, work with SQL and write automated tests.',channels:['LinkedIn · Reach developers with backend engineering experience.','Naukri · Focus the search on Python developers in India.']})
  const quotes=['Built Python services for order processing.','Implemented REST endpoints with FastAPI.','Optimized SQL queries for reporting.','Wrote automated tests for checkout failures.']
  results=['2222','2212','2121','2022','2111','1110'].map((codes,i)=>({
    name:['Asha Rao','Dev Patel','Mira Das','Arjun Shah','Leah Roy','Sam Lee'][i],saved:i===0||i===2,num:i+1,
    question:['How did you simulate checkout failures?','How would you migrate an endpoint to FastAPI?','How would you test an API timeout?'][i%3],
    evidence:[...codes].map((code,id)=>({id,status:['unverified','mentioned','demonstrated'][code],quote:['',criteria[id],quotes[id]][code],reason:['No supporting excerpt.','Listed as a skill.','Describes a specific task.'][code]}))
  }))
  render();say('')
}
$('demo').click()


const sidebar=document.querySelector('aside')
sidebar.addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(!button)return
  const expanded=button===$('menu')&&!sidebar.classList.contains('open')
  sidebar.classList.toggle('open',expanded)
  $('menu').setAttribute('aria-expanded',expanded)
})

