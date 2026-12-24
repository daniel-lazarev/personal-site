const home=document.getElementById('panel-home')
const chapters=[
 {title:'Mathematics',items:[0]},
 {title:'Computation',items:[1]},
 {title:'Biomedicine',items:[2,3]},
 {title:'Impact',items:[4]}
]
let focusTopic=0
const homeColors=['#24577b','#116978','#087568','#146750','#98451f']
const panorama='<img class="panorama" src="mission/landscape.webp" width="2172" height="724" fetchpriority="high" alt="A mathematical surface unfolds into a network, a strand of DNA and the roots of a tree.">'
function personalLead(){
 const words=siteText(siteData.mission,plain=>esc(plain)
  .replace(/novel mathematics/i,'<em class="mathPhrase">$&</em>')
  .replace(/computational tools/i,'<em class="toolsPhrase">$&</em>')
  .replace(/maximize clinical impact/i,'<em class="impactPhrase">$&</em>'))
 return `<section class="purpose wrap"><h1>${words}</h1></section>`
}
function projectBlock(item){
 const seen=new Set()
 const rows=[[item.paper,item.publication],[item.secondPaper,item.secondTitle]].map(([key,short])=>{
  const p=siteData.papers.find(x=>x.id===key)
  if(!p||seen.has(p.id))return ''
  seen.add(p.id)
  const img=plotPath(p),title=short||p.title
  const link=p.url||paperPdfUrl(p)?paperTitleLink(p,title):`<a href="#research/${esc(p.programs.includes(item.program)?item.program:p.programs[0])}/${esc(p.id)}">${siteText(title)}</a>`
  const source=p.type==='accepted'?'Accepted at '+acceptedVenue(p):[p.type==='draft'?'In preparation':p.venue,p.year].filter(Boolean).join(' · ')
  return `<div class="projectRow" data-paper="${esc(p.title)}">
   ${img?`<button type="button" class="miniFigure" data-plot="${esc(p.id)}" aria-label="Enlarge illustration for ${esc(title)}" aria-haspopup="dialog"><img src="${img}" width="114" height="74" alt=""></button>`:''}
   <div>${link}${source||paperPdfUrl(p)?`<small>${siteText(source)}${source&&paperPdfUrl(p)?' · ':''}${paperPdfLink(p)}</small>`:''}</div></div>`
 }).join('')
 return rows?`<section class="projectBlock"><h3>Selected research</h3>${rows}</section>`:''
}
function experienceBlock(item){
 const rows=item.experience.map(e=>{
  const record=aboutByKey(e.key)
  if(!record||record.hidden)return ''
  const target=record.id
  const institution=shortOrganization(e.key,record)
  return `<a class="experienceRow" href="#about/${target}">
  ${profileLogo(record,e.key)}
  <span>${siteText(institution)}<small>${siteText(e.role)}</small></span></a>`
 }).join('')
 if(!rows&&!item.note)return ''
 return `<aside class="experienceBlock"><h3>Relevant experience</h3>${rows}
 ${item.note?`<p>${siteText(item.note)}</p>`:''}</aside>`
}
function topicInfo(i){
 const item=siteData.highlights[i]
 const stage=chapters.find(c=>c.items.includes(i))
 const alt=stage.items.length>1
 const title=alt?stage.items.map(n=>`<button class="subtopic" type="button" data-point="${n}" aria-pressed="${n===i}" aria-controls="selection">${siteText(siteData.highlights[n].label)}</button>`).join(''):`<span>${siteText(item.label)}</span>`
 const program=siteData.programs.find(p=>p.slug===item.program)
 return `<div class="wrap topicContent">
 <div class="topicHeader"><div class="sectionName">${title}</div></div>
 <div class="topicColumns">
 <div class="topicText"><h2>${siteText(item.question)}</h2><p>${siteText(item.text)}</p>
 ${program?`<a class="programLink" href="#research/${program.slug}">Explore ${siteText(program.name,plain=>esc(plain.toLowerCase()))}</a>`:''}
 ${projectBlock(item)}</div>
 ${experienceBlock(item)}
 </div></div>`
}
function chooseTopic(index,scroll=false){
 focusTopic=index
 const chapter=chapters.findIndex(c=>c.items.includes(index))
 home.querySelectorAll('[data-point]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.point)===index))
 home.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.scene)===chapter))
 const panel=home.querySelector('#selection')
 panel.innerHTML=topicInfo(index)
 panel.style.setProperty('--accent',homeColors[index])
 if(scroll){
  const r=panel.getBoundingClientRect()
  if(r.bottom>innerHeight||r.top<0)panel.scrollIntoView({block:r.height>innerHeight-120?'start':'nearest'})
 }
}
function stageButton(k){
 return `<button type="button" class="stage" data-scene="${k}" aria-controls="selection"><span>${chapters[k].title}</span></button>`
}
function trigger(i,cl,style=''){
 return `<button type="button" class="${cl}" style="--tone:${homeColors[i]};${style}" data-point="${i}" aria-controls="selection"><i aria-hidden="true"></i><span class="nodeLabel">${siteText(siteData.highlights[i].label)}</span></button>`
}
function combinedView(){
 const marks=[[11,54],[31,43],[48,63],[64,42],[86,55]]
 return `<section class="combinedView" aria-label="Research across four stages">
 <div class="stages">${chapters.map((c,k)=>stageButton(k)).join('')}</div>
 <div class="artStrip">${panorama}
 ${marks.map(([x,y],i)=>trigger(i,'pin',`--x:${x}%;--y:${y}%;--offset:${i%2===0?0:38}px`)).join('')}
 </div></section>`
}
function smallView(){
 return `<section class="smallView" aria-label="Explore my work">${panorama}
 <div class="trail">${chapters.map((c,k)=>`<div class="stop">${stageButton(k)}<div>${c.items.map(i=>trigger(i,'step')).join('')}</div></div>`).join('')}</div></section>`
}
function paintHome(view,topic){
 const key=topic||view
 const j=siteData.highlights.findIndex(x=>x.id===(key==='arboretum'?'precision':key))
 if(j>=0)focusTopic=j
 home.innerHTML=personalLead()+combinedView()+smallView()+'<section id="selection" aria-live="polite" aria-atomic="true"></section>'+
 `<div class="wrap endLinks"><a href="#about">About me</a><a href="#research/papers">Browse papers</a><a href="#writing">Writing</a></div>`
 chooseTopic(focusTopic)
}
home.addEventListener('click',e=>{
 const control=e.target.closest('button')
 if(!control)return
 if(control.dataset.plot){
  const p=siteData.papers.find(x=>x.id===control.dataset.plot)
  if(p)showPlot(p)
  return
 }
 const {point,scene}=control.dataset
 const items=scene!==undefined?chapters[Number(scene)].items:null
 const index=items?(items.includes(focusTopic)?focusTopic:items[0]):Number(point)
 const switcher=control.classList.contains('subtopic')
 chooseTopic(index,true)
 if(switcher)home.querySelector('.subtopic[aria-pressed=true]').focus({preventScroll:true})
 else if(scene!==undefined&&e.detail===0){
  const active=home.querySelector('.subtopic[aria-pressed=true]')||home.querySelector('.topicText h2')
  if(active.tagName==='H2')active.tabIndex=-1
  active.focus({preventScroll:true})
 }
})
