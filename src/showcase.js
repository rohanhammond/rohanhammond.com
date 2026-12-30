const collections = [
  ['Piece to camera', ['un', 'discrimination', 'matari', 'workers']],
  ['Animation', ['government', 'christmas', 'lies', 'netzero']]
]
const mediaRoot='https://pub-44f737fca8834fddaf1698ca1ceca309.r2.dev/media/inline-v1/'
const previewStart={government:7.5,christmas:.2,lies:9.5,netzero:2.8}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const stepButton = (d,label) => `<button data-step="${d}" aria-label="${d<0?'Previous':'Next'} ${label} reel">
<svg width="25" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" stroke-width="1.4" style="transform:scaleX(${d})"><path d="M1 9H24M16 1L24 9L16 17"/></svg></button>`
export const showcase = `<section id="showcase" aria-labelledby="story">
<h2 id="story">Storytelling first.</h2><div class="pair">
${collections.map(([label])=>`<div class="series" role="group" aria-label="${label}" aria-roledescription="carousel">
 <div class="stage"></div>
 <div class="reelbar">${stepButton(-1,label)}<div><h3>${label}</h3><small aria-live="polite"></small></div>${stepButton(1,label)}</div>
</div>`).join('')}</div></section>`

export function setupShowcase(dialog){
 const root=document.querySelector('#showcase')
 const abort=new AbortController()
 const options={signal:abort.signal}
 let audible=null
 const players=[]
 const sync=()=>players.forEach(update=>update())
 document.addEventListener('visibilitychange',sync,options)
 reduced.addEventListener('change',sync,options)
 const modalObserver=new MutationObserver(sync)
 modalObserver.observe(dialog,{attributes:true,attributeFilter:['open']})
 const visibility=new IntersectionObserver(entries=>{
  for(const entry of entries) entry.target.inView=entry.intersectionRatio>=(entry.target.classList.contains('touch-deck') ? .55 : .32)
  sync()
 },{threshold:[0,.32,.55]})
 root.querySelectorAll('.series').forEach((series,n)=>{
  const [label,clips]=collections[n]
  const stage=series.querySelector('.stage')
  const mobile=matchMedia('(any-pointer: coarse), (max-width: 760px)').matches
  stage.classList.toggle('touch-deck',mobile)
  const cards=clips.map((id,i)=>{
   const card=document.createElement('button')
   card.className='reel'
   card.innerHTML=`<video muted playsinline webkit-playsinline preload="none" poster="/reels/${id}.jpg"></video>
   ${mobile?`<img class="reel-poster" src="/reels/${id}.jpg" alt="">`:''}
   <span aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
    <path class="play" fill="currentColor" d="M7 4L20 12L7 20Z"/>
    <path d="M3 9h4l5-4v14l-5-4H3Z"/>
    <path class="silent" d="m16 10 5 5m0-5-5 5"/>
    <path class="sound" d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>
   </svg></span>`
   stage.append(card)
   card.onclick=e=>{
    if(dragged&&e.detail)return
    if(i===index)toggleSound()
    else step(Math.sign(distance(i,index)))
   }
   return card
  })
  // Give the glass its own opacity layer so dragging never changes an
  // inherited style on the playing video or its controls.
  const glass=mobile?cards.map(card=>{
   const pane=document.createElement('i')
   pane.setAttribute('aria-hidden','true')
   card.append(pane)
   return pane
  }):null
  const icons=cards.map(card=>card.querySelector('span'))
  const videos=cards.map(c=>c.querySelector('video'))
  const count=clips.length
  const wrap=x=>((x%count)+count)%count
  const distance=(i,x)=>wrap(i-x+count/2)-count/2
  let index=0,position=0,frame,drag,dragged=false,wheelTimer,wheel
  // One continuous arc moves both cards from the first pixel of a swipe.
  function pose(delta){
   const a=Math.abs(delta),d=Math.min(1,a),side=Math.sign(delta)
   const turn=Math.sin(d*Math.PI/2)
   const bend=Math.sin(d*Math.PI)
   const shift=d*(1.8-.8*d)
   const x=side*(shift*(side>0?43:46)+Math.max(0,a-1)*95)
   const angle=side*(42*turn+18*bend*bend)
   const scale=1-.18*turn-.065*bend*bend
   return {
    transform:`translate3d(${x}%,0,0) perspective(640px) rotateY(${angle}deg) scale(${scale})`,
    opacity:Math.max(0,Math.min(1,(1.25-a)*4)),
    glass:turn*turn,
    icon:Math.max(0,1-3*turn*turn)
   }
  }
  function paint(x){
   position=x
   cards.forEach((card,i)=>{
    const delta=distance(i,x),amount=Math.abs(delta),depth=Math.min(1,amount)
    if(mobile){
     if(amount>=1.25){
      if(card.style.opacity!=='0'){
       card.style.opacity=0
       card.style.pointerEvents='none'
      }
      return
     }
     const p=pose(delta)
     card.style.transform=p.transform
     card.style.opacity=p.opacity
     card.style.zIndex=amount<.5?'2':'1'
     glass[i].style.opacity=p.glass
     icons[i].style.opacity=p.icon
     card.style.pointerEvents='auto'
     return
    }
    // Meet edge to edge before swapping layers, then tuck behind the centre.
    const t=Math.max(0,(depth-.5)*2)
    const rest=t*t*(3-2*t)
    card.style.setProperty('--depth',depth*depth*(3-2*depth))
    card.style.setProperty('--rest',Math.sign(delta)*rest)
    card.style.setProperty('--offset',delta*(1-rest))
    card.style.opacity=Math.min(1,Math.max(0,(1.45-amount)*2.25))
    card.style.zIndex=Math.round((2-amount)*100)
    card.style.pointerEvents=amount>1.4?'none':'auto'
   })
  }
  let watching=false,flight=null,restart=null
  // Let the browser interpolate the release on its own animation clock.
  // A new drag can pick up the exact point reached by the previous one.
  function interrupt(){
   if(!flight)return
   const {animations,at,duration}=flight
   flight=null
   const elapsed=animations[0].currentTime||0
   animations.forEach(anim=>anim.cancel())
   paint(at(Math.min(1,elapsed/duration)))
  }
  function glide(from,to,velocity){
   const gap=to-from
   const duration=290+130*Math.min(1,Math.abs(gap))
   const tangent=Math.sign(gap)*Math.min(Math.abs(gap)*2.5,
    Math.max(0,Math.sign(gap)*velocity)*duration/1000)
   const at=u=>to-(1-u)**3*(gap*(1+3*u+6*u*u)-tangent*u*(1+3*u))
   const animations=[]
   const timing={duration,fill:"backwards"}
   paint(to)
   for(const [i,card] of cards.entries()){
    const poses=Array.from({length:21},(_,n)=>{
     const delta=distance(i,at(n/20))
     return {...pose(delta),zIndex:Math.abs(delta)<.5?2:1}
    })
    if(!poses.some(p=>p.opacity))continue
    animations.push(card.animate(poses.map(({transform,opacity})=>({transform,opacity})),timing))
    animations.push(card.animate(poses.map(({zIndex})=>({zIndex})),timing))
    animations.push(glass[i].animate(poses.map(p=>({opacity:p.glass})),timing))
    animations.push(icons[i].animate(poses.map(p=>({opacity:p.icon})),timing))
   }
   flight={animations,at,duration}
   animations[0].onfinish=()=>{
    if(flight?.animations!==animations)return
    flight=null
    update()
   }
  }
  abort.signal.addEventListener('abort',interrupt)
  const current=()=>videos[index]
  function setSound(on){
   const video=current()
   video.muted=!on
   if(on)audible=setSound
   else if(audible===setSound)audible=null
   cards[index].classList.toggle('audible',on)
   cards[index].setAttribute('aria-label',(on?'Mute ':'Unmute ')+label+' reel')
  }
  function toggleSound(){
   const on=current().muted
   if(on&&audible)audible(false)
   watching=true
   setSound(on)
   update()
  }
  function needsTap(video,i){
   if(i!==index||!video.paused)return
   setSound(false)
   cards[i].classList.add('needs-tap')
   cards[i].setAttribute('aria-label','Play '+label+' reel')
  }
  videos.forEach((video,i)=>{
   video.defaultMuted=true
   video.muted=true
   video.playsInline=true
   video.onplaying=()=>{
    cards[i].classList.remove('needs-tap')
    if(mobile){
     // Safari may remove its native poster before the first decoded frame.
     const reveal=()=>{
      if(i===index&&!video.paused)cards[i].classList.add('has-frame')
     }
     if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(reveal)
     else requestAnimationFrame(reveal)
    }
    if(i===index)setSound(!video.muted)
   }
   video.onpause=()=>{
    if(mobile&&stage.inView&&!document.hidden&&!dialog.open&&!video.ended&&!drag&&!flight&&!abort.signal.aborted)needsTap(video,i)
   }
  })
  function loadReel(video,i){
   if(video.hasAttribute('src'))return
   const start=reduced.matches?0:previewStart[clips[i]]||0
   video.src=mediaRoot+clips[i]+'.mp4'+(start?'#t='+start:'')
  }
  function update(){
   const visible=stage.inView&&!document.hidden&&!dialog.open
   if(!visible&&audible===setSound)setSound(false)
   videos.forEach((video,i)=>{
    if(i!==index||!visible||(reduced.matches&&!watching)||(!mobile&&dragged&&drag)||(flight&&!watching&&video.paused)){
     if(mobile&&i!==index)cards[i].classList.remove('has-frame')
     video.autoplay=false
     video.pause()
     if(visible&&i===index&&reduced.matches&&!watching)needsTap(video,i)
     return
    }
    if(restart===video){
     if(video.readyState)video.currentTime=reduced.matches?0:previewStart[clips[i]]||0
     restart=null
    }
    video.autoplay=!!mobile&&!watching
    loadReel(video,i)
    if(video.paused)video.play().catch(error=>{
     if(error.name!=='AbortError')needsTap(video,i)
    })
   })
  }
  function step(d,velocity=0){
   clearTimeout(wheelTimer)
   wheel=null
   cancelAnimationFrame(frame)
   interrupt()
   const from=position
   const target=index+Math.round((from-index)/count)*count+d
   if(d){
    setSound(false)
    watching=false
   }
   index=wrap(target)
   const focusCard=cards.includes(document.activeElement)
   cards.forEach((card,i)=>{
    const current=i===index
    card.classList.toggle('watch',current)
    card.tabIndex=current?0:-1
    if(current)setSound(!videos[i].muted)
    else card.setAttribute('aria-label','Show '+label+' reel '+(i+1))
    if(current&&d)restart=videos[i]
   })
   if(focusCard&&!mobile)cards[index].focus({preventScroll:true})
   series.querySelector('small').textContent='0'+(index+1)+' / 0'+count
   if(mobile&&!reduced.matches&&Math.abs(from-target)>.001){
    glide(from,target,velocity)
    if(stage.inView&&d){
     current().preload='metadata'
     loadReel(current(),index)
    }
    update()
    return
   }
   const start=performance.now()
   const gap=from-target,speed=Math.max(-6,Math.min(6,velocity))
   function tick(now){
    const t=Math.max(0,now-start)/1000
    const remaining=(gap+(speed+11*gap)*t)*Math.exp(-11*t)
    if(t>=.85||reduced.matches){paint(target);return}
    paint(target+remaining)
    frame=requestAnimationFrame(tick)
   }
   if(mobile||reduced.matches||from===target)paint(target)
   else frame=requestAnimationFrame(tick)
   update()
  }
  players.push(update)
  visibility.observe(stage)
  step(0)
  videos.forEach((video,i)=>{
   video.onended=()=>{if(i===index&&!drag&&!wheel)step(1)}
   video.ontimeupdate=()=>{
    if(i===index&&!flight&&!video.paused&&!watching&&!drag&&!wheel&&video.currentTime>=(previewStart[clips[i]]||0)+7)step(1)
   }
  })
  series.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>step(+b.dataset.step))
  series.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();e.stopPropagation();step(e.key==='ArrowRight'?1:-1)
   }
  }
  window.addEventListener('pageshow',update,options)
  function gesture(now){
   return {base:position,width:cards[0].offsetWidth,last:now,velocity:0,travel:0}
  }
  function track(g,travel,now){
   const dt=Math.max(5,now-g.last)
   const speed=(travel-g.travel)*1000/dt
   g.velocity+=Math.min(1,dt/55)*(speed-g.velocity)
   g.last=now
   g.travel=travel
   if(!reduced.matches)paint(g.base+travel)
  }
  function settle(g,now){
   const v=g.velocity*Math.exp(-Math.max(0,now-g.last-35)/65)
   const coast=Math.max(-.42,Math.min(.42,v*.17))
   const origin=index+Math.round((position-index)/count)*count
   const projected=g.base+g.travel+coast
   const target=Math.round(projected)
   step(target-origin,v)
  }
  if(mobile){
   // Touch events and display frames arrive at different rates. Sample
   // the path at a consistent time between events, including on ProMotion.
   function follow(now){
    const g=drag
    if(!g?.touch||!dragged)return
    const time=now-8
    const path=g.path
    while(path.length>2&&path[1].time<=time)path.shift()
    const [a,b]=path
    const progress=Math.min(1,Math.max(0,(time-a.time)/Math.max(1,b.time-a.time)))
    // Bridge a late sample by at most 6px, then stop predicting.
    const lead=a.initial ? 0 : Math.max(0,Math.min(22,time-b.time))
    const limit=6/g.width
    const slope=(b.travel-a.travel)/Math.max(8,b.time-a.time)
    const prediction=Math.max(-limit,Math.min(limit,slope*lead))
    const goal=g.base+Math.max(-1,Math.min(1,a.travel+(b.travel-a.travel)*progress+prediction))
    const dt=Math.min(34,Math.max(1,now-g.paintTime))
    g.paintTime=now
    const next=position+(goal-position)*(1-Math.exp(-dt/11))
    g.visibleSpeed=(next-position)*1000/dt
    if(time>=b.time+22&&Math.abs(goal-next)<.0005){
     paint(goal)
     g.visibleSpeed=0
     frame=0
     return
    }
    paint(next)
    frame=requestAnimationFrame(follow)
   }
   function lift(e){
    if(!drag?.touch)return
    const g=drag
    drag=null
    if(!dragged){
     if(current().ended)step(1)
     else if(current().paused&&!reduced.matches)update()
     return
    }
    const speed=e.timeStamp-g.last<90?g.velocity:0
    const flick=Math.abs(speed)>1.3&&Math.abs(g.travel)>.055
    const advance=Math.abs(g.travel)>.21||flick
    const target=e.type==='touchcancel'?Math.round(position):
     advance?Math.round(g.base)+Math.sign(g.travel):Math.round(g.base)
    step(target-(index+Math.round((position-index)/count)*count),speed?g.visibleSpeed:0)
   }
   stage.addEventListener('touchstart',e=>{
    if(e.touches.length!==1){lift({type:'touchcancel'});return}
    const {clientX:x,clientY:y}=e.touches[0]
    dragged=false
    drag={...gesture(e.timeStamp),touch:true,x,y}
   },{passive:true})
   stage.addEventListener('touchmove',e=>{
    if(!drag?.touch||e.touches.length!==1)return
    const dx=drag.x-e.touches[0].clientX
    if(!dragged){
     const dy=drag.y-e.touches[0].clientY
     if(Math.max(Math.abs(dx),Math.abs(dy))<5)return
     if(Math.abs(dy)>Math.abs(dx)){drag=null;return}
     dragged=true
     cancelAnimationFrame(frame)
     frame=0
     interrupt()
     drag.base=position
     drag.paintTime=performance.now()
     drag.visibleSpeed=0
     drag.path=[{initial:true,time:Math.min(e.timeStamp-14,Math.max(drag.last,e.timeStamp-32)),travel:0}]
    }
    // Cancel Safari's sideways page pan only after locking to a reel.
    if(e.cancelable)e.preventDefault()
    const travel=Math.max(-1,Math.min(1,dx/(drag.width*.82)))
    const speed=(travel-drag.travel)*1000/Math.max(6,e.timeStamp-drag.last)
    drag.velocity+=.5*(speed-drag.velocity)
    drag.last=e.timeStamp
    drag.travel=travel
    if(!reduced.matches)drag.path.push({time:e.timeStamp,travel})
    if(!frame&&!reduced.matches)frame=requestAnimationFrame(follow)
   },{passive:false})
   stage.addEventListener('touchend',lift,{passive:true})
   stage.addEventListener('touchcancel',lift,{passive:true})
  }
  stage.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||(mobile&&e.pointerType==='touch'))return
   if(wheel)settle(wheel,e.timeStamp)
   dragged=false
   drag={...gesture(e.timeStamp),id:e.pointerId,x:e.clientX}
  }
  stage.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   const dx=drag.x-e.clientX
   if(!dragged){
    if(Math.abs(dx)<5)return
    dragged=true
    stage.setPointerCapture(e.pointerId)
    interrupt()
    drag.base=position
    cancelAnimationFrame(frame)
    update()
   }
   track(drag,dx/drag.width,e.timeStamp)
  }
  function release(e){
   if(drag?.id!==e.pointerId)return
   const g=drag
   drag=null
   if(dragged){
    if(e.type==='pointerup')settle(g,e.timeStamp)
    else step(0)
   }else if(videos[index].ended)step(1)
  }
  stage.onpointerup=stage.onpointercancel=release
  // Touch starts with implicit capture on the card. Its loss bubbles here
  // when the stage takes over, while the swipe is still in progress.
  stage.onlostpointercapture=e=>{if(e.target===stage)release(e)}
  stage.addEventListener('wheel',e=>{
   if(e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return
   e.preventDefault()
   if(drag)return
   if(!wheel){
    cancelAnimationFrame(frame)
    interrupt()
    wheel=gesture(e.timeStamp-16)
   }
   // Trackpad events already include momentum. Follow them until they stop.
   const dx=e.deltaX*(e.deltaMode===1?16:1)
   track(wheel,wheel.travel+dx/wheel.width,e.timeStamp)
   clearTimeout(wheelTimer)
   wheelTimer=setTimeout(()=>settle(wheel,wheel.last+70),85)
  },{passive:false})
  abort.signal.addEventListener('abort',()=>{clearTimeout(wheelTimer);cancelAnimationFrame(frame)})

 })
 return ()=>{abort.abort();visibility.disconnect();modalObserver.disconnect();root.querySelectorAll('video').forEach(v=>v.pause())}
}
