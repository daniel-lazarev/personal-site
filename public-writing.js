const privatePreview=false

const paperKinds={accepted:'Accepted papers',article:'Published articles',preprint:'Preprints',thesis:'Doctoral thesis',draft:'In preparation'}
const fieldNames=['Mathematics','Life sciences','Physical sciences','Medicine']
let approvedEssays=[]
const writingName='Writing'
const writingTopics={torah:'Torah & Jewish Thought',science:'Science & Medicine',reflections:'Reflections'}
const writer=document.getElementById('panel-writing')
document.getElementById('writingTab').textContent=writingName
const esc=s=>String(s||'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
const langName={en:'English',he:'Hebrew'}
function writingTopicIds(item,fallback=''){
 const ids=Array.isArray(item?.topics)?item.topics:[item?.topic||fallback]
 return Object.keys(writingTopics).filter(id=>ids.includes(id))
}
function essayTopics(item){
 const ids=writingTopicIds(item,'torah')
 return `<div class="kicker writingLabels" lang="en" dir="ltr">${ids.map(id=>`<a href="#writing/${id}">${esc(writingTopics[id])}</a>`).join(' · ')}</div>`
}
function fileLanguages(item){
 return Object.keys(langName).filter(id=>item?.languages?.includes(id))
}
function matchesWritingFile(item,topic,language){
 return (!topic||writingTopicIds(item).includes(topic))&&(!language||fileLanguages(item).includes(language))
}
function getDate(date,lang){
 if(!date||date.length===4)return date||''
 const monthOnly=date.length===7
 const format={year:'numeric',month:'long',timeZone:'UTC'}
 if(!monthOnly)format.day='numeric'
 const instant=new Date(date+(monthOnly?'-01':'')+'T12:00:00Z')
 return Number.isFinite(instant.getTime())?new Intl.DateTimeFormat(lang==='he'?'he-IL':'en-US',format).format(instant):''
}
function writingDocuments(files,post,lang,withParents=false){
 if(!files.length)return ''
 return `<section class="fileLibrary"><h2>${post?'Attachments':'Documents'}</h2>
 <ul class="writingDocuments">${files.map(f=>{
  const word=f.format==='DOC'||f.format==='DOCX'
  const name=f.title.replace(/\.docx?$/i,'').replace(/[\\/:*?"<>|]/g,'-')+'.'+f.format.toLowerCase()
  const download=word?` download="${esc(name)}"`:''
  const parent=withParents&&approvedEssays.find(e=>e.id===f.story)
  const side=parent&&(parent[lang]?lang:parent.en?'en':'he')
  const labels=[...fileLanguages(f).map(l=>esc(langName[l])),...writingTopicIds(f).map(t=>`<a href="#writing/${t}">${esc(writingTopics[t])}</a>`)]
  if(parent)labels.push(`From <a href="#writing/${esc(parent.id)}/${side}"><bdi>${esc(parent[side].title)}</bdi></a>`)
  return `<li><div class="documentHeading" dir="auto">
   <a data-document="${esc(f.title)}" data-format="${esc(f.format)}" href="${esc(f.path)}"${download}>${esc(f.title)} <span dir="ltr">· ${word?'Download ':''}${esc(f.format)}</span></a>
   ${f.writtenDate?`<time datetime="${esc(f.writtenDate)}" lang="${lang}" dir="auto">${getDate(f.writtenDate,lang)}</time>`:''}
  </div>${labels.length?`<small class="fileDetailState">${labels.join(' · ')}</small>`:''}${f.notes?`<p dir="auto">${esc(f.notes)}</p>`:''}</li>`
 }).join('')}</ul></section>`
}
function paintWriting(slug,lang){
 const post=approvedEssays.find(e=>e.id===slug)
 const files=siteData.attachments.filter(a=>a.story===(post?.id||''))
 if(post){
  const l=['en','he'].includes(lang)&&post[lang]?lang:post.en?'en':'he'
  const links=writingDocuments(files,true,l)
  const alt=l==='en'?'he':'en',item=post[l]
  writer.innerHTML=`<div class="wrap library"><div class="toolbar"><a href="#writing">All writing</a>${post[alt]?`<a href="#writing/${esc(post.id)}/${alt}">${langName[alt]}</a>`:''}</div>
  <article class="reading" lang="${l}" dir="${l==='he'?'rtl':'ltr'}">${essayTopics(post)}<h1>${esc(item.title)}</h1>
  <div class="meta">${getDate(post.date,l)}</div>
  ${item.body.split(/\n\s*\n/).map(p=>`<p dir="auto">${esc(p)}</p>`).join('')}</article>${links}</div>`
  return
 }
 const topic=Object.hasOwn(writingTopics,slug)?slug:''
 const language=['en','he'].includes(slug)?slug:(['en','he'].includes(lang)?lang:'')
 const matches=f=>matchesWritingFile(f,topic,language)
 const linked=(topic||language)?siteData.attachments.filter(f=>f.story&&matches(f)):[]
 const links=writingDocuments(files.filter(matches),false,language||'en')+
  writingDocuments(linked,true,language||'en',true)
 const url=(t,l)=>['#writing',t,l].filter(Boolean).join('/')
 const tabs=[['','All writing'],...Object.entries(writingTopics)].map(([t,n])=>`<a href="${url(t,language)}" ${topic===t?'aria-current="page"':''}>${n}</a>`).join('')
 const posts=[...approvedEssays].filter(e=>(!topic||writingTopicIds(e,'torah').includes(topic))&&(!language||e[language])).sort((a,b)=>b.date.localeCompare(a.date))
 writer.innerHTML=`<div class="mast writingmast"><div class="wrap"><h1>Writing</h1><div class="viewtabs">${tabs}</div></div></div><div class="wrap library">
 <div class="toolbar"><select aria-label="Language">${options([['','All languages'],...Object.entries(langName)],language)}</select></div>
 <div class="shelf">${posts.map(e=>{
 const l=language||(e.en?'en':'he')
 return `<article lang="${l}" dir="${l==='he'?'rtl':'ltr'}">${essayTopics(e)}
 <h2><a href="#writing/${esc(e.id)}/${l}">${esc(e[l].title)}</a></h2>
 <p>${esc(e[l].body.slice(0,180))}${e[l].body.length>180?'…':''}</p>
 <div class="tools"><small>${getDate(e.date,l)}</small>${['en','he'].filter(k=>e[k]).map(k=>`<a href="#writing/${esc(e.id)}/${k}">${langName[k]}</a>`).join('')}</div></article>`
 }).join('')||(!links?'<p class="empty">No writing matches these filters.</p>':'')}</div>${links}</div>`
 writer.querySelector('select').onchange=e=>location.hash=url(topic,e.target.value)
}
