let siteData,baseline
async function initialize(){
 const res=await fetch('content.json',{cache:'no-cache'})
 if(!res.ok)throw Error('Cannot load content')
 siteData=baseline=await res.json()
 approvedEssays=siteData.essays
 paintAbout()
 const desc=document.querySelector('.description')
 desc.innerHTML=siteText(siteData.introduction)
 desc.hidden=!siteData.introduction
}
function route(){
 let [section,topic,lang]=location.hash.slice(1).split('/')
 if(['contact','top','main'].includes(section)){
  if(section==='top')window.scrollTo({top:0})
  else document.getElementById(section).focus()
  return
 }
 const current=['about','research','writing'].includes(section)?section:'home'

 if(current!=='writing')writer.replaceChildren()

 if(current==='home')paintHome(topic,lang)
 if(current==='research')paintResearch(topic)
 if(current==='writing')paintWriting(topic,lang)

 document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!=='panel-'+current)
 document.querySelectorAll('nav a').forEach(a=>{
  if(a.hash==='#'+current)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
 document.title=({home:'Daniel Lazarev',about:'About',research:topic==='papers'?'Papers':'Research',writing:writingName})[current]+(current==='home'?'':' · Daniel Lazarev')
 let target=null
 if(current==='research'&&lang){
  const works=researchRoot.querySelectorAll('[data-work-id]')
  target=Array.from(works).find(row=>row.dataset.workId===lang)
  if(target){
   target.tabIndex=-1
   target.focus({preventScroll:true})
  }
 }
 if(current==='about'){
  if(['education','experience'].includes(topic))target=document.getElementById(topic)
  if(aboutByKey(topic))target=document.getElementById('profile-'+aboutByKey(topic).id)
 }
 if(current==='home'&&siteData.highlights.some(a=>a.id===(lang||topic)))target=document.querySelector('#selection')
 if(target)target.scrollIntoView({behavior:'instant'})
 else window.scrollTo({top:0,behavior:'instant'})
}
initialize().then(()=>{
 window.addEventListener('hashchange',route)
 // A fresh tab with a contact anchor still needs a page behind the footer.
 if(['#contact','#top','#main'].includes(location.hash)){
  paintHome()
  home.hidden=false
 }
 route()
}).catch(err=>{
 console.error(err)
 const alert=document.createElement('p')
 alert.className='wrap';alert.setAttribute('role','alert')
 alert.textContent='Some content could not load. Please reload this page.'
 document.querySelector('main').prepend(alert)
})
