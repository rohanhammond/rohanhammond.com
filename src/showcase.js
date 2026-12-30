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
  for(const entry of entries) entry.target.inView=entry.intersectionRatio>=(entry.target.classList.contains('native') ? .55 : .32)
  sync()
 },{threshold:[0,.32,.55]})
 root.querySelectorAll('.series').forEach((series,n)=>{
  const [label,clips]=collections[n]
  const stage=series.querySelector('.stage')
  const cards=clips.map((id,i)=>{
   const card=document.createElement('button')
   card.className='reel'
   card.innerHTML=`<video muted playsinline webkit-playsinline preload="none" poster="/reels/${id}.jpg"></video>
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
  const videos=cards.map(c=>c.querySelector('video'))
  const count=clips.length
  const wrap=x=>((x%count)+count)%count
  const distance=(i,x)=>wrap(i-x+count/2)-count/2
  let index=0,position=0,frame,drag,dragged=false,wheelTimer,wheel
  function paint(x){
   position=x
   cards.forEach((card,i)=>{
    const delta=distance(i,x),amount=Math.abs(delta),depth=Math.min(1,amount)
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
  let watching=false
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
    if(i===index)setSound(!video.muted)
   }
   video.onpause=()=>{
    if(trackNative&&stage.inView&&!document.hidden&&!dialog.open&&!video.ended&&!drag&&!abort.signal.aborted)needsTap(video,i)
   }
  })
  function update(){
   const visible=stage.inView&&!document.hidden&&!dialog.open
   if(!visible&&audible===setSound)setSound(false)
   videos.forEach((video,i)=>{
    if(i!==index||!visible||(reduced.matches&&!watching)||dragged&&drag){
     video.autoplay=false
     video.pause()
     if(visible&&i===index&&reduced.matches&&!watching)needsTap(video,i)
     return
    }
    video.autoplay=!!trackNative&&!watching
    if(!video.hasAttribute('src')){
     const start=reduced.matches?0:previewStart[clips[i]]||0
     video.src=mediaRoot+clips[i]+'.mp4'+(start?'#t='+start:'')
    }
    if(video.paused)video.play().catch(error=>{
     if(error.name!=='AbortError')needsTap(video,i)
    })
   })
  }
  // Touch and trackpad share the same scroll position and 3D artwork.
  function nativeTrack(){
   stage.classList.add('native')
   function cap(i){
    const b=document.createElement('button')
    b.className='reel cap'
    b.tabIndex=-1
    b.setAttribute('aria-hidden','true')
    b.innerHTML=`<img src="/reels/${clips[i]}.jpg" alt="">`
    b.onclick=()=>step(i===0?1:-1)
    return b
   }
   stage.prepend(cap(count-1))
   stage.append(cap(0))
   // Keep the snap boxes flat. Only the artwork moves in perspective.
   const panels=[...stage.children]
   const slots=panels.map(panel=>{
    const slot=document.createElement('div')
    slot.className='reel-slot'
    panel.replaceWith(slot)
    slot.append(panel)
    return slot
   })
   // The view timeline spans 2.5 slots. Older browsers scrub the same
   // keyframes on the next paint, without measuring the DOM on every scroll.
   const linked=CSS.supports('animation-timeline: view(x)')
   let timer,held=false,scrolling=false,paintFrame,pitch
   function measure(){
    pitch=(slots[count].offsetLeft-slots[1].offsetLeft)/(count-1)
   }
   measure()
   function depthAt(position){
    if(linked&&!reduced.matches)return
    panels.forEach((panel,i)=>{
     panel.style.setProperty('--still',Math.max(-1,Math.min(0,(i-position)*.4-.5))+'s')
    })
   }
   const at=i=>i*pitch
   const jump=i=>{
    stage.scrollTo({left:at(i+1),behavior:'instant'})
    depthAt(i+1)
   }
   function finish(){
    clearTimeout(timer)
    if(held||glide||!stage.isConnected||!pitch)return
    const slot=Math.round(stage.scrollLeft/pitch)
    const next=wrap(slot-1)
    scrolling=false
    if(slot===0||slot===count+1)jump(next)
    else depthAt(slot)
    if(next!==index)step(next-index,0,true)
    else if(current().ended)step(1)
    else update()
   }
   function wait(){
    clearTimeout(timer)
    timer=setTimeout(finish,140)
   }
   // Own horizontal finger movement, leaving vertical pans to the page.
   // Disable CSS snapping during the gesture so short swipes work too.
   let finger,glide=0,suppressClick=false
   function settleTo(slot){
    const start=performance.now(),from=stage.scrollLeft,to=at(slot)
    const duration=reduced.matches?0:Math.min(340,160+Math.abs(to-from)*.85)
    function tick(now){
     const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1
     stage.scrollLeft=to+(from-to)*(1-t)**3
     if(t<1){glide=requestAnimationFrame(tick);return}
     glide=0
     stage.classList.remove('dragging')
     finish()
    }
    glide=requestAnimationFrame(tick)
   }
   function lift(e){
    const g=finger
    finger=null
    held=false
    if(g?.horizontal){
     const speed=e.timeStamp-g.time<90?g.speed:0
     const travel=stage.scrollLeft-g.start
     const advance=Math.abs(travel)>pitch*.21||Math.abs(speed)>.32&&Math.abs(travel)>12
     const slot=advance&&e.type!=='touchcancel'?g.slot+Math.sign(travel):g.slot
     settleTo(Math.max(0,Math.min(count+1,slot)))
    }else{
     if(!scrolling&&current().paused&&current().muted&&!reduced.matches)update()
     wait()
    }
   }
   stage.addEventListener('touchstart',e=>{
    if(e.touches.length!==1){lift({type:'touchcancel'});return}
    suppressClick=false
    held=true
    clearTimeout(timer)
    const {clientX:x,clientY:y}=e.touches[0]
    finger={x,y,last:x,time:e.timeStamp,speed:0}
   },{passive:true})
   stage.addEventListener('touchmove',e=>{
    const g=finger
    if(!g||!pitch||e.touches.length!==1)return
    const {clientX:x,clientY:y}=e.touches[0]
    const dx=g.x-x,dy=g.y-y
    if(!g.horizontal){
     if(Math.max(Math.abs(dx),Math.abs(dy))<5)return
     if(Math.abs(dy)>Math.abs(dx)){finger=null;return}
     cancelAnimationFrame(glide)
     glide=0
     g.horizontal=true
     suppressClick=true
     scrolling=true
     g.start=stage.scrollLeft
     g.slot=Math.round(g.start/pitch)
     stage.classList.add('dragging')
    }
    if(e.cancelable)e.preventDefault()
    g.speed=.4*g.speed+.6*(g.last-x)/Math.max(5,e.timeStamp-g.time)
    g.last=x
    g.time=e.timeStamp
    stage.scrollLeft=Math.max(at(g.slot-1),Math.min(at(g.slot+1),g.start+dx))
   },{passive:false})
   stage.addEventListener('click',e=>{
    if(suppressClick&&e.detail){e.preventDefault();e.stopPropagation()}
   },true)
   stage.addEventListener('touchend',lift,{passive:true})
   stage.addEventListener('touchcancel',lift,{passive:true})
   stage.addEventListener('scroll',()=>{
    if(!linked&&!reduced.matches&&!paintFrame)paintFrame=requestAnimationFrame(()=>{
     paintFrame=0
     if(pitch)depthAt(stage.scrollLeft/pitch)
    })
    scrolling=true
    wait()
   },{passive:true})
   stage.addEventListener('scrollend',finish)
   const resize=new ResizeObserver(()=>{measure();if(!held&&!scrolling)jump(index)})
   resize.observe(stage)
   abort.signal.addEventListener('abort',()=>{resize.disconnect();cancelAnimationFrame(glide);cancelAnimationFrame(paintFrame);clearTimeout(timer)})
   jump(index)
   return {
    busy:()=>held||scrolling||!!glide,
    go(d){
     scrolling=true
     stage.scrollTo({left:at(index+1+d),behavior:reduced.matches?'instant':'smooth'})
     wait()
    }
   }
  }
  const trackNative=matchMedia('(any-pointer: coarse), (max-width: 760px)').matches?nativeTrack():null
  function step(d,velocity=0,settled=false){
   if(trackNative&&d&&!settled){
    setSound(false)
    trackNative.go(d)
    return
   }
   clearTimeout(wheelTimer)
   wheel=null
   cancelAnimationFrame(frame)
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
    if(current&&d&&videos[i].readyState)videos[i].currentTime=reduced.matches?0:previewStart[clips[i]]||0
   })
   if(focusCard&&!trackNative)cards[index].focus({preventScroll:true})
   series.querySelector('small').textContent='0'+(index+1)+' / 0'+count
   if(trackNative){update();return}
   const start=performance.now()
   // Critically damped motion, starting with the release velocity in reels/s.
   const gap=from-target
   const speed=Math.max(-6,Math.min(6,velocity))
   function tick(now){
    const t=Math.max(0,now-start)/1000
    const remaining=(gap+(speed+11*gap)*t)*Math.exp(-11*t)
    if(t>=.85||reduced.matches){paint(target);return}
    paint(target+remaining)
    frame=requestAnimationFrame(tick)
   }
   if(reduced.matches||from===target)paint(target)
   else frame=requestAnimationFrame(tick)
   update()
  }
  players.push(update)
  visibility.observe(stage)
  step(0)
  videos.forEach((video,i)=>{
   video.onended=()=>{if(i===index&&!drag&&!wheel&&!trackNative?.busy())step(1)}
   video.ontimeupdate=()=>{
    if(i===index&&!video.paused&&!watching&&!drag&&!wheel&&!trackNative?.busy()&&video.currentTime>=(previewStart[clips[i]]||0)+7)step(1)
   }
  })
  series.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>step(+b.dataset.step))
  series.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();e.stopPropagation();step(e.key==='ArrowRight'?1:-1)
   }
  }
  window.addEventListener('pageshow',update,options)
  if(trackNative)return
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
  stage.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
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
