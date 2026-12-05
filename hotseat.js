/* TKSim — hotseat (v617; online leagues copied into hotseat, v618).
   2–4 GMs share one computer. Under the hood a hotseat game is an online league that never goes online: the world is kept
   by seat (s0…s3) exactly like a league, saved only on this device under its own code (HS + 6 letters), and the screen is
   handed from GM to GM. Each GM books on their own turn with their own office line, arcs and mandates (the league's
   private-per-seat data), and the week airs once the last GM locks in.
   Privacy: during the season a full-screen curtain ("Pass the keyboard to …") covers the screen between turns, so nobody
   sees another GM's office line or card. The draft and wrestler creation are public, so the screen just switches to
   whoever is up.
   Loaded after the main script (and after party.js, desk.js). */
'use strict';
const HS_PRE='HS';
/* a hotseat game is open on this device (the code is checked too, so it holds while a new game is still being made) */
function hsOn(){return !!(typeof S!=='undefined'&&S&&S.online&&(S.online.hot||(LMP&&String(LMP.code).startsWith(HS_PRE))))}
function hsCode(c){return String(c||'').startsWith(HS_PRE)}
function hsDesk(){return typeof desk==='function'?desk():window.matchMedia('(min-width:1100px)').matches}

/* ---- seats ---- */
/* show the world from another GM's seat (canonical id s0…s3) */
function hsGo(seat){if(!hsOn()||!S._view||!seat||S._view.me===seat)return;
 toCanon(S);LMP.me=seat;viewFor(S,seat);
 LS.set('tksim_active',JSON.stringify(LMP));saveLocal();mpRemember()}
function hsMe(){return S&&S._view?S._view.me:'s0'}
function hsName(seat){return (S&&S.names&&S.names[localKey(seat)])||('GM '+(+String(seat).slice(1)+1))}
function hsShow(seat){return (S&&S.online&&S.online.show&&S.online.show[localKey(seat)])||SHOWS[+String(seat).slice(1)]||''}
function hsBooked(seat){const o=S.online;return !!(o&&o.booked&&o.booked[localKey(seat)])}
/* this week's booking order: the first booker moves round one seat each week */
function hsOrder(){const ids=seatIds(),n=ids.length,f=((S.week||1)-1)%n;return ids.slice(f).concat(ids.slice(0,f))}
function hsNext(){const ord=hsOrder();const i=ord.indexOf(hsMe());const rot=ord.slice(i+1).concat(ord.slice(0,i+1));return rot.find(k=>!hsBooked(k))||null}

/* ---- the curtain ---- */
let HS_CUR=null,HS_AFTER=null;
function hsCurtain(seat,head,go){hsCurtainOff();HS_CUR={seat,go};if(typeof closeModal==='function')try{closeModal()}catch(e){}
 const sh=curShow?curShow():null,wk=S.phase==='season'?(sh&&sh.ppv?sh.name:`Week ${Math.min(S.week,SEASON)}`):'';
 const el=document.createElement('div');el.id='hsCur';el.className='hscur';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
 el.innerHTML=`<div class="hsci">${head?`<div class="hsk">${esc(head)}</div>`:''}<div class="hsl">Pass the keyboard to</div><div class="hsn">${esc(hsName(seat))}</div>
 <div class="hss">${esc(hsShow(seat))}${wk?' · '+esc(wk):''}</div>
 <button class="btn" id="hsGoB" onclick="hsStart()">I'm ${esc(hsName(seat))} — start my turn</button>
 <div class="hsf">Everyone else, look away. Press Enter to start.</div></div>`;
 document.body.appendChild(el);document.body.classList.add('lock');setTimeout(()=>{const b=$('#hsGoB');if(b)b.focus()},50)}
function hsCurtainOff(){const el=document.getElementById('hsCur');if(el)el.remove();HS_CUR=null;document.body.classList.remove('lock')}
function hsStart(){const c=HS_CUR;if(!c)return;hsCurtainOff();hsGo(c.seat);tab='home';ANIM=true;render();if(typeof c.go==='function')c.go()}
document.addEventListener('keydown',e=>{if(HS_CUR&&e.key==='Enter'){e.preventDefault();e.stopPropagation();hsStart()}},true);

/* the week is in: everyone watches the results from the first booker's seat, then the curtain comes down for their turn */
function hsAirDone(wk){const first=hsOrder()[0];const over=S.phase!=='season';
 hsCurtain(first,`Week ${wk} is in the books`,()=>{mpMarkSeen();showResults();if(!over)HS_AFTER=first});
 const b=$('#hsGoB');if(b)b.textContent='Show the results';const l=document.querySelector('#hsCur .hsl'),n=document.querySelector('#hsCur .hsn'),s=document.querySelector('#hsCur .hss'),f=document.querySelector('#hsCur .hsf');
 if(l)l.textContent='Everyone gather round';if(n)n.textContent=over?'Season complete':'Results';if(s)s.textContent=seatIds().map(hsShow).join(' · ');if(f)f.textContent=over?'Press Enter for the final night.':`${hsName(first)} books first next week. Press Enter for the results.`}
/* the results were closed: hand over to the first booker behind the curtain */
function hsAfterResults(){if(!HS_AFTER||!hsOn())return;if(document.getElementById('hsCur'))return;const s=HS_AFTER;HS_AFTER=null;if(S.phase==='season'&&!hsBooked(s))hsCurtain(s,`Week ${Math.min(S.week,SEASON)}`)}
/* opening the game (Your games, or the app starting with it open): whoever's up gets the curtain first */
function hsResume(){if(!hsOn())return;if(S.phase!=='season'){const oc=S.phase==='draft'&&typeof onClock==='function'?onClock():null;if(oc&&oc!=='p')hsGo(canonKey(oc));render();return}
 const me=hsMe();const s=hsBooked(me)?hsNext():me;if(s)hsCurtain(s,`Week ${Math.min(S.week,SEASON)}`)}

/* ---- league plumbing, kept on this device ---- */
hookStep('mpPush','hotseat.js',{around(prev,...a){if(!hsOn())return prev.apply(this,a);clearTimeout(mpT);mpT=null;if(TV)return;S.online.msg=a[0]||'';saveLocal();mpRemember()}});
/* a hotseat game never listens to the server — and an online league's listener left running is switched off, so its updates can't land in a hotseat copy */
hookStep('mpConnect','hotseat.js',{around(prev,...a){if(hsOn()){if(MP_UNSUB){MP_UNSUB();MP_UNSUB=null}return}return prev.apply(this,a)}});
hookStep('mpIncoming','hotseat.js',{around(prev,...a){if(hsOn())return;return prev.apply(this,a)}});
hookStep('mpFetch','hotseat.js',{around(prev,g,...a){if(g&&hsCode(g.code))return toast('That hotseat game was played on another computer — open it there.');return prev.call(this,g,...a)}});
/* the draft and wrestler creation are public: the screen goes straight to whoever is up */
hookStep('mpPass','hotseat.js',{around(prev,msg,to){if(!hsOn())return prev.call(this,msg,to);S.online.turn=to;const seat=canonKey(to);mpPush(msg);
 setTimeout(()=>{if(!hsOn())return;hsGo(seat);render();if(S.phase==='draft')toast(`🎙️ ${S.gm} is on the clock.`)},0)}});
hookStep('rookiesDone','hotseat.js',{after(){if(!hsOn()||S.phase!=='rookies')return;const o=S.online;const nx=seatIds().find(k=>!(o.rk||{})[localKey(k)]);
 if(nx)setTimeout(()=>{hsGo(nx);render();toast(`${S.gm}, create your wrestlers.`)},0)}});
/* a GM locks in: the curtain comes down for the next one, or the week airs */
hookStep('simLockCard','hotseat.js',{around(prev,...a){if(!hsOn())return prev.apply(this,a);const o=S.online;o.booked=o.booked||{};o.booked.p=true;
 const nx=hsNext();if(nx){saveLocal();mpRemember();hsCurtain(nx,`${S.gm}'s card is locked in`);return}
 const wk=S.week;airShow();o.booked={};o.order=bookingOrder();o.turn='p';saveLocal();mpRemember();hsAirDone(wk)}});
/* the draft is done: the first booker of week 1 gets the curtain */
hookStep('mpDraftStep','hotseat.js',{after(){if(hsOn()&&S.phase==='season'&&!HS_CUR)setTimeout(()=>{if(!HS_CUR&&!hsBooked(hsOrder()[0]))hsCurtain(hsOrder()[0],'The draft is done')},0)}});
/* the results are closed: the curtain comes down at once, before the next GM's office line or tour can open */
hookStep('closeModal','hotseat.js',{before(ctx){const m=document.getElementById('modal');ctx.res=!!(HS_AFTER&&m&&m.querySelector('.res-hd'))},after(ctx){if(ctx.res)hsAfterResults()}});
hookStep('nextSeason','hotseat.js',{after(){if(!hsOn()||S.phase!=='season')return;const f=hsOrder()[0];setTimeout(()=>hsCurtain(f,`Season ${S.season} begins`),0)}});
hookStep('mpOpen','hotseat.js',{after(ctx,r,code){if(hsCode(code)&&hsOn())hsResume()}});
hookStep('mpLabel','hotseat.js',{after(ctx,r){if(!hsOn())return;return seatIds().map(hsName).join(' vs ')}});
/* hotseat games stay on this computer: their entry isn't brought to other devices through cloud sync */
hookStep('mergeLeagues','hotseat.js',{around(prev,json){let l=[];try{l=JSON.parse(json||'[]')}catch(e){}return prev.call(this,JSON.stringify((Array.isArray(l)?l:[]).filter(g=>!(g&&hsCode(g.code)))))}});
hookStep('gamesList','hotseat.js',{after(ctx,l){(l||[]).forEach(g=>{if(g.k!=='league'||!hsCode(g.id))return;let st=null;try{st=JSON.parse(LS.get('tksim_game_'+g.id)||'null')}catch(e){}
 g.sub=`This computer${st?' · '+stageTxt(st):''}`;g.turn='';g.hot=1})}});
/* its card on Your games says Hotseat */
hookStep('showCard','hotseat.js',{after(ctx,h,g){if(g&&g.hot&&typeof h==='string')return h.replace('>League<i>','>Hotseat<i>')}});
hookStep('delGame','hotseat.js',{around(prev,k,id,cur){if(k!=='league'||!hsCode(id))return prev.call(this,k,id,cur);
 if(!confirm("Delete this hotseat game? It's only on this computer, so it can't be brought back."))return;
 const here=ON()&&LMP&&LMP.code===id;LS.del('tksim_game_'+id);LS.del(mpUnsentKey(id));LS.del(mpUnsentKey(id)+'_n');LS.set('tksim_games',JSON.stringify(mpGames().filter(x=>x.code!==id)));
 if(here)return mpSolo();return openGames()}});
hookStep('moveGame','hotseat.js',{around(prev,k,id,...a){if(k==='league'&&hsCode(id))return toast('Hotseat games stay on the computer they were started on.');return prev.call(this,k,id,...a)}});
/* ⋯ on Your games: a league can be copied into a hotseat game; a hotseat game can't be moved */
hookStep('gameMenu','hotseat.js',{after(ctx,r,k,id){if(k!=='league')return;const m=document.getElementById('modal');if(!m)return;
 const mv=[...m.querySelectorAll('button')].find(b=>(b.getAttribute('onclick')||'').startsWith('moveGame('));
 if(hsCode(id)){if(mv)mv.remove();return}
 if(!hsDesk()||!mv)return;const b=document.createElement('button');b.className='btn sec';b.textContent='⌨️ Play as hotseat on this computer';b.onclick=()=>hsFromLeague(id);mv.after(b)}});
/* "Start a new game" from inside a hotseat game puts it away instead of leaving a league */
hookStep('mpLeave','hotseat.js',{around(prev,...a){if(!hsOn())return prev.apply(this,a);saveLocal();mpRemember();hsCurtainOff();mpSolo();toast('Your hotseat game is in ⇄ Your games.')}});

/* ---- screens ---- */
hookStep('mpBanner','hotseat.js',{around(prev,...a){if(!hsOn())return prev.apply(this,a);
 if(S.phase==='draft')return `<div class="mpbar on">🎮 <span><b>${esc(S.gm)} is on the clock</b> · hotseat draft</span></div>`;
 if(S.phase==='rookies')return `<div class="mpbar on">🎮 <span><b>${esc(S.gm)}: create your wrestlers</b>, then continue</span></div>`;
 if(S.phase==='over')return `<div class="mpbar on">🏁 <span><b>Season over</b> · start the next one when the room is ready</span></div>`;
 const left=hsOrder().filter(k=>k!==hsMe()&&!hsBooked(k)).map(hsName);
 return `<div class="mpbar on">🎮 <span><b>${esc(S.gm)}'s turn — book ${esc(hsShow(hsMe()))}</b>${left.length?` · still to book: ${esc(left.join(', '))}`:' · last to book: the week airs when you lock in'}</span></div>`}});
hookStep('mpOfficeCard','hotseat.js',{around(prev,...a){if(!hsOn()){const h=prev.apply(this,a);return ON()&&LMP&&!TV&&hsDesk()?h+`<div class="card"><div class="h small">Hotseat</div><div class="muted tiny" style="margin:2px 0 8px">Copy this league into a hotseat game and finish it on this computer. The online league carries on separately.</div><button class="btn sec" onclick="hsFromLeague('${LMP.code}')">⌨️ Play as hotseat on this computer</button></div>`:h}
 return `<div class="card"><div class="h small">Hotseat game</div>${seatIds().map(k=>`<div class="row sb" style="margin:4px 0"><span><b class="${k===hsMe()?'gold':''}">${esc(hsName(k))}</b></span><span class="muted tiny">${esc(hsShow(k))}${k===hsMe()?' · now <button class="mini" onclick="hsRenameForm()">Rename show</button>':''}</span></div>`).join('')}
 <p class="muted tiny" style="margin:6px 0 8px">Everyone books on this computer. This game is saved here only.</p>
 <button class="btn sec" onclick="mpLeave()">Put this game away</button></div>`}});
hookStep('mpSetupCard','hotseat.js',{after(ctx,h){if(!hsDesk())return;return (h||'')+hsSetupCard()}});

function hsSetupCard(){const g=mpGames().filter(x=>hsCode(x.code));return `<div class="card hsset"><div class="h small">Hotseat</div><div class="muted tiny" style="margin:2px 0 8px">2–4 GMs on this computer. Take turns booking at the keyboard; the week airs when the last GM locks in.</div>
 ${g.map(x=>`<button class="btn sec" onclick="mpOpen('${x.code}')">▶ ${esc(x.label||'Hotseat game')}</button>`).join('')}
 <button class="btn sec" onclick="hsForm()">New hotseat game</button></div>`}
let HSN=2;
function hsForm(){const prev=[0,1,2,3].map(i=>{const a=$('#hsG'+i),b=$('#hsS'+i);return [a?a.value:'',b?b.value:'']});
 const nm=i=>prev[i][0]||(i===0?(LS.get('tksim_name')||''):'');
 openModal(`<div class="h mhd">New hotseat game</div><p class="muted">Each GM runs a show. You take turns at the keyboard: book, go live, lock in and pass it on. Cards stay hidden behind a curtain until the week airs, and the biggest audience at ${esc(PPVS[SEASON])} wins.</p>
 <label>GMs</label><div class="chips" id="hsN">${[2,3,4].map(n=>`<button class="chip ${HSN===n?'on':''}" onclick="HSN=${n};hsForm()">${n} GMs</button>`).join('')}</div>
 <div class="hsgms">${Array.from({length:HSN},(_,i)=>`<div class="hsgm"><label>GM ${i+1}</label><input id="hsG${i}" maxlength="24" placeholder="Name" value="${esc(nm(i))}"><input id="hsS${i}" maxlength="24" placeholder="Show — ${esc(SHOWS[i])}" value="${esc(prev[i][1])}"></div>`).join('')}</div>
 ${typeof ROSTERS!=='undefined'?`<label>Roster</label><div class="chips" id="hsRos">${Object.entries(ROSTERS).map(([k,[n]])=>`<button class="chip ${SROS===k?'on':''}" onclick="SROS='${k}';hsForm()">${esc(n)}</button>`).join('')}</div><p class="muted tiny" style="margin-top:4px">${esc(ROSTERS[SROS][1])}</p>`:''}
 <button class="btn mt" onclick="hsNew()">Start hotseat game</button><button class="btn ghost" onclick="closeModal()">Cancel</button>`)}
function hsNew(){const n=HSN;const names=[],shows=[];
 for(let i=0;i<n;i++){names.push((($('#hsG'+i)||{}).value||'').trim().slice(0,24)||'GM '+(i+1));shows.push(cleanShow(($('#hsS'+i)||{}).value,i))}
 if(new Set(names.map(x=>x.toLowerCase())).size<n)return toast('Give every GM a different name.');
 if(names[0])LS.set('tksim_name',names[0]);
 try{if(S&&!ON())saveLocal()}catch(e){}
 const code=HS_PRE+newCode(6);LMP={code,me:'s0',key:''};
 try{newGame(names[0],'','normal',{n},{as:typeof SROS!=='undefined'&&SROS==='as'})}catch(e){console.error(e);LMP=null;S=load();render();return toast("Couldn't start the hotseat game.")}
 S.online.hot=1;S.online.rev=0;
 seatIds().forEach((k,i)=>{const lk=localKey(k);S.names[lk]=names[i];S.online.show[lk]=shows[i]});
 S.gm=S.names.p;S.rival=S.names.ai||S.rival;
 saveLocal();LS.set('tksim_active',JSON.stringify(LMP));mpRemember();closeModal();tab='home';ANIM=true;
 const oc=typeof onClock==='function'&&S.phase==='draft'?onClock():null;if(oc&&oc!=='p')hsGo(canonKey(oc));
 render();if(typeof loadRepoPhotos==='function')try{loadRepoPhotos()}catch(e){}
 toast(S.phase==='draft'?`🎙️ ${S.gm} picks first.`:`${S.gm} is up.`)}
function hsRenameForm(){openModal(`<div class="h mhd">Rename your show</div><label>Show name</label><input id="hsShowNew" maxlength="24" value="${esc(hsShow(hsMe()))}"><button class="btn mt" onclick="hsRename()">Save</button><button class="btn ghost" onclick="closeModal()">Cancel</button>`)}
function hsRename(){const v=cleanShow(($('#hsShowNew')||{}).value,+String(hsMe()).slice(1));S.online.show.p=v;saveLocal();mpRemember();closeModal();render();toast(`${S.gm} now books ${v}.`)}

/* copy a league on this device into a new hotseat game: every GM, roster, belt, card and private plan comes along, the league itself is untouched */
function hsFromLeague(code){const g=mpGames().find(x=>x.code===code);if(!g||hsCode(code))return;
 if(ON()&&LMP&&LMP.code===code)saveLocal();
 let st=null;try{st=JSON.parse(LS.get('tksim_game_'+code)||'null')}catch(e){}
 if(!st||!st.online||!st._view)return toast("This league isn't on this computer yet — open it once, then try again.");
 const o=st.online,v=st._view,n=nSeats(st),lk=k=>k===v.me?'p':k===v.opp?'ai':k;
 if(!confirm(`Make a hotseat copy of ${g.label||'this league'} (${stageTxt(st)})? It starts from this computer's copy of the league. The online league isn't changed — the two carry on separately from here.`))return;
 delete o.party;delete o.live;delete o.msg;o.lv={};o.hot=1;o.rev=0;o.show=o.show||{};st.names=st.names||{};
 for(let i=0;i<n;i++){const k=lk('s'+i);if(!st.names[k])st.names[k]='GM '+(i+1);if(!o.show[k])o.show[k]=SHOWS[i]}
 st.gm=st.names.p;st.rival=v.opp?st.names.ai:st.rival;
 const nc=HS_PRE+newCode(6);
 try{lsPut('tksim_game_'+nc,JSON.stringify(st))}catch(e){console.warn(e);return toast("Couldn't make the copy — this computer may be out of storage.")}
 const l=mpGames().filter(x=>x.code!==nc);l.unshift({code:nc,me:v.me,key:'',label:Array.from({length:n},(_,i)=>st.names[lk('s'+i)]).join(' vs ')});LS.set('tksim_games',JSON.stringify(l));
 closeModal();mpOpen(nc);toast('Hotseat copy ready — the online league is still in ⇄ Your games.')}

/* the app started with a hotseat game open: draw it with the hotseat screens, curtain first */
if(hsOn()){S.online.hot=1;try{render()}catch(e){}setTimeout(hsResume,0)}
