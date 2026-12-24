(()=>{
 const {host,website}=document.querySelector('script[data-website][data-host]').dataset
 if(location.protocol!=='https:'||location.host!==host||/\/preview(?:\/|$)/i.test(location.pathname))return
 const script=document.createElement('script')
 script.src='https://cloud.umami.is/script.js'
 script.dataset.websiteId=website
 script.dataset.autoPageview='false'
 script.dataset.autoTrack='true'
 script.dataset.excludeSearch='true'
 // A typeset equation has visual HTML, MathML and a source annotation. Keep
 // one readable copy in click labels so each paper is easy to identify.
 function clickLabel(a){
  if(!a.querySelector?.('.katex'))return a.textContent.trim()
  const label=a.cloneNode(true)
  label.querySelectorAll('.mathInline,.mathBlock').forEach(formula=>{
   const tex=formula.querySelector('annotation[encoding="application/x-tex"]')?.textContent||''
   formula.replaceWith('$'+tex+'$')
  })
  return label.textContent.trim()
 }
 function view(){
  const hash=location.hash.slice(1)
  const route=/^(home|research|writing|about)(\/[\w-]+){0,3}$/.test(hash)?hash:'home'
  window.umami?.track(props=>({...props,url:location.pathname+route}))
 }
 script.onload=()=>{
  view()
  window.addEventListener('hashchange',view)
  function click(e){
   if(e.type==='auxclick'&&e.button!==1)return
   const a=e.target.closest('a,button')
   if(!a)return
   const paper=a.closest('[data-paper]')?.dataset.paper
   let name,item
   if(a.dataset.document){name='Writing '+a.dataset.format;item=a.dataset.document}
   else if(a.matches('[data-point],[data-scene]')){name='Pipeline';item=clickLabel(a)}
   else if(a.href&&!a.getAttribute('href').startsWith('#')){
    if(/CV_Lazarev_web\.pdf/i.test(a.pathname)){name='CV PDF';item='CV'}
    else if(paper){
     const label=clickLabel(a)
     name=/pdf/i.test(a.pathname+' '+label)?'Paper PDF':'Publication link'
     item=paper===label&&a.querySelector?.('.katex')?paper:paper+' · '+label
    }
    else if(a.protocol==='https:'||a.protocol==='http:'){name='External link';item=a.hostname}
   }
   if(name)window.umami?.track(name,{item:item.slice(0,240)})
  }
  for(const event of ['click','auxclick'])document.addEventListener(event,click,true)
 }
 document.head.append(script)
})()
