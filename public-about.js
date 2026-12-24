const aboutSections={education:'Education',experience:'Experience'}
function aboutByKey(key){
 return siteData.about.find(r=>r.id===(key==='berger'?'csail':key))
}
function shortOrganization(key,r){
 if(r.org==='MIT Computer Science and Artificial Intelligence Laboratory (CSAIL)')return key==='berger'?'MIT CSAIL':'Massachusetts Institute of Technology'
 return r.org
}
function profileLogo(r,key){
 let logo=r.logo
 if(key==='csail'&&logo==='marks/csail.png')logo='marks/mit.svg'
 return logo? `<img class="mark" style="--logoScale:${r.scale/100}" alt="" src="${esc(logo)}">`:'<div aria-hidden="true"></div>'
}
function profileRow(r,preview=false){
 const roleFirst=r.section==='experience'&&r.roles.length===1
 const link=(txt,url)=>url?`<a href="${esc(url)}">${siteText(txt)}</a>`:siteText(txt)
 const org=link(r.org||'Institution',r.url)
 const roleText=role=>siteText(role.title||(r.section==='education'?'Degree':'Role'))
 const roles=r.roles.map((role,i)=>
  (!roleFirst?`<p class="${i?'subrole':''}">${roleText(role)}</p>`:'')+
  [role.description,role.dates].filter(Boolean).map(x=>`<p class="note">${siteText(x)}</p>`).join('')).join('')
 const more=r.details?`<details><summary>${siteText(r.detailsTitle||'More details')}</summary><p class="note">${siteText(r.details)}</p></details>`:''
 return `<article ${preview?'':'id="profile-'+r.id+'"'}>
 ${profileLogo(r)}
 <div><h3>${roleFirst?roleText(r.roles[0]):org}</h3>${roleFirst?'<p>'+org+'</p>':''}${roles}
 ${r.linkUrl?'<p class="note">'+link(r.linkText||r.linkUrl,r.linkUrl)+'</p>':''}${more}</div>
 <div class="rowMeta">${r.dates?'<span>'+siteText(r.dates)+'</span>':''}
</div>
 </article>`
}
function paintAbout(){
 document.getElementById('profileRows').innerHTML=Object.entries(aboutSections).map(([section,title])=>{
  const rows=siteData.about.filter(r=>!r.hidden&&r.section===section)
  if(!rows.length&&!privatePreview)return ''
  return `<section id="${section}" class="group"><div><h2>${title}</h2>
</div>
  <div class="rows">${rows.map(r=>profileRow(r)).join('')}</div></section>`
 }).join('')
}
