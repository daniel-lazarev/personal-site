const filterState={text:'',program:'',field:'',kind:'papers',order:'recent'}
function sortRecords(items,order){
 return [...items].sort((a,b)=>{
  if(order==='title')return a.title.localeCompare(b.title)
  if(Boolean(a.year)!==Boolean(b.year))return a.year?-1:1
  return ((order==='old'?1:-1)*((a.year-b.year)*13+(a.month||0)-(b.month||0)))||a.title.localeCompare(b.title)
 })
}
function linkTo(url,label){
 return /^https?:\/\//i.test(url)?`<a href="${esc(url)}">${esc(label)}</a>`:esc(label)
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
function paper(p,listed=false){
 const labels={accepted:'Accepted',article:'Article',preprint:'Preprint',thesis:'Thesis',draft:'In preparation'}
 const links=(p.links||[]).map(([label,url])=>linkTo(url,label)).join('')
 const source=p.venue||(!p.url?'':'Full text')
 const ref=p.type==='accepted'
  ?`<span class="venue">${esc(acceptedVenue(p))}</span>${p.url?linkTo(p.url,manuscriptLinkLabel(p)):''}`
  :linkTo(p.url,[source,...(!listed&&p.year?[p.year]:[])].filter(Boolean).join(' · '))
 const label=[listed?labels[p.type]:'',p.working?'Working title':''].filter(Boolean).join(' · ')
 const img=plotPath(p)
 const plot=img?`<button class="plot" type="button" aria-haspopup="dialog" data-plot="${esc(p.id)}" aria-label="Enlarge illustration for ${esc(p.title)}">
 <img src="${img}" loading="lazy" width="400" height="260" alt="">
 <span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg></span></button>`:''
 return `<article data-work-id="${esc(p.id)}" data-paper="${esc(p.title)}" class="paper${listed?' listed':''}${img?' illustrated':''}">
 ${listed?`<div class="pubyear">${p.year||'Draft'}</div>`:''}
 <div class="pubtext">${label?`<small>${label}</small>`:''}
 <h4>${linkTo(p.url,p.title)}</h4>
 ${p.authors?`<p class="authors">${esc(p.authors)}</p>`:''}
 ${p.summary?`<p class="synopsis">${esc(p.summary)}</p>`:''}
 ${source||p.year||links?`<div class="tools">${ref}${links}</div>`:''}
 ${privatePreview&&p.type==='draft'?draftControl(p):''}</div>${plot}</article>`
}
function showPlot(p){
 const dlg=document.createElement('dialog')
 dlg.className='explanation'
 dlg.dataset.paper=p.title
 dlg.setAttribute('aria-labelledby','plotTitle')
 dlg.setAttribute('aria-describedby','plotCaption')
 dlg.innerHTML=`<div class="toolbar"><small class="kicker">Concept illustration</small><button type="button" autofocus>Close</button></div>
 <h2 id="plotTitle">${esc(p.title)}</h2>
 <img src="${plotPath(p)}" width="400" height="260" alt="">
 <p id="plotCaption">${esc(p.caption||p.summary)}</p>
 ${p.url?`<div class="tools">${linkTo(p.url,manuscriptLinkLabel(p))}</div>`:''}`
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
 return `<section class="program"><h2>${esc(p.name)}</h2>
 ${p.biologyLead?'<h3 class="programTopic">Statistical genetics</h3>':''}
 <p class="lead">${esc(p.lead)}</p>
 ${p.biologyLead?`<h3 class="programTopic">Computational biology</h3><p class="lead">${esc(p.biologyLead)}</p>`:''}
 ${p.more?`<details><summary>Technical perspective</summary><p>${esc(p.more)}</p></details>`:''}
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
  const haystack=[p.title,p.authors,p.summary,p.year,p.venue,p.url,paperKinds[p.type],...p.fields,...(p.links||[]).flat()].join(' ').toLowerCase()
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
  `<a href="#research${slug?'/'+slug:''}" ${(active?.slug||'')===slug?'aria-current="page"':''}>${esc(name)}</a>`).join('')
 document.getElementById('panel-research').innerHTML=`<div class="mast researchmast"><div class="wrap">
 <div class="heading"><h1>Research</h1><div class="tools"><a href="https://scholar.google.com/citations?user=PNTlXGsAAAAJ&amp;hl=en">Google Scholar</a><a href="https://orcid.org/0000-0002-2445-6809">ORCID</a></div></div>
 <div class="viewtabs"><a href="#research" ${listing?'':'aria-current="page"'}>Programs</a><a href="#research/papers" ${listing?'aria-current="page"':''}>Papers</a>
 <button type="button" id="compactMode" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/></svg>Compact list</button></div></div></div>
 ${listing?'<section class="wrap" id="catalog" aria-label="Papers"></section>':`<div class="wrap workspace"><div class="rail"><small>Programs</small>${rail}</div><div>${(active?[active]:programs).map(program).join('')}</div></div>`}`
 applyLayout()
 if(listing)buildList()
}
