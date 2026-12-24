// Always preserve the source for form fields, attributes, searches, backups and analytics.
// These helpers are for visible content only. Fall back to escaped text if assets are missing.
function siteText(value,plain=esc){
 return globalThis.SiteMath?.html(value,{plain})??plain(value)
}
function writingBody(text){
 return globalThis.SiteMath?.paragraphs(text)??text.split(/\n\s*\n/).map(p=>'<p dir="auto">'+esc(p)+'</p>').join('')
}
function writingExcerpt(text){
 return globalThis.SiteMath?.excerpt(text)??(esc(text.slice(0,180))+(text.length>180?'…':''))
}
// Use native links so context menus, keyboard navigation and modifier keys work.
function opensNewTab(link){
 const href=link.getAttribute('href')?.trim()||''
 if(!href||href.startsWith('#')||!['http:','https:','blob:'].includes(link.protocol))return false
 if(link.hasAttribute('download')||link.protocol==='blob:')return true
 let dest
 try{dest=new URL(href,location.href)}catch{return false}
 if(/\.(pdf|docx?|jpe?g|png|webp|gif|heic|heif|avif|tiff?|zip)$/i.test(dest.pathname))return true
 const ownSite=dest.hostname.replace(/^www\./,'')==='daniellazarev.com'||
  (dest.hostname==='daniel-lazarev.github.io'&&/^\/personal-site(?:\/|$)/.test(dest.pathname))
 return !ownSite&&dest.origin!==location.origin
}
function watchReaderLinks(){
 function prepare(link){
  if(!opensNewTab(link)){
   if(link.hasAttribute('data-auto-tab')){
    link.removeAttribute('target')
    link.removeAttribute('data-auto-tab')
    if(link.getAttribute('aria-description')==='Opens in a new tab')link.removeAttribute('aria-description')
   }
   return
  }
  if(!link.hasAttribute('target'))link.setAttribute('data-auto-tab','')
  link.target='_blank'
  link.relList.add('noopener')
  if(!link.hasAttribute('download')&&!link.hasAttribute('aria-description')&&!link.classList.contains('paperPdf')){
   link.setAttribute('aria-description','Opens in a new tab')
  }
 }
 function scan(node){
  if(node.nodeType!==1)return
  if(node.matches('a[href]'))prepare(node)
  node.querySelectorAll('a[href]').forEach(prepare)
 }
 scan(document.documentElement)
 new MutationObserver(changes=>{
  for(const change of changes){
   if(change.type==='attributes'){
    if(change.target.matches('a[href]'))prepare(change.target)
   }else change.addedNodes.forEach(scan)
  }
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']})
}
if(typeof MutationObserver==='function')watchReaderLinks()

const filterState={text:'',program:'',field:'',kind:'papers',order:'recent'}
function sortRecords(items,order){
 return [...items].sort((a,b)=>{
  if(order==='title')return a.title.localeCompare(b.title)
  if(Boolean(a.year)!==Boolean(b.year))return a.year?-1:1
  return ((order==='old'?1:-1)*((a.year-b.year)*13+(a.month||0)-(b.month||0)))||a.title.localeCompare(b.title)
 })
}
// Private routes are built on demand and never stored in the public paper record.
function paperPdfUrl(p){
 if(privatePreview){
  const saved=desk.media.paperPDFs?.[p.id]
  return saved?privatePdfUrl(saved):''
 }
 return /^paper-files\/[a-zA-Z0-9_-]+\.pdf$/.test(p.pdf||'')?p.pdf:''
}
function paperPdfLink(p){
 const url=paperPdfUrl(p)
 return url?`<a class="paperPdf" href="${esc(url)}" target="_blank" rel="noopener" aria-label="PDF for ${esc(p.title)} (opens in a new tab)">PDF <span aria-hidden="true">↗</span></a>`:''
}
function paperTitleLink(p,title){
 const pdf=paperPdfUrl(p)
 if(!p.url&&pdf)return `<a href="${esc(pdf)}" target="_blank" rel="noopener" aria-description="PDF opens in a new tab">${siteText(title)}</a>`
 return linkTo(p.url,title)
}
function linkTo(url,label){
 return /^https?:\/\//i.test(url)?`<a href="${esc(url)}">${siteText(label)}</a>`:siteText(label)
}
let compactPapers=false
const researchRoot=document.getElementById('panel-research')
function plotPath(p){
 if(typeof p.artwork==='string')return /^data:image\/(png|webp);base64,[A-Za-z0-9+/]+=*$/.test(p.artwork)?p.artwork:''
 return /^[a-z0-9-]+$/.test(p.illustration||'')?'plots/'+p.illustration+'.svg':''
}
function acceptedVenue(p){
 const venue=p.venue||''
 return [venue,p.year&&!venue.includes(String(p.year))?p.year:''].filter(Boolean).join(' ')
}
function manuscriptLinkLabel(p){
 if(p.type==='thesis')return 'View thesis'
 if(p.type!=='accepted')return 'View paper'
 if(/ssrn\./i.test(p.url))return 'SSRN preprint'
 return 'View manuscript'
}
function matchedManuscript(p){
 if(!privatePreview||!p.id)return null
 const source=desk.abstractSources?.[p.id]
 const same=(a,b)=>String(a||'').trim().replace(/\s+/g,' ').toLowerCase()===String(b||'').trim().replace(/\s+/g,' ').toLowerCase()
 return source&&same(p.title,source.title)&&same(p.authors,source.authors)&&p.type===source.type?source:null
}
function paperAbstractText(p){
 // An author-cleared field overrides the bundled version too.
 return Object.hasOwn(p,'abstract')?String(p.abstract||'').trim():matchedManuscript(p)?.text||''
}
function paperAbstract(p){
 const text=paperAbstractText(p)
 if(!text)return ''
 return `<details class="paperAbstract"><summary>Abstract</summary><div dir="auto">${siteText(text)}</div></details>`
}
function paper(p,listed=false){
 const labels={accepted:'Accepted',article:'Article',preprint:'Preprint',thesis:'Thesis',draft:'In preparation'}
 const links=paperPdfLink(p)+(p.links||[]).map(([label,url])=>linkTo(url,label)).join('')
 const source=p.venue||(!p.url?'':'Full text')
 const ref=p.type==='accepted'
  ?`<span class="venue">${siteText(acceptedVenue(p))}</span>${p.url?linkTo(p.url,manuscriptLinkLabel(p)):''}`
  :linkTo(p.url,[source,...(!listed&&p.year?[p.year]:[])].filter(Boolean).join(' · '))
 const label=[listed?labels[p.type]:'',p.working?'Working title':''].filter(Boolean).join(' · ')
 const img=plotPath(p)
 const plot=img?`<button class="plot" type="button" aria-haspopup="dialog" data-plot="${esc(p.id)}" aria-label="Enlarge illustration for ${esc(p.title)}">
 <img src="${img}" loading="lazy" width="400" height="260" alt="">
 <span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg></span></button>`:''
 return `<article data-work-id="${esc(p.id)}" data-paper="${esc(p.title)}" class="paper${listed?' listed':''}${img?' illustrated':''}">
 ${listed?`<div class="pubyear">${p.year||'Draft'}</div>`:''}
 <div class="pubtext">${label?`<small>${label}</small>`:''}
 <h4>${paperTitleLink(p,p.title)}</h4>
 ${p.authors?`<p class="authors">${siteText(p.authors)}</p>`:''}
 ${p.summary?`<p class="synopsis">${siteText(p.summary)}</p>`:''}
 ${paperAbstract(p)}
 ${source||p.year||links?`<div class="tools">${ref}${links}</div>`:''}
 ${privatePreview?(p.type==='draft'?draftControl(p):`<a class="editTopic" href="#edit/papers/${esc(p.id)}">Edit paper</a>`):''}</div>${plot}</article>`
}
function showPlot(p){
 const dlg=document.createElement('dialog')
 dlg.className='explanation'
 dlg.dataset.paper=p.title
 dlg.setAttribute('aria-labelledby','plotTitle')
 dlg.setAttribute('aria-describedby','plotCaption')
 dlg.innerHTML=`<div class="toolbar"><small class="kicker">Concept illustration</small><button type="button" autofocus>Close</button></div>
 <h2 id="plotTitle">${siteText(p.title)}</h2>
 <img src="${plotPath(p)}" width="400" height="260" alt="">
 <p id="plotCaption">${siteText(p.caption||p.summary)}</p>
 ${p.url||paperPdfUrl(p)?`<div class="tools">${p.url?linkTo(p.url,manuscriptLinkLabel(p)):''}${paperPdfLink(p)}</div>`:''}`
 document.body.append(dlg)
 const close=()=>dlg.close()
 dlg.querySelector('button').onclick=close
 dlg.onclick=e=>{
  if(e.target!==dlg)return
  const r=dlg.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
 }
 window.addEventListener('hashchange',close,{once:true})
 dlg.onclose=()=>{window.removeEventListener('hashchange',close);dlg.remove()}
 dlg.showModal()
}
researchRoot.addEventListener('click',e=>{
 const plot=e.target.closest('[data-plot]')
 if(plot){
  const p=siteData.papers.find(p=>p.id===plot.dataset.plot)
  if(p)showPlot(p)
 }
 if(e.target.closest('#compactMode')){
  compactPapers=!compactPapers
  applyLayout()
 }
})
function applyLayout(){
 researchRoot.classList.toggle('compact',compactPapers)
 const button=researchRoot.querySelector('#compactMode')
 button.setAttribute('aria-pressed',String(compactPapers))
}
function program(p){
 const works=sortRecords(siteData.papers.filter(r=>r.programs.includes(p.slug)),'recent')
 return `<section class="program"><h2>${siteText(p.name)}</h2>
 ${p.biologyLead?'<h3 class="programTopic">Statistical genetics</h3>':''}
 <p class="lead">${siteText(p.lead)}</p>
 ${p.biologyLead?`<h3 class="programTopic">Computational biology</h3><p class="lead">${siteText(p.biologyLead)}</p>`:''}
 ${p.more?`<details><summary>Technical perspective</summary><p>${siteText(p.more)}</p></details>`:''}
 ${Object.entries(paperKinds).map(([type,name])=>{
  const list=works.filter(w=>w.type===type)
  return list.length?`<h3>${name}</h3>${list.map(w=>paper(w)).join('')}`:''
 }).join('')}</section>`
}
function options(list,current){
 return list.map(([value,name])=>`<option value="${esc(value)}" ${value===current?'selected':''}>${esc(name)}</option>`).join('')
}
function updateList(){
 const {text,field,kind,program,order}=filterState
 const terms=text.toLowerCase().trim().split(/\s+/)
 const matched=siteData.papers.filter(p=>{
  if(program&&!p.programs.includes(program))return false
  if(field&&!p.fields.includes(field))return false
  const haystack=[p.title,p.authors,p.summary,paperAbstractText(p),p.year,p.venue,p.url,paperKinds[p.type],...p.fields,...(p.links||[]).flat()].join(' ').toLowerCase()
  return terms.every(t=>haystack.includes(t))
 })
 const filtered=matched.filter(p=>kind==='papers'?['accepted','article','preprint'].includes(p.type):(!kind||kind===p.type))
 const out=document.querySelector('#results')
 out.innerHTML=sortRecords(filtered,order).map(w=>paper(w,true)).join('')||'<p class="noresults">No matching entries. Try a different search or clear the filters.</p>'
 const total=document.querySelector('#total')
 total.textContent=filtered.length+(filtered.length===1?' entry':' entries')+(kind==='papers'&&filtered.length?' · Published and accepted papers, and preprints':'')
 const more=document.getElementById('allMatching')
 more.hidden=filtered.length===matched.length||(!text&&!program&&!field&&kind==='papers')
 more.textContent='Show all matching work ('+matched.length+')'
 more.onclick=()=>{
  filterState.kind=''
  document.querySelector('#catalog select[name=kind]').value=''
  updateList()
 }
 if(!filtered.length&&matched.length){
  const justDrafts=matched.every(p=>p.type==='draft')
  out.innerHTML='<p class="noresults">'+(justDrafts?'The matching work is still in preparation.':'The matching work is outside the selected publication type.')+'</p>'
 }
}
function buildList(){
 const list=document.getElementById('catalog')
 const dropdown=(id,label,choices)=>`<label>${label}<select name="${id}">${options(choices,filterState[id])}</select></label>`
 list.innerHTML=`<form class="filters" role="search">
 <label class="find">Search<input type="search" name="text" value="${esc(filterState.text)}" placeholder="Title, author or keyword"></label>
 ${dropdown('field','Field',[['','All fields'],...fieldNames.map(x=>[x,x])])}
 ${dropdown('program','Program',[['','All programs'],...siteData.programs.map(p=>[p.slug,p.name])])}
 ${dropdown('kind','Include',[['papers','Papers'],['','All work'],...Object.entries(paperKinds)])}
 ${dropdown('order','Order',[['recent','Newest first'],['old','Oldest first'],['title','Title A–Z']])}
 </form><div class="toolbar counts"><div class="tools"><output aria-live="polite" id="total"></output><button type="button" class="textbutton" id="allMatching" hidden></button></div><button type="button" class="textbutton" id="reset">Reset filters</button></div><div id="results"></div>`
 list.querySelector('form').onsubmit=e=>e.preventDefault()
 list.querySelector('form').oninput=e=>{filterState[e.target.name]=e.target.value;updateList()}
 list.querySelector('#reset').onclick=()=>{
  Object.assign(filterState,{text:'',program:'',field:'',kind:'papers',order:'recent'})
  buildList()
  list.querySelector('input').focus({preventScroll:true})
 }
 updateList()
}
function paintResearch(selected){
 const {programs}=siteData
 const listing=selected==='papers'
 const active=programs.find(p=>p.slug===(selected==='evolution'?'genetics':selected))
 const rail=[{name:'All programs',slug:''},...programs].map(({name,slug})=>
  `<a href="#research${slug?'/'+slug:''}" ${(active?.slug||'')===slug?'aria-current="page"':''}>${siteText(name)}</a>`).join('')
 document.getElementById('panel-research').innerHTML=`<div class="mast researchmast"><div class="wrap">
 <div class="heading"><h1>Research</h1><div class="tools"><a href="https://scholar.google.com/citations?user=PNTlXGsAAAAJ&amp;hl=en">Google Scholar</a><a href="https://orcid.org/0000-0002-2445-6809">ORCID</a></div></div>
 <div class="viewtabs"><a href="#research" ${listing?'':'aria-current="page"'}>Programs</a><a href="#research/papers" ${listing?'aria-current="page"':''}>Papers</a>
 <button type="button" id="compactMode" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/></svg>Compact list</button></div></div></div>
 ${listing?'<section class="wrap" id="catalog" aria-label="Papers"></section>':`<div class="wrap workspace"><div class="rail"><small>Programs</small>${rail}</div><div>${(active?[active]:programs).map(program).join('')}</div></div>`}`
 applyLayout()
 if(listing)buildList()
}

// Shared Writing index. Queries stay in this tab and never go into the URL.
const writingView={text:'',order:'sections'}
const writingOrders=[['recent','Newest first'],['old','Oldest first'],['title','Title A–Z']]
function writingText(value){
 return (value||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[‐‑‒–—־-]+/gu,' ').replace(/\s+/g,' ').trim()
}
function writingWords(value){
 return writingText(value).split(' ').filter(Boolean)
}
function writingMatch(text,terms){
 return terms.every(word=>text.includes(word))
}
function writingCompare(order,language){
 const collator=new Intl.Collator(language==='he'?'he':'en',{numeric:true,sensitivity:'base',ignorePunctuation:true})
 return (a,b)=>{
  if(order!=='title'){
   // Sort at the precision supplied. Missing dates always go last.
   const left=a.writtenDate||'',right=b.writtenDate||''
   if(Boolean(left)!==Boolean(right))return left?-1:1
   if(left!==right)return (left<right?-1:1)*(order==='old'?1:-1)
  }
  return collator.compare(a.title,b.title)
 }
}
function writingDocuments(files,post,lang,withParents=false,stories=approvedEssays,mixed=false){
 if(!files.length)return ''
 const list=`<ul class="writingDocuments">${files.map(f=>{
  const word=f.format==='DOC'||f.format==='DOCX'
  const name=f.title.replace(/\.docx?$/i,'').replace(/[\\/:*?"<>|]/g,'-')+'.'+f.format.toLowerCase()
  const download=word?` download="${esc(name)}"`:''
  const parent=withParents&&stories.find(e=>e.id===f.story)
  const side=parent&&(parent[lang]?lang:parent.en?'en':'he')
  const labels=[...fileLanguages(f).map(l=>esc(langName[l])),...writingTopicIds(f).map(t=>`<a href="#writing/${t}">${esc(writingTopics[t])}</a>`)]
  if(parent)labels.push(`From <a href="#writing/${esc(parent.id)}/${side}"><bdi>${siteText(parent[side].title)}</bdi></a>`)
  return `<li><div class="documentHeading" dir="auto">
   <a target="_blank" rel="noopener" data-document="${esc(f.title)}" data-format="${esc(f.format)}" href="${esc(f.path)}"${download}>${siteText(f.title)} <span dir="ltr">· ${word?'Download ':''}${esc(f.format)}</span></a>
   ${f.writtenDate?`<time datetime="${esc(f.writtenDate)}" lang="${lang}" dir="auto">${getDate(f.writtenDate,lang)}</time>`:''}
  </div>${labels.length?`<small class="fileDetailState">${labels.join(' · ')}</small>`:''}${f.notes?`<p dir="auto">${siteText(f.notes)}</p>`:''}</li>`
 }).join('')}</ul>`
 return mixed?list:`<section class="fileLibrary"><h2>${post?'Attachments':'Documents'}</h2>${list}</section>`
}
function writingCard(row,local){
 const {story:e,language:l}=row,side=e[l]
 return `<article lang="${l}" dir="${l==='he'?'rtl':'ltr'}">${essayTopics(e)}
 <h2><a href="#writing/${esc(e.id)}/${l}">${siteText(side.title)}</a></h2>
 <p>${writingExcerpt(side.body)}</p>
 <div class="tools"><small>${getDate(e.date,l)}</small>${['en','he'].filter(k=>e[k]).map(k=>`<a lang="en" href="#writing/${esc(e.id)}/${k}">${langName[k]}</a>`).join('')}${local.includes(e)?'<small lang="en">Private draft</small>':''}</div></article>`
}
function writingIndex(stories,files,topic,language){
 const ids=new Map(stories.map(e=>[e.id,e]))
 const labels=(item,fallback)=>writingTopicIds(item,fallback).map(t=>writingTopics[t]).join(' ')
 const articles=[]
 for(const e of stories){
  if(topic&&!writingTopicIds(e,'torah').includes(topic))continue
  const translations=[]
  for(const l of ['en','he']){
   if(!e[l]||(language&&l!==language))continue
   const {title,body}=e[l]
   const index=writingText([title,body,labels(e,'torah'),langName[l],e.date,getDate(e.date,l)].join(' '))
   translations.push({index,story:e,language:l,title,writtenDate:e.date})
  }
  if(translations.length)articles.push(translations)
 }
 const documents=[]
 for(const f of files){
  if(!matchesWritingFile(f,topic,language))continue
  const parent=ids.get(f.story)
  if(f.story&&!parent)continue
  const parentNames=['en','he'].filter(l=>!language||language===l).map(l=>parent?.[l]?.title)
  const index=writingText([f.title,f.notes,f.format,labels(f),...fileLanguages(f).map(l=>langName[l]),
    f.writtenDate,getDate(f.writtenDate,language),...parentNames].join(' '))
  documents.push({index,file:f,title:f.title,writtenDate:f.writtenDate})
 }
 return {articles,documents}
}
function writingResults(index,stories,language,local){
 const {articles,documents}=index
 const {text,order}=writingView
 const terms=writingWords(text)
 const posts=articles.map(versions=>versions.find(v=>writingMatch(v.index,terms))).filter(Boolean)
 const docs=documents.filter(d=>writingMatch(d.index,terms))
 const count=posts.length+docs.length
 const card=row=>writingCard(row,local)
 const lang=language||'en'
 let html
 if(!count)html='<p class="empty">No writing matches these filters.</p>'
 else if(order==='sections'){
  const standalone=docs.filter(d=>!d.file.story).map(d=>d.file)
  const attached=docs.filter(d=>d.file.story).map(d=>d.file)
  html=`<div class="shelf">${posts.sort(writingCompare('recent',lang)).map(card).join('')}</div>`+
    writingDocuments(standalone,false,lang)+writingDocuments(attached,true,lang,true,stories)
 }else{
  const merged=[...posts,...docs].sort(writingCompare(order,lang))
  html='<div class="shelf writingMixed">'+merged.map(row=>row.file
    ?writingDocuments([row.file],false,lang,true,stories,true):card(row)).join('')+'</div>'
 }
 return {html,count}
}
function showWritingIndex(hero,stories,files,topic,language,url,local=[]){
 const index=writingIndex(stories,files,topic,language)
 const filtered=()=>Boolean(topic||language||writingWords(writingView.text).length||writingView.order!=='sections')
 function results(){
  // With no filters, attachments live on their essays. Include them in searches and sorted views.
  const visible=filtered()?index:{...index,documents:index.documents.filter(d=>!d.file.story)}
  return writingResults(visible,stories,language,local)
 }
 const label=n=>n+(n===1?' result':' results')
 const first=results()
 if(!stories.length&&!files.length&&!filtered())first.html=privatePreview?
  '<p class="empty">Start with New post or upload a document in Manage files.</p>':
  '<p class="empty">No writing has been published yet.</p>'
 writer.innerHTML=hero+`<div class="wrap library">
 ${privatePreview?'<div class="toolbar writingAdmin"><small>Private workspace · Includes drafts and saved files</small><div class="tools"><a href="#writing/files">Manage files</a><button data-edit>New post</button></div></div>':''}
 <div class="filters writingFilters" role="search" aria-label="Writing">
 <label class="find">Search<input id="postQuery" type="search" autocomplete="off" dir="auto" placeholder="Titles, essay text, topics or notes" value="${esc(writingView.text)}"></label>
 <label>Language<select id="postLang">${options([['','All languages'],...Object.entries(langName)],language)}</select></label>
 <label>Order<select id="postOrder">${options([['sections','By section'],...writingOrders],writingView.order)}</select></label>
 </div>
 <div class="toolbar counts"><output aria-live="polite" id="writingCount">${label(first.count)}</output>
 <button type="button" class="textbutton" id="clearWriting" ${filtered()?'':'hidden'}>Reset filters</button></div>
 <div id="writingResults">${first.html}</div></div>`
 const q=s=>writer.querySelector(s)
 const reset=q('#clearWriting')
 const refresh=()=>{
  const {html,count}=results()
  q('#writingResults').innerHTML=html
  q('#writingCount').textContent=label(count)
  reset.hidden=!filtered()
 }
 q('#postQuery').oninput=e=>{writingView.text=e.target.value;refresh()}
 q('#postOrder').onchange=e=>{writingView.order=e.target.value;refresh()}
 q('#postLang').onchange=e=>{location.hash=url(topic,e.target.value)}
 reset.onclick=()=>{
  Object.assign(writingView,{text:'',order:'sections'})
  if(topic||language){location.hash='#writing';return}
  q('#postQuery').value=''
  q('#postOrder').value='sections'
  refresh()
  q('#postQuery').focus({preventScroll:true})
 }
}
