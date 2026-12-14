/* Automatic seasonal controller; the optional root preview is the only UI for simulated time. */
(()=>{'use strict';
const Time=window.SystTime, view=window.SystSeasonalPreview, root=document.documentElement;
if(!Time||!view)return;
const clock=new Time.Clock({probe:new URL('js/seasonal/time-probe.json',document.baseURI)});
let timer=0,retry=30000,nextSync=0,preview=null,desired=null,applied=null,inFlight=false,stopped=false,lastStatus=null,renderError=null;
// Branding is independent of the renderer and is restored outside December.
const brandBase=new URL('assets/seasonal/christmas/branding/',document.baseURI);
let brandState=null;const brandOriginals=new Map();
function setBrand(theme){const festive=theme==='christmas';if(festive===brandState)return;brandState=festive;
 const targets=[['[data-seasonal-logo]','src','logo.webp'],['link[rel="icon"]','href','favicon.png'],['link[rel="apple-touch-icon"]','href','apple-touch-icon.png']];
 for(const [selector,attr,file] of targets)for(const el of (document.querySelectorAll?.(selector)||[])){if(!brandOriginals.has(el))brandOriginals.set(el,el.getAttribute(attr));const value=festive?new URL(file,brandBase).href:brandOriginals.get(el);if(value===null)el.removeAttribute(attr);else if(el.getAttribute(attr)!==value)el.setAttribute(attr,value);}
 root.dataset.seasonalBrand=festive?'christmas':'default';
}
const parentOrigin=location.origin;
const localFile=location.protocol==='file:';
const filePreview={year:2026,month:12,day:14,hour:12,minute:0,second:0};
let previewParent=false;
let initialSyncSettled=false,resolveBoot=null;
if(window.SystBoot?.pending)window.SystBoot.track('seasonal',new Promise(resolve=>{resolveBoot=resolve;}));
function maybeBootReady(){if(resolveBoot&&!inFlight&&desired&&(preview||localFile||clock.now()!==null||initialSyncSettled)){const done=resolveBoot;resolveBoot=null;done();}}
try{previewParent=window.parent!==window&&new URL(document.referrer).origin===parentOrigin&&new URL(document.referrer).pathname===new URL('seasonal-preview.html',document.baseURI).pathname;}catch{}
function report(status){lastStatus=status;root.dataset.seasonalClock=status.mode;root.dataset.seasonalExpected=status.theme;if(previewParent)window.parent.postMessage({type:'syst:seasonal-status',...status},parentOrigin);}
window.SystSeasonalStatus=()=>lastStatus?{...lastStatus,parts:lastStatus.parts?{...lastStatus.parts}:null}:null;
function setAtmosphere(a){root.style.setProperty('--season-exposure',String(a.exposure));root.style.setProperty('--season-warmth',String(a.warmth));root.style.setProperty('--season-green',a.green);root.style.setProperty('--season-dark',a.dark);root.style.setProperty('--season-red-strength',String(a.red*.65));root.style.setProperty('--season-glow',String(a.spark));view.setAtmosphere(a);}
function clearAtmosphere(){for(const prop of ['--season-green','--season-dark','--season-red-strength','--season-glow','--season-exposure','--season-warmth'])root.style.removeProperty(prop);delete root.dataset.seasonalPhase;}
async function reconcile(){if(inFlight||stopped||!desired)return;inFlight=true;const job=desired;try{if(job.a)view.setAtmosphere(job.a);const ok=await view.setTheme(job.theme);if(stopped)return;applied=ok?job.theme:'fallback';if(desired===job&&ok){renderError=null;if(lastStatus)lastStatus.error=localFile?'Prévia de arquivo local: horário fixo.':(!preview&&clock.now()===null?clock.error:null);root.dataset.seasonalPhase=job.phase;if(job.a)setAtmosphere(job.a);else clearAtmosphere();}if(desired===job&&!ok){renderError='Cena WebGL indisponível; fallback sazonal ativo. '+(view.error||'');nextRenderRetry=performance.now()+60000;root.dataset.seasonalPhase=job.phase;if(job.a)setAtmosphere(job.a);report({...lastStatus,renderTheme:'fallback',error:renderError});}}catch(e){applied='fallback';renderError=String(e);nextRenderRetry=performance.now()+60000;report({...lastStatus,renderTheme:'fallback',error:renderError});}finally{inFlight=false;if(desired!==job)reconcile();else if(lastStatus&&!lastStatus.error)report({...lastStatus,renderTheme:view.renderMode||applied});maybeBootReady();}}
function update(){if(stopped)return;const epoch=clock.now();let p=preview||(localFile?filePreview:null),zone=Time.timezone();if(!p&&epoch!==null){try{p=Time.serverDateLocalTime(epoch,zone);}catch{zone='UTC';p=Time.serverDateLocalTime(epoch,zone);}}const schedule=p?Time.calendar(p):{theme:'default',phase:'default'};const a=p&&schedule.theme!=='default'?Time.atmosphere(p,schedule.phase):null;
 setBrand(schedule.theme);if(a){root.dataset.seasonalPhase=schedule.phase;setAtmosphere(a);}else clearAtmosphere();
 const status={mode:preview?'simulated':localFile?'file-preview':epoch===null?'unavailable':clock.error?'holdover':'server',zone,parts:p,dateSource:preview?'simulated':localFile?'file-preview':epoch===null?'unavailable':'server-utc',hourSource:preview?'simulated':localFile?'file-preview':epoch===null?'unavailable':'server-in-local-zone',theme:schedule.theme,phase:schedule.phase,period:a?.period||null,atmosphere:a,clockAge:clock.age?.()??null,renderTheme:view.renderMode||applied,uncertainty:clock.anchor?.uncertainty??null,error:renderError||(localFile?'Prévia de arquivo local: horário fixo; abra por HTTP para usar o relógio externo.':epoch===null?clock.error:null),clockError:clock.error||null,clockSource:clock.anchor?.source||null};report(status);
 if(!desired||desired.theme!==schedule.theme){renderError=null;desired={...schedule,a};if(inFlight){ // Cancel an obsolete async scene immediately; latest job will run after it settles.
 view.cancelPending();}reconcile();}
 else {desired.phase=schedule.phase;desired.a=a;if(applied===schedule.theme||applied==='fallback'){if(a){root.dataset.seasonalPhase=schedule.phase;setAtmosphere(a);}else clearAtmosphere();}if(applied!==schedule.theme&&!inFlight&&!localFile&&performance.now()>=nextRenderRetry){nextRenderRetry=performance.now()+60000;reconcile();}}
 maybeBootReady();
}
let nextRenderRetry=0;
async function sync(){if(stopped||document.hidden||preview||localFile)return;await clock.sync();initialSyncSettled=true;if(stopped)return;nextSync=performance.now()+(clock.error?retry:Time.SYNC_INTERVAL);retry=clock.error?Math.min(retry*2,5*60000):30000;if(!preview)update();}
function tick(){clearTimeout(timer);if(stopped||document.hidden)return;update();if(!preview&&!localFile&&performance.now()>=nextSync&&!clock.pending)sync();const epoch=clock.now();const delay=epoch===null||preview?15000:Math.min(15000,Math.max(200,60000-epoch%60000+100));timer=setTimeout(tick,delay);}
function wake(){if(document.hidden||stopped)return;nextSync=0;tick();}
function onMessage(e){if(!previewParent||e.origin!==parentOrigin||e.source!==window.parent)return;const d=e.data;if(!d)return;if(d.type==='syst:seasonal-effects'){view.setEffects?.(d.effects);return;}if(d.type!=='syst:seasonal-preview')return;if(d.mode==='real'){preview=null;nextSync=0;tick();}else if(d.mode==='simulate'&&Time.validPreview(d.parts)){preview={year:d.parts.year,month:d.parts.month,day:d.parts.day,hour:d.parts.hour,minute:d.parts.minute,second:0};tick();}}
window.addEventListener('message',onMessage);document.addEventListener('visibilitychange',wake);window.addEventListener('pageshow',wake);window.addEventListener('online',wake);window.addEventListener('syst:seasonal-error',e=>{applied='fallback';renderError='Falha de renderização; fallback sazonal ativo. '+String(e.detail?.message||'');nextRenderRetry=performance.now()+60000;if(lastStatus)report({...lastStatus,renderTheme:'fallback',error:renderError});});window.addEventListener('pagehide',e=>{clearTimeout(timer);if(!e.persisted){stopped=true;clock.cancel();}});
if(previewParent){window.addEventListener('syst:seasonal-metrics',e=>window.parent.postMessage({type:'syst:seasonal-metrics',metrics:e.detail},parentOrigin));window.SystHeroScene?.setDiagnostics?.(true);window.parent.postMessage({type:'syst:seasonal-ready'},parentOrigin);}
tick();
})();
