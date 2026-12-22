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
function getDate(date,lang){
 return date?new Intl.DateTimeFormat(lang==='he'?'he-IL':'en-US',{year:'numeric',month:'long',day:'numeric'}).format(new Date(date+'T12:00:00')):''
}
function paintWriting(slug,lang){
 const post=approvedEssays.find(e=>e.id===slug)
 const files=siteData.attachments.filter(a=>a.story===(post?.id||''))
 const links=files.length?'<section class="fileLibrary"><h2>'+(post?'Attachments':'Documents')+'</h2>'+files.map(f=>`<p><a data-document="${esc(f.title)}" data-format="${esc(f.format)}" href="${esc(f.path)}"><bdi>${esc(f.title)}</bdi> · ${esc(f.format)}</a></p>`).join('')+'</section>':''
 if(post){
  const l=['en','he'].includes(lang)&&post[lang]?lang:post.en?'en':'he'
  const alt=l==='en'?'he':'en',item=post[l]
  writer.innerHTML=`<div class="wrap library"><div class="toolbar"><a href="#writing">All writing</a>${post[alt]?`<a href="#writing/${esc(post.id)}/${alt}">${langName[alt]}</a>`:''}</div>
  <article class="reading" lang="${l}" dir="${l==='he'?'rtl':'ltr'}"><a class="kicker" href="#writing/${esc(post.topic)}" lang="en" dir="ltr">${esc(writingTopics[post.topic])}</a><h1>${esc(item.title)}</h1>
  <div class="meta">${getDate(post.date,l)}</div>
  ${item.body.split(/\n\s*\n/).map(p=>`<p dir="auto">${esc(p)}</p>`).join('')}</article>${links}</div>`
  return
 }
 const topic=Object.hasOwn(writingTopics,slug)?slug:''
 const language=['en','he'].includes(slug)?slug:(['en','he'].includes(lang)?lang:'')
 const url=(t,l)=>['#writing',t,l].filter(Boolean).join('/')
 const tabs=[['','All writing'],...Object.entries(writingTopics)].map(([t,n])=>`<a href="${url(t,language)}" ${topic===t?'aria-current="page"':''}>${n}</a>`).join('')
 const posts=[...approvedEssays].filter(e=>(!topic||topic===e.topic)&&(!language||e[language])).sort((a,b)=>b.date.localeCompare(a.date))
 writer.innerHTML=`<div class="mast writingmast"><div class="wrap"><h1>Writing</h1><div class="viewtabs">${tabs}</div></div></div><div class="wrap library">
 <div class="toolbar"><select aria-label="Language">${options([['','All languages'],...Object.entries(langName)],language)}</select></div>
 <div class="shelf">${posts.map(e=>{
 const l=language||(e.en?'en':'he')
 return `<article lang="${l}" dir="${l==='he'?'rtl':'ltr'}"><a class="kicker" href="#writing/${esc(e.topic)}" lang="en" dir="ltr">${esc(writingTopics[e.topic])}</a>
 <h2><a href="#writing/${esc(e.id)}/${l}">${esc(e[l].title)}</a></h2>
 <p>${esc(e[l].body.slice(0,180))}${e[l].body.length>180?'…':''}</p>
 <div class="tools"><small>${getDate(e.date,l)}</small>${['en','he'].filter(k=>e[k]).map(k=>`<a href="#writing/${esc(e.id)}/${k}">${langName[k]}</a>`).join('')}</div></article>`
 }).join('')||(!links||topic||language?'<p class="empty">No posts here yet.</p>':'')}</div>${!topic&&!language?links:''}</div>`
 writer.querySelector('select').onchange=e=>location.hash=url(topic,e.target.value)
}
