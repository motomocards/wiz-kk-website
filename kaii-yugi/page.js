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
