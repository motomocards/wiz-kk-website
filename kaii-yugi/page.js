'use strict'
function switchPanels(menu,panels){
 const buttons=[...document.querySelectorAll(menu+' button')]
 const items=[...document.querySelector(panels).children]
 buttons.forEach((button,i)=>{
  button.addEventListener('click',()=>{
   buttons.forEach((b,k)=>b.setAttribute('aria-pressed',k===i))
   items.forEach((item,k)=>item.hidden=i!==k)
  })
  button.addEventListener('keydown',event=>{
   if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(event.key))return
   event.preventDefault()
   const step=['ArrowRight','ArrowDown'].includes(event.key)?1:-1
   const next=buttons[(i+step+buttons.length)%buttons.length]
   next.focus()
   next.click()
  })
 })
}
switchPanels('.people','.profile')
switchPanels('.locations','.shots')
const toggle=document.querySelector('.toggle'),nav=document.querySelector('#nav')
function openNav(open){
 nav.classList.toggle('open',open)
 toggle.setAttribute('aria-expanded',String(open))
 toggle.setAttribute('aria-label',open?'メニューを閉じる':'メニューを開く')
}
toggle.addEventListener('click',()=>openNav(!nav.classList.contains('open')))
document.addEventListener('click',e=>{if(!toggle.contains(e.target))openNav(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&nav.classList.contains('open')){openNav(false);toggle.focus()}
})
const listen=document.getElementById('listen'),label=listen.lastElementChild
const track=new Audio()
track.preload='none'
track.src='assets/whisper.mp3'
track.volume=.68
function setPlaying(playing){
 listen.setAttribute('aria-pressed',String(playing))
 label.textContent=playing?'再生中':'音を試す'
}
listen.hidden=false
listen.addEventListener('click',async()=>{
 if(!track.paused){track.pause();track.currentTime=0;return}
 try{await track.play()}catch{label.textContent='再試行'}
})
track.addEventListener('playing',()=>setPlaying(true))
track.addEventListener('pause',()=>setPlaying(false))
track.addEventListener('ended',()=>setPlaying(false))
document.addEventListener('visibilitychange',()=>{if(document.hidden)track.pause()})

/* スクロール演出：動きを減らす設定の端末と、非対応ブラウザでは何もしない */
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
 const effects=[
  ['.block .num','type'],
  ['.block h2','letters'],
  ['.story p:not(.num):not(.answer)','lines'],
  ['.story .answer','voice'],
  ['#cast h2~p','lines'],
  ['.people button','card',.13],
  ['.profile','lamp'],
  ['.split>div>p:not(.num)','lines'],
  ['.locations button','menu',.09],
  ['.shots','scan'],
  ['.nights figure','scan',.15],
  ['#app .start,#app .price','lamp',.25],
  ['.rules>div','menu',.16],
  ['details','menu',.07],
  ['.end img','scan'],
  ['.end .start,.end p','lamp',.25]
 ]
 const watch=new IntersectionObserver(entries=>{
  for(const {target:el,isIntersecting,boundingClientRect:r} of entries){
   if(!isIntersecting&&r.bottom>0)continue
   watch.unobserve(el)
   el.classList.add('go')
  }
 },{rootMargin:'0px 0px -10% 0px'})
 for(const [selector,name,gap=0] of effects){
  const seen=new Map()
  for(const el of document.querySelectorAll(selector)){
   const n=seen.get(el.parentNode)||0
   seen.set(el.parentNode,n+1)
   el.style.setProperty('--wait',(n*gap).toFixed(2)+'s')
   let last=el
   if(name==='letters'){
    const text=el.textContent
    el.setAttribute('aria-label',text)
    el.replaceChildren(...[...text].map((letter,i)=>{
     const s=document.createElement('span')
     s.setAttribute('aria-hidden','true')
     s.textContent=letter
     s.style.setProperty('--wait',(i*.075).toFixed(3)+'s')
     return s
    }))
    last=el.lastElementChild
    last.addEventListener('animationend',()=>{el.textContent=text;el.removeAttribute('aria-label')},{once:true})
   }
   el.classList.add('fx','fx-'+name)
   last.addEventListener('animationend',e=>{
    if(e.target!==last)return
    el.classList.remove('fx','fx-'+name,'go')
    el.style.removeProperty('--wait')
   })
   watch.observe(el)
  }
 }
}
/* 足音の目盛り：読み進めるごとに一歩ずつ灯り、六つ目だけ赤い */
{
 const trail=document.createElement('div')
 trail.className='trail'
 trail.setAttribute('aria-hidden','true')
 for(let i=0;i<6;i++)trail.append(document.createElement('i'))
 document.querySelector('header').append(trail)
 let waiting=false
 const update=()=>{
  waiting=false
  const room=document.documentElement.scrollHeight-innerHeight
  const count=room>0?Math.min(6,Math.floor(scrollY/room*6+.06)):0
  ;[...trail.children].forEach((step,i)=>step.classList.toggle('on',i<count))
 }
 const ask=()=>{if(!waiting){waiting=true;requestAnimationFrame(update)}}
 addEventListener('scroll',ask,{passive:true})
 addEventListener('resize',ask)
 update()
}
