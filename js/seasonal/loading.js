/* Component-level loading states; never block page startup. */
(()=>{
'use strict';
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
})();
