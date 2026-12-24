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
 const url=(t,l)=>['#writing',t,l].filter(Boolean).join('/')
 const tabs=[['','All writing'],...Object.entries(writingTopics)].map(([t,n])=>`<a href="${url(t,language)}" ${topic===t?'aria-current="page"':''}>${esc(n)}</a>`).join('')
 const hero=`<div class="mast writingmast"><div class="wrap"><h1>Writing</h1><div class="viewtabs" aria-label="Writing topics">${tabs}</div></div></div>`
 showWritingIndex(hero,approvedEssays,siteData.attachments,topic,language,url)
}
