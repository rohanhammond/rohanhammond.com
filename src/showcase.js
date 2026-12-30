const collections = [
  ['Piece to camera', ['un', 'discrimination', 'matari', 'workers']],
  ['Animation', ['government', 'christmas', 'lies', 'netzero']]
]
const asset = (id, ext) => '/reels/' + id + '.' + ext
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const stepButton = (d,label) => `<button data-step="${d}" aria-label="${d<0?'Previous':'Next'} ${label} reel">
<svg width="25" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" stroke-width="1.4" style="transform:scaleX(${d})"><path d="M1 9H24M16 1L24 9L16 17"/></svg></button>`
export const showcase = `<section id="showcase" aria-labelledby="story">
<h2 id="story">Storytelling first.</h2><div class="pair">
${collections.map(([label])=>`<div class="series" role="group" aria-label="${label}" aria-roledescription="carousel">
 <div class="stage">
  <button class="wing" data-step="-1" tabindex="-1" aria-label="Previous ${label}"><img alt=""></button>
  <button class="watch" aria-label="Watch ${label} with sound"><video muted playsinline preload="none"></video><span aria-hidden="true">▶</span></button>
  <button class="wing" data-step="1" tabindex="-1" aria-label="Next ${label}"><img alt=""></button>
 </div>
 <div class="reelbar">${stepButton(-1,label)}<div><h3>${label}</h3><small aria-live="polite"></small></div>${stepButton(1,label)}</div>
</div>`).join('')}</div></section>`

export function setupShowcase(dialog){
 const root=document.querySelector('#showcase')
 const abort=new AbortController()
 const options={signal:abort.signal}
 const viewer=dialog.querySelector('.viewer')
 const players=[]
 const sync=()=>players.forEach(update=>update())
 document.addEventListener('visibilitychange',sync,options)
 reduced.addEventListener('change',sync,options)
 const modalObserver=new MutationObserver(sync)
 modalObserver.observe(dialog,{attributes:true,attributeFilter:['open']})
 const visibility=new IntersectionObserver(entries=>{
  for(const entry of entries) entry.target.inView=entry.intersectionRatio>=.32
  sync()
 },{threshold:[0,.32]})
 root.querySelectorAll('.series').forEach((series,n)=>{
  const [label,clips]=collections[n]
  const video=series.querySelector('video')
  const stage=series.querySelector('.stage')
  const wings=stage.querySelectorAll('img')
  let index=0, start, swiped=false
  const clip=d=>clips[(index+d+clips.length)%clips.length]
  function update(){
   if(!stage.inView||document.hidden||dialog.open||reduced.matches){video.pause();return}
   if(!video.hasAttribute('src'))video.src=asset(clip(0),'mp4')
   video.muted=true
   video.play().catch(()=>{})
  }
  players.push(update)
  visibility.observe(stage)
  function step(d){
   index=(index+d+clips.length)%clips.length
   video.removeAttribute('src')
   video.poster=asset(clip(0),'jpg')
   video.load()
   wings[0].src=asset(clip(-1),'jpg')
   wings[1].src=asset(clip(1),'jpg')
   series.querySelector('small').textContent='0'+(index+1)+' / 0'+clips.length
   if(d&&!reduced.matches)video.animate([{opacity:.4,transform:'translateX('+d*12+'%)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.7,.2,1)'})
   update()
  }
  step(0)
  video.onended=()=>step(1)
  series.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>step(+b.dataset.step))
  series.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();e.stopPropagation();step(e.key==='ArrowRight'?1:-1)
   }
  }
  stage.onpointerdown=e=>{start=e.clientX;swiped=false}
  stage.onpointercancel=()=>{start=undefined}
  stage.onpointerup=e=>{
   if(Math.abs(e.clientX-start)>32){swiped=true;step(e.clientX<start?1:-1)}
   start=undefined
  }
  stage.addEventListener('click',e=>{if(swiped&&e.detail)e.stopImmediatePropagation()},true)
  series.querySelector('.watch').onclick=()=>{
   viewer.innerHTML=`<video class="cinema" aria-label="${label}" controls playsinline poster="${video.poster}" src="https://pub-44f737fca8834fddaf1698ca1ceca309.r2.dev/media/showcase-v1/${clip(0)}.mp4"></video>`
   dialog.showModal()
   const player=viewer.firstElementChild
   player.play().catch(()=>{})
   dialog.addEventListener('close',()=>{player.pause();player.remove()},{once:true})
  }
 })
 return ()=>{abort.abort();visibility.disconnect();modalObserver.disconnect();root.querySelectorAll('video').forEach(v=>v.pause())}
}
