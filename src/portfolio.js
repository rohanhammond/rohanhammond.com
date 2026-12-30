import {showcase,setupShowcase} from './showcase.js'
let disposeShowcase
const $=s=>document.querySelector(s),num=i=>String(i).padStart(2,'0')
const projects=[
 ['Michaelia Cash','Shadow AG','hyden','cashForum','mc15','mc5','mc11','mc19','mc18','mc20','mc1'],
 ['Libby Mettam','State campaign','rh30','rh28','rh24','rh26','rh23'],
 ['Jonathan Huston','Nedlands','rh50'],
 ["Hayley Edwards", "Field coverage", "c7", "c8"],
 ["Nitin Vashisht", "Riverton", "c152", "c33"],
 ["Sandra Brewer", "Cottesloe", "c157", "c161"],
 ["Chris Dowson", "State campaign", "c2", "c3"],
 ["Andra Biondi", "Victoria Park", "andra9251", "andra9742", "c4", "c18"],
 ["Aswath Chavittupara", "Morley", "aswath3498", "c86", "c83"],
 ["Michelle Hoffman", "State campaign", "c146", "c145", "c134"],
 ["Lisa Olsson", "Hillarys", "c0", "c1"],
 ["Scott Edwardes", "Kingsley", "c173", "c40"],
 ["Claire Moody", "Brand", "c91", "c87", "c88"],
 ["Tom White", "Curtin", "c46", "c47"],
 ["Vince Connelly", "Moore", "c209", "c206", "c218"],
 ["Matt Moran", "Bullwinkel", "c113", "c112", "c119"],
 ["Mic Fels", "Swan", "c122", "c127"],
 ["Sean Ayres", "Burt", "sean4947", "c199", "c197"],
 ["Trish Botha", "Shared B-roll", "c26"],
 ["Peter Dutton events", "Leader visits", "c106", "c108", "c111"],
 ['Tony Abbott','Event coverage','abbott1','abbott2','abbott3'],
 ['John Howard','Campaign event','howard227','howard228','howard230'],
 ['Angus Taylor','Small business forum','angusForum','taylor'],
 ['On location','Behind the camera','rh1','rh2','rh18','rh3'],
 ['Amalfi Media','Selected commissions','rh12','rh14']
]
const shots=projects.flatMap(([name,label,...imgs],p)=>imgs.map((id,i)=>({name,label,id,p,i})))
const image=id=>id==='aswath3498'?'<img src="assets/aswath3498.jpg" alt="Aswath Chavittupara speaking with a resident in Morley">':id==='hyden'?'<img class="hyden" src="assets/mc-outdoor.jpg" alt="Michaelia Cash posing for a selfie in Hyden">':id==='angusForum'?'<img src="assets/angus-forum.jpg" alt="Angus Taylor speaking at the small business forum">':id==='cashForum'?image('taylor').replace('alt="Angus Taylor"','alt="Michaelia Cash with Angus Taylor"'):id==='rh12'?'<img class="beach" src="assets/beach.jpg" alt="Rohan Hammond reviewing the camera with a client on the beach">':'<img src="assets/'+id+'.webp" alt="'+(shots.find(s=>s.id===id)?.name||'Rohan Hammond')+'">'
const photo=id=>'<button class="photo" data-id="'+id+'">'+image(id)+'</button>'
const arrow=d=>'<button class="arrow" aria-label="'+(d>0?'Next':'Previous')+'" data-dir="'+d+'"><svg width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" stroke-width="1.3" style="transform:scaleX('+d+')"><path d="M1 9H24M16 1L24 9L16 17"/></svg></button>'
const mail='<a href="mailto:rohan@amalfi.media">Contact ↗</a>',title='<h1>Rohan Hammond</h1>'
const header='<header id="top"><div><a href="#showcase">Work</a><button data-about>Profile</button>'+mail+'</div></header>'
const controls='<div class="controls">'+arrow(-1)+'<span></span>'+arrow(1)+'</div>'
const archive=projects.slice(0,-2).map(([name,label,id],i)=>({
 name,label,id,index:i,group:i>=20?'Events':i===0?'Office':i<12?'State':'Federal',
 slug:i===19?'leader-visits':name.toLowerCase().replaceAll(' ','-')
}))
const order=[0,1,20,22,2,8,14,4,15,3,12,9,16,19,7,17,5,21,13,6,10,11,18]
function collection({name,label,id,index,group},i){
 return `<article data-group="${group}">
 <button class="photo" data-id="${id}" aria-label="View ${name}">${image(id)}</button>
 <div><small class="number">${num(i+1)}</small><strong>${name}</strong><small class="seat">${label}</small></div></article>`
}
const work=`<section id="campaign-media">
 <div class="headline"><h2>Political media</h2></div>
 <div class="grid">${order.map(i=>archive[i]).map(collection).join('')}</div>
 </section>`
const footer='<footer><div>Rohan Hammond<br><small>Media Adviser / Amalfi Media</small></div><a href="mailto:rohan@amalfi.media">rohan@amalfi.media ↗</a><a href="#top">Top ↑</a></footer>'
const ids=['rh12','hyden','rh30','mc19','rh1','rh28']
const phone=matchMedia('(max-width: 760px), (max-height: 540px) and (max-width: 980px)')
let v=1,pos=0,active=0,choice=6,observer
phone.onchange=()=>{
 if(choice!==6)return
 const anchor=['#campaign-media','#showcase'].find(s=>$(s).getBoundingClientRect().top<innerHeight/2)
 render(6)
 if(anchor)$(anchor).scrollIntoView({behavior:'instant'})
}
function render(n){
 choice=n;v=n===6?(phone.matches?1:2):n;pos=0;document.body.className='v'+v
 const intro='<div class="intro">'+title+'</div>'
 const layout=v===1?'<div class="screen"></div>'+intro+controls:
 title+'<div class="triptych">'+photo('hyden')+photo('rh12')+photo('rh28')+'</div>'
 disposeShowcase?.()
 $('main').innerHTML='<div class="hero">'+header+layout+'</div>'+showcase+work+footer
 disposeShowcase=setupShowcase(dialog)
 if(v===1)slide(0)
 observer?.disconnect();observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target)}}))
 document.querySelectorAll('#story, #showcase .series, article').forEach(el=>observer.observe(el))
}
function slide(d){
 pos=(pos+d+ids.length)%ids.length
 const id=ids[pos]
 $('.controls span').textContent=num(pos+1)+' / '+num(ids.length)
 if(v===1){$('.hero').classList.toggle('opening',id==='rh12');$('.screen').innerHTML=photo(id);return}
 $('.strip').innerHTML=[-1,0,1].map(j=>j?'<button data-dir="'+j+'" aria-label="'+(j>0?'Next':'Previous')+'">'+image(ids[(pos+j+ids.length)%ids.length])+'</button>':photo(id)).join('')
 $('.readout>div').textContent=shots.find(s=>s.id===id).name
}
const dialog=$('dialog')
function view(i){
 active=(i+shots.length)%shots.length
 const s=shots[active]
 $('.viewer').innerHTML=image(s.id)+'<div class="meta">'+s.name+controls+'</div>'
 $('.meta span').textContent=num(s.i+1)+' / '+num(projects[s.p].length-2)
 if(projects[s.p].length===3)$('.meta .controls').hidden=true; dialog.showModal()
}
function move(d){
 if(dialog.open){if($('.meta')){let s=shots[active],len=projects[s.p].length-2;view(active-s.i+(s.i+d+len)%len)}}
 else if(v===1||v===3)slide(d)
}
function showProfile(){
 $('.viewer').innerHTML=`<div class="about">
  <div class="profileShot">${image('sydney391')}<video playsinline loop preload="auto" src="assets/intro.mp4" aria-label="Amalfi Media studio intro"></video></div>
  <div class="profileCopy">
   <h2>Rohan Hammond</h2>
   <p>I’m a media adviser to Senator Michaelia Cash. Outside politics, I explore cinematic storytelling through independent projects in film and photography.</p>
   <div class="profileLinks">${mail}
   <button class="camera" aria-label="Tap for flash, hold to play intro" title="Hold to play intro">
    <svg viewBox="0 0 92 66" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
     <path d="M9 16h20l6-10h22l6 10h20q5 0 5 5v34q0 5-5 5H9q-5 0-5-5V21q0-5 5-5Z"/>
     <rect class="release" x="11" y="11" width="13" height="5" rx="1"/>
     <path d="M5 26h19m44 0h19M40 11h12M12 32v21" opacity=".55"/>
     <circle cx="77" cy="21" r="2" fill="#ff715b" stroke="none"/>
     <circle cx="46" cy="37" r="21"/><circle cx="46" cy="37" r="17" stroke="#9eb5c7"/>
     <g class="iris">${Array.from({length:6},(_,i)=>`<path transform="rotate(${60*i} 46 37)" d="M38 22L50 30L54 37" />`).join('')}</g>
     <circle class="glass" cx="46" cy="37" r="8" fill="#a9d8fa" stroke="none"/>
    </svg>
   </button></div>
  </div></div>`
 dialog.showModal()
 dialog.scrollTop=0
 const camera=$('.camera')
 function flash(){
  const profileShot=$('.profileShot')
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
   camera.animate([{color:'#a9d8fa'},{color:'white'}],300)
   return
  }
  const fire=(node,frames)=>node.animate(frames,{duration:560,easing:'ease-out'})
  fire($('.release'),{transform:['none','translateY(4px)','none','none']})
  fire($('.iris'),{transform:['none','rotate(38deg) scale(.75)','none']})
  fire($('.glass'),{transform:['none','scale(.08)','none']})
  fire(camera,{transform:['none','translateY(2px) rotate(-4deg)','rotate(2deg)','none']})
  fire(profileShot,[{filter:'none'},{filter:'brightness(1.23) saturate(.45)',offset:.3},{filter:'none'}])
 }
 const video=camera.closest('.about').querySelector('video')
 let input=null,timer,held=false
 function start(key){
  if(input!==null)return
  input=key
  timer=setTimeout(async()=>{
   held=true
   flash()
   video.muted=false
   try{await video.play()}
   catch(error){
    if(error.name!=='NotAllowedError'||!held)return
    video.muted=true
    video.play().catch(()=>{})
   }
  },350)
 }
 video.onplaying=()=>{if(held)video.classList.add('show')}
 function stop(tap=false){
  clearTimeout(timer)
  if(tap&&!held&&input!==null)flash()
  input=null
  held=false
  video.classList.remove('show')
  video.pause()
  if(video.currentTime)video.currentTime=0
 }
 camera.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  camera.setPointerCapture(e.pointerId)
  start(e.pointerId)
 }
 camera.onpointerup=e=>{if(input===e.pointerId)stop(true)}
 camera.onpointercancel=camera.onlostpointercapture=e=>{if(input===e.pointerId)stop()}
 camera.oncontextmenu=e=>e.preventDefault()
 camera.onkeydown=e=>{
  if(e.key===' '||e.key==='Enter'){
   e.preventDefault()
   if(!e.repeat)start(e.key)
  }
 }
 camera.onkeyup=e=>{if(input===e.key){e.preventDefault();stop(true)}}
 camera.onclick=e=>{if(!e.detail&&input===null)flash()}
 const reset=()=>stop()
 window.addEventListener('blur',reset)
 camera.onblur=reset
 dialog.addEventListener('close',()=>{
  stop()
  window.removeEventListener('blur',reset)
 },{once:true})
}
document.onclick=e=>{
 const b=e.target.closest('button')
 if(e.target===dialog||b?.matches('.close'))dialog.close()
 if(!b)return
 const a=b.dataset
 if(a.dir)move(+a.dir)
 if(a.id)view(shots.findIndex(s=>s.id===a.id))
 if('about'in a)showProfile()

}
document.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')move(e.key==='ArrowLeft'?-1:1)
}
render(6)
