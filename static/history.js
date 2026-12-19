const historyDialog = $('historyDialog')
async function fetchHistory(path='',options={}){
  const response=await fetch('/history'+path,{cache:'no-store',...options})
  const data=await response.json()
  if(!response.ok)throw Error(typeof data.detail==='string'?data.detail:'Unable to save this review.')
  return data
}
async function refreshHistory(){
  const data=await fetchHistory()
  $('historyMenu').hidden=!data.enabled
  const list=$('historyList')
  list.replaceChildren()
  if(!data.items.length)list.append(el('p','No saved reviews yet.'))
  for(const item of data.items){
    const card=el('article','')
    const open=el('button','Open'), remove=el('button','Delete')
    card.append(el('b',item.role_title),el('p',new Date(item.stamp*1000).toLocaleString()))
    const actions=el('div','','line')
    actions.append(open,remove)
    card.append(actions)
    list.append(card)
    open.onclick=async()=>{
      if(busy||!replace())return
      try{
        const data=await fetchHistory('/'+item.id)
        sample=data.sample
        $('jd').value=data.jd
        load(data)
        fields().forEach((row,i)=>row.lastChild.value=data.weights[i])
        results=data.results
        render()
        historyDialog.close()
        say('Review restored. Save again to keep further changes.')
      }catch(e){$('historyStatus').textContent=e.message}
    }
    remove.onclick=async()=>{
      if(!confirm('Permanently delete this saved copy?'))return
      try{
        await fetchHistory('/'+item.id,{method:'DELETE'})
        await refreshHistory()
        $('historyStatus').textContent='Saved copy deleted.'
      }catch(e){$('historyStatus').textContent=e.message}
    }
  }
}
$('historyMenu').onclick=async()=>{
  if(busy)return say('Wait for screening to finish.')
  $('historyStatus').textContent=''
  $('saveReview').disabled=draft||!fields().length
  historyDialog.showModal()
  try{await refreshHistory()}catch(e){$('historyStatus').textContent=e.message}
}
$('saveReview').onclick=async()=>{
  const snapshot={
    title:$('title').textContent,jd:$('jd').value,posting:$('copytext').value,
    channels:[...$('channels').children].map(c=>c.textContent),
    criteria:fields().map(row=>row.firstChild.value),
    weights:fields().map((_,i)=>weight(i)),results,sample
  }
  $('saveReview').disabled=true
  try{
    await fetchHistory('',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(snapshot)})
    $('historyStatus').textContent='Saved to MySQL.'
    await refreshHistory()
  }catch(e){$('historyStatus').textContent=e.message}
  finally{$('saveReview').disabled=false}
}
refreshHistory().catch(e=>say(e.message))
