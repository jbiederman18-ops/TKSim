/* ===================== ARC PROPS =====================
   Arcs change how a wrestler looks on their card. A prop is a picture laid over the card photo (props/*.svg): most are
   Fluent Emoji clipart (MIT, props/LICENSE-fluent-emoji.txt); the wigs, the deerstalker, the pipe and the mustache are drawn.
   Two kinds:
   - DUR: on while an arc runs, from the stop that brings it in (a.have = stops aired so far; 0 = from the moment it's
     assigned). Nothing is saved: it comes off by itself when the arc pays off, fails or is dropped.
   - PAY: put on at the payoff and saved on the wrestler (w.gear = {prop: last absolute week, or 0 for good}).
     arcFinish (arcs.js) calls propsPay, and the arc-complete screen (arccel.js) takes the arc's props off and drops the new ones on.
   Buying an arc that brings props on from the start pops the cards it dresses up over the arc's sheet (the wrestler, and the
   rival for the mouse arc) and drops them on (propsPop).
   Any other prop new to a card drops on the first time this screen shows that card (propsWatch: a stop airing, a payoff on someone else).
   One prop per slot; a running arc's prop covers a saved one in the same slot. The New Haircut wig is w.wig (cards.js wigOn).
   */
'use strict';
(function(){
/* where each prop sits on the card, in % of the card (5:7): x/y = top-left, w = width, r = tilt, a = height for each unit of
   width (1 if left out). These places are for one face, FACE below. On a photo that has been measured (facefit.js, through
   photoFace in pieces.js), a prop in one of the ANCHOR slots moves with that wrestler's own head, mouth, neck or shoulder,
   grows or shrinks with it and tilts with it (propAt); on any other card it stays at these numbers */
const PROPS={
 wig:{f:'wig.svg',s:'hair',a:1.306,x:14.5,y:4,w:71},
 wigred:{f:'props/wig-red.svg',s:'hair',a:1.306,x:14.5,y:4,w:71},
 deerstalker:{f:'props/deerstalker.svg',s:'head',a:.65,x:23,y:-2.5,w:54},
 cap:{f:'props/billed-cap.svg',s:'head',x:26,y:-2,w:48},
 mortarboard:{f:'props/graduation-cap.svg',s:'head',x:24,y:-7,w:52,r:-6},
 mouse:{f:'props/mouse-face.svg',s:'head',x:36,y:-3,w:28,r:8},
 headset:{f:'props/headphone.svg',s:'head',x:20,y:-3,w:60},
 halo:{f:'props/sparkles.svg',s:'head',x:34,y:-3,w:32},
 mustache:{f:'props/mustache.svg',s:'lip',a:.35,x:35,y:30,w:30},
 pipe:{f:'props/pipe.svg',s:'mouth',a:.688,x:52,y:31,w:32,r:-4},
 bandage:{f:'props/adhesive-bandage.svg',s:'cheek',x:57,y:22,w:15,r:-20},
 tie:{f:'props/necktie.svg',s:'chest',x:40,y:44.5,w:20},
 beads:{f:'props/prayer-beads.svg',s:'chest',x:36,y:42,w:28},
 chains:{f:'props/chains.svg',s:'chest',x:36,y:42.5,w:30},
 squirrel:{f:'props/chipmunk.svg',s:'shoulder',x:68,y:32,w:28,r:6},
 balloon:{f:'props/balloon.svg',s:'float',x:68,y:0,w:30,r:8},
 blood:{f:'props/drop-of-blood.svg',s:'badge',x:57,y:9,w:10,r:10},
 box:{f:'props/package.svg',s:'cover',x:6,y:2,w:88},
 /* held items: left of the photo, above the name */
 envelope:{f:'props/envelope.svg',s:'hand',x:3,y:32,w:30,r:-12},
 crayon:{f:'props/crayon.svg',s:'hand',x:3,y:32,w:30,r:-8},
 briefcase:{f:'props/briefcase.svg',s:'hand',x:3,y:32,w:30,r:-6},
 teddy:{f:'props/teddy-bear.svg',s:'hand',x:3,y:32,w:30,r:-8},
 saw:{f:'props/carpentry-saw.svg',s:'hand',x:3,y:32,w:32,r:-10},
 backpack:{f:'props/backpack.svg',s:'hand',x:3,y:32,w:30,r:-6},
 lotus:{f:'props/lotus.svg',s:'hand',x:3,y:32,w:30},
 crutch:{f:'props/crutch.svg',s:'hand',x:3,y:32,w:32,r:-4},
 ticket:{f:'props/admission-tickets.svg',s:'hand',x:3,y:32,w:30,r:-12},
 phone:{f:'props/mobile-phone.svg',s:'hand',x:3,y:32,w:30,r:-10},
 tape:{f:'props/videocassette.svg',s:'hand',x:3,y:32,w:30,r:-10},
 record:{f:'props/optical-disk.svg',s:'hand',x:3,y:32,w:30,r:-10},
 ham:{f:'props/meat-on-bone.svg',s:'hand',x:3,y:32,w:30,r:-10},
 telescope:{f:'props/telescope.svg',s:'hand',x:3,y:32,w:32,r:-6},
 moneybag:{f:'props/money-bag.svg',s:'hand',x:3,y:32,w:30,r:-8},
 menorah:{f:'props/menorah.svg',s:'hand',x:3,y:32,w:32},
 scissors:{f:'props/scissors.svg',s:'hand',x:3,y:32,w:30,r:-20},
 /* worn on the wrist or finger: right, above the name */
 ring:{f:'props/ring.svg',s:'side',x:72,y:48,w:22,r:12},
 watch:{f:'props/watch.svg',s:'side',x:72,y:46,w:24,r:12},
 /* the shadow realm: a dark tint that deepens every week */
 shadow1:{fx:'shd',s:'tint',o:.3},shadow2:{fx:'shd',s:'tint',o:.55},shadow3:{fx:'shd',s:'tint',o:.8}
};
/* the order slots stack in, back to front */
const SLOTS=['tint','float','hair','head','shoulder','chest','badge','cheek','lip','mouth','hand','side','cover'];

/* While an arc runs. k = arc, sl = storyline (leave out for every storyline), from = stops aired before it goes on,
   who = a / b / c / killer / f (everyone in the arc's faction), p = the prop (or a function of the arc), if = an extra test */
const DUR=[
 {k:'mystery',p:'deerstalker'},{k:'mystery',p:'pipe'},           /* the detective, from the moment it's assigned */
 {k:'mystery',who:'killer',p:'chains'},                          /* named, waiting for justice */
 {k:'taxdog',p:'envelope'},                                      /* seven years of IRS letters */
 {k:'redemption',sl:'balloon',from:1,p:'balloon'},               /* "A loss. Shows up carrying a single balloon" */
 {k:'redemption',sl:'balloon',from:2,p:'wigred'},                /* "Their hair is red now" */
 {k:'redemption',sl:'tape',from:3,p:'scissors'},                 /* "The hair goes" */
 {k:'crayon',p:'crayon'},                                        /* the magic crayon is the premise */
 {k:'daddy',p:'teddy'},                                          /* the kid arrives with the arc */
 {k:'sellout',p:'briefcase'},                                    /* being courted */
 {k:'voice',sl:'taxidermy',p:'squirrel'},                        /* already deep into it: "shows off the latest specimen" */
 {k:'wedding',who:'b',from:1,p:'ring'},{k:'wedding',who:'c',from:1,p:'ring'},  /* the engagement */
 {k:'wedding',from:2,p:'ring'},                                  /* "Speak now": married all along */
 {k:'mouse',who:'b',p:'cap'},                                    /* the hat that's hiding something */
 {k:'faith',from:1,p:'beads'},                                   /* "The calling: finds religion" */
 {k:'peace',sl:'wood',from:1,p:'saw'},{k:'peace',sl:'nature',from:1,p:'backpack'},
 {k:'peace',sl:'nuns',from:1,p:'beads'},{k:'peace',sl:'zen',from:1,p:'lotus'},  /* once they've walked away */
 {k:'gout',p:'crutch'},                                          /* has gout from the start */
 {k:'comeback',p:'bandage'},                                     /* the injury comes first */
 {k:'pain',from:1,p:'bandage'},                                  /* after "Asking for it" */
 {k:'fan',from:1,p:'ticket'},                                    /* after hopping the rail */
 {k:'twitch',sl:'twitch',from:1,p:'headset'},{k:'twitch',sl:'fcw',from:1,p:'phone'},  /* once they've gone live */
 {k:'demo',p:'tape'},                                            /* guarding the demo from the start */
 {k:'heelturn',sl:'glowbox',from:1,p:'halo'},                    /* after looking in the box */
 {k:'heelturn',sl:'watch',from:1,p:'watch'},                     /* after showing off the watch */
 {k:'faceturn',sl:'ham',from:1,p:'ham'},                         /* after the first bite */
 {k:'team',sl:'stars',from:1,p:'telescope'},                     /* after finding the constellation */
 {k:'stakes',sl:'crimes',from:1,p:'moneybag'},                   /* after the first crime */
 {k:'oil',from:3,p:'menorah'},                                   /* "The lights" */
 {k:'rebrand',sl:'box',p:'box'},                                 /* inside the box until the debut */
 {k:'rebrand',sl:'shadow',p:a=>'shadow'+Math.min(3,(a.have||0)+1)}  /* stranger every week */
];
/* At the payoff. ch = the decision it took (a.choice), wk = weeks it stays (leave out to keep it for good) */
const PAY=[
 {k:'taxdog',p:'mustache'},                                      /* the new identity's disguise */
 {k:'mystery',who:'killer',p:'chains',wk:2},                     /* brought to justice */
 {k:'redemption',sl:'balloon',p:'wigred'},                       /* the balloon goes; the red hair stays */
 {k:'crayon',p:'crayon'},
 {k:'daddy',ch:'stays',p:'teddy'},
 {k:'sellout',ch:'sign',p:'tie'},
 {k:'voice',sl:'taxidermy',p:'squirrel'},
 {k:'wedding',ch:'throuple',p:'ring'},{k:'wedding',ch:'throuple',who:'b',p:'ring'},{k:'wedding',ch:'throuple',who:'c',p:'ring'},
 {k:'mouse',ch:'mouse',who:'b',p:'mouse'},                       /* the hat comes off, and there's a mouse */
 {k:'faith',p:'beads'},{k:'faith',ch:'convert',who:'f',p:'beads'},
 {k:'school',p:'mortarboard',wk:2},                              /* graduation */
 {k:'hardcore',p:'blood'},
 {k:'pain',p:'bandage',wk:1},                                    /* a week to heal */
 {k:'demo',ch:'studio',p:'record'},
 {k:'heelturn',sl:'watch',p:'watch'},
 {k:'oil',p:'menorah',wk:1}
];
const A_W=()=>{try{return AW()}catch(e){return 0}};
function whoOf(a,who){
 if(!who||who==='a')return [a.a];if(who==='b'||who==='c')return a[who]?[a[who]]:[];if(who==='killer')return a.killer?[a.killer]:[];
 if(who==='f'){const t=(S.teams||[]).find(t=>t.id===a.f);return t?t.m.slice():[]}return []}
const fits=(r,a)=>r.k===a.k&&(!r.sl||r.sl===a.sl)&&(!r.ch||r.ch===a.choice);
/* the props an arc has on who right now (have = stops aired) */
function durOf(a,id,have){const h=have==null?(a.have||0):have;const out=[];
 DUR.forEach(r=>{if(!fits(r,a)||h<(r.from||0)||!whoOf(a,r.who).includes(id))return;const p=typeof r.p==='function'?r.p(Object.assign({},a,{have:h})):r.p;if(PROPS[p])out.push(p)});return out}
function gearOf(w){const g=w&&w.gear;const out=[];const pxOn=typeof pxHair==='function'&&pxHair(w);/* pixel hair over their photo (pieces.js) replaces a saved wig */if(w&&typeof wigOn==='function'&&wigOn(w)&&!pxOn)out.push('wig');if(!g)return out;const now=A_W();
 for(const p in g){if(!PROPS[p])continue;if(g[p]&&g[p]<now){delete g[p];continue}if(pxOn&&PROPS[p].s==='hair')continue;out.push(p)}return out}
/* everything on w's card, one per slot: saved gear first, running arcs on top (opt.skip = an arc to leave out) */
function propsOf(w,opt){if(!w)return [];opt=opt||{};const l=gearOf(w);
 try{(Array.isArray(S.arcs)?S.arcs:[]).forEach(a=>{if(a.done||a===opt.skip)return;durOf(a,w.id).forEach(p=>l.push(p));
  /* a copycat wears whatever the one they copy is wearing */
  if(a.k==='copycat'&&a.a===w.id&&a.b&&!opt.cc){const B=(S.w||{})[a.b];if(B)propsOf(B,{cc:1}).forEach(p=>l.push(p))}})}catch(e){}
 return propsSlot(l)}
/* one per slot (the last one listed wins), back to front */
function propsSlot(l){const by={};l.forEach(p=>{if(PROPS[p])by[PROPS[p].s]=p});return SLOTS.filter(s=>by[s]).map(s=>by[s])}
/* the face the places in PROPS were set on, in the units of facefit.js (a 480x640 photo, of which the card shows the middle 457) */
const FACE={x:240,y:156,s:.93,hx:240,hs:1.05,cy:278,lx:240,ly:222};
/* per slot: the point the prop holds on to, and what sets its size */
const ANCHOR={hair:['hx','y','hs'],head:['hx','y','hs'],lip:['lx','ly','s'],mouth:['lx','ly','s'],cheek:['x','y','s'],badge:['x','y','s'],chest:['nx','cy','s']};
const CX=480-640*5/7,CWD=640*5/7;
function propAt(P,w){const f=w&&typeof photoFace==='function'&&photoFace(w);if(!f)return P;const a=P.a||1;
 if(P.s==='shoulder'){const k=Math.max(.75,Math.min(1.15,f.s/FACE.s)),W=P.w*k,h=W*a*CWD/640;/* its feet on the shoulder, clear of the head */
  return Object.assign({},P,{x:Math.min(99-W,(f.px-CX/2)/CWD*100-W/2),y:f.py/6.4+2.5-h,w:W})}
 const A=ANCHOR[P.s];if(!A)return P;f.nx=(f.x+f.bx)/2;const k=f[A[2]]/FACE[A[2]],W=P.w*k,t=P.s==='chest'?0:f.t,c=Math.cos(t*Math.PI/180),s=Math.sin(t*Math.PI/180),h=a*CWD/640;
 const dx=((P.x+P.w/2)/100*CWD+CX/2-(FACE[A[0]]||FACE.x))*k,dy=((P.y+P.w*h/2)*6.4-FACE[A[1]])*k;
 return Object.assign({},P,{x:(f[A[0]]+dx*c-dy*s-CX/2)/CWD*100-W/2,y:(f[A[1]]+dx*s+dy*c)/6.4-W*h/2,w:W,r:(P.r||0)+t})}
const p1=v=>Math.round(v*10)/10;
function propHtml(p,cls,wid,w){let P=PROPS[p];if(!P)return '';const d=`data-p="${p}"${wid?` data-w="${wid}"`:''}`;
 if(P.fx)return `<i class="tcpr tcfx ${P.fx}${cls?' '+cls:''}" ${d} style="opacity:${P.o}"></i>`;
 const P0=P;P=propAt(P,w);const rm=P!==P0&&typeof pxRoom==='function'&&pxRoom(w)||0;return `<img class="tcpr${cls?' '+cls:''}" ${d} src="${P.f}" alt="" style="left:${p1(P.x)}%;top:${P!==P0?`calc(${p1(P.y)}% + var(--pr,0%));--pr:${p1(rm/6.4)}%`:p1(P.y)+'%'};width:${p1(P.w)}%${P.r?`;--r:${p1(P.r)}deg`:''}">`}
/* ---- new props drop on: a prop this screen hasn't seen on that wrestler's card yet (an arc just assigned, a stop that just
   aired, someone else's payoff) is drawn with .pnew, and drops on with a shake and a pop the first time the card is really on
   screen and not under a sheet (propsWatch). What's been seen is kept per screen, not in the save: on loading a game everything
   it already wears counts as seen. ---- */
let SEEN=null,SEENK=null;
function seenInit(){const k=S&&(S.seed||S);if(SEEN&&SEENK===k)return;SEEN={};SEENK=k;for(const id in (S&&S.w||{}))SEEN[id]=new Set(propsOf(S.w[id]))}
function seen(id,p,set){seenInit();if(set){(SEEN[id]=SEEN[id]||new Set()).add(p);return true}return !!(SEEN[id]&&SEEN[id].has(p))}
/* the card's overlay: o.props = an exact list, o.nowig = none */
function propsHtml(w,o){o=o||{};if(o.nowig)return '';if(o.props)return o.props.map(p=>propHtml(p,'','',w)).join('');
 const l=propsOf(w);seenInit();if(!SEEN[w.id])SEEN[w.id]=new Set(l);
 /* something that came off can drop on again later */
 SEEN[w.id].forEach(p=>{if(!l.includes(p))SEEN[w.id].delete(p)});
 return l.map(p=>propHtml(p,SEEN[w.id].has(p)||PROPS[p].fx?'':'pnew',w.id,w)).join('')}
const RMq=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
/* a card counts as seen when any of three points down its middle is the card itself (not off screen, not under a sheet) */
function cardShown(card,vw,vh){const r=card.getBoundingClientRect();if(r.width<2||r.bottom<=0||r.top>=vh||r.right<=0||r.left>=vw)return false;const x=Math.min(vw-1,Math.max(0,r.left+r.width/2));
 return [.3,.5,.7].some(f=>{const y=r.top+r.height*f;if(y<0||y>=vh)return false;const t=document.elementFromPoint(x,y);return !!(t&&card.contains(t))})}
/* a .pnew prop is hidden until it drops: its picture decodes first, so the fall never waits on it; several cards drop a beat apart, with one pop */
function propsWatch(){WQ=0;if(document.hidden)return;const l=document.querySelectorAll('.tcpr.pnew');if(!l.length)return;const vw=innerWidth,vh=innerHeight,go=[],cards=new Map();
 l.forEach(el=>{const id=el.dataset.w,p=el.dataset.p;if(seen(id,p)){el.classList.remove('pnew');return}const card=el.closest('.tkc');if(!card)return;
  if(!cards.has(card))cards.set(card,cardShown(card,vw,vh));if(cards.get(card))go.push(el)});
 if(!go.length)return;const rm=RMq();let n=0;const shook=new Set();
 go.forEach(el=>{seen(el.dataset.w,el.dataset.p,1);el.classList.remove('pnew');el.classList.add('pwait');const f=el.closest('.tcf'),card=el.closest('.tkc');const i=[...cards.keys()].indexOf(card);
  const start=()=>{el.classList.remove('pwait');if(rm||!el.isConnected)return;el.style.animationDelay=(i*.09)+'s';el.classList.add('drop');
   el.addEventListener('animationend',()=>{el.classList.remove('drop');el.style.animationDelay=''},{once:true});
   if(f&&!shook.has(f)){shook.add(f);setTimeout(()=>{if(!f.isConnected)return;f.classList.remove('prshake');void f.offsetWidth;f.classList.add('prshake');f.addEventListener('animationend',()=>f.classList.remove('prshake'),{once:true});if(!n++)try{if(typeof sfx==='function')sfx('pop')}catch(e){}},700+i*90)}};
  (el.decode?el.decode():Promise.resolve()).then(start,start)})}
/* checked right after the page changes (a redraw, a sheet closing), on scroll, and every half second for anything else */
let WQ=0;const wq=()=>{if(!WQ){WQ=1;requestAnimationFrame(propsWatch)}};
if(typeof MutationObserver==='function')new MutationObserver(wq).observe(document.documentElement,{childList:true,subtree:true});
addEventListener('scroll',wq,{passive:true,capture:true});setInterval(wq,500);
/* the payoff: saves the new gear. Returns what the arc-complete screen animates for the wrestler: off (the arc's own props,
   coming off) and on (new ones, dropping on). Called by arcFinish after a.choice is settled. */
/* saves a prop (until = last week, 0 = for good). Something for good replaces whatever was in its slot; something for a few
   weeks goes on top and lets it show again after. The New Haircut wig lives in w.wig: -1 once another hairstyle replaces it */
function gearPut(w,p,until){const g=w.gear=w.gear||{};const sl=PROPS[p].s;const keep=g[p]===0||until===0?0:Math.max(g[p]||0,until);
 if(until===0){for(const q in g)if(PROPS[q]&&PROPS[q].s===sl)delete g[q];if(sl==='hair')w.wig=p==='wig'?1:-1}
 if(p==='wig')return;delete g[p];g[p]=keep}
function propsPay(a){const A=(S.w||{})[a.a];if(!A)return null;
 const off=durOf(a,a.a,Math.max(a.need||0,a.have||0)),on=[],now=A_W();
 const was=propsSlot(propsOf(A,{skip:a}).filter(p=>!(a.k==='haircut'&&p==='wig')).concat(off));
 PAY.forEach(r=>{if(!fits(r,a)||!PROPS[r.p])return;whoOf(a,r.who).forEach(id=>{const w=(S.w||{})[id];if(!w)return;
  gearPut(w,r.p,r.wk?now+r.wk:0);if(id===a.a)on.push(r.p)})});
 if(a.k==='haircut'){gearPut(A,'wig',0);on.push('wig')}
 const r={was,off:off.filter(p=>!on.includes(p)),on:on.filter(p=>!was.includes(p))};r.on.forEach(p=>seen(A.id,p,1));return r.off.length||r.on.length?r:null}
/* ---- buying an arc: when it brings props on from the start, the wrestler's card pops up over the arc's sheet and they drop on.
   A tap (or Esc / Enter) closes it early; it closes itself after a couple of seconds. ---- */
function propsPop(list,a){const old=document.getElementById('prpop');if(old)old.remove();
 const D=a&&typeof ARCS!=='undefined'&&ARCS[a.k]||{};const rm=RMq();const A=a&&S.w[a.a];
 /* one card per dressed wrestler, the arc's own wrestler first; for the mouse arc that's the rival getting the hat */
 const cards=list.map(x=>{try{return typeof tcCard==='function'?`<div class="ppc">${tcCard(x.w,{noWear:true,props:x.was})}</div>`:''}catch(e){return ''}});if(!cards.some(Boolean))return;
 const el=document.createElement('div');el.id='prpop';el.setAttribute('role','dialog');el.setAttribute('aria-label',`New arc: ${A?A.name:''}${D.n?', '+D.n:''}`);
 el.innerHTML=`<div class="ppw"><div class="ppk">New arc${A?' · '+esc(A.name):''}</div>${D.n?`<div class="ppn">${D.i||'📖'} ${esc(D.n)}</div>`:''}<div class="ppcs${list.length>1?' two':''}">${cards.join('')}</div><div class="ppt">Tap to continue</div></div>`;
 document.body.appendChild(el);let shut=false;const T=[];
 const close=()=>{if(shut)return;shut=true;T.forEach(clearTimeout);removeEventListener('keydown',key,true);el.classList.add('out');setTimeout(()=>el.remove(),260)};
 const key=e=>{if(e.key==='Escape'||e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();close()}};
 el.addEventListener('click',e=>{e.stopPropagation();close()});addEventListener('keydown',key,true);
 const boxes=[...el.querySelectorAll('.ppc')];
 const put=(x,c,anim,d0)=>{const f=c.querySelector('.tcf');if(!f)return;const sl=new Set(x.add.map(p=>PROPS[p]&&PROPS[p].s));f.querySelectorAll('.tcpr').forEach(y=>{const P=PROPS[y.dataset.p];if(P&&sl.has(P.s))y.remove()});
  const h=x.add.map(p=>propHtml(p,anim?'drop':'','',x.w)).join('');const nb=f.querySelector('.tcb');if(nb)nb.insertAdjacentHTML('beforebegin',h);else f.insertAdjacentHTML('beforeend',h);
  if(anim)f.querySelectorAll('.tcpr.drop').forEach((y,i)=>{y.style.animationDelay=(d0+i*.12)+'s'})};
 const n=list.reduce((t,x)=>t+x.add.length,0);
 if(rm){list.forEach((x,k)=>put(x,boxes[k],false,0));T.push(setTimeout(close,2400));return}
 /* the pictures decode while the cards pop up, so the drop never waits on them */
 const ready=Promise.all([].concat(...list.map(x=>x.add)).map(p=>{const P=PROPS[p];if(!P||!P.f)return null;const i=new Image();i.src=P.f;return i.decode?i.decode().catch(()=>{}):null}));
 T.push(setTimeout(()=>ready.then(()=>{if(shut)return;let d=0;list.forEach((x,k)=>{const c=boxes[k];if(!c)return;put(x,c,true,d);
   T.push(setTimeout(()=>{c.classList.remove('shake');void c.offsetWidth;c.classList.add('shake');if(!k)try{if(typeof sfx==='function')sfx('pop')}catch(e){}},700+(d+(x.add.length-1)*.12)*1000));d+=x.add.length*.12+.25})}),480));
 T.push(setTimeout(close,2900+n*150+(list.length-1)*250))}
/* the arc just bought: what it puts on each person in it from the start, against what they wore before */
if(typeof hookStep==='function')hookStep('arcStart','props.js: the card pops up',{
 before(ctx){ctx.n=Array.isArray(S.arcs)?S.arcs.length:0},
 after(ctx,r,id){try{if(!Array.isArray(S.arcs)||S.arcs.length<=ctx.n)return;const a=S.arcs[S.arcs.length-1];if(!a||a.a!==id)return;
  const list=[...new Set([a.a,a.b,a.c].filter(Boolean))].map(x=>{const w=S.w[x];if(!w)return null;const was=propsOf(w,{skip:a}),now=propsOf(w);
   const add=durOf(a,x,0).filter(p=>now.includes(p)&&!was.includes(p)&&!PROPS[p].fx);return add.length?{w,was,add}:null}).filter(Boolean);
  if(!list.length)return;list.forEach(x=>x.add.forEach(p=>seen(x.w.id,p,1)));propsPop(list,a)}catch(e){console.warn('props pop',e)}}});
Object.assign(window,{propsPop,propsWatch,PROPS,propsOf,propsSlot,propsHtml,propHtml,propsPay});
const css=`.tkc .tcpr{position:absolute;height:auto;z-index:1;pointer-events:none;transform:rotate(var(--r,0deg));filter:drop-shadow(0 3px 4px rgba(0,0,0,.55))}
.tkc .tcfx{inset:0;filter:none;transform:none}
.tkc .tcpr.pnew,.tkc .tcpr.pwait{visibility:hidden}
.tkc .tcpr.drop{animation:prDrop .85s cubic-bezier(.3,.7,.4,1) both;will-change:transform,opacity}
.tkc .tcf.prshake{will-change:transform}
#prpop{position:fixed;inset:0;z-index:9992;background:rgba(6,6,8,.93);display:flex;align-items:center;justify-content:center;cursor:pointer;animation:ppFade .2s ease-out both}
#prpop.out{animation:ppFade .25s ease-in reverse both}
#prpop .ppw{display:flex;flex-direction:column;align-items:center;gap:6px;padding:20px}
#prpop .ppk{font:700 11px/1 'BC',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut,#a3a09a)}
#prpop .ppn{font:900 italic 30px/1 'BC',Impact,sans-serif;text-transform:uppercase;color:#fff;animation:ppSlam .4s .05s cubic-bezier(.2,.9,.3,1.2) both}
#prpop .ppcs{display:flex;gap:14px;margin-top:10px;justify-content:center}
#prpop .ppcs.two .tkc{--w:min(190px,40vw)}
#prpop .ppc .tkc{--w:210px;cursor:pointer;animation:ppIn .5s .1s cubic-bezier(.2,.9,.3,1.25) both;will-change:transform}
#prpop .ppc.shake .tkc{animation:prShake .5s ease-in-out}
#prpop .tcpr.drop{animation:prDrop .85s cubic-bezier(.3,.7,.4,1) both;will-change:transform,opacity}
#prpop .ppt{margin-top:12px;font:600 12px/1 'Barlow',sans-serif;color:var(--mut,#a3a09a);opacity:0;animation:ppFade .3s 1.6s both}
@keyframes ppFade{from{opacity:0}to{opacity:1}}
@keyframes ppIn{0%{transform:translateY(40px) scale(.55);opacity:0}60%{transform:translateY(-6px) scale(1.04);opacity:1}100%{transform:none;opacity:1}}
@keyframes ppSlam{0%{transform:scale(1.5);opacity:0}100%{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){#prpop,#prpop *{animation:none!important}#prpop .ppt{opacity:1}}
.tkc .tcf.prshake{animation:prShake .5s ease-in-out}
@keyframes prDrop{0%{transform:translateY(-160%) rotate(-14deg);opacity:0}15%{opacity:1}55%{transform:translateY(4%) rotate(calc(var(--r,0deg) + 4deg))}75%{transform:translateY(-3%) rotate(calc(var(--r,0deg) - 2deg))}100%{transform:rotate(var(--r,0deg))}}
@keyframes prShake{20%{transform:translateX(-3%) rotate(-1.5deg)}40%{transform:translateX(3%) rotate(1.5deg)}60%{transform:translateX(-2%) rotate(-.8deg)}80%{transform:translateX(1%)}}
.tkc .tcfx.shd{background:radial-gradient(ellipse at 50% 30%,rgba(60,0,90,.15),rgba(25,0,45,.95) 75%);mix-blend-mode:multiply}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
})();
