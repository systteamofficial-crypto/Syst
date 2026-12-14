/* Syst Atomic Startup + existing component-level loading states. */
(()=>{
'use strict';
const root=document.documentElement;
const states=new WeakMap();
const observer='IntersectionObserver'in window?new IntersectionObserver(es=>{for(const e of es)e.target.classList.toggle('syst-loading-visible',e.isIntersecting);},{rootMargin:'60px'}):null;
function begin(el,kind='card'){
 if(!el)return()=>{};states.get(el)?.end();let done=false;
 el.setAttribute('aria-busy','true');
 const timer=setTimeout(()=>{if(done)return;el.dataset.systLoading=kind;observer?.observe(el);if(!observer)el.classList.add('syst-loading-visible');},150);
 const end=()=>{if(done)return;done=true;clearTimeout(timer);observer?.unobserve(el);delete el.dataset.systLoading;el.classList.remove('syst-loading-visible');el.removeAttribute('aria-busy');if(states.get(el)?.end===end)states.delete(el);};
 states.set(el,{end});return end;
}
window.SystLoading={begin};
if(root.dataset.systBoot!=='loading')return;
const tasks=new Map(),locked=[];
let finished=false,skipTimer=0;
const isPending=()=>!finished&&root.dataset.systBoot==='loading';
function track(name,promise){
 const task=Promise.resolve(promise).then(()=>({name,ok:true}),error=>({name,ok:false,error:String(error?.message||error)}));
 if(isPending())tasks.set(name,task);return task;
}
function finish(reason='ready'){
 if(!isPending())return;
 finished=true;clearTimeout(window.__systBootDeadline);clearTimeout(skipTimer);
 for(const el of locked){el.inert=false;el.removeAttribute('data-syst-boot-inert');}
 const overlay=document.getElementById('syst-boot');
 const focused=overlay?.contains(document.activeElement);
 root.dataset.systBootResult=reason;root.dataset.systBoot='revealing';
 overlay?.setAttribute('aria-hidden','true');if(overlay)overlay.inert=true;
 if(focused){const target=document.getElementById('principal');target?.setAttribute('tabindex','-1');target?.focus({preventScroll:true});}
 const remove=()=>{if(root.dataset.systBoot==='revealing')delete root.dataset.systBoot;overlay?.remove();};
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)remove();else{overlay?.addEventListener('transitionend',remove,{once:true});setTimeout(remove,400);}
 window.dispatchEvent(new CustomEvent('syst:boot-ready',{detail:{reason}}));
}
window.SystBoot={track,finish,get pending(){return isPending();}};
function waitForImage(img){
 return new Promise(resolve=>{
  let settled=false;
  const complete=()=>{if(settled)return;settled=true;img.removeEventListener('load',complete);img.removeEventListener('error',complete);if(img.naturalWidth&&typeof img.decode==='function')Promise.resolve().then(()=>img.decode()).catch(()=>{}).then(resolve);else resolve();};
  img.addEventListener('load',complete);img.addEventListener('error',complete);
  if(img.loading==='lazy')img.loading='eager';
  if(img.complete)complete();
 });
}
async function prepare(){
 if(!isPending())return;
 try{
  // The deferred application modules register their initial asynchronous tasks before this runs.
  const results=await Promise.all([...tasks.values()]);
  if(!isPending())return;
  const images=[...document.images].filter(img=>!img.closest('#syst-boot')&&(img.currentSrc||img.getAttribute('src')||img.getAttribute('srcset')));
  await Promise.all([document.fonts?.ready||Promise.resolve(),...images.map(waitForImage)]);
  if(!isPending())return;
  try{window.SystHeroScene?.warmUp?.();}catch(error){console.warn('[Syst boot] Hero warm-up:',error);}
  // Give the browser a frame to apply final layout, image decodes and CSS before exposing it.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  if(isPending())finish(results.some(r=>!r.ok)?'partial':'ready');
 }catch(error){console.warn('[Syst boot] Startup degraded:',error);finish('partial');}
}
function start(){
 if(!isPending())return;
 for(const el of document.querySelectorAll('body > header,body > main,body > footer,body > .skip')){if(!el.inert){el.inert=true;el.setAttribute('data-syst-boot-inert','');locked.push(el);}}
 const skip=document.getElementById('syst-boot-skip');
 skip?.addEventListener('click',()=>finish('skipped'),{once:true});
 skipTimer=setTimeout(()=>{if(!isPending())return;const msg=document.getElementById('syst-boot-message');if(msg)msg.textContent='A conexão está demorando um pouco…';if(skip)skip.hidden=false;},8000);
 // A task, rather than a microtask, lets every DOMContentLoaded listener register its promise.
 setTimeout(prepare,0);
}
if(document.readyState==='complete')setTimeout(start,0);else document.addEventListener('DOMContentLoaded',start,{once:true});
})();
