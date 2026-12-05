'use strict';
/* ===================== SYNC CHECK (v622) =====================
   A small recorder for chasing redraw/sync loops on a real phone in an online league. It counts what redraws the
   screen (the first few calls up the stack), league updates arriving, saves sent and lost save races (with the
   fields that clashed), keeps the last few minutes in memory, and shows a copyable readout in ⚙️ Game while a league
   is open. Nothing is sent anywhere and nothing is saved. */
(function(){
 const T0=Date.now(),LOG=[];let R=0,IN=0,PUSH=0,CONF=0;const WHO={};const CONFS=[];
 const now=()=>((Date.now()-T0)/1000).toFixed(1);
 const add=s=>{LOG.push(now()+'s '+s);if(LOG.length>60)LOG.shift()};
 const caller=()=>{const l=String(new Error().stack||'').split('\n').map(x=>x.trim()).filter(x=>x&&!/^Error$/.test(x));
  /* drop this file's own frames and the hookStep plumbing, keep the next few names */
  return l.filter(x=>!/diag\.js|hookStep|\bf@|\bat f \(|around|^at Object\./.test(x)).slice(0,5).map(x=>x.replace(/^at /,'').replace(/\(?https?:\/\/[^/]+\/([^:?]+)[^:]*:(\d+):\d+\)?/,'$1:$2').replace(/@https?:\/\/[^/]+\/([^:?]+)[^:]*:(\d+):\d+/,'@$1:$2')).join(' < ')};
 if(typeof render==='function')hookStep('render','sync check',{before(){R++;const c=caller();WHO[c]=(WHO[c]||0)+1;add('redraw ← '+c.slice(0,140))}});
 if(typeof mpIncoming==='function')hookStep('mpIncoming','sync check',{before(ctx,d){IN++;try{add(`league update rev ${d&&d.rev} (have ${S&&S.online&&S.online.rev}) msg "${String(d&&d.msg||'').slice(0,40)}"`)}catch(e){}}});
 if(typeof leaguePush==='function')hookStep('leaguePush','sync check',{before(){PUSH++;add('save sent')}});
 const w=console.warn;console.warn=function(...a){try{if(String(a[0]).includes('league conflict')){CONF++;const f=JSON.stringify(a[1]).slice(0,240);CONFS.push(now()+'s '+f);if(CONFS.length>8)CONFS.shift();add('lost save race: '+f)}}catch(e){}return w.apply(this,a)};
 window.syncReport=function(){const mins=Math.max(1/60,(Date.now()-T0)/60000);
  const top=Object.entries(WHO).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,n])=>`${n}× ${k}`).join('\n');
  return `TKSim ${typeof APP_VERSION!=='undefined'?APP_VERSION:''} sync check · ${Math.round(mins*10)/10} min open
league ${typeof LMP!=='undefined'&&LMP?LMP.code+' '+LMP.me:'-'} · ${typeof S!=='undefined'&&S?`wk ${S.week} ${S.phase} rev ${S.online&&S.online.rev} locked ${!!(S.online&&S.online.booked&&S.online.booked.p)}`:''} · party ${typeof partyOn==='function'&&partyOn()} · pending ${typeof MP_PENDING!=='undefined'&&MP_PENDING} · tab ${typeof tab!=='undefined'?tab:''}
redraws ${R} (${Math.round(R/mins)}/min) · league updates ${IN} · saves sent ${PUSH} · lost races ${CONF}
-- what redraws most --
${top}
-- lost races --
${CONFS.join('\n')}
-- last events --
${LOG.slice(-25).join('\n')}`};
 window.syncCopy=function(){const t=syncReport();const done=()=>toast('Sync check copied — paste it to Claude.');
  try{navigator.clipboard.writeText(t).then(done,()=>{const a=document.getElementById('syncTxt');if(a){a.select();document.execCommand('copy');done()}})}catch(e){}};
 window.syncCard=function(){if(typeof ON!=='function'||!ON())return '';
  return `<div class="card"><div class="h small">🩺 Sync check</div><p class="muted tiny" style="margin-top:0">What's been redrawing this screen and syncing since the app opened. Leave the game on the screen that misbehaves for a minute, then come back here and copy it.</p><textarea id="syncTxt" readonly rows="6" style="width:100%;font-size:11px">${esc(syncReport())}</textarea><button class="btn sec" onclick="syncCopy()">Copy sync check</button></div>`};
 if(typeof menuView==='function')hookStep('menuView','sync check',{after(ctx,out){try{return out+syncCard()}catch(e){return out}}});
})();
