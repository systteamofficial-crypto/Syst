/* Trusted relative time from the hosting server's HTTP Date, never the device wall clock. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SystTime=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const MAX_AGE=24*60*60*1000, SYNC_INTERVAL=15*60*1000;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function parseResponse(response,rtt){
 if(!response.ok||!Number.isFinite(rtt)||rtt<0||rtt>8000)throw Error('Invalid time response');
 const age=response.headers.get('Age');if(age!==null&&(!/^\d+$/.test(age)||Number(age)>3600))throw Error('Cached time response too old');
 const cacheAge=age===null?0:Number(age)*1000;
 const header=response.headers.get('Date');if(!header||!/^\w{3}, \d{2} \w{3} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(header))throw Error('HTTP Date unavailable');
 const stamp=Date.parse(header);if(!Number.isFinite(stamp)||stamp<Date.UTC(2020,0,1))throw Error('Invalid HTTP Date');
 return {epoch:stamp+cacheAge+500+rtt/2,uncertainty:500+rtt/2+(cacheAge?1000:0)};
}
const formatters=new Map();
function localParts(epoch,zone){if(!Number.isFinite(epoch))throw Error('Invalid epoch');let f=formatters.get(zone);if(!f){f=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});if(formatters.size>=16)formatters.clear();formatters.set(zone,f);}const values={};for(const p of f.formatToParts(epoch))if(p.type!=='literal')values[p.type]=Number(p.value);return values;}
function timezone(){try{return new Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch{return 'UTC';}}
class Clock{
 constructor({probe,fetcher=globalThis.fetch?.bind(globalThis),mono=()=>performance.now(),nonce=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2),timeout=6500}={}){this.probe=probe;this.fetcher=fetcher;this.mono=mono;this.nonce=nonce;this.timeout=timeout;this.anchor=null;this.pending=null;this.controller=null;this.error=null;}
 age(){return this.anchor?this.mono()-this.anchor.mono:Infinity;}
 now(){const age=this.age();return age>=0&&age<=MAX_AGE?this.anchor.epoch+age:null;}
 sync(){if(this.pending)return this.pending;this.pending=this._sync().finally(()=>{this.pending=null;});return this.pending;}
 async _sync(){const controller=new AbortController();this.controller=controller;const errors=[];try{const probe=new URL(this.probe);const fallback=new URL('../../index.html',probe);for(const [endpoint,method] of [[probe,'HEAD'],[probe,'GET'],[fallback,'GET']]){if(controller.signal.aborted)break;const attempt=new AbortController();const abort=()=>attempt.abort();controller.signal.addEventListener('abort',abort,{once:true});const timer=setTimeout(abort,this.timeout);try{const url=new URL(endpoint);url.searchParams.set('_syst',this.nonce());const start=this.mono();const response=await this.fetcher(url.href,{method,cache:'no-store',credentials:'omit',redirect:'error',signal:attempt.signal});const end=this.mono();const sample=parseResponse(response,end-start);this.anchor={...sample,mono:end,source:method+' '+url.pathname};this.error=null;return this.now();}catch(e){errors.push(method+' '+endpoint.pathname+': '+String(e?.message||e));}finally{clearTimeout(timer);controller.signal.removeEventListener('abort',abort);}}this.error=errors.join(' | ')||'Sync cancelled';return this.now();}finally{if(this.controller===controller)this.controller=null;}}
 cancel(){this.controller?.abort();}
}
// Date is authoritative UTC from the hosting server; hours are the visitor's local
// representation of the same trusted instant (not the editable device clock).
function serverDateLocalTime(epoch,zone){const d=localParts(epoch,'UTC'),h=localParts(epoch,zone);return {...d,hour:h.hour,minute:h.minute,second:h.second};}
// December remains Christmas, while the New Year identity extends until 15 January.
function calendar(p){
 if(p.month===1&&p.day>=1&&p.day<=15)return {theme:'new-year',phase:'new-year'};
 if(p.month===12&&p.day<=31){
  return {theme:'christmas',phase:p.day===24?'eve':p.day===25?'celebration':p.day===31?'reveillon':p.day>=26?'afterglow':'season'};
 }
 return {theme:'default',phase:'default'};
}
// Periodic keyframes: [hour,warmth,exposure,spark,redGlow,greenGlow,greenDark].
const frames=[[0,.25,.65,1.08,.75,'#102e28','#030c0b'],[4,.18,.65,1.02,.65,'#102b29','#040f10'],[6,.68,.88,.66,.34,'#456c52','#182e29'],[8,.53,1.03,.44,.26,'#3c7054','#173e31'],[11,.40,1.14,.25,.22,'#508462','#24543e'],[14,.45,1.16,.22,.24,'#568963','#23513c'],[17,.81,1.06,.51,.53,'#526c40','#28392a'],[19,1,.87,.92,.82,'#55452c','#24191a'],[21,.70,.73,1.10,.93,'#23382f','#100b13'],[24,.25,.65,1.08,.75,'#102e28','#030c0b']];
function mixHex(a,b,t){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);return '#'+[16,8,0].map(s=>Math.round(((x>>s)&255)*(1-t)+((y>>s)&255)*t).toString(16).padStart(2,'0')).join('');}
function atmosphere(p,phase='season'){const h=clamp(p.hour+p.minute/60+(p.second||0)/3600,0,24);let i=0;while(i<frames.length-2&&h>frames[i+1][0])i++;const a=frames[i],b=frames[i+1];let t=clamp((h-a[0])/(b[0]-a[0]));t=t*t*(3-2*t);const m=k=>a[k]+(b[k]-a[k])*t;const festive=phase==='eve'?1.06:phase==='celebration'?1.10:phase==='reveillon'||phase==='new-year'?1.18:phase==='afterglow'?.85:1;const gold=phase==='reveillon'||phase==='new-year';return {phase,warmth:clamp(m(1)+(gold?.12:phase==='eve'?.07:0)),exposure:m(2),spark:clamp(m(3)*festive,0,1.15),red:clamp(m(4)*(gold?.55:festive)),green:mixHex(a[5],b[5],t),dark:mixHex(a[6],b[6],t),period:h>=24||h<1?'Noite':h<5?'Madrugada':h<7?'Amanhecer':h<12?'Manhã':h<17?'Tarde':h<19?'Golden Hour':'Noite'};}
function validPreview(p){if(!p||!['month','day','hour','minute','year'].every(k=>Number.isInteger(p[k]))||p.year<2000||p.year>2100||p.month<1||p.month>12||p.day<1||p.hour<0||p.hour>23||p.minute<0||p.minute>59)return false;return p.day<=new Date(Date.UTC(p.year,p.month,0)).getUTCDate();}
return {Clock,parseResponse,localParts,serverDateLocalTime,timezone,calendar,atmosphere,validPreview,MAX_AGE,SYNC_INTERVAL};
});
