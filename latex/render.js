// Private preview and public pages use the same parser. Storage is always plain text.
;(function(root){
 'use strict'
 const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 const pairs={'$$':'$$','$':'$','\\(':'\\)','\\[':'\\]'}
 const environments=/^\\begin\{(align\*?|alignat\*?|gather\*?|equation\*?|aligned|gathered|split|cases|[pbvBV]?matrix)\}/
 const cache=new Map()
 function closing(s,from,close,inline){
  for(let j=from;j<s.length;j++){
   if(inline&&s[j]==='\n'&&/^\n[ \t]*\n/.test(s.slice(j)))return -1
   if(s.startsWith(close,j)){
    if(close==='$'&&(/\s/.test(s[j-1])||/\d/.test(s[j+1]||'')))return -1
    return j
   }
   if(s[j]==='\\')j++
  }
  return -1
 }
 // Preserve source offsets so an excerpt can stop outside a formula.
 function parts(value){
  const s=String(value??''),list=[]
  let start=0
  function take(i,end,token){
   if(start<i)list.push({raw:s.slice(start,i),start,end:i})
   list.push({raw:s.slice(i,end),start:i,end,...token})
   start=end
  }
  for(let i=0;i<s.length;){
   const c=s[i]
   if(c!=='$'&&c!=='\\'){i++;continue}
   if(c==='\\'&&s[i+1]==='$'){
    take(i,i+2,{literal:'$'});i+=2;continue
   }
   if(c==='\\'&&s[i+1]==='\\'){i+=2;continue}
   let open=s.slice(i,i+2),env
   if(c==='$'&&open!=='$$')open='$'
   if(open==='\\b')env=s.slice(i).match(environments)
   if(env)open=env[0]
   if(!env&&!Object.hasOwn(pairs,open)){i++;continue}
   if(open==='$'&&/\s/.test(s[i+1]||'')){i++;continue}
   const close=env?'\\end{'+env[1]+'}':pairs[open]
   const inline=open==='$'||open==='\\('
   const from=i+open.length,stop=closing(s,from,close,inline)
   if(stop<0){
    if(open!=='$'||!/\d/.test(s[from]||''))take(i,from,{issue:'Missing closing '+close})
    i=from
    continue
   }
   const end=stop+close.length
   const tex=(env?s.slice(i,end):s.slice(from,stop)).trim()
   take(i,end,tex?{tex,display:!inline}:{issue:'Empty formula'})
   i=end
  }
  if(start<s.length)list.push({raw:s.slice(start),start,end:s.length})
  return list
 }
 function typeset(t){
  const key=(t.display?'D':'I')+t.tex
  if(cache.has(key))return cache.get(key)
  if(!root.katex)throw Error('Math renderer unavailable. Check that the latex folder was copied.')
  if(t.tex.length>16000)throw Error('Split this formula into shorter expressions.')
  let blocked=false
  const math=root.katex.renderToString(t.tex,{
   displayMode:t.display,output:'htmlAndMathml',throwOnError:true,strict:'ignore',
   // Never trust a URL, raw HTML or an external resource from an equation.
   trust:()=>{blocked=true;return false},maxSize:20,maxExpand:1000,macros:{},globalGroup:false
  })
  if(blocked)throw Error('Links, images and raw HTML are disabled inside formulas.')
  const html='<bdi class="'+(t.display?'mathBlock':'mathInline')+'" dir="ltr">'+math+'</bdi>'
  if(cache.size>=128)cache.delete(cache.keys().next().value)
  if(html.length<=65000)cache.set(key,html)
  return html
 }
 function renderToken(t,plain,errors){
  if(t.literal!==undefined)return safe(t.literal)
  if(!t.tex&&!t.issue)return plain(t.raw)
  let problem=t.issue
  if(!problem){
   try{return typeset(t)}
   catch(e){problem=String(e.message||'Please check the syntax.').replace(/^KaTeX parse error:\s*/,'').slice(0,210)}
  }
  if(errors)errors.push(problem)
  return '<bdi dir="ltr" class="mathSource">'+safe(t.raw)+'</bdi>'
 }
 function html(text,options={}){
  const plain=options.plain||safe
  if(!/[\\$]/.test(text||''))return plain(String(text??''))
  return parts(text).map((t,i,all)=>{
   // A display already has its own margins, including in pre-wrapped abstracts.
   if(!t.tex&&!t.issue&&t.literal===undefined){
    let value=t.raw
    if(all[i-1]?.display)value=value.trimStart()
    if(all[i+1]?.display)value=value.trimEnd()
    return plain(value)
   }
   return renderToken(t,plain,options.errors)
  }).join('')
 }
 function paragraphs(value,errors){
  // Blank lines split prose only. Never split an equation into separate HTML nodes.
  const rows=['']
  for(const part of parts(value)){
   if(part.tex||part.issue||part.literal!==undefined){
    rows[rows.length-1]+=renderToken(part,safe,errors)
    continue
   }
   const chunks=part.raw.split(/\r?\n\s*\r?\n/)
   rows[rows.length-1]+=safe(chunks.shift())
   rows.push(...chunks.map(safe))
  }
  return rows.map(text=>'<p dir="auto">'+text+'</p>').join('')
 }
 function excerpt(text,n=180){
  if(text.length<=n)return html(text)
  let end=n
  const part=parts(text).find(t=>t.start<n&&t.end>n)
  if(part&&(part.tex||part.literal!==undefined||part.issue)){
   end=part.start<20||part.end<=n+45?part.end:part.start
  }
  if(/[\ud800-\udbff]/.test(text[end-1]))end--
  return html(text.slice(0,end).trimEnd())+(end<text.length?'…':'')
 }
 // Keep ordinary formulas inline. Only give a formula its own scrollable line if
 // a single unbreakable part (a matrix, wide fraction, etc.) cannot fit the column.
 if(typeof document!=='undefined'&&typeof MutationObserver==='function'){
  let pending=false
  function measure(){
   pending=false
   const changes=[]
   for(const el of document.querySelectorAll('.mathInline')){
    if(!el.getClientRects().length)continue
    let box=el.parentElement
    while(box&&(!box.clientWidth||getComputedStyle(box).display==='inline'))box=box.parentElement
    if(!box)continue
    const style=getComputedStyle(box)
    const width=box.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)
    const wide=Array.from(el.querySelectorAll('.katex-html > .katex-base')).some(b=>b.getBoundingClientRect().width>width+1)
    if(wide!==el.classList.contains('mathOverflow'))changes.push([el,wide])
   }
   for(const [el,wide] of changes)el.classList.toggle('mathOverflow',wide)
  }
  function schedule(){
   if(!pending){pending=true;requestAnimationFrame(measure)}
  }
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','open']})
  addEventListener('resize',schedule)
  addEventListener('hashchange',schedule)
  document.fonts?.addEventListener('loadingdone',schedule)
  schedule()
 }
 root.SiteMath=Object.freeze({safe,parts,html,paragraphs,excerpt})
})(globalThis)
