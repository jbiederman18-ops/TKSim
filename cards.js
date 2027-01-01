/* Tony Khan Simulator — the card table (v273; tap-to-pick sheet since v280; the only Book screen since v338).
   Every wrestler is a card, and every show is a table you play them onto. This module carries that idea through the
   week, on top of the game's own systems (nothing here changes how a match or promo is rated):

     Booking   — the running order becomes a table drawn over the Book screen's slots (decorate). Tap a space and the
                 pick sheet slides up (dockHtml): Needs you tonight, then the whole roster best fit first, Already booked
                 tonight; Champions / Faces / Heels narrow it (v384). A match shape row (Singles, Tag, Trios, 8-man tag, Triple threat, Four-way, Squash,
                 Open challenge) lays out every space and the sheet fills one whole team, then the next. Booked matches
                 get tabs: Wrestlers, Stipulation, Title, Finish (incl. TV blow-off and MITB cash-in, v338) and Run-in.
                 👑 Win under a side picks the winner, Pin picks who takes the fall; hold a card to drag it elsewhere.
     Office    — the line outside your office is a stack of cards; a two-answer decision can be swiped.
     Reveal    — each segment flips over before its stars fill in.
     Party TV  — each GM's table fills with face-down cards as they book.

   Special matches (tournaments, the Rumble, Money in the Bank, the Casino Gauntlet, open challenges, squashes, dream
   matches) are booked on the table too (v321) — see roV/fieldV below. Details on a slot still opens the full match
   editor. Loaded last; hooks in by wrapping render, openInbox, tvWeek and a few others. */
'use strict';
(function(){
const LS='tksim_cards';
/* v338: the card table is the only Book screen — the classic screen's Settings toggle is gone (old 'off' choices are cleared) */
try{localStorage.removeItem(LS)}catch(e){}
const ONF=true;
const on=()=>ONF;
window.cardsOn=on;
window.TC_HAND=7;
document.documentElement.classList.toggle('tcards',ONF);

/* ---------------- state ---------------- */
const TC={act:null,mode:'w',sel:null,confirm:null,dr:{},wk:null,dealt:0,sx:0,open:false,tg:null,rep:null,f:'fit',sh:{},pts:{}};
function wkKey(){return S?[S.season||0,S.week,S.gm,S.phase].join('|'):''}
function sync(){const k=wkKey();if(TC.wk!==k){TC.wk=k;TC.dr={};TC.sh={};TC.pts={};TC.act=null;TC.mode='w';TC.sel=null;TC.confirm=null;TC.tg=null;TC.rep=null;TC.open=false}}
const card=()=>(S&&S.card&&S.card.p)||[];
const ppvNow=()=>{try{return !!curShow().ppv}catch(e){return false}};
const W_=id=>S&&S.w[id];
const ln=w=>lastOf(w.name);
const clone=o=>JSON.parse(JSON.stringify(o));
function locked(){try{return !!((typeof mpLockedQuiet==='function'&&mpLockedQuiet())||(ON()&&S.online&&S.online.booked&&S.online.booked.p)||LIVE)}catch(e){return false}}
function bookOn(){return on()&&S&&S.phase==='season'&&typeof tab!=='undefined'&&tab==='book'}

/* which slots play as a table: promos, and matches that aren't one of the special kinds */
function plain(m){return !!m&&Array.isArray(m.sides)&&!m.tour&&!(typeof isSp==='function'&&isSp(m))&&m.type!=='gauntlet'&&!!MT[m.type]}
/* v316–321: every segment is booked on the table. Squashes and open challenges are ordinary table matches (shapes in the
   sheet). Tournament matches are locked to the bracket (👑 picks who advances; the sheet sets stips, finish and run-in).
   Rumbles, Money in the Bank and the Casino Gauntlet are fields: tap an entrant to swap them, and the sheet's Result tab
   picks the winner and who takes the fall. Nothing in these can be
   dragged in or out — that stays for ordinary matches. */
function roV(sl){return !!sl&&sl.k==='match'&&!!sl.d&&Array.isArray(sl.d.sides)&&!!MT[sl.d.type]&&!plain(sl.d)}
const tourV=sl=>roV(sl)&&!!sl.d.tour;
const shown=sl=>tableOk(sl)||roV(sl);
const editOk=sl=>!!sl&&(tableOk(sl)||roV(sl));
const spG=sl=>sl&&sl.k==='match'&&sl.d&&sl.d.sp&&SPK[sl.d.sp]&&SPK[sl.d.sp].g!=='X'?SPK[sl.d.sp].g:null;
function tableOk(sl){if(!sl)return false;if(sl.k==='promo')return true;if(sl.k!=='match')return false;return !sl.d||plain(sl.d)}
function slotLab(i){const c=card(),sl=c[i];if(!sl)return '';if(sl.k==='promo')return sl.opt?'Bonus promo':'Promo';if(sl.k==='chal')return 'Challenge';try{const ml=mLab(c,i);return ml.main?'Main event':ml.lab}catch(e){return 'Match'}}
/* a segment's own clear button (slotClearable in season.js decides which can go) */
window.clearSeg=function(i){if(mpLocked())return;const sl=card()[i];if(!slotClearable(sl))return;const lb=slotLab(i);if(TC.open)tcShut();sl.d=null;delete TC.pts[i];save();render();toast(`${lb} cleared.`)};

/* the working model of a slot: a half-built match lives in TC.dr until it's legal, then it goes on the card */
/* a draft only lives in an empty slot. If the slot has a booking anyway, something off the table put it there (Book it on an arc,
   an opportunity, Suggest the rest…): that booking wins, and the slot's old draft and shape go */
function cur(i){const sl=card()[i];if(!sl)return null;if(TC.dr[i]&&sl.d){delete TC.dr[i];delete TC.sh[i]}if(TC.dr[i]){if(Array.isArray(TC.dr[i].sides)===(sl.k==='match'))return TC.dr[i];delete TC.dr[i]}
 if(sl.k==='promo')return sl.d?{type:sl.d.type,a:sl.d.a,b:sl.d.b||''}:{type:'callout',a:'',b:''};
 return sl.d?clone(sl.d):{type:'singles',stip:'std',sides:[[],[]],winner:0,title:''}}
const idsOf=(i,m)=>{m=m||cur(i);if(!m)return [];const k=card()[i].k;return k==='promo'?[m.a,m.b].filter(Boolean):m.sides.flat().filter(Boolean)};
function typeFor(sides){const sz=sides.map(s=>s.length);if(sides.length<2||sz.some(n=>!n))return null;
 if(sz.every(n=>n===1))return sides.length===2?'singles':sides.length===3?'triple':sides.length===4?'four':null;
 if(sides.length!==2||sz[0]!==sz[1])return null;return sz[0]===2?'tag':sz[0]===3?'trios':sz[0]===4?'eight':null}
function needTxt(m){const sz=m.sides.map(s=>s.length);if(!sz[0])return 'Play a card to start it';if(sz.some(n=>!n))return 'Needs an opponent';
 if(m.sides.length===2&&sz[0]!==sz[1])return sz[0]<sz[1]?'Needs a partner on the left':'Needs a partner on the right';if(m.sides.length>4)return 'Too many corners';return 'Not a legal match yet'}
/* v638: what the second promo slot is for */
function pSecond(t){const P=PT[t]||{};return P.absent?'Who they call out':t==='vignette'?'Partner (optional)':t==='champ'?'Challenger (optional)':P.b==='req'?'Opponent':'Second (optional)'}
/* why a kind of promo can't be booked in slot i ('' = it can): whoever has the mic can't hold it (promoNo, index.html), or
   with nobody on it yet, no one on the roster could */
function typeWhy(i,k,m){const t=PT[k];if(!t||!t.champ&&!t.opp)return '';const c=card();if(m.a)return promoNo(k,m.a,i,c);
 return ownList('p').some(w=>!w.inj&&w.id!==m.b&&!promoNo(k,w.id,i,c))?'':t.champ?'You need a champion':'Nobody can take it tonight'}
/* why a stipulation can't go on this match, money aside ('' = it can) */
function stipWhy(d,k){const s=STIPS[k],ppv=ppvNow();if(stipOk(k,d.type,ppv,d)&&!bngLock(s,d))return '';const l=bngLock(s,d);if(l)return l;if(s.ppv&&!ppv)return 'PPV only';
 return s.mt?`${s.mt.map(x=>MT[x].n).join(', ').replace(/, ([^,]*)$/,' or $1')} only`:'Not for this match'}
/* is the wrestler being picked the one on the mic? */
const micPick=(m,tg)=>TC.rep?TC.rep===m.a:!m.a||!!tg&&tg.t==='a';
function promoOk(p){return !!(p.a&&PT[p.type]&&(PT[p.type].b!=='req'||p.b))}

/* ---------------- the card ---------------- */
function condOf(w){if(w.inj)return [w.angle!=null&&AW()<w.angle+2?'Off TV (angle)':'Hurt','b'];const sw=staWord(sta(w));if(sw!=='Fresh')return [sw,sw==='Tired'?'t':'b'];
 if(w.own==='p'&&typeof moodWord==='function'&&w.mor<50)return [moodWord(w.mor)[1],w.mor<35?'b':'t'];return ['Fresh','']}
/* the line under the stats: the stamina they have left, behind the same ⚡ as the cost on a match type button. Its colour says Fresh, Tired or
   Exhausted, so the only word that ever follows it is a bad mood (or a headliner rank, hlCond) */
const moodOf=w=>w.own==='p'&&typeof moodWord==='function'&&w.mor<50?[moodWord(w.mor)[1],w.mor<35?'b':'t']:null;
const staTxt=w=>`⚡${sta(w)}${moodOf(w)?' '+moodOf(w)[0]:''}`;
/* the number keeps its own stamina colour, whatever the word beside it (a mood, a headliner rank) is coloured */
const staPaint=(w,t)=>{const s=`⚡${sta(w)}`;return t===s||t.startsWith(s+' ')?`<span class="stn ${staCls(sta(w))}">${s}</span>${esc(t.slice(s.length))}`:esc(t)};
/* v344: the stat strip — Ring, Mic and Pop instead of one overall, since matches run on Ring (and Pop) and promos on Mic (and Pop).
 v346: photo shows further down behind the text (lighter, lower fade; shadowed text) and tighter spacing. v345: one plain line under the name (no boxes over the photo); the best stat is bold white (gold stays for champions), none on a tie. */
function tcStrip(w,lit,crowd){const v=[['r','R',w.ring],['m','M',w.mic],['p','P',w.pop]].map(([k,l,x])=>[k,l,Math.round(x)]);const hi=Math.max(...v.map(x=>x[2]));const one=v.filter(x=>x[2]===hi).length===1;
 /* v347: in a pick sheet or on the table, the stat that rates that slot lights up (Ring for a match, Mic for a promo) and the other two dim */
 return `<div class="tkst${lit?' lit':''}">${v.map(([k,l,x])=>`<span class="${lit?(k===lit?'on':''):(one&&x===hi?'hi':'')}${k==='p'&&crowd?crowd>0?' pup':' pdn':''}" title="${{r:'In-ring',m:'Mic',p:'Popularity'}[k]} ${x}${k==='p'&&crowd?crowd>0?', gains extra: hot':', drops: cold':''}"><b>${x}</b><i>${l}</i></span>`).join('')}</div>`}
/* ---- the card's fixed zones (.fz): the face stays clear, and everything written sits on a plate under it, always in the same place.
   Style marks top left, headliner and ambition top right. The plate never grows, and only one strip ever sits on its top edge, so the photo
   always has room for the whole face: the strip says tonight's reason (o.tab) or what the screen adds (a price, an arc), with a champion's
   belt lying at its end; with nothing else to say it's the belt, by name.
   First name small with the stamina beside it, last name big, then the stats; on Book (o.lit) the one that
   rates the slot lights up. Only an injury greys the photo. Arc props keep their places: the photo is the card's full size, and the
   plate covers its lower part. Pixel wrestlers in Meatopia wear the
   same card in their city's colours (.pxc, sbsmode.js) ---- */
/* a name in two: small over big. A nickname in quotes is the small part; a name that doesn't split well has a line in CARD_N (sbs.js) */
function fzSplit(n){n=String(n||'').trim();if(typeof CARD_N==='object'&&Object.prototype.hasOwnProperty.call(CARD_N,n))return CARD_N[n];
 const q=/^(.*?)\s*([“"][^”"]+[”"])\s*(.*)$/.exec(n);if(q&&(q[1]+q[3]).trim()){const r=(q[1]+' '+q[3]).trim();return q[2].length>34?fzSplit(r):[q[2],r]}/* a nickname as long as a sentence stays off the card */
 const p=n.split(/\s+/);if(p.length===2&&p[1].length<3)return ['',n];/* Triple H */
 let l=p.pop()||'';const up=()=>{l=p.pop()+' '+l};
 if(p.length>1&&/^(jr\.?|sr\.?|i{2,3}|iv)$/i.test(l))up();else if(p.length>1&&l.length<=3&&!/^(van|von|del|de|la)$/i.test(p[p.length-1]))up();
 while(p.length>1&&/^(el|la|los|las|de|del|da|di|do|dos|van|von|der|le|du|st\.?)$/i.test(p[p.length-1]))up();
 while(p.length>1&&p.join(' ').length>30&&(p[p.length-1]+' '+l).length<=16)up();return [p.join(' '),l]}
/* how wide a line of capitals is, in letter heights, from the font's own letter widths (BC, the 800 and 900 italics are within a hair):
   lines are sized by this, never by counting letters */
const BC_W={};for(const g of ["20'’1!I.,Í|29 :",'34-()|39“”"','42FZ7L|44E389É|46S0256J|47BCDGOPQHRTUÜ','49XYK4|50AVÑ|52N|55M|62&|70W'].join('|').split('|'))for(const c of g.slice(2))BC_W[c]=+g.slice(0,2)/100;Object.assign(BC_W,{' ':.2,'.':.24,',':.24,I:.24,'Í':.24,'1':.29,'!':.29});
const bcW=(t,sp=.01)=>{let n=0;for(const c of String(t||'').toUpperCase())n+=(BC_W[c]||BC_W[c.normalize('NFD')[0]]||.5)+sp;return n||.1};
/* letters sized to the line: r = how many card widths of room there are, top = the biggest they get, sp = the line's letter spacing */
const fzFs=(n,r,top,sp)=>`--fs:${Math.max(.05,Math.min(top,r*.98/bcW(n,sp))).toFixed(3)}`;
/* a long small line in two, as even as its words allow */
function fzTwo(f){const p=f.split(' ');let b=null;for(let i=1;i<p.length;i++){const t=[p.slice(0,i).join(' '),p.slice(i).join(' ')],m=Math.max(bcW(t[0],.04),bcW(t[1],.04));if(!b||m<b.m)b={t,m}}return b&&b.t}
/* x = card widths reserved on the small line. A short single name can share the plate height with plain stamina.
   Written conditions and longer stamina readouts get their own row. A long small name can take two lines. */
function fzName(n,x,stack){const [f,l]=fzSplit(n),s=.86-x,one=!f&&!stack&&s/bcW(l)>=.165,tw=f&&s/bcW(f,.04)<.075?fzTwo(f):null,wd=tw&&(bcW(tw[0],.04)>bcW(tw[1],.04)?tw[0]:tw[1]);
 return {k:one?'one':tw?'two':'',f:`<small class="tcfn" style="${tw?fzFs(wd,s,.074,.04):fzFs(f,s,.095,.04)}">${tw?tw.map(esc).join('<br>'):esc(f)}</small>`,b:`<b class="tcn" style="${fzFs(l,one?s:.88,one?.22:tw?.135:f?.165:.195)}">${esc(l)}</b>`}}
/* a name being typed shows on the card at once (Create a wrestler, the fresh-start sheet) */
window.tcRename=(root,n)=>{const c=root&&root.querySelector('.tcn');if(!c)return;const k=c.closest('.fz');if(!k){c.textContent=n;return}const r=k.querySelector('.tcr1'),N=fzName(n,Number(r.dataset.reserve),r.hasAttribute('data-stack')),s=r.querySelector('.tcfn');for(const c of ['one','two'])k.classList.toggle(c,N.k===c);s.outerHTML=N.f;c.outerHTML=N.b};
/* a champion's own belt lies at the end of the strip (v1086): its photo (belts.js), or a drawn one; Meatopia's is pixels, its middle in the title's colour.
   It stands up over the photo, never over the strip's words: they stop where it starts, a feud says only its flames and who it's with, and a longer line gets smaller letters */
const BELT_D='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 36"><path d="M1 11Q18 7 36 7t35 4v14q-17 4-35 4T1 25z" fill="#231a17" stroke="#0c0908" stroke-width="1.5"/><path d="M6 12.500l12-2v15l-12-2zM66 12.500l-12-2v15l12-2z" fill="#d89a30" stroke="#7a4d12"/><ellipse cx="36" cy="18" rx="17.500" ry="16.500" fill="#d89a30" stroke="#5e3a0c" stroke-width="1.500"/><ellipse cx="36" cy="18" rx="13.500" ry="12.500" fill="#f6cf5a" stroke="#a86c1c"/><path d="M36 9l2.600 5.700 6.200.600-4.700 4.100 1.400 6.100-5.500-3.200-5.500 3.200 1.400-6.100-4.700-4.100 6.200-.600z" fill="#7a4d12"/></svg>');
const BPX={};function beltPx(col){if(BPX[col])return BPX[col];const W=36,H=17,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const star=[[0,-3],[0,-2],[-1,-1],[0,-1],[1,-1],[-3,0],[-2,0],[-1,0],[0,0],[1,0],[2,0],[3,0],[-1,1],[0,1],[1,1],[-2,2],[-1,2],[1,2],[2,2]];
 for(let x=0;x<W;x++)for(let y=0;y<H;y++){const u=x-17.5,v=y-8,a=Math.abs(u),h=Math.abs(v),st=a>16.6?3.5:4.6,q=Math.hypot(u/9.6,v/8.4);let k='';
  if(h<=st+1&&a<=17.6)k=h>st||a>17?'#120d08':v<-3?'#54403a':'#33241f';
  if(a>=11&&a<=15.5&&h<=3.2)k=a>14.8||a<11.6||h>2.6?'#8a5716':v<0?'#f6cf5a':'#d89a30';
  if(q<=1.02)k=q>.9?'#120d08':q>.74?v<0?'#f6cf5a':'#b87a20':q>.6?v<0?'#d89a30':'#f6cf5a':col;
  if(q<=.6&&star.some(p=>Math.floor(u+.5)===p[0]&&v===p[1]))k='#fff6d0';
  if(k){g.fillStyle=k;g.fillRect(x,y,1,1)}}
 return BPX[col]=c.toDataURL()}
function beltPic(t){const u=typeof beltImg==='function'&&beltImg(t.id),px=!u&&typeof sbsOn==='function'&&sbsOn();
 return `<img class="tcbp${px?' px':''}" src="${u||(px?beltPx(t.kind==='tag'?'#2f9a58':t.w||/world|undisputed/i.test(t.n)?'#c8283a':'#2f6fc8'):BELT_D)}" alt="" title="${esc(t.n)} champion">`}
/* the strip's words beside a belt */
function fzTab(say){const m=/^((?:🔥)+)\s*[^·]+·\s*(.+)$/u.exec(say),s=m?m[1]+' '+m[2]:say,n=(s.match(/\p{Extended_Pictographic}/gu)||[]).length,z=s.replace(/\p{Extended_Pictographic}\uFE0F?/gu,'').trim();
 return `<span style="font-size:max(calc(var(--w)*${Math.max(.06,Math.min(.095,.5/(bcW(z,.03)+n*1.5))).toFixed(3)}),5.5px)">${esc(s)}</span>`}
function fzCard(w,o,x){const {pic,num,t,cw,cc,hb,gl}=x,nm=o.name||w.name;
 /* the stamina goes beside the name, with a bad mood: the word where there's room, its face on Book's small cards */
 const c=String(o.cond||(num?staTxt(w):cw==='Fresh'?'':cw)),m=/^⚡\d+(?:→\d+)?/.exec(c),hurt=w.inj&&(!o.noWear||c.startsWith(cw)),md=num?moodOf(w):null;
 const st=m?m[0]:num?`⚡${sta(w)}`:hurt?cw:'',rest=m||hurt&&c.startsWith(cw)?'':c,rc=o.cond?o.condc||'':cc;/* what follows the stamina is a mood (md) or a headliner rank, which the gold star shows */
 const sh=st?`<span class="tcc tcs1 ${hurt?cc:''}">${st[0]==='⚡'?`<span class="stn ${staCls(sta(w))}">${st}</span>`:esc(st)}</span>`:'',inl=rest&&!st&&rest.length<=11;/* a short price takes the stamina's place in the draft */
 const mf=o.lit||fzSplit(nm)[0].length>6||!fzSplit(nm)[0];/* the mood's face where its word won't fit */
 const word=md?`<span class="tcc ${md[1]}" title="${esc(md[0])}">${mf?moodWord(w.mor)[0]:esc(md[0])}</span>`:inl?`<span class="tcc ${rc}">${esc(rest)}</span>`:'',say=o.tab||(inl?'':rest),sc=o.tab?o.tabc||'':'inf '+rc;
 const reserve=(sh?o.lit?.31:.28:0)+(word?md?mf?.16:.28:rest.length*.052:0);
 const stack=!!(word||hurt||st.includes('→')),N=fzName(nm,reserve,stack);
 return [N.k,`<div class="tcf ${pic?'ph':''}">${pic?`<div class="tcp">${pic}</div>`:`<div class="tcg">${esc(initials(w.name))}</div>`}${typeof propsHtml==='function'?propsHtml(w,o):''}${typeof fgTag==='function'&&!o.nofg?(o.pair&&typeof pairChip==='function'?fgTag(w,'tcfg').replace(/<\/span>$/,pairChip(o.pair)+'</span>'):fgTag(w,'tcfg')).replace(/(<\/span>)?$/,(num?momMark(w):'')+'$1'):''}${hb}${gl&&!gl.ace?`<span class="tcgo${gl.on?' on':''}" title="${esc(gl.say)}">🎯 ${esc(gl.n)}</span>`:''}<div class="tcb"><div class="tcstrp">${say?`<span class="tct ${sc}">${t?fzTab(say):`<span>${esc(say)}</span>`}</span>`:t?`<i class="tcbelt" style="${fzFs(t.n,.525,.095,.03)}">${esc(t.n)}</i>`:''}${t?beltPic(t):''}</div><div class="tcr1" data-reserve="${reserve}"${stack?' data-stack':''}>${N.f}${word}${sh}</div>${N.b}${tcStrip(w,o.lit,o.crowd)}</div></div>`]}
/* v625: a New Haircut payoff leaves the wrestler in the purple wig for good (w.wig, or a haircut payoff in the arc log for saves before it was kept; -1 once another arc's hairstyle replaced it). props.js draws it with the other arc props */
function wigOn(w){return !!(w&&(w.wig>0||w.wig==null&&S&&(S.arcLog||[]).some(e=>e.k==='haircut'&&e.a===w.id)))}
window.wigOn=wigOn;
/* a hot or cold wrestler gets the momentum dial under their crowd symbols; one a step away from either gets it faded */
const momMark=w=>Math.abs(w.mom||0)>=MOM_NEAR?`<i class="tcmo${Math.abs(w.mom)<MOM_HOT?' near':''}" title="${momWord(w.mom)}: momentum ${momNum(w.mom)}">${momDial(w.mom)}</i>`:'';
function tcCard(w,o){o=o||{};/* o.goal: the trait goal this segment can move along (trCardGoal) */const gl=o.goal;const [cw,cc]=condOf(w);const num=!o.noWear&&!w.inj&&w.own;const t=titlesOf(w.id)[0];const worn=!o.noWear&&(sta(w)<100-FAT_OK||w.inj);
 /* a pixel wrestler in Meatopia: the card wears their city's colours (sbsmode.js) */const pic=hasPhoto(w)?portrait(w):'',px=pic.includes('class="ct-');
 let cls=['tkc',px?'pxc '+fgHome(w):'',w.al==='f'?'fc':'hl',t?'ch':'',worn?'worn':'',o.used?'used':'',o.cls||''].join(' ');
 /* the gold headliner banner (starraise.js), top right; a tab beside it gets narrower, a Debut flag drops under it */const hb=!o.nofg&&typeof hlBadge==='function'?hlBadge(w):'';if(hb)cls+=' hln';cls+=' fz';if(!w.inj)cls=cls.replace(' worn','');const [nk,body]=fzCard(w,o,{pic,num,t,cw,cc,hb,gl});if(nk)cls+=' '+nk;
 return `<div class="${cls}${o.disabled?' dis':''}" data-tcw="${w.id}" ${o.attr||''} ${o.disabled?'tabindex="-1" aria-disabled="true"':'tabindex="0"'} role="button" aria-label="${esc(w.name)}, ${w.al==='f'?'face':'heel'}, ring ${Math.round(w.ring)}, mic ${Math.round(w.mic)}, pop ${Math.round(w.pop)}${t?', '+esc(t.n)+' champion':''}${typeof fgWord==='function'?(fgUnd(w)?', undiscovered':', '+esc(fgWord(w))+' fans'):''}${num?`, stamina ${sta(w)}${Math.abs(w.mom||0)>=MOM_NEAR?`, ${momWord(w.mom).toLowerCase()}`:''}`:''}${gl?', ambition, '+esc(gl.say):''}, ${cw}${o.tab?', '+esc(o.tab):''}">
 ${body}${o.mark||''}</div>`}
window.tcCard=tcCard;
/* The rulebook’s read-only Book card uses the same face renderer as a wrestler in the picker. */
window.howtoExampleCard=function(){
 const w={id:'guide-card',name:'Riley Cross',g:'M',al:'f',own:'p',fgc:'tech',
  ring:82,mic:64,pop:76,fat:28,mor:70,mom:3,sr:{e:Infinity,p:.22},
  look:{f:{b:'athletic',o:'crossed',h:'side',g:'singlet'}}};
 const hb=hlBadge(w);
 const [nameClass,face]=fzCard(w,{tab:'🔥🔥 Morgan Vale',tabc:'feud',crowd:1},{
  pic:lookImg(w),num:true,t:{id:'guide-belt',n:'World title',kind:'singles'},hb,
  gl:{n:'2/4',say:'Ambition progress: 2 of 4'}
 });
 return `<div class="tkc fz fc ch hln ${nameClass}">${face}</div>`;
};

window.tcMini=w=>w&&on()?`<span class="tcmini">${tcCard(w,{noWear:true})}</span>`:'';

/* v280: every wrestler tile in the game (free agents, the draft, pickers, editor slots) is a card when the table is on */
if(typeof wcard==='function'){const wc0=wcard;
 const txt=h=>{const d=document.createElement('div');d.innerHTML=String(h||'');return d.textContent.replace(/\s+/g,' ').trim()};
 wcard=window.wcard=function(w,o){o=o||{};if(!on()||!w)return wc0.apply(this,arguments);
  const fdv=o.feud&&o.feud.h>=1?o.feud:null;
  let tab='',tabc='';if(o.bk){tab=o.bk;tabc='must'}else if(o.ask){tab=o.ask.length>26?o.ask.slice(0,24).replace(/\s+\S*$/,'')+'…':o.ask;tabc='must'}else if(o.why){tab=o.why;tabc=/rival|feud/i.test(o.why)?'feud':/asked|promis|due/i.test(o.why)?'must':''}
  else if(o.fl&&o.fl.length&&o.fl[0].o){tab=`${heatLbl(heatOf(w.id,o.fl[0].o.id))} · ${ln(o.fl[0].o)}`;tabc='feud'}else if(fdv&&fdv.o){tab=`${heatLbl(fdv.h)} · ${ln(fdv.o)}`;tabc='feud'}
  let cond=txt(o.info);/* the info line's own warning colour survives the plain-text card face: over cap reads red, a pricey pick gold */
  const condc=/class="bad"/.test(o.info||'')?'b':/class="gold"/.test(o.info||'')?'t':null;if(o.gain&&w.own){const v=sta(w),a=Math.max(0,v-o.gain);cond=`⚡${v}→${a}`}
  const tags=(w.cw&&!w.own?'<span class="tcnew">New</span>':w.deb&&w.own?'<span class="tcnew">Debut</span>':'');
  const click=o.dis?'':o.on!=null?o.on:`showW('${w.id}')`;
  return tcCard(w,{tab,tabc,cond:cond||undefined,condc,noWear:!w.own,cls:`${o.sel?'sel':''} ${o.dis?'dis':''} tcwc`,attr:`${o.attr||''} ${click?`onclick="${click}"`:''} ${o.dis?'aria-disabled="true"':''}`,mark:tags})}}

/* v385: card tags name the heat with the same tiers as the feud meter (FTIER) — Heat → 🔥 Rivalry → 🔥🔥 Feud → 🔥🔥🔥 Blood feud */
const HEAT_TAG=['🔥 Rivalry','🔥🔥 Feud','🔥🔥🔥 Blood feud'];function heatLbl(h){let t='Heat';FTIER.forEach(([v],k)=>{if(h>=v)t=HEAT_TAG[k]||t});return t}
window.heatLbl=heatLbl;
/* ---------------- dealing a hand ---------------- */
function defenseDue(id){return Object.values(S.titles||{}).some(t=>t.holders.includes(id)&&t.last!=null&&titleIdle(t)>=4&&!card().some(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.title===t.id))}
function promisedWith(id){let l=[];try{l=unmetPromises(card())}catch(e){}return l.filter(pr=>(pr.a===id||pr.b===id)&&[pr.a,pr.b].every(wid=>S.w[wid]?.own==='p'&&!S.w[wid].inj)).map(pr=>pr.a===id?pr.b:pr.a)}
function askTxt(am,id){const a=am.get(id);let t=String((a&&a.t)||'').replace(/^(Asking|Contract|Promised|Owed):\s*/,(m0,k)=>k==='Asking'?'':k+': ').replace(/\s+by week \d+/i,'').replace(/\s+within \d+ weeks?/i,'').trim();
 if(!t)return 'Has a request';t=t.charAt(0).toUpperCase()+t.slice(1);return t.length>42?t.slice(0,40).replace(/\s+\S*$/,'')+'…':t}
function askMap(){try{return typeof attnAskMap==='function'?attnAskMap():new Map()}catch(e){return new Map()}}
/* two wrestlers holding a tag title together are partners even without a named team */
function tagPals(a,b){return Object.values(S.titles||{}).some(t=>t.kind==='tag'&&t.holders.includes(a)&&t.holders.includes(b))}
/* v1066: the main event's picks say how proven a headliner someone is (starraise.js): the rank, never a number, since Book has no forecasts */
const mainAt=i=>{const c=card();return !!c[i]&&c[i].k==='match'&&!c.some((s,j)=>j>i&&s&&s.k==='match')};
const hlOf=(w,i)=>typeof drawLv==='function'&&drawLv(w)>=2&&mainAt(i)?[drawName(w),'gold',20+drawLv(w)*4]:null;
/* a tab that says something else (a feud, a promise) leaves the rank to the line under the stats */
const hlCond=(x,i)=>{const h=hlOf(x.w,i);if(!h||x.r&&x.r[0]===h[0])return {};const [cw,cc]=condOf(x.w);return {cond:`${(x.w.inj?cw:staTxt(x.w))} · ${h[0].replace(' headliner','')}`,condc:x.w.inj?cc:(moodOf(x.w)||[])[1]||'g'}};
function why(w,anchor,i,am,tg){const sl=card()[i],promo=sl.k==='promo';
 if(!anchor){
  if(!promo&&promisedWith(w.id).length)return ['Promised','must',90];
  if(am.has(w.id))return [askTxt(am,w.id),'must',80];
  if(!promo&&defenseDue(w.id))return ['Defense due','must',75];
  const f=hotFeud(w);if(f&&f.h>=20&&f.o&&f.o.own==='p'&&!f.o.inj)return [`${heatLbl(f.h)} · ${ln(f.o)}`,'feud',40+f.h/4];
  if(promo&&w.mic>=85)return ['Great talker','hot',30];
  if(promo&&laterMatch(i,w.id))return ['Wrestles later','',10];
  const hl=promo?null:hlOf(w,i);if(hl)return hl;
  if(isChamp(w.id))return ['Champion','gold',18];
  if(w.pop>=85&&sta(w)>=100-FAT_OK)return ['','',12];/* a rested star is picked first, with no strip: it was on every card, so it said nothing (v1130) */
  return null}
 const A=W_(anchor);if(!A)return null;
 if(!promo&&promisedWith(anchor).includes(w.id))return ['Promised','must',95];
 if(tg==='partner'){const t=inTeam(anchor,w.id);if(t)return ['Team','hot',50+t];if(tagPals(anchor,w.id))return ['Tag champs','gold',56]}/* v488: an established partner is checked before heat, so a feud never outranks them */
 const h=heatOf(anchor,w.id);if(h>=20)return [heatLbl(h),'feud',55+h/4];if(h>=5)return [heatLbl(h),'feud',38+h/3];
 const hl=promo?null:hlOf(w,i);if(hl)return hl;
 const met=metPair(anchor,w.id);const c=chemOpp(A,w);
 if(met&&c>=6)return [chemWord(c),'hot',30+c];
 if(!met&&c>=10)return ['Electric?','hot',20+c];
 if(promo&&w.mic>=85)return ['Great talker','hot',24];
 if(promo&&laterMatch(i,w.id,anchor))return ['Hypes their match','hot',45];
 if(A.pop-w.pop>=15&&w.pop>=45&&tg!=='partner')return ['Rub','rub',14];
 if(am.has(w.id))return [askTxt(am,w.id),'must',26];
 if(A.al!==w.al&&tg!=='partner')return [met?'Face v heel':'Never met','',8];
 return [met?'':'Never met','',0]}
/* v392: booked means booked in the same kind of segment — a promo slot only skips people already cutting a promo
   tonight, a match slot only people already in a match. Talking and wrestling on one show is free (and hypes the match). */
function bookedFor(i){const c=card();const sl=c[i];if(sl&&sl.k==='promo'){const s=new Set();c.forEach((o,j)=>{if(j!==i&&o.k==='promo'&&o.d){if(o.d.a)s.add(o.d.a);if(o.d.b)s.add(o.d.b)}});return s}return usedIn('p',i)}
/* a later match on the card that this wrestler (and, with a partner picked, someone across the ring from them) is in */
function laterMatch(i,id,partner){return card().some((o,j)=>j>i&&o.k==='match'&&o.d&&o.d.sides&&(partner?hypes({a:partner,b:id},o.d):o.d.sides.flat().includes(id)))}
function hand(i,o){o=o||{};const sl=card()[i];if(!sl)return [];const m=cur(i);const here=idsOf(i,m);const promo=sl.k==='promo';
 const anchor=o.anchor!==undefined?o.anchor:here.length?here[here.length-1]:null;const tg=o.tg!==undefined?o.tg:defTarget(i,m);const am=askMap();
 const full=promo?new Set():fullIn('p',i);const used=bookedFor(i);
 let pool=ownList('p').filter(w=>!w.inj&&!here.includes(w.id)&&!full.has(w.id));const g0=spG(sl);if(g0)pool=pool.filter(w=>w.g===g0);if(sl.k==='match'&&sl.d&&isSp(sl.d))pool=pool.filter(w=>spCan('p',sl.d.sp,w));
 if(promo&&anchor)pool=pool.filter(w=>!promoPairBooked(anchor,w.id,i));
 /* v384: rivals count against everyone across the ring, not just the last pick — in a tag, trios or multi-way match
    every wrestler already on another side (or, for a partner pick, every wrestler on the other team) is checked */
 const tt=tg&&tg.t;const opps=promo?(anchor?[anchor]:[]):oppsOf(m,tg,anchor);
 const sc=pool.map(w=>{let r=why(w,anchor,i,am,tt);let rv=null;
  if(!(r&&r[1]==='must')){let bh=0,bo=null;for(const o of opps){const h=heatOf(o,w.id);if(h>bh){bh=h;bo=o}}
   if(bh>=5){const nm=opps.length>1&&bo!==anchor&&W_(bo)?' · '+ln(W_(bo)):'';rv=[heatLbl(bh)+nm,'feud',bh>=FEUD_BREW?55+bh/4:38+bh/3];if(!(r&&r[1]==='feud'&&r[2]>=rv[2]&&bo===anchor&&tt!=='partner'))r=rv}}
  let v=(r?r[2]:0);
  v+=promo?(w.mic-70)/3:(ovr(w)-75)/3;if(anchor&&!promo)v+=Math.max(-6,Math.min(10,chemOpp(W_(anchor),w)));
  if(promo&&anchor)v+=Math.min(12,heatOf(anchor,w.id)/4);
  if(used.has(w.id))v-=45;v-=Math.max(0,(100-sta(w))-FAT_OK)/2;
  /* v341: once one side is picked, their rivals lead the best fits (hottest first) — rating, chemistry and tiredness only
     order the rest. Not for a tag partner: that's who stands with them, not across from them. */
  if(rv)v+=200;
  /* v768: talk gets stale — a pair that has only talked for weeks, and anyone on the mic every week, get a warning tab */
  if(promo&&typeof talkRun==='function'){const pt=(m&&m.type)||(sl.d&&sl.d.type);if(anchor&&!PHYS_PT.includes(pt)&&talkRun(anchor,w.id)>=TALK_FREE)r=['All talk lately','stale',0];if(micRun(w.id)>=MIC_FREE){r=['Overexposed','stale',0];v-=30}}
  /* v488: a tag partner (someone already on a team with who they stand beside) leads the partner pick, ahead of the other side's rivals */
  if(tt==='partner'&&anchor&&!inTeam(anchor,w.id)&&tagPals(anchor,w.id)){if(!(r&&r[1]==='must'))r=['Tag champs','gold',56];v+=700}
  else if(tt==='partner'&&anchor&&inTeam(anchor,w.id)){if(!(r&&r[1]==='must'))r=['Team','hot',50+inTeam(anchor,w.id)];v+=300+inTeam(anchor,w.id)*10+((S.teams||[]).some(t=>t.type==='team'&&t.m.length===2&&t.m.includes(anchor)&&t.m.includes(w.id))?400:0)}
  const pk=!promo&&!isSp(m)&&opps.length&&typeof pairK==='function'?pairWorst(opps.map(o=>pairK(W_(o),w))):'';
  return {w,r,v,pk,no:promo&&micPick(m,tg)?promoNo(m.type,w.id,i,card()):''}}).sort((a,b)=>!!a.no-!!b.no||b.v-a.v);
 /* at most two Rub tags — past that they keep their place in the order but lose the tab (v384: nobody drops off the list) */
 let rubs=0;const out=[];for(const x of sc){if(x.r&&x.r[0]==='Rub'){if(rubs>=2)x.r=null;else rubs++}out.push(x);if(out.length>=(o.n||TC_HAND))break}
 return out}
/* everyone the wrestler being picked will stand across from */
function oppsOf(m,tg,anchor){if(!m||!m.sides)return anchor?[anchor]:[];const t=tg&&tg.t;
 if(t==='partner'||t==='side')return m.sides.filter((x,j)=>j!==tg.i).flat().filter(Boolean);
 if(TC.rep){const si=m.sides.findIndex(x=>x.includes(TC.rep));return m.sides.filter((x,j)=>j!==si).flat().filter(Boolean)}
 const all=m.sides.flat().filter(Boolean);return all.length?all:anchor?[anchor]:[]}

/* where a played card lands by default, and every place it could land */
function targets(i,m){const sl=card()[i];m=m||cur(i);
 if(sl.k==='promo')return !m.a?[{t:'a'}]:!m.b?[{t:'b'}]:[];
 if(roV(sl))return [];/* fields are always full (swap only); the bracket is locked */
 if(m.type==='open')return m.sides[0]&&m.sides[0].filter(Boolean).length?[]:[{t:'side',i:0}];
 if(m.type==='squash')return m.sides.slice(0,2).map((s,j)=>s.filter(Boolean).length?null:{t:'side',i:j}).filter(Boolean);
 const t=[];m.sides.forEach((s,j)=>{if(!s.length)t.push({t:'side',i:j})});if(t.length)return t;
 const sz=m.sides.map(s=>s.length);
 if(m.sides.length===2){const lo=Math.min(...sz);m.sides.forEach((s,j)=>{if(s.length<4&&s.length===lo)t.push({t:'partner',i:j})})}
 if(sz.every(n=>n===1)&&m.sides.length<4)t.push({t:'third'});
 return t}
/* match shapes (v287): pick Singles, Tag, Trios, Triple threat or Four-way and the table lays out every space; the sheet fills them in turn */
const SHAPES=[['singles','Singles',2,1],['tag','Tag',2,2],['trios','Trios',2,3],['eight','8-man tag',2,4],['triple','Triple threat',3,1],['four','Four-way',4,1],['squash','Squash',2,1],['open','Open challenge',1,1]];
function shapeOf(i,m){if(m&&m.type==='gauntlet')return 'gauntlet';if(TC.sh[i])return TC.sh[i];if(m&&(m.type==='squash'||m.type==='open'))return m.type;const ty=typeFor(m.sides);if(ty&&SHAPES.some(x=>x[0]===ty))return ty;
 const n=m.sides.filter(x=>x.length).length,per=Math.max(1,...m.sides.map(x=>x.length));return n>=4?'four':n===3?'triple':per>=4?'eight':per>=3?'trios':per===2?'tag':'singles'}
/* the stamina each match type takes from everyone in it (typeFat, index.html), on its button: tonight's number, PPV toll included */
const staminaCost=n=>`⚡−${n}`;
/* the marks under a tile's text: what a choice costs or does, as an icon and a number instead of a sentence */
const mark=(html,say,cls='')=>`<span class="momc ${cls}" role="img" aria-label="${esc(say)}">${html}</span>`;
const riFat=(n,who='')=>mark(`${who?`<em>${who}</em>`:''}${staminaCost(n)}`,`${who?who+' loses':'costs'} ${n} stamina`);
const marks=l=>{const h=l.filter(Boolean).join('');return h?`<span class="momcs">${h}</span>`:''};
/* how worn out a stipulation or finish is for this brand (seenTile, seenit.js) */
const seenMark=(k,d)=>{const s=typeof seenTile==='function'?seenTile(k,d):'';return s?mark(s,s,'mwrap'):''};
/* a stipulation: the stamina it adds for everyone (stipFat), then how likely someone in the match is to get hurt, in words (matchInj; a standard
   match shows its own, to compare), who it suits (▲) or works against (▼), and the feud it ends */
const stipFat=(k,d,ppv)=>{const n=k==='std'?0:matchFat({...d,stip:k},ppv)-matchFat({...d,stip:'std'},ppv);return n>0?riFat(n):''};
function stipMarks(k,d,f,ppv){const inj=injWord(matchInj(d,k,ppv)),hurt=inj?mark(inj,inj):'';if(k==='std')return marks([hurt]);
 const who=(ws,sign,cls,say)=>ws.length?ws.slice(0,2).map(w=>mark(`${sign} ${esc(ln(w))}`,`${say} ${ln(w)}`,cls)).join('')+(ws.length>2?mark(`${sign} +${ws.length-2}`,`${say} ${ws.length-2} more`,cls):''):'';
 return marks([hurt,who(f.spec,'▲','mhot','suits'),who(f.tough,'▼','mcold','tough for'),STIPS[k].fd?feudEnds(fdStipPair(k,d)):'']);
}
const feudEnds=p=>{if(!p)return '';const [a,b]=p.map(id=>W_(id)&&ln(W_(id)));return mark(`💥 ${esc(a)} vs ${esc(b)}`,`ends the feud between ${a} and ${b}`,'mwrap')};
/* does the way this match ends change its feud's heat? Not on a PPV or in a blow-off, where the feud settles or cools instead, unless
   the feud has its own ending and this isn't it. Same tests as applyMatch's feud loop */
function finHeats(d,k,ppv){const win=d.sides[d.winner]||[];
 const builds=(a,b)=>{const q=key(a,b),l=typeof fdLock==='function'?fdLock(q,d,k,win):0;if(l)return l===1;
  return !ppv&&!(d.bo&&((S.heat[q]||0)>=FEUD_PAY||isStale(a,b))&&!(S.fs&&S.fs[q]||{}).paid)};
 return d.sides.some((s,i)=>d.sides.slice(i+1).flat().some(b=>s.some(a=>builds(a,b))))}
/* what a finish does to each side's momentum, from momPlan (nothing for a side that doesn't move): the limits and a loser protected by a run-in included */
function finMom(d,k){const m={...d,fin:k,chaos:null},p=momPlan(m),win=d.sides[d.winner]||[],los=d.sides.flat().filter(id=>!win.includes(id));
 const up=Math.max(0,...win.map(id=>p[id]||0)),down=Math.min(0,...los.map(id=>p[id]||0));
 const top=win.length&&win.every(id=>(W_(id)?.mom||0)>=MOM_MAX);
 return {win:up?momChip(up,'Winner'):top?momFull('Winner'):'',lose:down?momChip(down,'Loser'):''}}
/* what working this match as well really takes out of them tonight: their later match costs the extra, whichever that is */
function twiceFat(i,id){const w=W_(id),ppv=ppvNow(),c=card();
 const total=on=>{let n=0,sum=0;c.forEach((sl,j)=>{let m=sl.k==='match'?sl.d:null;if(j===i)m=on?{...cur(i),type:(sl.d||{}).type||typeOfShape(i)}:null;
  if(!m||j!==i&&!m.sides.flat().includes(id))return;sum+=Math.round(fatGain(w,m,ppv)*(n++?DD_FAT:1)*(m.type==='squash'?SQ_FAT:1))});return sum};
 return total(true)-total(false)}
const typeOfShape=i=>{const k=shapeOf(i,cur(i));return k==='open'?'singles':k};
const shFat=k=>{const n=typeFat(k,ppvNow());return `<em class="shf" role="img" aria-label="costs ${n} stamina">${staminaCost(n)}</em>`};
const meatShape=n=>n>=8?'eight':n>=6?'trios':n>=4?'four':'triple';
const meatN=i=>new Set(idsOf(i,cur(i)).filter(id=>W_(id)&&fgOf(W_(id)).includes('beef')).concat(meatPool(i).map(w=>w.id))).size;
function shapeDims(k){const x=SHAPES.find(y=>y[0]===k)||SHAPES[0];return [x[2],x[3]]}
function shapeNext(m,k){const [n,per]=shapeDims(k);/* v328: one whole team, then the next — no bouncing between sides */for(let j=0;j<n;j++){const sd=m.sides[j];if(!sd)return {t:'third'};if(sd.length<per)return sd.length?{t:'partner',i:j}:{t:'side',i:j}}return null}
function defTarget(i,m){m=m||cur(i);const sl=card()[i];if(sl&&sl.k==='match'&&TC.sh[i])return shapeNext(m,TC.sh[i]);return defTarget0(i,m)}
/* v642: Meat Madness — one tap books every available Beefy wrestler on your roster into one match (biggest names first):
   3 a triple threat, 4–5 a four-way, 6–7 a trios match, 8+ an 8-man tag. vNEXT: only a match booked here (m.meat) goes by the name;
   the Meatheads love any match of three or more, all Beefy, just the same (fbMeat). meatKeep drops the mark once a wrestler who isn't Beefy is in. */
function meatPool(i){try{const used=bookedFor(i),full=fullIn('p',i);return ownList('p').filter(w=>!w.inj&&!used.has(w.id)&&!full.has(w.id)&&typeof fgOf==='function'&&fgOf(w).includes('beef')).sort((a,b)=>b.pop-a.pop)}catch(e){return []}}
function isMeat(m){try{if(!m||!m.meat)return false;const ids=m&&Array.isArray(m.sides)?m.sides.flat().filter(Boolean):[];return ids.length>=3&&ids.every(id=>W_(id)&&fgOf(W_(id)).includes('beef'))}catch(e){return false}}
window.isMeat=isMeat;
function meatKeep(m){if(m.meat&&(!Array.isArray(m.sides)||m.sides.flat().some(id=>id&&!(W_(id)&&fgOf(W_(id)).includes('beef')))))delete m.meat}
window.tcMeat=function(){const i=TC.act;if(i==null||locked())return;const sl=card()[i];if(!sl||sl.k!=='match')return;
 const here=idsOf(i,cur(i)).filter(id=>W_(id)&&fgOf(W_(id)).includes('beef'));const pool=[...new Set(here.concat(meatPool(i).map(w=>w.id)))];const n=pool.length;
 if(n<3)return toast('A Meat Madness needs three Beefy wrestlers who are free tonight.');
 const k=meatShape(n);const [ns,per]=shapeDims(k);const ids=pool.slice(0,ns*per);
 const m=clone(cur(i));if(m.type==='squash'||m.type==='open'){m.type='singles';delete m.open;delete m.loc}
 m.sides=Array.from({length:ns},(_,j)=>per===1?[ids[j]]:ids.filter((_,x)=>x%ns===j));delete m.ri;delete m.pin;if(m.winner==null||m.winner>=ns)m.winner=0;m.meat=1;
 TC.sh[i]=k;commit(i,m);TC.tg=null;TC.rep=null;TC.dealt=0;buzz();const sb=document.getElementById('tcsb'),st=sb?sb.scrollTop:0;render();const nb=document.getElementById('tcsb');if(nb)nb.scrollTop=st;center(i);
 toast(`Meat Madness: ${ids.length} Beefy wrestlers in one match.`)};
/* the Casino Gauntlet: six of yours enter one at a time and the winner earns a title shot at the next PPV. Whoever is in the
   match already stays in; the rest of the six are your best free wrestlers of the same division. Tap an entrant to swap them. */
function gauntPool(i,g){try{const used=bookedFor(i),full=fullIn('p',i);return ownList('p').filter(w=>!w.inj&&!used.has(w.id)&&!full.has(w.id)&&(!g||w.g===g)).sort((a,b)=>b.pop-a.pop)}catch(e){return []}}
window.tcGauntlet=function(){const i=TC.act;if(i==null||locked())return;const sl=card()[i];if(!sl||sl.k!=='match')return;
 const m=clone(cur(i));const here=idsOf(i,m).filter(id=>W_(id)&&W_(id).own==='p');const g=here.length?W_(here[0]).g:((gauntPool(i,'M').length>=6)?'M':'F');
 const ids=here.filter(id=>W_(id).g===g).slice(0,6);gauntPool(i,g).forEach(w=>{if(ids.length<6&&!ids.includes(w.id))ids.push(w.id)});
 if(ids.length<6)return toast(`A Casino Gauntlet needs six ${oneDiv()?'wrestlers':g==='F'?'women':'men'} who are free tonight.`);
 m.type='gauntlet';m.stip='std';m.sides=ids.map(id=>[id]);m.winner=0;m.fin='clean';m.title='';['ri','pin','bo','open','loc','ev','cash','meat'].forEach(k=>delete m[k]);
 delete TC.sh[i];commit(i,m);TC.tg=null;TC.rep=null;TC.mode='w';TC.dealt=0;buzz();render();center(i);
 toast('🎰 Casino Gauntlet: tap an entrant to swap them. The winner earns a title shot at the next PPV.')};
window.tcShape=function(k){const i=TC.act;if(i==null||locked())return;const sl=card()[i];if(!sl||sl.k!=='match')return;const [n,per]=shapeDims(k);
 if(cur(i)&&cur(i).type==='gauntlet'){const g=clone(cur(i));g.type='singles';g.sides=g.sides.slice(0,n).map(x=>x.slice(0,per));g.winner=0;commit(i,g)}
 const m=clone(cur(i));delete m.meat;m.sides=m.sides.map(x=>x.filter(Boolean));
 if(m.type==='squash'&&k!=='squash'){m.sides=m.sides.map(x=>x.filter(id=>W_(id)&&W_(id).own==='p'));delete m.loc}/* local talent goes home */
 const before=idsOf(i,m).length;m.sides=m.sides.slice(0,n).map(x=>x.slice(0,per));while(m.sides.length<2)m.sides.push([]);
 if(k==='squash'||k==='open'){m.type=k;m.winner=0;m.fin='clean';delete m.pin;delete m.bo;if(k==='open'){m.open={};delete m.loc;delete m.ri}else delete m.open}
 else if(m.type==='squash'||m.type==='open'){m.type='singles';delete m.open;delete m.loc}
 TC.sh[i]=k;const cut=before-idsOf(i,m).length;commit(i,m);TC.tg=null;TC.rep=null;TC.mode=shapeNext(cur(i),k)?'w':TC.mode;TC.dealt=0;const sb=document.getElementById('tcsb'),st=sb?sb.scrollTop:0;render();const nb=document.getElementById('tcsb');if(nb)nb.scrollTop=st;center(i);
 if(cut>0)toast(`${cut} sent back to the roster.`)};
function defTarget0(i,m){const t=targets(i,m);return t.find(x=>x.t==='side'||x.t==='a'||x.t==='b')||(()=>{const p=t.filter(x=>x.t==='partner');return p.length===1?p[0]:null})()}

/* ---------------- playing a card ---------------- */
function commit(i,m){const sl=card()[i];const ppv=ppvNow();meatKeep(m);
 if(sl.k==='match'&&(m.tour||isSp(m)||m.type==='gauntlet')){delete m.ev;if(m.ri){const all=m.sides.flat();if(!all.includes(m.ri.t)||all.includes(m.ri.x))delete m.ri}if(m.pin&&!pinCands(m).includes(m.pin))delete m.pin;cleanBookedChaos(m);sl.d=m;delete TC.dr[i];save();return}
 if(sl.k==='match'&&m.type==='squash'){m.sides=m.sides.slice(0,2).map(s=>s.filter(Boolean).slice(0,1));while(m.sides.length<2)m.sides.push([]);m.winner=0;m.stip='std';m.fin='clean';delete m.ev;if(m.ri){const all=m.sides.flat();if(!all.includes(m.ri.t)||all.includes(m.ri.x))delete m.ri;else if(m.ri.k==='cost')m.ri.k='attack'}
  if(m.sides[1][0]&&W_(m.sides[1][0])&&W_(m.sides[1][0]).own==='p')delete m.loc;
  if(m.sides.every(s=>s.length)){if(m.title&&!eligibleTitles(m).includes(m.title))m.title='';cleanBookedChaos(m);sl.d=m;delete TC.dr[i]}else{TC.dr[i]=m;sl.d=null}save();return}
 if(sl.k==='match'&&m.type==='open'){const a=(m.sides[0]||[]).filter(Boolean)[0]||'';m.sides=[a?[a]:[],['']];m.winner=0;m.fin='clean';delete m.ri;delete m.chaos;delete m.ev;m.open=m.open||{};
  const I=W_(a);if(I){if(m.open.for!==I.id){let h=null;try{h=ocHope(I,'p',card().map((x,j)=>j===i?null:x))}catch(e){}m.open.for=I.id;m.open.hope=h?h.id:null}
   if(m.title&&!eligibleTitles(m).includes(m.title))m.title='';if(!stipOk(m.stip||'std','open',ppv,m))m.stip='std';sl.d=m;delete TC.dr[i]}else{m.sides=[[],['']];TC.dr[i]=m;sl.d=null}save();return}
 if(sl.k==='promo'){if(m.a&&promoNo(m.type,m.a,i,card())){m.type='callout';delete TC.pts[i]}/* whoever has the mic now can't hold that kind: they pick another */
  if(promoOk(m)){sl.d={type:m.type,a:m.a,b:m.b||null};delete TC.dr[i]}else{TC.dr[i]=m;if(sl.d)sl.d=null}save();return}
 m.sides=m.sides.map(s=>s.filter(Boolean));if(m.sides.length>2)m.sides=m.sides.filter(s=>s.length);while(m.sides.length<2)m.sides.push([]);
 const ty=typeFor(m.sides);
 if(ty){m.type=ty;if(!stipOk(m.stip||'std',ty,ppv,m))m.stip='std';if(m.winner==null||m.winner>=m.sides.length)m.winner=0;
  if(m.title&&!eligibleTitles(m).includes(m.title))m.title='';
  if(m.ri){const all=m.sides.flat();if(!all.includes(m.ri.t)||all.includes(m.ri.x))delete m.ri}
  if(m.pin&&!pinCands(m).includes(m.pin))delete m.pin;delete m.ev;
  cleanBookedChaos(m);
  sl.d=m;delete TC.dr[i]}
 else{TC.dr[i]=m;if(sl.d)sl.d=null}
 save()}
/* v330: a pick from the sheet renders once (afterPick), not twice — PHOLD tells play() to leave the redraw to it */
let PHOLD=0;
function play(i,id,tg,force){if(locked())return;const sl=card()[i];const w=W_(id);if(!sl||!w||!tableOk(sl))return;
 const m=clone(cur(i));
 if(idsOf(i,m).includes(id))return toast(`${w.name} is already in this ${sl.k==='promo'?'segment':'match'}.`);
 if(sl.k==='promo'){const k=PT[m.type]&&PT[m.type].b==='no'?'a':tg&&tg.t==='b'?'b':!m.a?'a':'b';const other=k==='a'?m.b:m.a;
  if(other&&promoPairBooked(other,id,i))return toast(`${w.name} and ${W_(other).name} already share a promo tonight.`);
  m[k]=id;commit(i,m);TC.sel=null;TC.confirm=null;TC.mode=m.a&&!TC.pts[i]?'x':'w';buzz();TC.dealt=1;if(PHOLD){PHOLD=2;return}render();land(i,id);return}
 if(fullIn('p',i).has(id))return toast(`${w.name} can't take another match tonight — ${DD_MAX} is the limit.`);
 if(!force&&usedIn('p',i).has(id)){TC.confirm={i,id,tg};TC.sel=null;render();return}
 tg=tg||defTarget(i,m);if(!tg)return toast(`${slotLab(i)} is full — pick a bigger match or swap someone out.`);
 if(tg.t==='side')m.sides[tg.i].push(id);
 else if(tg.t==='partner'){if(m.sides[tg.i].length>=4)return toast('That side is full.');m.sides[tg.i].push(id)}
 else if(tg.t==='third'){if(m.sides.some(s=>s.length>1))return toast('Triple threats and four-ways are one per corner.');if(m.sides.length>=4)return toast('Four corners is the most.');m.sides.push([id])}
 const was=!!card()[i].d;commit(i,m);TC.sel=null;TC.confirm=null;
 const now=card()[i].d;if(now&&!was&&tg.t==='side'){TC.mode='x';0}
 if(now&&tg.t==='partner'&&now.sides[tg.i].length>1&&typeof hyTeamName==='function'&&!hyTeamName(now.sides[tg.i]))0;
 buzz();TC.dealt=1;if(PHOLD){PHOLD=2;return}render();land(i,id)}
function takeOff(i,id){if(locked())return;const sl=card()[i];if(!sl||!tableOk(sl))return;const m=clone(cur(i));
 if(sl.k==='promo'){if(m.a===id){m.a=m.b||'';m.b=''}else if(m.b===id)m.b='';}
 else{if(sl.d&&typeof promiseOf==='function'&&promiseOf(sl.d))toast('That was a promised match — fans are still expecting it.');m.sides=m.sides.map(s=>s.filter(x=>x!==id));if(m.winner!=null&&!m.sides[m.winner])m.winner=0}
 commit(i,m);TC.mode='w';TC.dealt=1;render();0}
function pinPick(i,id){if(locked())return;const d=card()[i]&&card()[i].d;if(!d||!pinCands(d).includes(id))return;
 if(id!==pinOf(d)&&W_(id).own==='p'&&typeof ccOn==='function'&&ccOn(W_(id)))toast(`${W_(id).name} has creative control and won't agree to take the pin.`);
 d.pin=id;delete d.ev;save();buzz();render()}
function crownSide(i,si){if(locked())return;const sl=card()[i];
 if(tourV(sl)){const m=sl.d;if(!m.sides[si]||m.winner===si)return;const ri=m.ri;if(ri&&ri.k==='cost'&&m.sides[si].includes(ri.t))return toast(`The run-in costs ${W_(ri.t).name} this match — open it to change that first.`);
  m.winner=si;delete m.ev;save();render();buzz();return toast(`👑 ${sideName(m.sides[si])} advances.`)}
 if(typeof crownTap!=='function')return;const t0=toast;toast=window.toast=function(m){if(/won't|can't|costs/.test(m))return t0.apply(this,arguments)};try{crownTap(i,si)}finally{toast=window.toast=t0}buzz()}
function crown(i,id){if(locked())return;const sl=card()[i];const m=sl&&sl.d;
 if(sl&&sl.k==='promo')return showW(id);
 if(!m){return toast(needTxt(cur(i))+'.')}
 const si=m.sides.findIndex(s=>s.includes(id));if(si<0)return;
 if(typeof crownTap==='function')crownTap(i,si)}
function land(i,id){requestAnimationFrame(()=>{const el=document.querySelector(`.tcs[data-tcs="${i}"] [data-tcw="${id}"]`);if(el&&el.animate)try{el.animate([{transform:'translateY(-26px) scale(1.12)',opacity:.4},{transform:'none',opacity:1}],{duration:260,easing:'cubic-bezier(.2,1.3,.4,1)'})}catch(e){}})}
function hintN(){try{return +localStorage.getItem('tksim_tchint')||0}catch(e){return 0}}
function buzz(){try{localStorage.setItem('tksim_tchint',hintN()+1)}catch(e){}try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}try{window.SFX&&SFX.play&&SFX.play('tap')}catch(e){}}

/* extras: stipulations, titles, the pin, promo segments */
function extras(i,kind){const sl=card()[i];const m=cur(i);const out=[];const ppv=ppvNow();
 if(sl.k==='promo'){const A=W_(m.a),B=m.b&&W_(m.b);
  /* the Promo type tab: every kind of promo and what that kind of promo is good for in general (promofx.js) — never which one suits these two (the player works that out) */
  Object.entries(PT).forEach(([k,t])=>{if(t.opp&&m.type!==k&&!(typeof oppTypeOk==='function'&&oppTypeOk(k)))return;/* an office-door type is listed only the week someone owes it (opps.js) */
   const noCh=typeWhy(i,k,m);const tw=t.champ&&A&&!noCh&&!isChamp(A.id);/* the belt they win earlier tonight */
   const one=t.s||(t.d.match(/^.*?[.!?](?=\s|$)/)||[t.d])[0];/* the tile's description (PT.s): one short sentence someone new to wrestling can follow; the HOWTO has the rest */
   out.push({x:`p:${k}`,k:t.opp?'📺 This week only':'',n:t.n,d:tw?'Celebrate tonight\'s win':one,no:noCh,c:noCh||typeof promoChips!=='function'?'':promoChips(k,m.b,m.a),dis:!!noCh,on:m.type===k,ow:t.opp?1:0})});
  return out.sort((a,b)=>(b.on-a.on)||(a.dis-b.dis)||(b.ow-a.ow))}
 if(!sl.d)return out;const d=sl.d;
 /* v323: titles have their own tab (kind 't'); the Stipulation tab is only stipulations */
 if(kind==='t')return titleTiles(d);
 const stips=Object.entries(STIPS).filter(([k,s])=>!s.fd||stipOk(k,d.type,ppv,d)).map(([k,s])=>{const no=stipWhy(d,k);if(no)return {x:`s:${k}`,dis:true,k:'',n:s.n,d:s.s,no,c:'',fit:false,on:false,o:0};const f=stipFits(s,d,ppv);const pr=stipPrice(k,'p');
  const fitN=k!=='std'&&f.spec.length;const poor=typeof bgCanStip==='function'&&stipKey(d)!==k&&!bgCanStip('p',d,k);let adv=0;if(pr&&typeof bgCommit==='function'&&bgCommit(Object.assign({},d,{stip:k}),'p')){const lf=bgLeft('p',null,{skip:d});if(pr>lf)adv=pr-Math.max(0,lf)}
  return {x:`s:${k}`,dis:poor,k:pr?`${money(pr)}`:'',n:s.n,d:s.s,no:poor?`Costs ${money(pr)}, ${money(Math.max(0,bgLeft('p',null,{skip:d})))} left`:'',c:poor?'':stipMarks(k,d,f,ppv)+(typeof fbStipTag==='function'?fbStipTag(k,stipKey(d)===k):'')+(k==='std'?'':seenMark('s:'+k,d))+(adv?mark(`🏦 Borrows up to ${money(adv)} from your TV deal`,`You're ${money(adv)} short. The network lends up to that, less if tonight's takings cover some, and takes it back out of your TV deal`,'mwrap'):''),e:poor?'':stipFat(k,d,ppv),fit:!!fitN,on:stipKey(d)===k,o:s.fd?3:fitN?2:k==='std'?1:f.tough.length?-1:0}});
 stips.sort((a,b)=>(b.on-a.on)||(a.dis-b.dis)||(b.o-a.o));out.push(...stips);

 return out}
/* v323: the Title tab — non-title first, then each belt that can go on the line here. A belt that pays off a title shot
   someone in the match is owed (contract clause, Rumble, pitch, #1 contender…) is marked gold and says so. */
/* v389: why the Title tab is empty, in one line */
function noTitleWhy(d){try{const ws=d.sides.flat().map(W_).filter(Boolean);const gs=new Set(ws.map(w=>w.g).filter(Boolean));
 if(gs.size>1)return 'Intergender matches are non-title.';
 const ch=ws.find(w=>isChamp(w.id));if(ch){const t=titlesOf(ch.id)[0];
  if(t)return typeof kindOk==='function'&&!kindOk(t.kind,d.type)?`The ${t.n} title isn’t defended in ${d.type==='squash'?'a squash':'this kind of match'}.`:`The ${t.n} title can’t be defended here.`}
 return 'No title fits this match.'}catch(e){return 'No title fits this match.'}}
function titleEts(d){try{return eligibleTitles(d).map(t=>S.titles[t]).filter(Boolean)}catch(e){return []}}
/* a belt with no champion yet: what crowning it in this match does */
function firstSay(T,d){if(!finCrowns(d))return `Nobody wins it on a ${finOf(d)==='dq'?'DQ':'count-out'}.`;if(!T.inaug)return 'Winner takes it.';if(!curShow().ppv)return 'Winner is its first champion.';const h=Math.round(firstHeat(d));if(firstBig(d,true))return `Ready: 🔥${h}. It starts Prestigious.`;return firstHeat(d)>=FIRST_HEAT?`🔥${h}, but it needs a clean finish.`:`🔥${h} of ${FIRST_HEAT}: its first champion, without the bonus.`}
function titleTiles(d){const ets=titleEts(d);if(!ets.length)return [];const ids=d.sides.flat();
 let owed=[];try{owed=typeof tpList==='function'?tpList():[]}catch(e){}
 const out=[{x:'t:',n:'Non-title',d:'No belt on the line.',on:!d.title}];
 /* a belt someone in this match holds (a defense) comes first, then vacant belts the winner would take */
 ets.slice().sort((a,b)=>(b.holders.length?1:0)-(a.holders.length?1:0)).forEach(T=>{const on=d.title===T.id;const ch=T.holders.map(h=>W_(h)).filter(Boolean);
  const ow=owed.find(e=>e.title===T.id&&ids.includes(e.a));
  const why=ow?`${ln(ow.w)}'s shot.`:!ch.length?firstSay(T,d):(ch[0].own==='p'&&restSay(T,!!curShow().ppv))||'Title defense.';
  const tier=typeof presTier==='function'?presTier(T):'';
  const fat=matchFat({...d,title:T.id},!!curShow().ppv)-matchFat({...d,title:''},!!curShow().ppv);
  out.push({x:`t:${T.id}`,k:ow?'Owed title shot':tier,n:T.n,d:why,c:typeof titleChips==='function'?titleChips(T):'',e:fat>0?riFat(fat):'',on})});
 return out}
/* v338: the Finish tab also carries the TV blow-off and Money in the Bank cash-ins, which used to live only in the full
   match editor. Same rules as the editor (boPairs / boRow, cashOpts / cashRow). */
function boOk(d){try{const sh=curShow();return !sh.ppv&&!d.tour&&d.type!=='gauntlet'&&!isSp(d)&&!isSq(d)&&d.type!=='open'&&boPairs(d).length>0}catch(e){return false}}
function cashL(d){try{return typeof cashOpts==='function'?cashOpts(d,'p'):[]}catch(e){return []}}
function finExtras(d){let h='';
 if(!boOk(d)&&d.bo)delete d.bo;
 if(boOk(d)){const l=boPairs(d);
  h+=`<div class="tcwhy">End the feud tonight</div>${tcRow({x:'b:1',k:`🔥 ${Math.round(Math.max(...l.map(x=>x[2])))}`,n:d.bo?'✓ This is the blow-off':'Make it the blow-off',d:d.bo?'Needs a clean win or an upset. Tap to undo.':`A smaller payoff than at a PPV${stipKey(d)==='std'?', bigger with a stipulation':''}.`,c:marks(l.map(feudEnds)),on:!!d.bo})}`}
 const cl=cashL(d);if(d.cash&&!cl.some(o=>o.a===d.cash.a&&o.t===d.cash.t))delete d.cash;
 if(cl.length){const c=d.cash;const ts=[{x:'c:',n:'No cash-in',d:'Keep the briefcase for another night.',on:!c}];
  cl.forEach(o=>{const T=S.titles[o.t],A=ln(W_(o.a)),C=ln(W_(o.c));const bell=d.type==='singles'&&d.title===o.t&&d.sides.flat().includes(o.a);
   if(bell)ts.push({x:`c:${o.a}|${o.t}|bell`,k:'Announced',n:`This match is ${A}'s cash-in`,d:`The ${T.n} title goes to the winner. +¼★`,on:!!(c&&c.a===o.a&&c.t===o.t&&c.bell)});
   else ts.push({x:`c:${o.a}|${o.t}|w`,k:'After the match',n:`${A} cashes in and wins`,d:`Beats a worn-out ${C} for the ${T.n} title. +½★`,on:!!(c&&c.a===o.a&&c.t===o.t&&!c.bell&&c.w)},
    {x:`c:${o.a}|${o.t}|s`,k:'After the match',n:`${C} survives the cash-in`,d:'The briefcase is spent, but the champion holds on. +¼★',on:!!(c&&c.a===o.a&&c.t===o.t&&!c.bell&&!c.w)})});
  h+=`<div class="tcwhy">💼 Money in the Bank</div>${ts.map(x=>tcRow(x)).join('')}`}
 /* a win moves momentum the same way whatever the finish, so it's said once, above the list */
 const up=d.type==='squash'?'':finMom(d,'clean').win;
 return h||up?`${h}<div class="tcwhy tcfin">Finish${up}</div>`:''}
/* v298: the finish and the run-in get their own tabs in the sheet */
/* the ways this match can end first, the rest greyed out with why. Names and effects only, no description (the user's call) */
function finTiles(d){return Object.entries(FINS).map(([k,f])=>{const why=finWhy(d,k);const on=finOf(d)===k;
 const hot=!why&&finHeats(d,k,!!curShow().ppv);
 const seen=hot&&['cheat','dq','co'].includes(k)?seenMark('f:'+k,d):'';
 const heat=Math.round((FIN_HEAT[k]-1)*100);
 return {x:`f:${k}`,n:f.n,no:why,e:!why&&hot&&heat>0?mark(`🔥 +${heat}%`,`builds ${heat}% more heat`,'mheat'):'',c:why?'':marks([finMom(d,k).lose,(k==='dq'||k==='co')&&S.titles[d.title]?mark('No title change','nobody can win the title this way'):'',typeof fbFinTag==='function'?fbFinTag(k,d):'',seen]),on,dis:!!why}}).sort((a,b)=>a.dis-b.dis)}
function bookingSheetRefresh(changed,step){
 const current=document.getElementById('tcsb');
 const top=current?.scrollTop||0;
 const keyboard=current?.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
 if(changed)render();else paint();
 const body=document.getElementById('tcsb');
 if(!body)return;
 body.scrollTop=top;
 const next=step&&body.querySelector(step);
 if(next?.querySelector('.tcgrid')&&!TC.big&&matchMedia('(hover:none) and (pointer:coarse)').matches)tcBig(true);
 if(keyboard)(next?.querySelector('[tabindex="-1"]')||next)?.focus({preventScroll:true});
 if(!next)return;
 // The fixed sheet extends below the viewport when collapsed. Scroll only its body.
 const view=body.getBoundingClientRect(), row=next.getBoundingClientRect();
 if(row.top<view.top||row.bottom>Math.min(view.bottom,innerHeight)){
  body.scrollTop+=row.top-view.top-10;
 }
}
const riTile=x=>tcRow(x,0,true);
/* ---------- the Run-in tab ----------
   d.ri is the opening; d.chaos holds the follow-ups (beats) and the ending. TC.rp is the pick in progress:
   {match, at:'open'|a beat's index|'end', k, x, t, protect, step, prev}. prev is the step Back returns to. */
const riPick=d=>TC.rp?.match===d?TC.rp:null;
const riOutsiders=d=>ownList('p').map(w=>w.id).filter(id=>chaosOutsider(d,id));
function riTargets(d,k){return d.sides.flat().filter(id=>id&&(k!=='cost'||!(d.sides[d.winner]||[]).includes(id)))}
function chaosDraftPlan(d,index){
 const chaos={...d.chaos};
 if(index!=null)chaos.beats=(chaos.beats||[]).slice(0,index);
 delete chaos.end;
 return chaosPlan({...d,chaos});
}
function cleanBookedChaos(d){
 const before=d.chaos;
 if(!chaosClean(d))return;
 const after=d.chaos;
 const name=id=>W_(id)?ln(W_(id)):'';
 const cleared=(before.beats||[]).filter(beat=>!after?.beats?.includes(beat)&&!(d.ri?.x===beat.x&&d.ri.t===beat.t)).map(beat=>chaosBeatText(beat,name));
 if(before.end&&!after?.end){
  cleared.push(before.end.k==='last'?`${name(before.end.x)} stands tall`:before.end.k==='pull'?'Pull-apart':'Makes the save');
 }else if(before.last&&!after?.end)cleared.push(`${name(before.last)} stands tall`);
 if(before.turn&&!after?.turn)cleared.push('Booked turn');
 if(cleared.length)toast(`Cleared: ${cleared.join(' · ')}`);
}
/* the booked sequence, or just the opening when nothing follows it yet */
const riPlan=d=>chaosPlan(d)||chaosDraftPlan(d);
/* what still has to be picked, in the order the player is asked */
function riSteps(p){
 if(p.at==='end')return ['x'];
 if(p.at==='open')return ['k','t','x'];
 return p.k==='fight'?['x','t']:['k','x','t',...(p.k==='save'?['protect']:[])];
}
function riOptions(d,p,step){
 if(p.at==='end')return [...riPlan(d).cast];
 if(step==='k')return p.at==='open'?[...(d.type==='squash'?[]:['cost']),'attack']:CHAOS_ARRIVALS;
 if(p.at==='open')return step==='t'?riTargets(d,p.k):riOutsiders(d);
 const plan=chaosDraftPlan(d,p.at), cast=[...plan.cast], attackers=[...plan.aggressors];
 if(step==='x'){
  if(p.k==='fight')return cast.filter(id=>attackers.some(t=>t!==id));
  const here=riPlan(d).cast, own=d.chaos?.beats?.[p.at]?.x;
  return riOutsiders(d).filter(id=>id===own||!here.has(id));
 }
 if(step==='protect')return cast.filter(id=>id!==p.t&&id!==p.x);
 return (p.k==='save'||p.k==='fight'?attackers:cast).filter(id=>id!==p.x);
}
/* fill in the only choice there is, and stop at the first one that needs the player */
function riNext(d,p){
 for(const step of riSteps(p)){
  const options=riOptions(d,p,step);
  if(options.includes(p[step]))continue;
  if((step==='t'||step==='protect')&&options.length===1)p[step]=options[0];
  else return step;
 }
 return null;
}
function riTitle(d){
 const p=riPick(d);
 if(!p)return 'Run-in';
 if(p.at==='end')return 'Who stands tall?';
 if(p.step==='k')return p.at==='open'?'What kind of run-in?':'What do they run in to do?';
 if(p.step==='x')return p.k==='fight'?'Who fights back?':'Who runs in?';
 if(p.step==='protect')return 'Who do they save?';
 return {cost:'Who loses because of it?',save:'Who do they drive back?',backup:'Who gets backup?',fight:'Who do they go after?'}[p.k]||(p.at==='open'?'Who gets attacked?':'Who do they attack?');
}
const riBtn=(action,label,cls='mini',more='')=>`<button type="button" class="${cls}" data-tcx="a:${esc(action)}" ${more}>${label}</button>`;
const riHeat=(x,t,h0,h1)=>`🔥 ${esc(ln(W_(x)))} vs ${esc(ln(W_(t)))} ${Math.round(h0)} → ${Math.round(h1)}`;
function riPickHtml(d,p){
 const name=id=>esc(ln(W_(id)));
 const back=text=>`<div class="tcrhead" id="tc-ri-pick"><span tabindex="-1">${text}</span>${riBtn('back','Back')}</div>`;
 if(p.step==='k'){
  const none=riOutsiders(d).length?'':'Nobody is free to run in.';
  return back(p.at==='open'?'Opening run-in':`Runner ${staminaCost(RUNIN_FAT)}`)+`<div class="tcgx">${riOptions(d,p,'k').map(k=>riKindTile(d,k,p,none)).join('')}</div>`;
 }
 const {at,k,step}=p, arrival=at==='open'||CHAOS_ARRIVALS.includes(k);
 const plan=at==='open'?null:chaosDraftPlan(d,at==='end'?null:at);
 /* who each card is measured against: their hottest rival in this */
 const against=at==='end'||step==='protect'?[]:step==='t'?(p.x?[p.x]:[]):at==='open'?[p.t]:k==='save'||k==='fight'?[...plan.aggressors]:[...plan.cast];
 const heat=id=>Math.max(0,...against.filter(o=>o!==id).map(o=>heatOf(id,o)));
 const options=riOptions(d,p,step), used=arrival&&step==='x'?usedIn('p',TC.act):null;
 if(step==='x'&&arrival)options.sort((a,b)=>(b===p.x)-(a===p.x)||heat(b)-heat(a)||ovr(W_(b))-ovr(W_(a)));
 const cards=options.map(id=>{
  const on=p[step]===id, h=Math.round(heat(id));
  return tcCard(W_(id),{cls:on?'pickd':'',tab:on?'Picked':h>=1?`🔥 ${h}`:'',tabc:on?'must':h>=20?'feud':'hot',used:used?.has(id),attr:`data-tcx="a:pick|${esc(id)}"`});
 }).join('');
 const cost=k==='fight'?CHAOS_FIGHT_FAT:RUNIN_FAT;
 /* each cost sits beside whoever pays it: by name once they're picked, runner or victim until then */
 const spend=staminaCost(cost), hit=k==='attack'?staminaCost(RUNIN_ATTACK_FAT):'';
 const knownX=!!p.x&&step!=='x', knownT=!!p.t&&step!=='t';
 const pays=[!arrival||step==='t'&&knownX?'':`${knownX?name(p.x):'runner'} ${spend}`,
  !hit||at==='open'&&step==='x'?'':`${knownT?name(p.t):'victim'} ${hit}`].filter(Boolean);
 const said=at==='end'?`They get the closing shot ${momChip(CHAOS_TALL_MOM)}`
  :step==='protect'?`${name(p.x)} drives back ${name(p.t)}`
  :at==='open'&&step==='x'?k==='cost'?`Costing ${name(p.t)} the match`:`Attacking ${name(p.t)} ${hit}`
  :step==='t'&&p.x?`${name(p.x)} ${arrival?'runs in':'fights back'} ${spend}`
  :{cost:'Interfere',attack:'Attack',save:'Make the save',backup:'Back someone up',fight:'Fight back'}[k];
 return back([said,...(at==='end'?[]:!arrival&&step==='x'?[spend]:pays)].join(' · '))
  +(cards?`<div class="tcgrid">${cards}</div>`:'<div class="tcempty">Nobody is free to run in.</div>');
}
const RI_KINDS={
 cost:['During the match','Interfere','Cost someone the match.'],
 attack:['After the bell','Attack','Lay someone out.',riFat(RUNIN_ATTACK_FAT,'Victim')],
 save:['','Make the save','Drive back an attacker.'],
 backup:['','Back someone up','Join a side. Builds a little heat.']
};
function riKindTile(d,k,p,none=''){
 const [kicker,title,text,chip='']=RI_KINDS[k], open=p.at==='open';
 const why=none||(riOptions(d,{...p,k},'t').length?'':k==='cost'?'Pick the match winner first.':'Nobody has attacked yet.');
 return riTile({x:`a:kind|${k}`,k:open?kicker:'',n:title,d:text,no:why,c:why?'':chip+fbRiWarn(k,d),on:p.k===k,dis:!!why});
}
function riHtml(i){
 const d=card()[i].d, p=riPick(d);
 if(p)return `<div class="tcrun">${riPickHtml(d,p)}</div>`;
 const r=riOn(d), plan=chaosAllowed(d)?riPlan(d):null, booked=!!(r||plan?.beats.length), sh=curShow();
 const crowdNote=seenRunInNote(d,sh.ppv,fbHeat(d));
 const crowd=`<div class="tcrcrowd">${fbTag('chaos',FB_THIRST.chaos)}${crowdNote?`<span class="warnt">${esc(crowdNote)}</span>`:''}</div>`;
 const allowed=chaosAllowed(d);
 if(!booked){
  const none=riOutsiders(d).length?'':'Nobody is free to run in.';
  return `<div class="tcrun" id="tc-ri-main">${crowd}<div class="tcgx">${riOptions(d,{at:'open'},'k').map(k=>riKindTile(d,k,{at:'open'},none)).join('')}</div></div>`;
 }
 let stars=2.5;
 try{const rate=rateMatch(d,{ppv:sh.ppv,special:!!sh.special,preview:true});stars=tellStar((rate.lo+rate.hi)/2)}catch(e){}
 const fxOf=pl=>chaosFx(d,pl,stars);
 const fx=fxOf(plan||{beats:[],end:null,run:r});
 /* a booked action: tap a name to swap it, ✕ to take it out, and the heat it builds underneath */
 const row=(at,b)=>{
  const who=f=>{
   const swap=at!=='end'&&b.k!=='runoff'&&riOptions(d,{at,...b},f).length>1, nm=esc(ln(W_(b[f])));
   return swap?riBtn(`swap|${at}|${f}`,nm,'tcrn',`aria-label="Swap ${nm}"`):`<b>${nm}</b>`;
  };
  const verb=(label)=>at==='open'&&d.type!=='squash'?riBtn('swap|open|k',label,'tcrn',`aria-label="Change what kind of run-in this is"`):label;
  const line=b.k==='cost'?`${who('x')} ${verb('costs')} ${who('t')} the match`
   :b.k==='runoff'?`${who('x')} runs off ${who('t')}`
   :b.k==='attack'?`${who('x')} ${verb('attacks')} ${who('t')}`
   :b.k==='save'?`${who('x')} saves ${who('protect')} from ${who('t')}`
   :`${who('x')} ${b.k==='backup'?'backs up':'fights back against'} ${who('t')}`;
  const f=fx.find(e=>e.src===at), notes=[];
  if(f){
   notes.push(`<b class="good">${riHeat(f.x,f.t,f.h0,f.h1)}</b>`);
   if(riRecent(f.x,f.t))notes.push('<span class="bad">same pair as last week, half heat</span>');
   if(f.turn)notes.push('<span class="gold">turn bonus</span>');
   else if(f.same)notes.push('<span class="bad">same alignment, builds slowly</span>');
  }
  if(at==='open'&&r){
   if(r.k!==d.ri.k)notes.push('<span class="warnt">they win, so this airs after the bell</span>');
   const sc=riScore(d);
   if(r.k==='cost'&&sc<0)notes.push('<span class="bad">a screwy ending hurts a normal-rules match until 🔥30</span>');
   else if(r.k==='cost'&&sc>=1)notes.push('<span class="good">hot enough that fans love it</span>');
  }
  const kind=['cost','attack','save'].includes(b.k)&&riTurnKind(W_(b.x),W_(b.t),b.k), whip=kind&&f?.turn&&turnWhip(W_(b.x));
  const turn=kind?`<div>${riBtn(`turn|${at}`,`🔄 Turn ${esc(ln(W_(b.x)))} ${kind==='h'?'heel':'face'}`,`chip ${f?.turn?'on':''}`,`aria-pressed="${!!f?.turn}"`)}${whip?` <span class="bad">They turned ${whip} week${whip>1?'s':''} ago. Fans will have whiplash.</span>`:''}</div>`:'';
  return `<div class="tcrbk"><div class="tcrline"><span>${line}</span>${riBtn(`drop|${at}`,'✕','mini','aria-label="Remove"')}</div>
   ${notes.length?`<div class="tcnote">${notes.join(' · ')}</div>`:''}${turn}</div>`;
 };
 const open=r?row('open',{k:r.k==='save'?'runoff':r.k,x:r.X.id,t:r.T.id}):'';
 if(!allowed||r?.k==='save')return `<div class="tcrun" id="tc-ri-main">${crowd}${open}</div>`;
 const beats=plan?.beats||[], end=plan?.end, full=beats.length>=CHAOS_LIMIT?`A segment holds ${CHAOS_LIMIT} follow-ups.`:'';
 const tile=(action,n,text,{why='',on=false,chip='',cost=''}={})=>riTile({x:`a:${action}`,n,d:text,no:why,c:why?'':chip,e:cost,on,dis:!!why});
 const next={at:beats.length};
 const free=riOptions(d,{...next,k:'attack'},'x').length;
 const add=end?.k==='save'?'':`<div class="tcgx">
  ${tile('add','Add run-in','Bring out someone else.',{cost:riFat(RUNIN_FAT),why:full||(free?'':'Nobody is free to run in.')})}
  ${tile('fight','Fight back','Someone in the ring goes after an attacker.',{cost:riFat(CHAOS_FIGHT_FAT),why:full})}
 </div>`;
 const brawl=fxOf({...plan,end:{k:'pull'},last:null}).find(f=>f.src==='end');
 return `<div class="tcrun" id="tc-ri-main">${crowd}
  <section class="tcrsection"><h3 class="tcwhy" tabindex="-1">Opening run-in</h3>${open}</section>
  <section class="tcrsection" id="tc-ri-followup"><h3 class="tcwhy" tabindex="-1">Follow-ups</h3>${beats.map((b,j)=>row(j,b)).join('')}${add}</section>
  <section class="tcrsection" id="tc-ri-ending"><h3 class="tcwhy" tabindex="-1">How the segment ends</h3>
   ${end?.k==='save'?row('end',end):`<div class="tcgx">
    ${tile('pull','Pull-apart','Officials break it up.',{on:end?.k==='pull',chip:mark(riHeat(brawl.x,brawl.t,brawl.h0,brawl.h1),'feud heat','mwrap')})}
    ${tile('last','Stands tall',plan?.last?`${ln(W_(plan.last))} gets the last shot.`:'Pick who gets the last shot.',{on:!!plan?.last,chip:!plan?.last||momTo(W_(plan.last),CHAOS_TALL_MOM)?momChip(CHAOS_TALL_MOM):momFull()})}
   </div>`}</section>
 </div>`;
}
function runSheetAction(i,action){
 const d=card()[i].d, [key,v,w]=action.split('|'), p=riPick(d);
 const at=q=>q==='open'||q==='end'?q:Number(q);
 const chaos={...d.chaos}, beats=(chaos.beats||[]).slice();
 const dropEnd=()=>{delete chaos.end;delete chaos.last;delete chaos.turn};
 const go=next=>{TC.rp=next;bookingSheetRefresh(false,next?'#tc-ri-pick':'#tc-ri-main')};
 const done=step=>{
  if(beats.length)chaos.beats=beats;else delete chaos.beats;
  if(Object.keys(chaos).length)d.chaos=chaos;else delete d.chaos;
  cleanBookedChaos(d);
  TC.rp=null;delete d.ev;save();buzz();
  bookingSheetRefresh(true,step);
 };
 /* the next question, or book it once there are none left */
 const advance=next=>{
  next.step=riNext(d,next);
  if(next.step)return go(next);
  const {k,x,t,protect}=next, turn=(next.at==='open'?d.ri:beats[next.at])||{};
  const keep=turn.x===x&&turn.turn&&riTurnKind(W_(x),W_(t),k);
  if(next.at==='end'){dropEnd();chaos.end={k:'last',x};return done('#tc-ri-ending')}
  if(next.at==='open'){d.ri={k,x,t,turn:!!keep};return done('#tc-ri-main')}
  beats[next.at]={k,x,t,...(k==='save'?{protect}:{}),...(keep?{turn:true}:{})};
  done('#tc-ri-followup');
 };
 if(key==='back')return go(p?.prev||null);
 if(key==='kind'){
  const from=p||{match:d,at:'open',step:'k'};
  if(!riOptions(d,from,'k').includes(v)||!riOptions(d,{...from,k:v},'t').length||!riOutsiders(d).length)return;
  return advance({...from,k:v,prev:p});
 }
 if(key==='pick'&&p){
  if(!riOptions(d,p,p.step).includes(v))return;
  return advance({...p,[p.step]:v,prev:p});
 }
 if(key==='swap'){
  const b=v==='open'?d.ri:beats[Number(v)];
  if(b)go({match:d,at:at(v),k:b.k,x:b.x,t:b.t,protect:b.protect,step:w,prev:null});
  return;
 }
 if(key==='add'||key==='fight'){
  if(!chaosAllowed(d)||beats.length>=CHAOS_LIMIT)return;
  return advance({match:d,at:beats.length,k:key==='fight'?'fight':null,prev:null});
 }
 if(key==='drop'){
  if(v==='open')delete d.ri;
  else if(v==='end')dropEnd();
  else beats.splice(Number(v),1);
  return done(v==='open'?'#tc-ri-main':v==='end'?'#tc-ri-ending':'#tc-ri-followup');
 }
 if(key==='turn'){
  const b=v==='open'?d.ri:v==='end'?chaos.end:beats[Number(v)];
  if(!b||!riTurnKind(W_(b.x),W_(b.t),b.k))return;
  /* one turn a segment */
  const on=v==='end'?!chaos.turn:!b.turn;
  if(d.ri)d.ri.turn=v==='open'&&on;
  delete chaos.turn;
  if(v==='end'&&on)chaos.turn='save';
  beats.forEach((q,j)=>{const {turn,...rest}=q;beats[j]=on&&String(j)===v?{...rest,turn:true}:rest});
  return done(v==='open'?'#tc-ri-main':v==='end'?'#tc-ri-ending':'#tc-ri-followup');
 }
 const plan=chaosPlan(d);
 if(key==='last'&&!plan?.last)return go({match:d,at:'end',step:'x',prev:null});
 if(key==='pull'||key==='last'){
  const off=key==='last'||plan?.end?.k==='pull';
  dropEnd();
  if(!off)chaos.end={k:'pull'};
  done('#tc-ri-ending');
 }
}
function applyX(i,x){if(locked())return;const sl=card()[i];const [k,v]=[x.slice(0,1),x.slice(2)];
 if(k==='a'&&sl.k==='match'&&sl.d)return runSheetAction(i,v);
 /* v321: special-match controls in the sheet */
 if(k==='o'&&v){spOut(i,v);return}
 if(k==='e'&&v&&W_(v)){TC.rep=v;TC.mode='w';TC.f='fit';TC.dealt=1;render();return}/* field: tap an entrant to swap them */
 if(k==='w'&&sl.d&&roV(sl)){const si=+v;if(!sl.d.sides[si])return;const ri=sl.d.ri;if(ri&&ri.k==='cost'&&sl.d.sides[si].includes(ri.t))return toast(`The run-in costs ${W_(ri.t).name} this match — change the run-in first.`);sl.d.winner=si;cleanBookedChaos(sl.d);if(isSp(sl.d)||sl.d.pin&&!pinCands(sl.d).includes(sl.d.pin))delete sl.d.pin;delete sl.d.ev;save();buzz();render();return}
 if(k==='n'&&sl.d&&roV(sl)){pinPick(i,v);return}
 if(k==='l'&&sl.k==='match'){const m=clone(cur(i));if(m.type!=='squash')return;const W=W_((m.sides[0]||[])[0]);if(!W)return toast('Pick the winner first.');let n=null;try{n=sqLocal(W,'p',card().map((y,j)=>j===i?null:y),(m.sides[1]||[])[0])}catch(e){}if(!n)return toast('No local talent available right now.');m.sides[1]=[n.id];m.loc=1;commit(i,m);TC.open=false;buzz();render();land(i,n.id);return}
 if(k==='e')return openMatch(i);/* (legacy) */
 if('bc'.includes(k)&&sl.k==='match'&&sl.d){const d=sl.d;
  if(k==='b'){if(!boOk(d))return;d.bo=!d.bo;if(!d.bo)delete d.bo}
  else{if(!v)delete d.cash;else{const [a,t,md]=v.split('|');if(!cashL(d).some(o=>o.a===a&&o.t===t))return;d.cash=md==='bell'?{a,t,bell:1}:{a,t,w:md==='w'?1:0}}}
  delete d.ev;save();buzz();const sb=document.getElementById('tcsb'),st=sb?sb.scrollTop:0;render();const nb=document.getElementById('tcsb');if(nb)nb.scrollTop=st;return}
 if(k==='f'&&sl.k==='match'&&sl.d){
  const d=sl.d, why=finWhy(d,v);
  if(why)return toast(why+'.');
  d.fin=v;delete d.ev;save();buzz();
  bookingSheetRefresh(true);
  return;
 }
 if(sl.k==='promo'){const t=PT[v];if(!t)return;const m=clone(cur(i));{const no=typeWhy(i,v,m);if(no)return toast(m.a?`${W_(m.a).name} can't hold a ${t.n} here. ${no}.`:no+'.')}
  m.type=v;if(t.b==='no')m.b='';/* an Open Challenge is one wrestler */commit(i,m);TC.pts[i]=1;buzz();
  /* v672: the type is the promo's last step — once it's complete the sheet closes; otherwise it goes back for the wrestler it needs */
  if(promoOk(m)){TC.open=false;keepPlace(i,render)}else{TC.mode='w';TC.dealt=1;render()}return}
 const d=sl.d;if(!d)return;
 if(k==='s'){const no=STIPS[v]?stipWhy(d,v):'';if(no)return toast(`${STIPS[v].n}: ${no}.`);if(typeof bgCanStip==='function'&&stipKey(d)!==v&&!bgCanStip('p',d,v)){const nm=STIPS[v]?STIPS[v].n:'that';return toast(`Not enough in the bank for ${nm} tonight.`)}d.stip=v}
 if(k==='t'){d.title=d.title===v?'':v;if(d.title)0}
 if(k==='n')d.pin=v;
 delete d.ev;save();buzz();render()}

/* v1102: what a running arc needs from this segment (arcs.js arcWants): a line under it on the card, and in the pick sheet
   the stipulations, finishes or promo types that count come first, under the arc's name */
const wantsOf=(i,m)=>typeof arcWants==='function'?arcWants(i,m):[];
function wantHtml(i,m){const can=!locked()&&editOk(card()[i]);return wantsOf(i,m).map(w=>{const l=arcWantLine(w,m);const h=`<span>📖</span><span><b>${esc(l.who)}</b> ${esc(l.t)}</span>${l.ok?'<span class="twy">✓</span>':''}`;
 return l.go&&can&&card()[i].d?`<button type="button" class="tcwant" data-tcm="${i}|${l.go}">${h}<span class="twy">›</span></button>`:`<div class="tcwant ${l.ok?'ok':''}">${h}</div>`}).join('')}
/* One option in a booking tab (Stipulation, Title, Finish, Run-in, Promo type): a box with its name, what it is in plain words (d), its marks (c), and along the
   bottom its stamina or heat (e) and a price or short label (k). Every box in a tab is the same size (evenTiles). One that can't be booked is the same box, greyed, with why (no) along the bottom instead. Tabs never draw their own. btn: a real button, for the Run-in tab. */
function tcRow(x,aw,btn){const T=btn?'button':'div',at=btn?`type="button" ${x.dis?'disabled':`data-tcx="${esc(x.x)}"`}`:`data-tcx="${esc(x.x)}" tabindex="0" role="button"${x.dis?' aria-disabled="true"':''}`;
 const num=/^[$🔥]/u.test(x.k||'');/* a number sits at the right edge, a word at the left */
 return `<${T} class="tx ${x.on?'on':''} ${x.dis?'dis':''} ${aw?'arcw':''}" ${at} aria-pressed="${!!x.on}"><b class="txn">${esc(x.n)}</b>${x.d?`<span class="txd">${esc(x.d)}</span>`:''}${x.c?`<span class="txm">${x.c}</span>`:''}${x.no?`<span class="txno">${esc(x.no.replace(/\.$/,''))}</span>`:''}${!x.dis&&(x.k||x.e)?`<span class="txr">${x.e||''}${x.k?`<span class="txk ${num?'num':''}">${esc(x.k)}</span>`:''}</span>`:''}</${T}>`}
/* every box in the open tab takes the height of its tallest one. Runs again when the fonts arrive or the window changes size */
function evenTiles(){const b=document.getElementById('tcsb');if(!b)return;const l=[...b.querySelectorAll('.tx')];if(!l.length)return;
 const top=b.scrollTop;b.style.setProperty('--txh','0px');const h=Math.ceil(Math.max(...l.map(x=>x.getBoundingClientRect().height)));b.style.setProperty('--txh',h+'px');if(b.scrollTop!==top)b.scrollTop=top}
addEventListener('resize',evenTiles);if(document.fonts)document.fonts.addEventListener('loadingdone',evenTiles);
/* the tabs of boxes open at full height on a phone, so more of them show at once */
const tallTab=()=>'xtfr'.includes(TC.mode)&&!(typeof tcSide==='function'&&tcSide());
const liftTab=()=>{if(TC.open&&!TC.big&&tallTab())tcBig(true)};
/* the headings in a tab. What can't be booked always comes last. Stipulations also say who each one is for. */
function rowGroups(xs,html,f,arc){const G=[['Not available',x=>x.dis&&!x.on]];
 if(f==='stip')G.push([arc?'Other stipulations':'',x=>x.on||x.x==='s:std'],['Ends the feud',x=>x.o===3],['Suits these wrestlers',x=>x.fit],['More stipulations',()=>true]);
 else G.push([arc?{fin:'Other finishes',type:'Other promos'}[f]:'',()=>true]);
 G.forEach(g=>g.push([]));xs.forEach(x=>G.find(g=>g[1](x))[2].push(x));G.push(G.shift());
 return G.map(([t,,l])=>l.length?(t?`<div class="tcwhy">${t}</div>`:'')+l.map(x=>html(x)).join(''):'').join('')}
/* a tab's boxes. xs: its options, f: which of an arc's lists they're from */
function wantTiles(i,xs,f){const html=tcRow,l=wantsOf(i,cur(i)).filter(w=>w[f]&&w[f].length);const key=x=>x.x.slice(2);let left=xs,h='';
 l.forEach(w=>{const mine=left.filter(x=>w[f].includes(key(x)));if(!mine.length)return;left=left.filter(x=>!mine.includes(x));const who=lastOf(w.n);
  h+=`<div class="tcwhy arcw">📖 For ${esc(who)}${/s$/.test(who)?'’':'’s'} arc${w.pay?' payoff':''}</div>${mine.map(x=>html(x,1)).join('')}`});
 return `<div class="tcgx">${f==='fin'?finExtras(card()[i].d):''}${h}${rowGroups(left,html,f,!!h)}</div>`}

/* ---------------- drawing the table ---------------- */
function tellFor(i){const sl=card()[i];const sh=curShow();if(sl.k==='match'&&sl.d&&typeof ocPending==='function'&&ocPending(sl.d))return `<span class="tell muted">🎤 Revealed live</span>`;
 if(sl.k==='promo'){const m=cur(i);if(!m.a)return '';if(!promoOk(m))return `<span class="tell muted">Needs a second wrestler</span>`;return typeof fbPromoGroupsHtml==='function'?fbPromoGroupsHtml(m):''}
 if(!sl.d){const m=cur(i);return idsOf(i,m).length?`<span class="tell muted">${needTxt(m)}</span>`:''}
 /* v455: no crowd-buzz forecast — the crowds this match reaches, plus the wild-card flag */
 /* v455: the one swing worth seeing at a glance — two people who've never shared a ring (the full swing is in Details) */
 const fm=typeof firstMeet==='function'&&firstMeet(sl.d);
 return (typeof fbGroupsHtml==='function'?fbGroupsHtml(sl.d):'')+(fm?'<span class="tell fmeet">❓ First meeting</span>':'')}
/* v468: the thin pip line under a booked match (v645: pips only — the reasons live in Why? and Details) — Basics / Story / Spectacle (v626; was Talent / Chemistry / Story / Extras) in five coarse steps, the same read as Details but
   only what the preview can know (chemistry that hasn't been discovered isn't in it), and no numbers or change markers. A stipulation
   always shows its toll beside it: price, tiredness, injury risk. */
function tcPipLine(d,sh){try{if(!d||typeof mdOf!=='function'||typeof segH!=='function'||!validMatch(d))return '';
 if(d.type==='squash'||d.type==='open'||d.nc||d.sides.length<2||d.sides.some(s=>!s.length))return '';
 const x=mdOf(d,sh);if(!x||x.sq||!x.p)return '';const st=stipKey(d),S0=STIPS[st];
 let cost='';if(st!=='std'&&S0){const bits=[];const pr=stipPrice(st,'p');if(pr>0)bits.push(money(pr));if(pr>0&&typeof bgCommit==='function'&&bgCommit(d,'p')){const a=bgAdvEst('p');if(a>0)bits.push(`🏦 Network fronts up to ${money(a)}`)}if((S0.f||0)>=10)bits.push('Very tiring');else if((S0.f||0)>=4)bits.push('Tiring');const hurt=injWord(matchInj(d,st,sh.ppv));if(hurt)bits.push(hurt);if(bits.length)cost=`<span class="tcpc">${esc(S0.n)}: ${esc(bits.join(' · '))}</span>`}
  return `${typeof pairPlate==='function'?pairPlate(d):''}<div class="tcpl" aria-label="How the match reads"><span>Basics${segH(x.p.basics)}</span><span>Story${segH(x.p.story)}</span><span>Spectacle${segH(x.p.big)}</span><span>Star power${segH(x.p.star)}</span>${cost}</div>`}catch(e){return ''}}
const goalOf=(w,promo,main)=>typeof trCardGoal==='function'?trCardGoal(w,promo,main):null;
/* what a squash does to both wrestlers' momentum, for its sheet: up to 2 each way, nothing for a winner it backfires on. Local talent has none to lose */
function sqMom(m){const p=momPlan(m),W=W_((m.sides[0]||[])[0]),L=W_((m.sides[1]||[])[0]);if(!W||!L)return '';
 const one=(w,who)=>p[w.id]?momChip(p[w.id],who):(w.mom||0)>=MOM_MAX&&who==='Winner'&&!sqBackfire(W,L)?momFull(who):'',h=one(W,'Winner')+(L.own?one(L,'Loser'):'');
 return h?`<div class="momcs">${h}</div>`:' '}
/* the popularity being hot or cold brings or costs this wrestler with the result as booked: their P lights up green or red */
const momCrowd=(m,id)=>{const won=(m.sides[m.winner]||[]).includes(id);return won||cleanLosers(m).includes(id)?momPop(W_(id),won,momTo(W_(id),won?1:-1)):0};
function slotHtml(i){const c=card(),sl=c[i];let act=i===TC.act&&!locked();const m=cur(i);const promo=sl.k==='promo';
 const ml=promo?null:(()=>{try{return mLab(c,i)}catch(e){return {}}})();const main=ml&&ml.main,opt=!!sl.opt;
 const tg=act&&TC.open&&TC.mode==='w'&&!TC.rep?targets(i,m):[];const ct=act&&TC.open&&TC.mode==='w'&&!TC.rep?(TC.tg||defTarget(i,m)):null;
 const same=t=>ct&&ct.t===t.t&&(ct.i==null||ct.i===t.i);
 const drop=(t,label,cls)=>`<div class="tcdrop ${cls||''} ${same(t)?'live':''}" role="button" tabindex="0" data-tct='${JSON.stringify(Object.assign({s:i},t))}'><b>+</b>${label}</div>`;
 const pr=!promo&&sl.d&&typeof promiseOf==='function'?promiseOf(sl.d):null;
 const ro=!promo&&roV(sl),tr=ro&&!!sl.d.tour,fl=ro&&!tr,op=!promo&&!!m&&m.type==='open'&&!(m.open&&m.open.who);const fin=!promo&&sl.d&&!sl.d.nc&&(ro?tr&&sl.d.sides.every(s=>s.length):typeof cwOk==='function'&&cwOk(sl.d));const pins=fin&&!ro?pinCands(sl.d):[];const pinNow=pins.length>=2?pinOf(sl.d):null;const can=!locked();const moms=fin&&(!ro||tr)&&!op;
 const onC=(id)=>{if(!W_(id))return '';const d=sl.d;let cls='';if(fl&&!d.nc&&(d.sides[d.winner]||[]).includes(id))cls='win';if(fin){const si=d.sides.findIndex(x=>x.includes(id));if(si===d.winner)cls='win';else if(pinNow===id)cls='pinned'}
  const c=tcCard(W_(id),{lit:promo?'m':'r',goal:goalOf(W_(id),promo,main),attr:tr?`data-tcro="${i}"`:`data-tcon="${i}"`,cls,crowd:moms?momCrowd(d,id):0});
  /* who takes the pin: a toggle under each card on the losing side(s), when there's more than one to choose from */
  if(pinNow&&pins.includes(id))return `<div class="tccol">${c}<button class="tcpin ${pinNow===id?'on':''}" ${can?'':'disabled'} data-tcpin="${i}|${id}" aria-pressed="${pinNow===id}" aria-label="${esc(W_(id).name)} takes the pin">${pinNow===id?'Takes the pin':'Pin'}</button></div>`;
  return c};
 let mat='',many=false;const fld=fl&&sl.d.sides.length>4;/* a Rumble, ladder or gauntlet field: a spread of cards, no vs between each */
 if(promo){mat=(m.a?`<div class="tcside">${onC(m.a)}</div>`:act?`<div class="tcside">${drop({t:'a'},'On the mic')}</div>`:'')
  +((m.b||(act&&m.a&&!(PT[m.type]&&PT[m.type].b==='no')))?`<div class="tcvs">${PT[m.type]&&PT[m.type].absent?'→':'&amp;'}</div><div class="tcside">${m.b?onC(m.b):drop({t:'b'},pSecond(m.type))}</div>`:'')}
 else if((act&&TC.open)||idsOf(i,m).length){
  if(idsOf(i,m).length>3||(TC.sh[i]&&shapeDims(TC.sh[i])[0]*shapeDims(TC.sh[i])[1]>3))many=true;const act0=act;act=act&&TC.open;
  mat=m.sides.map((s,j)=>{const ps=s.map(onC).join('');const em=!s.length&&(act||idsOf(i,m).length)?drop({t:'side',i:j},j===0?'Pick':'Opponent'):'';
   const shp=TC.sh[i]?shapeDims(TC.sh[i]):null;const pt=shp?Array.from({length:Math.max(0,shp[1]-Math.max(1,s.length))},()=>s.length?drop({t:'partner',i:j},'Partner'):`<div class="tcdrop ghost" aria-hidden="true"><b>+</b>Partner</div>`).join(''):tg.find(t=>t.t==='partner'&&t.i===j)?drop({t:'partner',i:j},'','mini'):'';
   if(op&&j>0&&!ps)return `<div class="tcside"><div class="tkc tcq" aria-label="Someone answers live"><div class="tcf"><div class="tcg">?</div><div class="tcb"><b class="tcn">Who answers?</b><span class="tcc">Live</span></div></div></div></div>`;
   if(!fin||!s.length)return `<div class="tcside">${ps}${em}${pt}</div>`;const wn=sl.d.winner===j;
   return `<div class="tcsg"><div class="tcside">${ps}${em}${pt}</div><button class="tcwin ${wn?'on':''}" ${can&&!wn?'':'disabled'} data-tccr="${i}:${j}" aria-pressed="${wn}" aria-label="${wn?esc(sideName(s))+(tr?' advances':' wins'):'Make '+esc(sideName(s))+' the winner'}"><b>👑</b>${wn?(tr?'Advances':'Wins'):'Win'}</button></div>`}).join(fld?'':'<div class="tcvs">vs</div>')
   +(TC.sh[i]?Array.from({length:Math.max(0,shapeDims(TC.sh[i])[0]-m.sides.length)},(x,q)=>`<div class="tcvs">vs</div><div class="tcside">${drop({t:'third'},m.sides.length+q===2?'Third':'Fourth')}</div>`).join(''):tg.find(t=>t.t==='third')?`<div class="tcvs">vs</div><div class="tcside">${drop({t:'third'},'Third')}</div>`:'');act=act0}
 const d=sl.d;let mods='';
 if(promo&&m.a&&PT[m.type]){mods=`<span class="tcm g">${esc(PT[m.type].n)}</span>`;const hy=m.type==='contract'&&m.b&&!m.played&&typeof hypeSign==='function'?hypeSign('p',m.a,m.b):null;if(hy&&hy.add)mods+=`<span class="tcm g">📣 Hype for ${esc(hy.ppv)}</span>`}
 if(!promo&&d){const st=stipKey(d);const f=stipFits(STIPS[st],d);const tap=editOk(sl)&&!locked();const sq=d.type==='squash',oc=d.type==='open';
  const tag=(k,cls,txt)=>tap?`<button type="button" class="tcm ${cls}" data-tcm="${i}|${k}">${txt}</button>`:`<span class="tcm ${cls}">${txt}</span>`;
  const fk=typeof finOf==='function'?finOf(d):'clean';const run=riOn(d), chaos=chaosPlan(d);
  const actions=[run?`${ln(run.X)} ${run.k==='cost'?'interferes':run.k==='save'?'makes the save':'attacks '+ln(run.T)}`:'',
   ...(chaos?.beats||[]).map(beat=>chaosBeatText(beat,id=>ln(W_(id)))),
   chaos?.end?chaos.end.k==='pull'?'Pull-apart':'Makes the save':chaos?.last?`${ln(W_(chaos.last))} stands tall`:''].filter(Boolean);
  const arrivals=Number(!!run)+(chaos?.beats||[]).filter(beat=>CHAOS_ARRIVALS.includes(beat.k)).length+Number(chaos?.end?.k==='save');
  const hasEnding=chaos?.end||chaos?.last;
  const angleLabel=arrivals>1?`${arrivals} run-ins${hasEnding?` · ${actions.at(-1)}`:''}`:actions.join(' · ');
  mods=((fl||sq)&&st==='std'?'':tag('x',st!=='std'&&f.spec.length?'g':st==='std'?'q':'',esc(STIPS[st].n)))+(d.title&&S.titles[d.title]?tag('t','g',`${esc(S.titles[d.title].n)} title`):!fl&&!oc&&d.sides.flat().some(id=>id&&isChamp(id))?tag('t','q','Non-title'):'')
   +(d.nc||fl||sq||oc?'':tag('f',fk==='clean'?'q':'',esc(FINS[fk].n)))+(d.bo&&!fl&&!sq&&!oc?tag('f','g','💥 Blow-off'):'')+(d.cash&&W_(d.cash.a)?tag('f','g',`💼 ${esc(ln(W_(d.cash.a)))} cashes in`):'')+(d.nc||oc||(tr&&d.tour.k==='c2')?'':tag('r',actions.length?'':'q',esc(angleLabel||'Add run-in')))
   +(main&&typeof drawLv==='function'?d.sides.flat().map(W_).filter(w=>w&&w.own==='p'&&drawLv(w)>=2).sort((a,b)=>drawX(b)-drawX(a)).slice(0,2).map(w=>`<span class="tcm g hl">🌟 ${esc(ln(w))} · ${esc(drawName(w))}</span>`).join(''):'')
   +(typeof seenTags==='function'?seenTags(d,ppvNow()).map(x=>`<span class="tcm seen" title="The crowd has had ${esc(x.lab)} ${x.n} times lately: it pays ${Math.round(x.mul*100)}% here">🥱 Seen it: ${esc(x.lab)} ×${x.n}</span>`).join(''):'')}
 const empty=!idsOf(i,m).length;
 const live=act&&TC.open;const sum=empty&&!live?''
  
  :!promo&&op&&!empty?`<div class="tcsum"><b>${esc(MT.open.n)}</b> · Someone answers live${ocRunTxt(m)}${m.open&&m.open.hope&&W_(m.open.hope)?` · crowd wants ${esc(W_(m.open.hope).name)}`:''}</div>`
  :!promo&&d&&fl?`<div class="tcsum"><b>${esc(spName(d)||MT[d.type].n)}</b> · ${isSp(d)&&d.sides.length<SPK[d.sp].size?`${d.sides.length} of ${SPK[d.sp].size} entrants${d.sides.length<spMin(d)?` · at least ${spMin(d)}`:''}`:`${d.sides.length} entrants`}${d.sides[d.winner]?` · ${esc(sideName(d.sides[d.winner]))} wins`:''}</div>`
  :!promo&&d?`<div class="tcsum"><b>${isMeat(d)?'Meat Madness · ':''}${esc(MT[d.type].n)}</b> · ${esc(sideName(d.sides[d.winner]))} ${ro?'advances':'wins'}${pr?` · <span class="gold">${pr.kind==='contract'?'Contracted':pr.kind==='shot'?'Earned title shot':'Promised'}</span>`:''}</div>`:'';
 const tl=tellFor(i);const pl=!promo&&d&&!empty?tcPipLine(d,curShow()):'';
 return `<div class="tcs ${act?'act':''} ${main?'me':''} ${opt?'opt':''}" data-tcs="${i}" data-dp="slot:${i}">
 <div class="tcnum" data-dg="slot:${i}" title="Hold and drag to move it">${i+1}</div>
 <div class="tcin${dkRow()?' dkrow':''}"><div class="tchd"><span class="tclb">${esc(slotLab(i))}${opt&&empty&&!live?' <small class="tcopt">optional</small>':''}${tr&&TOURS[d.tour.k]?` · ${TOURS[d.tour.k].i} ${esc(TOURS[d.tour.k].n)} ${esc(d.tour.lab)}`:fl&&d.sp&&SPK[d.sp]?` · ${SPK[d.sp].i} ${esc(SPK[d.sp].n)}`:fl&&d.type==='gauntlet'?' · 🎰 Casino Gauntlet':op?' · 🎤 Open challenge':''}${d&&d.stip==='bng'?' · Blood &amp; Guts':''}</span>${tl?`<span class="tctl">${tl}</span>`:empty&&!live&&can?`<span class="tcbk">${opt?'Add':'Book it'}</span>`:''}${!empty?`<button class="tcdet" onclick="event.stopPropagation();segDetails(${i})">Why?</button>`:''}${!empty&&can&&typeof slotClearable==='function'&&slotClearable(card()[i])?`<button class="tcclr" onclick="event.stopPropagation();clearSeg(${i})" aria-label="Clear ${esc(slotLab(i))}" title="Clear this segment">✕</button>`:''}</div>
 ${dkRow()?dkSlot(sum,mat,many,fld,pl,mods,promo&&m.a&&PT[m.type]?PT[m.type]:null):`${sum}${mat?`<div class="tcmat${many?' many':''}${fld?' fld':''}">${mat}</div>`:''}${pl}${mods?`<div class="tcmods">${mods}</div>`:''}`}${!empty?wantHtml(i,m):''}</div></div>`}
/* v686: on a computer each segment is one row — what it is on the left, the cards in the middle, how it reads on the right
   (desk.js lays it out). The head stays first in .tcin, so the left column gets the rest of it. */
function dkRow(){return typeof deskOn==='function'&&deskOn()}
function dkSlot(sum,mat,many,fld,pl,mods,pt){sum=String(sum||'').replace('</b> · ','</b>');/* a promo's type and what it does sit where a match's type does */if(pt){mods='';pl='';sum=`<div class="dkpt"><b>${esc(pt.n)}</b><span>${esc(pt.s)}</span></div>`}
 return `${sum||mods?`<div class="dka">${sum}${mods?`<div class="tcmods">${mods}${/class="tcm q"/.test(mods)?'<span class="dkopt" aria-hidden="true">Options</span>':''}</div>`:''}</div>`:''}${mat?`<div class="tcmat${many?' many':''}${fld?' fld':''}">${mat}</div>`:''}${pl?`<div class="dkc">${pl}</div>`:''}`}
/* the pick sheet (v280): tap a space on the table and the best cards for it slide up; tap one to place it */
function sheetTitle(i,m,tg){const sl=card()[i];const promo=sl.k==='promo';const L=slotLab(i);
 if(TC.rep&&W_(TC.rep))return [L,`Who replaces ${W_(TC.rep).name}?`];
 if(roV(sl)&&TC.mode==='w')return [L,sl.d.tour?'The bracket is set':'Entrants'];
 if(TC.mode==='v')return [L,roV(sl)&&isSp(sl.d)?'Who wins?':'Result'];
 if(m.type==='open'&&!TC.mode.match(/[xtfr]/))return [L,'Who throws the door open?'];
 if(m.type==='squash'&&tg&&tg.t==='side')return [L,tg.i?'Who gets squashed?':'Who wins it?'];
 if(TC.mode==='x')return [L,promo?'What kind of promo?':'Stipulation'];
 if(TC.mode==='t')return [L,'What’s on the line'];
 if(TC.mode==='f')return [L,'How it ends'];
 if(TC.mode==='r'&&sl.d)return [L,riTitle(sl.d)];
 if(promo)return !m.a?[L,PT[m.type]&&PT[m.type].champ?'Which champion celebrates?':PT[m.type]&&PT[m.type].opp?`Whose ${PT[m.type].n}?`:'Who’s on the mic?']:[L,`Who’s out there with ${ln(W_(m.a))}?`];
 if(!tg)return [L,'This match is full'];
 if(tg.t==='side'){const o=m.sides.find((x,j)=>j!==tg.i&&x.length);return [L+(m.sides.length===2?` · ${tg.i?'right':'left'} side`:''),o?`Who faces ${sideName(o)}?`:'Who opens it?']}
 if(tg.t==='partner')return [L,`Partner for ${sideName(m.sides[tg.i])}`];
 if(tg.t==='third')return [L,m.sides.length>=3?'Who’s the fourth corner?':'Who’s the third corner?'];
 return [L,'Pick a wrestler']}
/* who the cards are measured against: the other side (or, when swapping, whoever stays) */
function sheetAnchor(i,m,tg){const sl=card()[i];
 if(sl.k==='promo'){const o=[m.a,m.b].filter(x=>x&&x!==TC.rep);return o[0]||null}
 if(TC.rep){const si=m.sides.findIndex(x=>x.includes(TC.rep));const o=m.sides.find((x,j)=>j!==si&&x.length);return o?o[0]:null}
 if(tg&&tg.t==='partner')return m.sides[tg.i][0]||null;
 const ids=idsOf(i,m);return ids.length?ids[ids.length-1]:null}
/* v407: filter the sheet by crowd — one symbol chip per fan group (plus ? for undiscovered). Works alongside Champions /
   Faces / Heels, and only for the slot it was set on: open another slot and everyone's back. */
const TC_FG=['tech','blood','flip','chaos','beef','und'];
function tcFgOn(){return TC.fg&&TC.fgAt===TC.act?TC.fg:null}
function tcGnOn(){return TC.gn&&TC.gnAt===TC.act?TC.gn:null}
function tcFgOk(w){const g=tcFgOn(),gn=tcGnOn();return (!gn||sexOf(w)===gn)&&(!g||typeof fgOf!=='function'||fgOf(w).includes(g))}
window.tcGn=function(g){TC.gn=tcGnOn()===g?null:g;TC.gnAt=TC.act;TC.mode='w';TC.dealt=1;paint();const b=document.getElementById('tcsb');if(b)b.scrollTop=0};
function tcFgRow(){if(typeof fgIc!=='function')return '';const g0=tcFgOn(),gn=tcGnOn();return `<div class="tcsc tcfgr"><button class="chip ${gn==='M'?'on':''}" onclick="tcGn('M')" aria-pressed="${gn==='M'?'true':'false'}">Men</button><button class="chip ${gn==='F'?'on':''}" onclick="tcGn('F')" aria-pressed="${gn==='F'?'true':'false'}">Women</button>${TC_FG.map(g=>`<button class="chip fgc ${g0===g?'on':''}" onclick="tcFg('${g}')" title="${FG_S[g]}" aria-label="${FG_S[g]} only" aria-pressed="${g0===g?'true':'false'}"><span class="fg-${g}">${fgIc(g)}</span></button>`).join('')}</div>`}
window.tcFg=function(g){TC.fg=tcFgOn()===g?null:g;TC.fgAt=TC.act;TC.mode='w';TC.dealt=1;paint();const b=document.getElementById('tcsb');if(b)b.scrollTop=0};
function sheetCards(i,m,tg){const sl=card()[i];const promo=sl.k==='promo';const anchor=sheetAnchor(i,m,tg);const tt=tg&&tg.t;
 /* v314: wrestlers already booked tonight drop out of the list into an "Already booked" dropdown
    v392: only the same kind of segment counts — a match for a match slot, another promo for a promo slot (bookedFor) */
  /* v384: the whole roster, best fit first — Champions / Faces / Heels narrow it but keep the same order */
 const used=bookedFor(i);const h=hand(i,{anchor,tg:tg||null,n:1e4});
 return h.filter(x=>(TC.f==='fit'||TC.f==='all'||(TC.f==='ch'?isChamp(x.w.id):x.w.al===TC.f))&&tcFgOk(x.w)).map(x=>{/* v326: booked means booked — a contract or request no longer keeps someone already on the card up top */x.bk=used.has(x.w.id);return x})}
function dockContent(){const i=TC.act;const sl=card()[i];if(!sl||!TC.open){TC.shown=false;return null}const ent=!TC.shown;TC.shown=true;if(ent){TC.big=tallTab();TC.entAt=Date.now()}warmSoon();const m=cur(i);const promo=sl.k==='promo';
 const sp=roV(sl),tr=sp&&!!sl.d.tour,fl=sp&&!tr;const room=fl&&isSp(sl.d)&&SPK[sl.d.sp]&&sl.d.sides.length<SPK[sl.d.sp].size;
 const tl=targets(i,m);let tg=TC.rep?null:(TC.tg||defTarget(i,m)||(promo?tl[0]:null)||null);
 const [k,t]=sheetTitle(i,m,tg);const used=bookedFor(i);
 const hasX=promo?!!m.a:!!sl.d;
 const lit=promo?'m':'r';const mainS=!promo&&mainMi(card())===i;/* with nothing else to say about them, the tab says what their trait goal needs */const pc=(x,n,gl=goalOf(x.w,promo,mainS))=>tcCard(x.w,{...hlCond(x,i),lit,goal:gl,pair:x.pk||'',tab:x.r&&x.r[0]?x.r[0]:gl?gl.tab:'',tabc:x.r&&x.r[0]?x.r[1]:gl?'tgoal':'',used:used.has(x.w.id)&&!x.no,cls:(x.no?'dis ':'')+(TC.dealt&&n<9?'deal':''),attr:`data-tcpick="${x.w.id}"${x.no?` aria-disabled="true" data-no="${esc(x.no)}"`:''} style="animation-delay:${Math.min(n,8)*30}ms"`});
 let body='';
 const entC=(id,x,o)=>tcCard(W_(id),Object.assign({lit,cls:TC.dealt?'deal':'',attr:`data-tcx="${x}"`},o||{}));
 if(tr&&TC.mode==='w'){const TD=TOURS[sl.d.tour.k];body=`<div class="tcempty">${TD?`${TD.i} ${esc(TD.n)} · ${esc(sl.d.tour.lab)}. `:''}The bracket is set — tap <b>👑 Win</b> under a side on the card to pick who advances. The other tabs set the stipulation, the finish${sl.d.tour.k==='c2'?'':' and any run-in'}.</div>`}
 else if(fl&&isSp(sl.d)&&TC.mode==='w'){/* v700: a Rumble or ladder field is one list: tap a wrestler to put them in, tap them again to take them out */
  const D=SPK[sl.d.sp];const k=sl.d.sides.length;const ins=new Set(sl.d.sides.map(s=>s[0]).filter(Boolean));let n=0;
  const inC=sl.d.sides.map(s=>s[0]&&W_(s[0])?entC(s[0],'o:'+s[0],{tab:'In',tabc:'must',cls:'pickd '+(TC.dealt&&n++<9?'deal':'')}):'').join('');
  const l=sheetCards(i,m,null).filter(x=>!ins.has(x.w.id));const fr=l.filter(x=>!x.bk),bk=l.filter(x=>x.bk);
  const need=k<D.min?` · at least ${D.min}`:'';
  body=`<div class="tcgrid">${k?`<div class="tcwhy">In the ${esc(D.n)} · ${k} of ${D.size}${need} · tap to take out</div>${inC}`:''}${k>=D.size?`<div class="tcempty">The field is full. Tap someone who’s in to take them out.</div>`:`<div class="tcwhy">${k?'Add more':`Tap wrestlers to put them in · up to ${D.size}${need}`}</div>${fr.length?fr.map(x=>pc(x,n++)).join(''):'<div class="tcempty">Nobody free fits that filter tonight.</div>'}${bk.length?`<button class="tcwhy tcab ${TC.ab?'on':''}" onclick="tcAb()" aria-expanded="${TC.ab?'true':'false'}">Already booked tonight · ${bk.length} ${TC.ab?'▴':'▾'}</button>${TC.ab?bk.map(x=>pc(x,n++)).join(''):''}`:''}`}</div>`}
 else if(fl&&TC.mode==='w'&&!TC.rep){const ent=sl.d.sides.map((s,j)=>s[0]&&W_(s[0])?entC(s[0],'e:'+s[0],{tab:j===sl.d.winner?'Wins':'',tabc:'must'}):'').join('');let add='';
  if(room){const l=sheetCards(i,m,null);const fr=l.filter(x=>!x.bk),bk=l.filter(x=>x.bk);let n=0;const D=SPK[sl.d.sp];const k=sl.d.sides.length;
   add=`<div class="tcwhy">Add an entrant · ${k} of ${D.size}${k<D.min?` · at least ${D.min}`:''}</div>${fr.length?fr.map(x=>pc(x,n++)).join(''):'<div class="tcempty">Nobody free fits that filter tonight.</div>'}${bk.length?`<button class="tcwhy tcab ${TC.ab?'on':''}" onclick="tcAb()" aria-expanded="${TC.ab?'true':'false'}">Already booked tonight · ${bk.length} ${TC.ab?'▴':'▾'}</button>${TC.ab?bk.map(x=>pc(x,n++)).join(''):''}`:''}`}
  body=`<div class="tcgrid">${ent?`<div class="tcwhy">Tap an entrant to swap them out</div>${ent}`:''}${add}</div>`}
 else if(fl&&TC.mode==='v'){const d=sl.d;const pl=pinCands(d);const pn=pinOf(d);
  body=`<div class="tcgrid"><div class="tcwhy">${d.type==='rumble'?`The winner gets a title shot at ${esc(PPVS[rrShotWeek()]||'WrestleMania')} ${momChip(1)}`:d.type==='mitb'?`The winner gets the briefcase ${momChip(1)}`:`Who wins · a title shot ${momChip(1)}`}</div>${d.sides.map((s,j)=>s[0]&&W_(s[0])?entC(s[0],'w:'+j,{tab:j===d.winner?'Wins':'',tabc:'must',cls:(j===d.winner?'pickd ':'')+(TC.dealt?'deal':'')}):'').join('')}
  ${pl.length>=2&&!isSp(d)?`<div class="tcwhy">${d.type==='rumble'?'Eliminated last (gets a bump)':d.type==='mitb'?`Comes closest ${momChip(-1)}`:`Takes the pin ${momChip(-1)}`}</div>${pl.map(id=>{const [c,t]=pinRub(d,id);return entC(id,'n:'+id,{tab:id===pn?'Takes it':t.replace(/ for the winner$/,''),tabc:id===pn?'must':c==='good'?'hot':'',cls:(id===pn?'pickd ':'')+(TC.dealt?'deal':'')})}).join('')}`:''}</div>`}
 else if(TC.mode==='f'&&!promo&&sl.d)body=wantTiles(i,finTiles(sl.d),'fin');
 else if(TC.mode==='r'&&!promo&&sl.d)body=riHtml(i);
 else if(TC.mode==='x'||TC.mode==='t'){const xs=extras(i,TC.mode);body=xs.length?wantTiles(i,xs,TC.mode==='t'?'none':promo?'type':'stip'):`<div class="tcempty">${promo?'Pick who’s on the mic first.':TC.mode==='t'&&sl.d?noTitleWhy(sl.d):'Fill both sides first.'}</div>`}
 else if(!tg&&!TC.rep&&m.type==='squash')body=`<div class="tcempty">${esc(sideName(m.sides[0]))} squashes ${esc(sideName(m.sides[1]))}.${sqMom(m)}Tap someone on the card to swap them, or:</div><div class="tcsf"><button class="btn sec" data-tcx="l:1">🧑‍🔧 ${m.loc?'Different local talent':'Use local enhancement talent'}</button></div>`;
 else if(!tg&&!TC.rep&&m.type==='open'){const h=m.open&&m.open.hope&&W_(m.open.hope);body=`<div class="tcempty">🎤 ${esc(sideName(m.sides[0]))} throws the door open — someone answers live.${h?` The crowd is hoping for <b>${esc(h.name)}</b>${ocHopeWhy(ocIssuer(m),h)?`, ${ocHopeWhy(ocIssuer(m),h)}`:''}: if they answer (or someone bigger does), the place erupts.`:''}${ocRun(ocIssuer(m))>=2?` ${ocRun(ocIssuer(m))} in a row so far: whoever ends the run becomes a bigger star.`:''}</div>`}
 else if(!tg&&!TC.rep)body=`<div class="tcempty">Card's full — pick a bigger match or tap someone to swap.</div>`;
 else{const l=sheetCards(i,m,tg);
  const lt=m.type==='squash'&&tg&&tg.t==='side'&&tg.i===1&&!TC.rep?`<div class="tcsf"><button class="btn sec" data-tcx="l:1">🧑‍🔧 Use local enhancement talent — costs nothing</button></div>`:'';
  if(!l.length)body=lt+`<div class="tcempty">Nobody fits that filter tonight.</div>`;
  else{const ok=l.filter(x=>!x.no),mu=ok.filter(x=>!x.bk&&x.r&&x.r[1]==='must'),rest=ok.filter(x=>!x.bk&&!(x.r&&x.r[1]==='must')),bk=ok.filter(x=>x.bk),nos=l.filter(x=>x.no);/* who can't hold this kind of promo: greyed out at the end, under why */let n=0;
   const RL=promo&&micPick(m,tg)&&PT[m.type]&&(PT[m.type].champ||PT[m.type].opp)?`For a ${PT[m.type].n}`:{fit:'Your roster',ch:'Champions',f:'Faces',h:'Heels'}[TC.f]||'Your roster';const fgL=(tcGnOn()?' · '+(tcGnOn()==='M'?'Men':'Women'):'')+(tcFgOn()?' · '+FG_S[tcFgOn()]:'');
   body=lt+`<div class="tcgrid">${mu.length?`<div class="tcwhy">Needs you tonight</div>${mu.map(x=>pc(x,n++)).join('')}`:''}${rest.length?`<div class="tcwhy">${RL}${fgL} · best fit first</div>${rest.map(x=>pc(x,n++)).join('')}`:''}${bk.length?`<button class="tcwhy tcab ${TC.ab?'on':''}" onclick="tcAb()" aria-expanded="${TC.ab?'true':'false'}">Already booked tonight · ${bk.length} ${TC.ab?'▴':'▾'}</button>${TC.ab?bk.map(x=>pc(x,n++)).join(''):''}`:''}${[...new Set(nos.map(x=>x.no))].map(y=>`<div class="tcwhy">${esc(y)}</div>${nos.filter(x=>x.no===y).map(x=>pc(x,n++)).join('')}`).join('')}</div>`}}
 const fc=[['fit','Everyone'],['ch','Champions'],['f','Faces'],['h','Heels']];
 const chips=`${hasX&&!TC.rep?`<button class="chip ${TC.mode==='x'?'on':''}" onclick="tcMode('${TC.mode==='x'?'w':'x'}')">${promo?'Segment':'Stipulation'}</button>`:''}${fc.map(([v,n])=>`<button class="chip ${TC.mode==='w'&&TC.f===v?'on':''}" onclick="tcF('${v}')">${n}</button>`).join('')}`;
 const fcs=fc.map(([v,n])=>`<button class="chip ${TC.mode==='w'&&TC.f===v?'on':''}" onclick="tcF('${v}')">${n}</button>`).join('');
 const tT=sl.d&&(titleEts(sl.d).length||sl.d.title)?[['t','Title']]:[];
 const tabL=TC.rep?null:promo?[['w','Wrestlers'],['x','Promo type']]:tr?[['w','Bracket'],['x','Stipulation']].concat(tT,[['f','Finish']],sl.d.tour.k==='c2'?[]:[['r','Run-in']]):fl?[['w','Entrants'],['v',isSp(sl.d)?'Winner':'Result'],['r','Run-in']]:!sl.d?null:sl.d.type==='squash'?[['w','Wrestlers']].concat(tT.length||sl.d.sides.flat().some(id=>id&&isChamp(id))?[['t','Title']]:[],[['r','Run-in']]):sl.d.type==='open'?[['w','Wrestlers'],['x','Stipulation']].concat(tT):[['w','Wrestlers'],['x','Stipulation'],['t','Title'],['f','Finish'],['r','Run-in']];
 const wt=new Set((sl.d||promo?wantsOf(i,m):[]).map(w=>arcWantLine(w,m).go).filter(Boolean));
 const tabs=tabL?tabL.map(([v,n])=>`<button class="tctab ${TC.mode===v?'on':''} ${wt.has(v)?'arcw':''}" onclick="tcMode('${v}')">${n}</button>`).join(''):'';
 const shc=(sp&&!(fl&&sl.d.type==='gauntlet'))||promo?'':!TC.rep&&!TC.rep?`<div class="tcshc tcshp">${SHAPES.map(([k,n])=>`<button class="chip ${shapeOf(i,m)===k?'on':''}" onclick="tcShape('${k}')">${n}${shFat(k)}</button>`).join('')}<button class="chip ${m&&m.type==='gauntlet'?'on':['M','F'].some(g=>gauntPool(i,g).length>=6)?'':'dis'}" onclick="tcGauntlet()">🎰 Casino Gauntlet${shFat('gauntlet')}</button>${meatPool(i).length>=3?`<button class="chip tcmeat ${isMeat(m)?'on':''}" onclick="tcMeat()"><span class="fg-beef">${typeof fgIc==='function'?fgIc('beef'):''}</span>Meat Madness${shFat(meatShape(meatN(i)))}</button>`:''}</div>`:'';
 const tch=false&&!TC.rep&&TC.mode==='w'&&tl.length>1&&!defTarget(i,m)?`<div class="tcshc">${tl.map((x,j)=>`<button class="chip ${tg&&x.t===tg.t&&x.i===tg.i?'on':''}" onclick="tcTg(${j})">${x.t==='partner'?`+ Partner · ${esc(ln(W_(m.sides[x.i][0])))}`:x.t==='third'?'+ Third corner':x.t==='side'?(x.i?'Right side':'Left side'):'Second'}</button>`).join('')}</div>`:'';
 const cf=TC.confirm&&W_(TC.confirm.id)?`<div class="tccf"><span>${esc(W_(TC.confirm.id).name)} is already in a match tonight. ${riFat(twiceFat(TC.confirm.i,TC.confirm.id))}</span><button class="mini" onclick="tcNo()">No</button><button class="mini on" onclick="tcYes()">Book twice</button></div>`:'';
 const foot=TC.rep&&W_(TC.rep)?`<div class="tcsf">${fl?`<button class="btn sec" onclick="tcRepX()">Keep ${esc(ln(W_(TC.rep)))}</button>${isSp(sl.d)?`<button class="btn sec" onclick="tcRepOut()">Take out</button>`:''}`:`<button class="btn sec" onclick="tcBack()">Send back</button>`}<button class="btn sec" onclick="showW('${TC.rep}')">Details</button></div>`:'';
 const showF=!tr&&!(fl&&!TC.rep&&!room);
 TC.dealt=0;
 return {ent,title:t,html:`<button class="tcpull open" onclick="tcBig(!TC.big)" aria-label="${TC.big?'Shrink the sheet':'Fill the screen'}" aria-expanded="${TC.big?'true':'false'}"><span class="tcgrip"></span></button>
 <div class="tcsh"><div class="tcst"><span class="tcsk">${esc(k)}</span><b>${esc(t)}</b></div><button class="tcsx" onclick="tcShut()" aria-label="Close">✕</button></div>
 ${cf}${tabs?`<div class="tcsc tctabs">${tabs}</div>`:''}${tabs&&TC.mode!=='w'?'':shc}${(tabs&&TC.mode!=='w')||!showF?'':`<div class="tcsc">${tabs?fcs:chips}</div>`+(TC.mode==='w'?tcFgRow():'')}${tch}<div class="tcsb" id="tcsb">${body}</div>${foot}`}}
function pickAct(){const c=card();if(TC.act!=null&&c[TC.act]&&editOk(c[TC.act]))return;
 const ok=c.map((sl,i)=>tableOk(sl)?i:-1).filter(i=>i>=0);if(!ok.length){TC.act=null;return}
 const empty=ok.filter(i=>!c[i].opt&&!c[i].d&&!TC.dr[i]);let mi=-1;try{mi=mainMi(c)}catch(e){}
 TC.act=empty.length?(empty.includes(mi)?mi:empty[0]):(ok.includes(mi)?mi:ok[0])}
function decorate(){if(!bookOn())return;sync();const app=document.getElementById('app');const rord=app&&app.querySelector('main .rord');if(!rord)return;
 const lk=locked();pickAct();const c=card();
 c.forEach((sl,i)=>{if(!shown(sl))return;const el=rord.querySelector(`[data-dp="slot:${i}"]`);if(!el)return;let h;try{h=slotHtml(i)}catch(e){console.error('cards slot',i,e);delete TC.dr[i];delete TC.sh[i];delete TC.pts[i];try{h=slotHtml(i)}catch(e2){return}}const t=document.createElement('template');t.innerHTML=h.trim();el.replaceWith(t.content.firstChild)});
 const coverage=app.querySelector('main .fb-book');if(coverage)fbPaintBook(coverage,rord,c,curShow());
 rord.classList.add('tcrord');if(lk)rord.classList.add('tclock');
 const hd=rord.previousElementSibling;if(hd&&/running order/i.test(hd.textContent))hd.innerHTML=`<div class="h small" style="margin:0">Tonight's card</div><span class="row" style="gap:6px">${typeof bookKey==='function'?`<button class="mini mxb" title="What the marks on a card mean, and which styles click" aria-label="Card guide and style matchups" onclick="bookKey()"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8" fill="currentColor"/><rect x="3" y="13" width="8" height="8" fill="currentColor"/><rect x="13" y="13" width="8" height="8"/></svg></button>`:''}${locked()?'':`<button class="mini" onclick="reorderOpen()">Running order</button>`}</span>`;
 if(!lk&&TC.act!=null){const main=app.querySelector('main');const old=main.querySelector('#tcdock');
  /* v620: a redraw that isn't a new slot, tab or filter (on party night: another GM saving) keeps the sheet where you'd scrolled it — it used to jump back to the top */
  const ob=(old&&old.querySelector('#tcsb'))||TC.sbOld,key=TC.act+'|'+TC.mode+'|'+(TC.tg?JSON.stringify(TC.tg):'')+'|'+(TC.rep||''),keepT=ob&&!TC.dealt&&TC.sbKey===key?(ob.isConnected?ob.scrollTop:TC.sbTop):null;TC.sbKey=key;TC.sbOld=null;
  const oldTabs=old?.querySelector('.tctabs'),tabLeft=oldTabs?.scrollLeft||0;
  const tabFocused=oldTabs?.contains(document.activeElement);
  const dock=dockContent();
  /* Keep the fixed sheet and backdrop mounted while switching tabs and opening picker controls. */
  if(old&&dock){
   old.setAttribute('aria-label',dock.title);
   old.innerHTML=dock.html;
  }else if(dock){
   main.insertAdjacentHTML('beforeend',`<div class="tcscrim ${dock.ent?'enter':''}" onclick="tcScrim()"></div><div class="tcdock tcsheet ${dock.ent?'enter':''} ${TC.big?'big tall':''}" id="tcdock" role="dialog" aria-label="${esc(dock.title)}">${dock.html}</div>`);
  }else{
   old?.remove();main.querySelector('.tcscrim')?.remove();
  }
  evenTiles();queueMicrotask(evenTiles);/* again once icons.js has swapped the emoji for its icons, which are a little taller */
  if(keepT){const nb=document.getElementById('tcsb');if(nb)nb.scrollTop=keepT}
  const activeTab=main.querySelector('.tctab.on');
  if(activeTab){
   const tabs=activeTab.parentElement;
   if(tabLeft)tabs.scrollLeft=tabLeft;
   if(tabFocused)activeTab.focus({preventScroll:true});
   const view=tabs.getBoundingClientRect(),button=activeTab.getBoundingClientRect();
   if(button.right>view.right)tabs.scrollLeft+=button.right-view.right;
   else if(button.left<view.left)tabs.scrollLeft-=view.left-button.left;
  }
  const pk=document.querySelector('.tcpk.on');if(pk&&pk.scrollIntoView)try{pk.scrollIntoView({inline:'nearest',block:'nearest'})}catch(e){}
  const h=document.getElementById('tchand');if(h){h.scrollLeft=TC.dealt?0:TC.sx;h.addEventListener('scroll',()=>{TC.sx=h.scrollLeft},{passive:true})}TC.dealt=0;
  document.body.classList.add('tcbody')}
 else{document.body.classList.remove('tcbody');const m=app.querySelector('main');if(m){const o=m.querySelector('#tcdock.tcsheet');if(o)o.remove();m.querySelectorAll('.tcscrim').forEach(x=>x.remove())}}}
/* v336: opening, closing and flipping filters only change the table and the sheet, so repaint just those instead of
   rebuilding the whole Book screen (which re-read every photo right as the slide started — the hitch) */
function paint(){try{const app=document.getElementById('app');if(!bookOn()||!app||!app.querySelector('main .rord'))return render();decorate()}catch(e){console.warn('tc paint',e);render()}}

/* actions the markup calls */
window.tcAct=function(i,stay){const sl=card()[i];if(!sl)return;if(!editOk(sl)){if(sl.k==='match')return openMatch(i);return}
 if(roV(sl)){if(TC.act===i&&TC.open){if(!stay)center(i);return}TC.act=i;TC.sel=null;TC.confirm=null;TC.tg=null;TC.rep=null;TC.f='fit';TC.mode='w';TC.open=true;TC.dealt=1;paint();if(!stay)center(i);return}
 if(TC.act===i&&TC.open){if(!stay)center(i);return}
 if(TC.act!==i||!TC.open){TC.rp=null;TC.act=i;TC.sel=null;TC.confirm=null;TC.tg=null;TC.rep=null;TC.f='fit';if(sl.k==='match'&&!TC.sh[i])TC.sh[i]=shapeOf(i,cur(i));TC.mode=(sl.k==='promo'?promoOk(cur(i))&&!!cur(i).b:!!sl.d)?'x':'w';if(sl.k==='promo'&&sl.d)TC.pts[i]=1}
 TC.open=true;TC.dealt=1;paint();if(!stay)center(i)};
/* put the slot in the middle of the space between the header and the hand */
function center(i){const w=(TC.entAt||0)+360-Date.now();if(TC.open&&w>0){setTimeout(()=>center0(i,'smooth'),w);return}center0(i)}
function center0(i,bh){requestAnimationFrame(()=>requestAnimationFrame(()=>{const el=document.querySelector(`.tcs[data-tcs="${i}"]`);if(!el)return;
 const hd=document.querySelector('header.top');const dk=document.getElementById('tcdock');const top=hd?hd.getBoundingClientRect().bottom:0;const bot=dk?(dk.classList.contains('tcsheet')?(typeof tcSide==='function'&&tcSide())?innerHeight:innerHeight-(TC.big?dk.offsetHeight:Math.min(dk.offsetHeight,innerHeight*.66,600)):dk.getBoundingClientRect().top):innerHeight;
 const r=el.getBoundingClientRect();const room=bot-top;const d=r.height>room-16?r.top-(top+8):r.top+r.height/2-(top+room/2);if(Math.abs(d)>4)window.scrollBy({top:d,behavior:bh||(TC.open?'auto':'smooth')})}))}
/* v327: every way into booking from outside the Book screen (Tonight's to-do, feud and title-shot buttons, Blood & Guts)
   lands on the card table with the sheet open, instead of the classic match/promo editors. ids are placed in order; the
   sheet then moves on to whoever's still missing. Returns false when the table can't take it, so callers fall back. */
function tcGo(i,ids){try{if(!on()||locked()||!S||S.phase!=='season')return false;const sl=card()[i];if(!sl||!editOk(sl))return false;
 if(typeof closeModal==='function')closeModal();if(typeof tab!=='undefined'&&tab!=='book'){tab='book';window.scrollTo(0,0)}
 ids=(ids||[]).filter(id=>id&&W_(id));
 if(!ids.length){if(sl.d&&!roV(sl))return window.tcAt(i,'w'),true;return window.tcAct(i),true}
 if(sl.d&&!roV(sl)){window.tcAt(i,'w');return true}
 sheetAt(i);for(const id of ids){if(idsOf(i).includes(id))continue;TC.tg=null;sheetPick(id);if(TC.confirm)break}
 if(!TC.open&&!TC.confirm)render();return true}catch(e){console.warn('tcGo',e);return false}}
window.tcGo=tcGo;
/* v686: a wrestler dropped on the card from the desktop roster column (desk.js) — the same rules as dropping a card from
   the hand: on a wrestler to take their place, on a + space to fill it, on a segment for its next open space. A plain
   drop onto a segment leaves the pick sheet as it was. */
window.tcDropW=function(el,id){try{if(!on()||locked()||!S||S.phase!=='season'||!el||!W_(id))return false;
 const c=el.closest('.tcs [data-tcon]');if(c){const j=+c.dataset.tcon;if(!tableOk(card()[j])){toast(`${slotLab(j)} is a special match — click it to book it.`);return true}if(c.dataset.tcw!==id)replaceWith(j,c.dataset.tcw,id);return true}
 const d=el.closest('.tcdrop');if(d&&!d.classList.contains('ghost')){const tg=JSON.parse(d.dataset.tct);const j=tg.s;delete tg.s;if(TC.act!==j){TC.act=j;TC.mode='w'}play(j,id,tg);return true}
 const s=el.closest('.tcs');if(!s)return false;const j=+s.dataset.tcs;const sl=card()[j];if(!sl||!editOk(sl))return false;
 if(!tableOk(sl)){toast(`${slotLab(j)} is a special match — click it to book it.`);return true}
 if(TC.act!==j){TC.act=j;TC.mode='w';TC.tg=null;TC.rep=null;TC.sel=null;TC.confirm=null;if(TC.open)TC.dealt=1}
 if(sl.k==='match'&&usedIn('p',j).has(id)&&!idsOf(j).includes(id))TC.open=true;/* the "already wrestling tonight" question is asked in the sheet */
 if(sl.k==='promo'&&!idsOf(j).length)TC.open=true;/* a promo's first talker opens Promo type */
 const m=cur(j);const df=defTarget(j,m);if(df){play(j,id,df);return true}
 if(targets(j,m).length){TC.open=true;TC.sel=id;render();toast('Drop it on + to add a partner or a third.');return true}
 toast(`${slotLab(j)} is full — drop on someone to swap them.`);return true}catch(e){console.warn('tcDropW',e);return false}};
{const oMW=window.openMatchWith,oPW=window.openPromoWith,oFB=window.feudBook,oBB=window.bngBook;
 if(oMW)window.openMatchWith=function(i,id){const w=S&&S.w[id];if(!w||w.inj)return;if(fullIn('p',i).has(id))return toast(`${w.name} can't take another match tonight.`);return tcGo(i,[id])||oMW.apply(this,arguments)};
 if(oPW)window.openPromoWith=function(i,id){return tcGo(i,[id])||oPW.apply(this,arguments)};
 if(oFB)window.feudBook=function(kind,a,b){if(!on()||locked())return oFB.apply(this,arguments);const c=S.card.p;const i=c.findIndex(sl=>sl.k===kind&&!sl.d);
  if(i<0)return toast(`Every ${kind} slot is full — clear one first.`);
  if(kind==='match'){const used=fullIn('p');const busy=[a,b].filter(id=>used.has(id));if(busy.length)return toast(`${busy.map(id=>S.w[id].name).join(' and ')} can't take another match tonight.`)}
  const ord=kind==='promo'?[S.w[a],S.w[b]].filter(Boolean).sort((p,q)=>q.mic-p.mic).map(w=>w.id):[a,b];
  return tcGo(i,ord)||oFB.apply(this,arguments)};
 if(oBB)window.bngBook=function(){if(!on()||locked())return oBB.apply(this,arguments);const c=S.card.p;const open=c.map((sl,i)=>sl&&sl.k==='match'&&!sl.d?i:-1).filter(i=>i>=0);
  if(!open.length)return toast('Every match slot is booked — open one up (or swap a match to Blood & Guts in its Stipulation tab).');
  const main=open.filter(i=>{try{return mLab(c,i).main}catch(e){return false}});const i=main.length?main[0]:open.filter(i=>!c[i].opt)[0]!=null?open.filter(i=>!c[i].opt)[0]:open[0];
  if(!tcGo(i))return oBB.apply(this,arguments);try{window.tcShape('trios');const m=cur(i);if(m&&!c[i].d){m.stip='bng';TC.dr[i]=m}}catch(e){}render();center(i)}}
/* "Open it" on a segment that's already on the card */
window.tcSeg=function(i){if(tcGo(i))return;const sl=S&&S.card.p[i];if(!sl)return;if(typeof closeModal==='function')closeModal();sl.k==='promo'?openPromo(i):openMatch(i)};
/* v328: flick the sheet up to fill the screen, down to shrink it back (then down again to close) */
/* v335: 'big' only moves the sheet (transform, cheap); 'tall' changes the list's layout (scrolling, spacer) and is
   switched once the slide has finished, so the slide itself never waits on a relayout of the whole card grid */
let TALL=0;function tallSoon(d){clearTimeout(TALL);const go=()=>{clearTimeout(TALL);d.removeEventListener('transitionend',te);if(d.isConnected)d.classList.toggle('tall',TC.big)};
 /* v337: switch as soon as the slide actually ends (the fixed timer could leave the list unscrollable a beat too long) */
 const te=e=>{if(e.target===d&&e.propertyName==='transform')go()};d.addEventListener('transitionend',te);TALL=setTimeout(go,420)}
window.tcBig=function(v,quiet){TC.big=!!v;const d=document.getElementById('tcdock');if(d){d.classList.toggle('big',TC.big);tallSoon(d);const b=d.querySelector('.tcpull');if(b){b.setAttribute('aria-expanded',TC.big?'true':'false');b.setAttribute('aria-label',TC.big?'Shrink the sheet':'Fill the screen')}}
 if(!TC.big){const l=document.getElementById('tcsb');if(l&&l.scrollTop){l.dataset.lowering='1';setTimeout(()=>{if(!l.isConnected||TC.big){delete l.dataset.lowering;return}l.scrollTo({top:0,behavior:'smooth'});setTimeout(()=>{delete l.dataset.lowering},520)},400)}if(TC.act!=null)setTimeout(()=>{if(TC.open&&!TC.big)center(TC.act)},400)}};
/* v334: photos further down the sheet are lazy-loaded, so the first lift to full screen had to fetch and decode them
   mid-animation (the hitch). Once the sheet has settled, load and decode them quietly so they're ready. */
let WARM=0;function warmSoon(){clearTimeout(WARM);WARM=setTimeout(()=>{const go=()=>{const l=document.getElementById('tcsb');if(!l)return;
 const q=[...l.querySelectorAll('img')];const idle=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:500}):setTimeout(f,60);
  /* v336: a few at a time, so the first scroll isn't fighting forty photo decodes at once */
  const batch=()=>{if(!l.isConnected)return;q.splice(0,4).forEach(im=>{if(im.loading==='lazy')im.loading='eager';if(im.decode)im.decode().catch(()=>{})});if(q.length)idle(batch)};batch()};
 idle0(go)},450)}const idle0=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:600}):f();
/* v334: closing collapses the open match row; hold that row where it is on screen so the page doesn't jump underneath */
function keepPlace(i,fn){const q=()=>i==null?null:document.querySelector(`.tcs[data-tcs="${i}"]`);const a=q();const y0=a?a.getBoundingClientRect().top:null;fn();
 if(y0==null)return;const b=q();if(!b)return;const want=b.getBoundingClientRect().top+scrollY-y0;
 const root=document.scrollingElement||document.documentElement,max=root.scrollHeight-innerHeight;
 if(want<=max+1){if(Math.abs(want-scrollY)>1)window.scrollTo({top:want,behavior:'instant'});return}
 /* the page got shorter than where we were: hold the spot with a spacer, then glide down to the new bottom */
 const m=document.querySelector('#app main')||document.body;const pad=Math.ceil(want-max);m.style.paddingBottom=`calc(${getComputedStyle(m).paddingBottom} + ${pad}px)`;
 window.scrollTo({top:want,behavior:'instant'});requestAnimationFrame(()=>{window.scrollTo({top:max,behavior:'smooth'});setTimeout(()=>{m.style.paddingBottom='';},520)})}
window.tcClose=function(){SHUT=0;keepPlace(TC.act,()=>{TC.big=false;TC.open=false;TC.sel=null;TC.confirm=null;TC.tg=null;TC.rep=null;TC.rp=null;paint()})};
/* v336: the ✕, a tap on the backdrop and Escape slide the sheet away first, like a swipe does, instead of it vanishing */
let SHUT=0;window.tcShut=function(){if(SHUT)return;const d=document.getElementById('tcdock');
 if(!d||!d.classList.contains('tcsheet')||matchMedia('(prefers-reduced-motion:reduce)').matches)return tcClose();
 SHUT=1;d.style.transition='transform .26s cubic-bezier(.4,0,1,1)';d.style.transform='translateY(100%)';const sc=document.querySelector('.tcscrim');if(sc){sc.style.transition='opacity .26s';sc.style.opacity='0'}
 setTimeout(()=>{if(SHUT)tcClose()},250)};
/* the tap that opened the sheet also lands a click on the backdrop; ignore it */
window.tcScrim=function(){if(Date.now()-SUP<450)return;tcShut()};
window.tcAb=function(){TC.ab=!TC.ab;TC.dealt=0;paint()};
window.tcF=function(k){TC.f=k;TC.mode='w';TC.dealt=1;paint();const b=document.getElementById('tcsb');if(b)b.scrollTop=0};
window.tcTg=function(j){const t=targets(TC.act,cur(TC.act))[j];if(t){TC.tg=t;TC.dealt=1;paint()}};
window.tcBack=function(){const i=TC.act,id=TC.rep;TC.rep=null;TC.open=false;if(i!=null&&id)takeOff(i,id);else render()};
/* open the sheet for one space on the table, or to swap out someone already there */
function sheetAt(i,tg){if(locked())return;const sl=card()[i];if(!sl||!editOk(sl))return;if(sl.k==='match'&&!roV(sl)&&!TC.sh[i])TC.sh[i]=shapeOf(i,cur(i));TC.act=i;TC.tg=tg||null;TC.rep=null;TC.sel=null;TC.confirm=null;TC.mode='w';TC.f='fit';TC.open=true;TC.dealt=1;render();center(i)}
function sheetRep(i,id){if(locked())return;const sl=card()[i];if(!sl||!editOk(sl))return;if(tourV(sl)||roV(sl)&&isSp(sl.d))return tcAct(i);TC.act=i;TC.tg=null;TC.rep=id;TC.sel=null;TC.confirm=null;TC.mode='w';TC.f='fit';TC.open=true;TC.dealt=1;render();center(i)}
/* a card tapped in the sheet goes into the space the sheet is filling; then the sheet moves on to the next open space or closes */
function sheetPick(id){const i=TC.act;if(i==null||locked())return;const before=JSON.stringify(cur(i));
 if(TC.rep){replaceWith(i,TC.rep,id);if(TC.confirm)return;TC.rep=null;return afterPick(i,before)}
 const fs=card()[i];if(roV(fs)&&isSp(fs.d))return spAdd(i,id);
 const m=cur(i);const tg=card()[i].k==='promo'?(TC.tg||(!m.a?{t:'a'}:{t:'b'})):(TC.tg||defTarget(i,m));
 if(!tg)return toast(`${slotLab(i)} is full — pick a bigger match or swap someone out.`);
 PHOLD=1;try{play(i,id,tg)}finally{const h=PHOLD;PHOLD=0;if(TC.confirm)return;if(!afterPick(i,before)&&h===2){render()}if(h===2)land(i,id)}}
function afterPick(i,before){if(JSON.stringify(cur(i))===before)return false;TC.tg=null;TC.f='fit';const sl=card()[i];const m=cur(i);
 const pDone=sl.k==='promo'&&(PT[m.type]&&PT[m.type].b==='no'||m.b&&TC.pts[i]);
 const more=roV(sl)?false:sl.k==='promo'?!pDone:TC.sh[i]?!!defTarget(i,m):!sl.d&&!!defTarget(i,m);
 if(more){TC.mode=sl.k==='promo'&&m.a&&!TC.pts[i]?'x':'w';/* the first name on the mic turns the sheet to Promo type; a type that needs a second wrestler turns it back */TC.open=true;TC.dealt=1;render();liftTab();center(i)}else{TC.open=false;keepPlace(i,render)}return true}
window.tcMode=function(k){if(k!=='r'){TC.rp=null}TC.mode=k;TC.sel=null;TC.dealt=1;paint();const sb=document.getElementById('tcsb');if(sb)sb.scrollTop=0;liftTab()};
/* v298: the tags under a booked match open the sheet straight to that tab */
window.tcAt=function(i,k){if(locked())return tcAct(i);if(TC.act!==i||k!=='r'){TC.rp=null}const sl=card()[i];if(!sl||!editOk(sl)||!sl.d)return tcAct(i);TC.act=i;TC.sel=null;TC.confirm=null;TC.tg=null;TC.rep=null;TC.f='fit';if(sl.k==='match'&&!roV(sl)&&!TC.sh[i])TC.sh[i]=shapeOf(i,cur(i));TC.mode=k;TC.open=true;TC.dealt=1;render();
 liftTab();center(i)};
window.tcYes=function(){const c=TC.confirm;if(!c)return;TC.confirm=null;if(c.tg&&c.tg.t==='ent')return spAdd(c.i,c.id,true);const before=JSON.stringify(cur(c.i));if(c.tg&&c.tg.t==='swap'){replaceWith(c.i,c.tg.old,c.id,true);TC.rep=null}else play(c.i,c.id,c.tg,true);afterPick(c.i,before)};
window.tcNo=function(){TC.confirm=null;render()};
window.tcRepX=function(){TC.rep=null;TC.dealt=1;render()};
/* a Rumble or ladder field: add an entrant (up to its size), or take one out */
function spAdd(i,id,force){const sl=card()[i];const d=sl&&sl.d;const D=d&&SPK[d.sp];const w=W_(id);if(!D||!w||locked())return;
 if(d.sides.length>=D.size)return toast(`The ${D.n} is full. Tap someone who’s in to take them out.`);
 if(!canJoin(i,id))return;
 if(!force&&usedIn('p',i).has(id)){TC.confirm={i,id,tg:{t:'ent'}};TC.sel=null;render();return}
 const m=clone(d);m.sides.push([id]);if(m.winner>=m.sides.length)m.winner=0;commit(i,m);TC.sel=null;TC.confirm=null;buzz();TC.dealt=1;
 if(m.sides.length>=D.size){TC.mode='v';toast(`The ${D.n} field is set. Now pick the winner.`)}render()}
/* v700: take an entrant out of a Rumble or ladder field (the winner stays the winner) */
function spOut(i,id){const sl=card()[i];if(!sl||!roV(sl)||!isSp(sl.d)||locked())return;const m=clone(sl.d);const W=(m.sides[m.winner]||[])[0];
 m.sides=m.sides.filter(s=>s[0]!==id);const wi=m.sides.findIndex(s=>s[0]===W);m.winner=wi<0?0:wi;delete m.pin;if(m.ri&&(m.ri.t===id))delete m.ri;commit(i,m);buzz();TC.dealt=0;render()}
window.tcRepOut=function(){const i=TC.act;const sl=card()[i];if(!sl||!roV(sl)||!isSp(sl.d)||locked()||!TC.rep)return;const m=clone(sl.d);const W=(m.sides[m.winner]||[])[0];
 m.sides=m.sides.filter(s=>s[0]!==TC.rep);const wi=m.sides.findIndex(s=>s[0]===W);m.winner=wi<0?0:wi;commit(i,m);TC.rep=null;TC.dealt=1;render()};

/* ---------------- touch: drag, flick, tap, hold, swipe off ---------------- */
let PD=null,DR=null,LP=null,SUP=0,MOM=0,AS=0;
const inBook=()=>bookOn()&&!locked();
/* hand cards: drag up to play, sideways to scroll, tap to play here, hold for details (opens when you let go).
   table cards: tap = winner, flick sideways = back to your hand, hold to pick up (then drop on another slot to move it,
   on another wrestler to trade places, or anywhere outside the card to send it back), hold and let go = details. */
const HOLD=260;
document.addEventListener('pointerdown',e=>{if(!inBook()||(e.pointerType==='mouse'&&e.button!==0))return;
 if(e.target.closest('.tccr,.tcwin,.tcpin'))return;const pk=e.pointerType==='mouse'&&e.target.closest('#tcdock [data-tcpick]:not([aria-disabled="true"])');/* a computer drags roster cards straight out of the pick sheet */
 const hc=pk||e.target.closest('#tchand [data-tcw],#tchand .tx');const tc=!hc&&e.target.closest('.tcs [data-tcon]');if(!hc&&!tc)return;
 const el=hc||tc;const h=document.getElementById('tchand');cancelAnimationFrame(MOM);
 PD={el,id:pk?el.dataset.tcpick:el.dataset.tcw,pk:!!pk,x2:el.dataset.tcx,x:e.clientX,y:e.clientY,pid:e.pointerId,hand:!!hc,on:tc?+tc.dataset.tcon:null,sl:h?h.scrollLeft:0,lx:e.clientX,lt:Date.now(),v:0};
 if(tc&&!tableOk(card()[+tc.dataset.tcon]))PD.nd=true;/* v321: a field's entrants are tapped to swap, never dragged */
 clearTimeout(LP);
 if(PD.id&&PD.hand&&!PD.pk)LP=setTimeout(()=>{if(PD){PD.long=true;buzz()}},480);
 if(PD.id&&!PD.hand)LP=setTimeout(()=>{if(!PD)return;buzz();if(PD.nd){PD.long=true;return}startDrag({clientX:PD.x,clientY:PD.y},true)},HOLD)},true);
document.addEventListener('pointermove',e=>{
 if(DR){e.preventDefault();moveDrag(e.clientX,e.clientY);return}
 if(!PD||e.pointerId!==PD.pid)return;const dx=e.clientX-PD.x,dy=e.clientY-PD.y;if(Math.hypot(dx,dy)>8){clearTimeout(LP);PD.long=false}
 /* a mouse just drags: any direction picks the card up (a table card is lifted, as if held) */
 if(e.pointerType==='mouse'){if(PD.nd||PD.scrub)return;if(Math.hypot(dx,dy)>6){e.preventDefault();startDrag(e,!PD.hand)}return}
 if(PD.hand){const h=document.getElementById('tchand');
  if(PD.scrub){e.preventDefault();if(h)h.scrollLeft=PD.sl-dx;const t=Date.now();PD.v=(e.clientX-PD.lx)/Math.max(1,t-PD.lt);PD.lx=e.clientX;PD.lt=t;return}
  if(dy<-8&&Math.abs(dy)>=Math.abs(dx)*.45){startDrag(e);return}
  if(Math.abs(dx)>8)PD.scrub=true}
 else{if(PD.nd){if(Math.hypot(dx,dy)>12)PD=null;return}if(Math.abs(dx)>14&&Math.abs(dx)>Math.abs(dy)){PD.flick=true;startDrag(e)}else if(Math.abs(dy)>12){clearTimeout(LP);PD=null}}},{passive:false});
/* once a card is picked up the page must not scroll under the finger (iOS needs this on touchmove) */
document.addEventListener('touchmove',e=>{if(DR)e.preventDefault()},{passive:false});
document.addEventListener('pointerup',e=>{clearTimeout(LP);if(DR){endDrag(e.clientX,e.clientY);return}if(!PD)return;const p=PD;PD=null;if(p.pk)return;/* a plain click on a pick-sheet card is handled by its click */
 if(p.scrub){SUP=Date.now();let v=p.v*16;const h=document.getElementById('tchand');const step=()=>{if(Math.abs(v)<.4||!h)return;h.scrollLeft-=v;TC.sx=h.scrollLeft;v*=.93;MOM=requestAnimationFrame(step)};MOM=requestAnimationFrame(step);return}
 if(Date.now()-SUP<300)return;SUP=Date.now();
 if(p.long&&p.id)return showW(p.id);
 if(p.hand)tapHand(p);else sheetRep(p.on,p.id)});
document.addEventListener('pointercancel',()=>{clearTimeout(LP);PD=null;if(DR){const d=DR;cleanup();if(d.on!=null&&d.flick&&Math.abs(d.lx-d.x)>12){SUP=Date.now();takeOff(d.on,d.id)}else render()}});
document.addEventListener('click',e=>{if(!on())return;if((Date.now()-SUP<350||(typeof DG_SUP!=='undefined'&&Date.now()<DG_SUP))&&e.target.closest&&e.target.closest('#tcdock,.tcs')&&(!e.target.closest('button')||e.target.closest('.tcpull'))){e.stopPropagation();e.preventDefault();return}
 if(!inBook())return;const cr=e.target.closest&&e.target.closest('[data-tccr]');if(cr){e.stopPropagation();e.preventDefault();if(cr.disabled)return;const [ci,si]=cr.dataset.tccr.split(':').map(Number);crownSide(ci,si);return}
 const pn=e.target.closest&&e.target.closest('[data-tcpin]');if(pn){e.stopPropagation();e.preventDefault();if(pn.disabled)return;const [ci,id]=pn.dataset.tcpin.split('|');pinPick(+ci,id);return}
 const tm=e.target.closest&&e.target.closest('[data-tcm]');if(tm){e.stopPropagation();e.preventDefault();const [ti,tk]=tm.dataset.tcm.split('|');tcAt(+ti,tk);return}
 const pk=e.target.closest&&e.target.closest('#tcdock [data-tcpick]');if(pk){e.stopPropagation();e.preventDefault();if(pk.dataset.no)return toast(pk.dataset.no+'.');sheetPick(pk.dataset.tcpick);return}
 const px=e.target.closest&&e.target.closest('#tcdock [data-tcx]');if(px){e.stopPropagation();e.preventDefault();applyX(TC.act,px.dataset.tcx);return}
 const d=e.target.closest&&e.target.closest('.tcdrop');if(d){e.stopPropagation();const t=JSON.parse(d.dataset.tct);const tg=Object.assign({},t);delete tg.s;sheetAt(t.s,tg);return}
 const s=e.target.closest&&e.target.closest('.tcs');if(s&&!e.target.closest('[data-tcon],button,.tcdrop')){tcAct(+s.dataset.tcs)}},true);
document.addEventListener('keydown',e=>{if(!inBook())return;if(e.key==='Escape'&&TC.open){tcShut();return}if(e.key!=='Enter'&&e.key!==' ')return;
 const sk=e.target.closest&&e.target.closest('#tcdock [data-tcpick],#tcdock [data-tcx],.tcdrop');if(sk){e.preventDefault();sk.click();return}const c=e.target.closest&&e.target.closest('#tchand [data-tcw],#tchand .tx,.tcs [data-tcon]');if(!c)return;e.preventDefault();
 if(c.closest('#tchand'))tapHand({el:c,id:c.dataset.tcw,x2:c.dataset.tcx});else sheetRep(+c.dataset.tcon,c.dataset.tcw)});
document.addEventListener('contextmenu',e=>{if(on()&&e.target.closest&&e.target.closest('.tkc,.tx'))e.preventDefault()});
function tapHand(p){const i=TC.act;if(p.x2)return applyX(i,p.x2);
 if(TC.sel===p.id){TC.sel=null;return render()}
 const m=cur(i);const t=targets(i,m);if(!t.length)return toast(`${slotLab(i)} is full. Drop a card on someone to swap them, or pick another slot.`);
 const d=defTarget(i,m);if(d)return play(i,p.id,d);TC.sel=p.id;render();toast('Pick a space: a partner or a third.')}
function startDrag(e,held){const p=PD;PD=null;clearTimeout(LP);if(!p||!document.body.contains(p.el))return;const r=p.el.getBoundingClientRect();
 const g=p.el.cloneNode(true);g.classList.add('tcghost');g.classList.remove('sel','deal');g.querySelectorAll('.tcw').forEach(x=>x.remove());const Z=window.pageZ?pageZ():1;g.style.width=r.width/Z+'px';g.style.height=r.height/Z+'px';g.style.left=r.left/Z+'px';g.style.top=r.top/Z+'px';document.body.appendChild(g);
 p.el.style.opacity='.25';if(!p.x2){if(p.hand)TC.sel=p.id;document.querySelectorAll('.tcs').forEach(x=>x.classList.add('drag-ok'));document.querySelectorAll('.tcs.act .tcdrop').forEach(x=>x.classList.add('live'))}
 DR=Object.assign(p,{g,held:!!held,ox:p.x-r.left,oy:p.y-r.top,lx:e.clientX,ly:e.clientY,lt:Date.now(),vy:0,vx:0});document.body.classList.add('tcdragging');moveDrag(e.clientX,e.clientY);autoScroll()}
function moveDrag(x,y){const t=Date.now(),dt=Math.max(1,t-DR.lt);DR.vy=(y-DR.ly)/dt;DR.vx=(x-DR.lx)/dt;DR.lx=x;DR.ly=y;DR.lt=t;
 const Z=window.pageZ?pageZ():1;DR.g.style.transform=`translate(${(x-DR.ox)/Z-parseFloat(DR.g.style.left)}px,${(y-DR.oy)/Z-parseFloat(DR.g.style.top)}px) rotate(-4deg) scale(1.06)`;clearOver();const h=hit(x,y);if(h)h.classList.add('over')}
/* what's under the finger: a card already on the table, an open space, a slot or a slot chip */
function hit(x,y){const el=document.elementFromPoint(x,y);if(!el)return null;if(DR.x2)return el.closest('.tcs.act');
 const c=el.closest('.tcs [data-tcon]');if(c&&c!==DR.el&&!(DR.on!=null&&+c.dataset.tcon===DR.on&&c.dataset.tcw===DR.id))return c;
 const d=el.closest('.tcdrop');if(d)return d;return el.closest('.tcs,[data-tcpk]')}
function clearOver(){document.querySelectorAll('.tcs.over,.tcdrop.over,[data-tcpk].over,.tcs [data-tcon].over').forEach(x=>x.classList.remove('over'))}
function cleanup(){cancelAnimationFrame(AS);clearOver();if(DR){DR.g.remove();DR.el.style.opacity=''}DR=null;document.body.classList.remove('tcdragging');document.querySelectorAll('.drag-ok').forEach(x=>x.classList.remove('drag-ok'))}
function autoScroll(){cancelAnimationFrame(AS);const step=()=>{if(!DR)return;const y=DR.ly;const dock=document.getElementById('tcdock');const top=dock?dock.getBoundingClientRect().top:innerHeight;const hd=document.querySelector('header.top');const ht=hd?hd.getBoundingClientRect().bottom:0;
 let v=0;if(y<ht+80)v=-Math.min(18,(ht+80-y)/5);else if((DR.vy>.05||!DR.hand)&&y>top-70&&y<top+40)v=Math.min(14,(y-(top-70))/4);
 if(v){window.scrollBy(0,v);clearOver();const h=hit(DR.lx,DR.ly);if(h)h.classList.add('over')}AS=requestAnimationFrame(step)};AS=requestAnimationFrame(step)}
/* put one wrestler where another stands (the other goes back to your hand, or trades places if they came from the table) */
function swapM(i,oldId,newId){const sl=card()[i];const m=clone(cur(i));if(sl.k==='promo'){if(m.a===oldId)m.a=newId;else if(m.b===oldId)m.b=newId}else{m.sides=m.sides.map(s=>s.map(x=>x===oldId?newId:x));if(m.ri&&m.ri.t===oldId)delete m.ri}return m}
function canJoin(j,id,ignore){const w=W_(id);const sl=card()[j];if(w&&w.own!=='p'){toast(`${w.name} isn't on your roster.`);return false}if(idsOf(j).filter(x=>x!==ignore).includes(id)){toast(`${w.name} is already in that ${sl.k==='promo'?'segment':'match'}.`);return false}
 if(sl.k==='match'){if(fullIn('p',j).has(id)&&!idsOf(j).includes(id)){toast(`${w.name} can't take another match tonight — ${DD_MAX} is the limit.`);return false}}
 else{const pm=cur(j),no=(ignore?pm.a===ignore:!pm.a)?promoNo(pm.type,id,j,card()):'';if(no){toast(`${w.name} can't hold a ${PT[pm.type].n} here. ${no}.`);return false}
  const other=idsOf(j).find(x=>x!==ignore);if(other&&promoPairBooked(other,id,j)){toast(`${w.name} and ${W_(other).name} already share a promo tonight.`);return false}}
 return true}
function moveTable(i,id,j){/* a card leaves slot i for slot j's next open space */
 const mj=cur(j);const tg=defTarget(j,mj);if(!tg){render();return toast(`${slotLab(j)} is full — drop on someone to swap them.`)}
 if(!canJoin(j,id)){render();return}
 const mi=clone(cur(i));const si=card()[i];if(si.k==='promo'){if(mi.a===id){mi.a=mi.b||'';mi.b=''}else if(mi.b===id)mi.b=''}else{mi.sides=mi.sides.map(s=>s.filter(x=>x!==id))}
 commit(i,mi);TC.act=j;TC.open=true;play(j,id,tg,true);0}
function tradeTable(i,id,j,other){/* two cards on the table trade places */
 if(i===j){const m=clone(cur(i));const sl=card()[i];if(sl.k==='promo'){const no=promoNo(m.type,m.b,i,card());if(no){render();return toast(`${W_(m.b).name} can't hold a ${PT[m.type].n} here. ${no}.`)}const a=m.a;m.a=m.b;m.b=a}else m.sides=m.sides.map(s=>s.map(x=>x===id?other:x===other?id:x));commit(i,m);buzz();render();return 0}
 if(!canJoin(j,id,other)||!canJoin(i,other,id)){render();return}
 commit(i,swapM(i,id,other));commit(j,swapM(j,other,id));buzz();TC.dealt=1;render();0}
function replaceWith(j,other,id,force){/* a card from your hand takes someone's place; they go back to your hand */
 if(!canJoin(j,id,other)){render();return}
 if(!force&&card()[j].k==='match'&&usedIn('p',j).has(id)){TC.confirm={i:j,id,tg:{t:'swap',old:other}};TC.sel=null;render();return}
 commit(j,swapM(j,other,id));TC.act=j;TC.open=true;TC.sel=null;TC.confirm=null;buzz();TC.dealt=1;render();land(j,id);0}
function endDrag(x,y){const t=hit(x,y);const d=DR;cleanup();SUP=Date.now();
 if(d.x2){if(t||d.vy<-.5)applyX(TC.act,d.x2);else render();return}
 const moved=Math.hypot(x-d.x,y-d.y);
 if(d.on!=null){
  if(d.held&&moved<12)return showW(d.id);
  if(t&&t.dataset&&t.dataset.tcon!=null)return tradeTable(d.on,d.id,+t.dataset.tcon,t.dataset.tcw);
  if(t&&t.classList.contains('tcdrop')){const tg=JSON.parse(t.dataset.tct);if(tg.s!==d.on)return moveTable(d.on,d.id,tg.s)}
  const j=t?(t.dataset.tcpk!=null?+t.dataset.tcpk:t.dataset.tcs!=null?+t.dataset.tcs:null):null;
  if(j!=null&&j!==d.on){const sl=card()[j];if(!tableOk(sl)){render();return toast(`${slotLab(j)} is a special match — tap it to book it.`)}return moveTable(d.on,d.id,j)}
  if(j===d.on&&!(d.flick&&(Math.abs(d.vx)>.4||Math.abs(x-d.x)>90))){render();return}
  return takeOff(d.on,d.id)}
 if(t&&t.dataset&&t.dataset.tcon!=null)return replaceWith(+t.dataset.tcon,t.dataset.tcw,d.id);
 if(t&&t.classList.contains('tcdrop')){const tg=JSON.parse(t.dataset.tct);if(tg.s!==TC.act){TC.act=tg.s}play(tg.s,d.id,tg);return}
 const j=t?(t.dataset.tcpk!=null?+t.dataset.tcpk:t.dataset.tcs!=null?+t.dataset.tcs:null):null;
 if(j!=null){const sl=card()[j];if(!tableOk(sl)){TC.sel=null;render();return toast(`${slotLab(j)} is a special match — tap it to book it.`)}
  if(j!==TC.act){TC.act=j;TC.mode='w';TC.open=true}const m=cur(j);const df=defTarget(j,m);if(df)return play(j,d.id,df);if(targets(j,m).length){TC.sel=d.id;render();return toast('Drop it on + to add a partner or a third.')}TC.sel=null;render();return toast(`${slotLab(j)} is full — drop it on someone to swap them.`)}
 if(!d.pk&&(d.vy<-.45||(d.y-y)>90)){const m=cur(TC.act);const df=defTarget(TC.act,m);if(df)return play(TC.act,d.id,df)}
 TC.sel=null;render()}

/* swipe the hand up to open it, down to put it away */
{let y0=null,x0=0,pid=null;
 document.addEventListener('pointerdown',e=>{if(!inBook()||e.pointerType==='touch')return;const z=e.target.closest&&e.target.closest('#tcdock .tcpull,#tcdock .tcsh');if(!z)return;y0=e.clientY;x0=e.clientX;pid=e.pointerId},true);
 document.addEventListener('pointerup',e=>{if(y0===null||e.pointerId!==pid)return;const dy=e.clientY-y0,dx=e.clientX-x0;y0=null;if(Math.abs(dy)<36||Math.abs(dy)<Math.abs(dx))return;
  SUP=Date.now();if(!TC.open)return;if(dy<0){if(!TC.big)tcBig(true)}else if(TC.big)tcBig(false);else tcShut()},true);
 document.addEventListener('pointercancel',()=>{y0=null},true)}
/* v332: the sheet moves with transform only (no layout work per frame, so no jitter). It's always full height; at normal
   size it simply sits lower. On phones the cards don't scroll at normal size, so a drag can never be split between the
   sheet and the list: drag up to lift the sheet, then the cards scroll once it's full. Drag down from the top of the cards
   to lower it, and from normal size slide it away to close. */
{let g=null,LOCK=null,SCO=null;const EASE='cubic-bezier(.2,.8,.2,1)';
 /* v333: while the sheet is moving, or sitting at normal size on a phone, the cards stay put — iOS was sliding the list
    along with the sheet, which read as jitter */
 const COARSE=matchMedia('(hover:none) and (pointer:coarse)');
 document.addEventListener('scroll',e=>{const t=e.target;if(!t||t.id!=='tcsb'||!TC.open)return;
  if(LOCK!=null){if(t.scrollTop!==LOCK)t.scrollTop=LOCK}else if(!TC.big&&COARSE.matches&&t.scrollTop!==0&&!t.dataset.lowering)t.scrollTop=0},true);
 const dk=()=>document.getElementById('tcdock'),sb=()=>document.getElementById('tcsb');
 const offN=d=>Math.max(0,d.offsetHeight-Math.min(innerHeight*.66,600));
 const scrim=(o,t)=>{if(o===SCO&&!t)return;SCO=o;const sc=document.querySelector('.tcscrim');if(sc){sc.style.transition=t||'none';sc.style.opacity=o}};
 function settle(d,big){d.style.transition=`transform .38s ${EASE}`;d.style.transform='';scrim('','opacity .36s');window.tcBig(big,true);
  setTimeout(()=>{if(d.isConnected){d.style.transition='';d.classList.remove('drag')}},380)}
 document.addEventListener('touchstart',e=>{g=null;if(!TC.open||e.touches.length!==1)return;const t=e.target;if(!t.closest||!t.closest('#tcdock'))return;
  if(t.closest('[data-noflick],input,select,textarea'))return;
  /* v336: chip rows (match shape, filters, tabs) used to be skipped, so a downward swipe there fell through to the page */
  const zone=t.closest('#tcsb')?'body':t.closest('.tcsc,.tcshc')?'chips':'head';
  /* v337: a swipe while the sheet is still sliding in: finish the slide-in so the drag isn't hidden behind it */
  {const d0=dk();if(d0&&d0.classList.contains('enter')){d0.classList.remove('enter');const sc=document.querySelector('.tcscrim.enter');if(sc)sc.classList.remove('enter')}}const d=dk();if(!d)return;
  if(zone==='body'&&TC.big&&sb()&&sb().scrollTop>0)return; /* mid-list: let the cards scroll */
  const y=e.touches[0].clientY;let cur=TC.big?0:offN(d);try{const m=new DOMMatrix(getComputedStyle(d).transform);if(isFinite(m.m42))cur=m.m42}catch(_){}
  const l=sb();g={zone,y0:y,x0:e.touches[0].clientX,on:offN(d),big:TC.big,mode:null,pts:[[e.timeStamp,y]],off:cur,cur,st:l?l.scrollTop:0}},{passive:true,capture:true});
 document.addEventListener('touchmove',e=>{if(!g||!TC.open)return;const y=e.touches[0].clientY,dy=y-g.y0,dx=e.touches[0].clientX-g.x0;const d=dk();if(!d){g=null;return}
  if(!g.mode){
   /* v337: at full size, don't claim the touch until we know which way it's going. The first move is often only a
      pixel or two, and claiming it killed the list scroll for that whole swipe — why the first scroll never registered */
   if(g.zone==='body'&&g.big){if(Math.abs(dy)<3&&Math.abs(dx)<3)return;if(dy<0){g=null;return}} /* pushing up: that's a scroll */
   if(Math.abs(dx)>7&&Math.abs(dx)>Math.abs(dy)){g=null;return}
   if(g.zone==='chips'&&Math.abs(dy)<6)return;                /* chip rows: wait to see if it's a sideways scroll */
   e.preventDefault();if(Math.abs(dy)<5)return;               /* claim the gesture from the first move so iOS never starts a scroll */
   g.mode='drag';g.y0=y;d.style.transition='none';d.classList.add('drag');LOCK=g.st;return}
  e.preventDefault();g.pts.push([e.timeStamp,y]);if(g.pts.length>6)g.pts.shift();
  let off=g.cur+dy;if(off<0)off=Math.max(-28,off*.15);if(g.big&&off>g.on)off=g.on+(off-g.on)*.5;
  g.off=off;d.style.transform=`translateY(${off}px)`;scrim(off>g.on?String(Math.max(0,1-(off-g.on)/320)):'')},{passive:false,capture:true});
 const end=()=>{const G=g;g=null;LOCK=null;if(!G||G.mode!=='drag'||!TC.open)return;const d=dk();if(!d)return;SUP=Date.now();
  const p=G.pts,a=p[0],z=p[p.length-1],dt=Math.max(16,z[0]-a[0]),v=(z[1]-a[1])/dt; /* px per ms, + is down */
  if(!G.big&&(G.off-G.on>110||(v>.6&&G.off-G.on>24))){d.style.transition='transform .24s cubic-bezier(.4,0,1,1)';d.style.transform='translateY(100%)';scrim('0','opacity .24s');setTimeout(()=>tcClose(),230);return}
  if(G.big)settle(d,!(G.off>80||v>.45));else settle(d,(G.on-G.off)>60||v<-.45)};
 document.addEventListener('touchmove',e=>{if(TC.open&&e.target&&e.target.classList&&e.target.classList.contains('tcscrim'))e.preventDefault()},{passive:false,capture:true});
 document.addEventListener('touchend',end,{passive:true,capture:true});document.addEventListener('touchcancel',end,{passive:true,capture:true})}
/* ---------------- hooks ---------------- */
/* v336: uploaded photos are saved as long text (data URLs). Every redraw pasted all of that text back into the page and
   the phone re-read and re-unpacked each photo. Hand the page a short blob link per photo instead — made once, reused on
   every redraw, so the phone keeps the unpacked picture. The saved photo itself is untouched. */
{const BL={};const blobOf=(id,src)=>{const e=BL[id];if(e&&e.s===src)return e.u;
  try{const c=src.indexOf(',');const meta=src.slice(5,c);if(!/;base64$/.test(meta))return src;const b=atob(src.slice(c+1));const a=new Uint8Array(b.length);for(let k=0;k<b.length;k++)a[k]=b.charCodeAt(k);
   const u=URL.createObjectURL(new Blob([a],{type:meta.split(';')[0]||'image/jpeg'}));if(e)setTimeout(()=>{try{URL.revokeObjectURL(e.u)}catch(_){}},8000);BL[id]={s:src,u};return u}catch(_){return src}};
 /* v612: portrait() asks for the short link directly, instead of writing out the whole photo and swapping it here — on the
    All Stars draft board that swap was most of the time a redraw took */
 window.photoSrc=pk=>{const src=IMG[pk];return src&&typeof src==='string'&&src.startsWith('data:')?blobOf(pk,src):src};
 if(typeof portrait==='function'&&typeof IMG!=='undefined'){hookStep('portrait','cards.js',{around(p0,...args){let [w]=args;const h=p0.apply(this,args);
  try{const pk=w&&(typeof phKey==='function'?phKey(w):w.id);const src=pk&&IMG[pk];if(src&&typeof src==='string'&&src.startsWith('data:')&&h.indexOf(src)>=0)return h.replace(`src="${src}"`,`src="${blobOf(pk,src)}" decoding="async"`)}catch(_){}return h}})}}
if(typeof go==='function'){hookStep('go','cards.js',{before(ctx,t){if(t==='book'&&tab!=='book'){TC.open=false;TC.sel=null}}})}
/* the Book screen's order above the card: the checklist (with the belts to crown under it), then Tonight's card, then
   Suggest the rest right above the slots. A computer re-lays these out in its own columns (desk.js). */
function attnDown(){if(!S||S.phase!=='season'||typeof tab==='undefined'||tab!=='book')return;const m=document.querySelector('#app main');if(!m)return;
 const rd=m.querySelector(':scope>.rord');if(!rd)return;let hd=rd.previousElementSibling;while(hd&&hd.matches('.bkacts'))hd=hd.previousElementSibling;
 const a=m.querySelector(':scope>.card.attn');if(a&&hd&&hd.parentElement===m){m.insertBefore(a,m.querySelector(':scope>.fb-book')||hd);const cw=[...m.querySelectorAll(':scope>.card.warn')].find(w=>/crown/i.test(w.textContent));if(cw)a.after(cw)}
 const ac=m.querySelector(':scope>.row.bkacts');if(ac&&rd.previousElementSibling!==ac)m.insertBefore(ac,rd)}
/* Home (v280): tonight's headliners fanned out on the poster */
function homeDeco(){if(!on()||!S||S.phase!=='season'||typeof tab==='undefined'||tab!=='home')return;const m=document.querySelector('#app main');if(!m||m.querySelector('.tchome'))return;
 const pc=m.querySelector('.card.showcard:not(.compact)');if(!pc)return;const mine=ownList('p');
 let ids=[];try{const c=card();const mi=mainMi(c);const d=c[mi]&&c[mi].d;if(d&&d.sides)ids=d.sides.flat()}catch(e){}
 ids=ids.filter(id=>W_(id)).slice(0,3);if(ids.length<3)mine.filter(w=>!w.inj&&!ids.includes(w.id)).sort((a,b)=>b.pop-a.pop).slice(0,3-ids.length).forEach(w=>ids.push(w.id));
 if(ids.length){const f=document.createElement('div');f.className='tcfan tchome';f.innerHTML=ids.map(id=>tcCard(W_(id),{noWear:true,attr:`onclick="showW('${id}')"`})).join('');const b=pc.querySelector(':scope>.btn');if(b)b.before(f);else pc.appendChild(f)}
}

/* ---------------- menus as cards (v284): saved games show cards ---------------- */
hookStep('render','cards: card table and Home',{before(){const b=document.getElementById('tcsb');TC.sbOld=b;TC.sbTop=b?b.scrollTop:0},after(){try{decorate()}catch(e){console.error('cards',e)}try{attnDown()}catch(e){}try{homeDeco()}catch(e){console.error('cards home',e)}}});
/* a new week or a new game starts a fresh table */
if(typeof suggestFill==='function'){hookStep('suggestFill','cards.js',{before(ctx){TC.dr={};}})}
if(typeof clearCard==='function'){hookStep('clearCard','cards.js',{before(ctx){TC.dr={};}})}
/* v614: a match's chosen shape (Singles, Tag…) is kept by slot number, so it has to travel with the match when the running
   order changes — otherwise the spot kept its old shape and a singles match swapped into a tag match's spot laid out as a tag.
   v751: so does everything else the table keeps by slot number: a half-built segment (TC.dr), a promo's type pick (TC.pts)
   and the open slot (TC.act). A half-built promo left behind in a match's spot broke the whole table. */
const SLOT_KEYS=['sh','dr','pts'];
function slotKeep(){const o={act:TC.act};SLOT_KEYS.forEach(k=>o[k]=Object.assign({},TC[k]));return o}
function slotBack(o){TC.act=o.act;SLOT_KEYS.forEach(k=>{TC[k]={};Object.assign(TC[k],o[k])})}
if(typeof slotSwap==='function'){hookStep('slotSwap','cards.js: shapes follow their match',{after(ctx,ok,i,j){if(!ok)return;
 SLOT_KEYS.forEach(k=>{const o=TC[k],a=o[i],b=o[j];delete o[i];delete o[j];if(b!=null)o[i]=b;if(a!=null)o[j]=a});
 if(TC.act===i)TC.act=j;else if(TC.act===j)TC.act=i}})}
if(typeof slotMove==='function'){hookStep('slotMove','cards.js: shapes follow their match',{around(prev,...args){const snap=slotKeep();let r;try{r=prev.apply(this,args)}finally{if(args[2]||!r)slotBack(snap)}return r}})}
/* the full editors hand the slot back to the table when they close */

/* ---------------- the office line: a stack of cards ---------------- */
function lineDeck(){if(!on())return;const m=document.querySelector('#modal .sbody');if(!m||!m.querySelector('.ibx-k')||m.dataset.tcl)return;m.dataset.tcl='1';
 const box=document.querySelector('#modal .sheet')||m;box.classList.add('tcline');let n=0;try{n=inboxList().length}catch(e){}if(n>1)box.classList.add(n>2?'tcb2':'tcb1');
 /* whoever is at the door becomes their card, on top of the stack */
 let cu=null;try{cu=typeof inboxCur==='function'?inboxCur():null}catch(e){}
 const ids=[cu&&cu.w,cu&&(cu.w2||cu.pic2)].filter(id=>id&&W_(id));
 if(ids.length){const hd=document.createElement('div');hd.className='tclh';
  hd.innerHTML=`<div class="tclc">${ids.map(id=>tcCard(W_(id),{cls:'tcsm'})).join('')}</div><div class="tclt"><span class="tclk">${esc((cu.kick||'').replace(/^[^A-Za-z]+/,''))}</span><b>${esc(cu.head||'')}</b></div>`;
  const k=m.querySelector('.ibx-k');const q=m.querySelector('.ibx-q');(q||k).after(hd);
  /* the card and its headline replace the page's own avatar row and title */
  m.querySelectorAll(':scope>.h.mhd, :scope>.duo').forEach(x=>x.style.display='none')}
 else if(cu&&cu.k==='tape'){const nmEl=m.querySelector('.brow b, .scene b');const nm=nmEl?nmEl.textContent.replace(/^[^A-Za-z]+/,'').trim():'';
  const hd=document.createElement('div');hd.className='tclh';
  /* the prospect's own card, face down: a tap turns it over to show what they look like */
  const pw=(S.tapes||[]).map(t=>t.w).find(w=>w&&nmEl&&nmEl.textContent.includes(w.name));
  const card=pw?tcCard(pw,{noWear:true,tab:'Prospect',tabc:'must',cls:'tcdown'}):'';
  hd.innerHTML=`<div class="tclc">${card}</div><div class="tclt"><span class="tclk">A tape on your desk</span><b>${nm?'Someone sent a tape':'A tape landed'}</b></div>`;
  const k=m.querySelector('.ibx-k');const q=m.querySelector('.ibx-q');(q||k).after(hd);m.querySelectorAll(':scope>.h.mhd').forEach(x=>x.style.display='none');
  const c=hd.querySelector('.tcdown');if(c){c.removeAttribute('data-tcw');const lab=c.getAttribute('aria-label');c.setAttribute('aria-label','Watch the tape');c.insertAdjacentHTML('beforeend','<div class="tcback">TK<small>Tap to watch</small></div>');
  /* the picture beside their details would give the card away */
  const rp=m.querySelector('.haspr .fav.prf');if(rp)rp.style.display='none';
  const flip=()=>{if(c.classList.contains('up'))return;c.classList.add('up');c.setAttribute('aria-label',lab);buzz();const b=hd.querySelector('.tclt b');if(b&&nm)b.textContent=nm};c.addEventListener('click',flip);c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip()}})}}
 /* the rest of the line: face-down cards */
 const q=m.querySelector('.ibx-q');if(q){q.classList.add('tcq');if(n>1)q.insertAdjacentHTML('beforeend',`<span class="tcqn">${n-1} more waiting</span>`)}
 /* two answers: swipe right for the first, left for the second */
 const btns=[...m.querySelectorAll('.scene button, .brow button, .choice')].filter(b=>!b.disabled&&b.offsetParent!==null&&!/later|back|close/i.test(b.textContent));
 if(btns.length!==2)return;const [yes,no]=btns;
 box.insertAdjacentHTML('beforeend',`<div class="tcstamp y">${esc(yes.textContent.trim().slice(0,24))}</div><div class="tcstamp n">${esc(no.textContent.trim().slice(0,24))}</div>`);
 if(hintN()<3)m.insertAdjacentHTML('beforeend','<p class="muted tiny center tcswh">Swipe the card right or left to answer, or tap a button.</p>');
 let x0=null,y0=0,dx=0,pid=null,go=false;
 box.addEventListener('pointerdown',e=>{if(e.target.closest('button,a,input,details,summary,select'))return;x0=e.clientX;y0=e.clientY;dx=0;pid=e.pointerId;go=false});
 box.addEventListener('pointermove',e=>{if(x0===null||e.pointerId!==pid)return;dx=e.clientX-x0;const dy=e.clientY-y0;if(!go){if(Math.abs(dx)>14&&Math.abs(dx)>Math.abs(dy)*1.3)go=true;else{if(Math.abs(dy)>14)x0=null;return}}
  box.style.transition='none';box.style.transform=`translateX(${dx}px) rotate(${dx/26}deg)`;const sy=box.querySelector('.tcstamp.y'),sn=box.querySelector('.tcstamp.n');if(sy)sy.style.opacity=Math.max(0,dx/110);if(sn)sn.style.opacity=Math.max(0,-dx/110)});
 const end=()=>{if(x0===null)return;x0=null;box.style.transition='';if(!go)return;
  if(Math.abs(dx)>110){box.style.transform=`translateX(${dx>0?520:-520}px) rotate(${dx>0?16:-16}deg)`;box.style.opacity='0';buzz();setTimeout(()=>{box.style.transform='';box.style.opacity='';(dx>0?yes:no).click()},230)}
  else{box.style.transform='';box.querySelectorAll('.tcstamp').forEach(s=>s.style.opacity=0)}};
 box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end)}

const mo=new MutationObserver(()=>{try{lineDeck()}catch(e){}});
function watch(){const m=document.getElementById('modal');if(m)mo.observe(m,{childList:true,subtree:true});else setTimeout(watch,300)}
watch();


/* ---------------- styles ---------------- */
const css=document.createElement('style');css.textContent=`
html.tcards .tkc{--w:92px;position:relative;flex:none;width:var(--w);aspect-ratio:5/7;max-width:100%;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;transition:transform .3s cubic-bezier(.2,.9,.3,1.2),opacity .2s;cursor:pointer}
/* Full bleed: the selection ring overlays the portrait without changing its crop. The name underline carries alignment even when picked or when stats hide. A quiet upper-edge light and contact shadow lift the card without a visible frame. */
.tkc{--side:#68b9ff;--card-lift:0 2px 3px rgba(0,0,0,.85),0 6px 14px rgba(0,0,0,.72)}.tkc.hl{--side:#f36a5c}html.tcards .tkc:is(.sel,.tcghost) .tcf::after{content:"";position:absolute;inset:0;z-index:8;border-radius:inherit;box-shadow:inset 0 0 0 max(2px,calc(var(--w)*.028)) var(--gold);pointer-events:none}
.tkc .tcf{position:absolute;inset:0;overflow:hidden;border-radius:calc(var(--w)*.055);background:#101116 var(--cardbg) center/cover;box-shadow:0 -1px 1px rgba(244,241,234,.17),var(--card-lift)}
.tkc .tcg{position:absolute;right:-6px;top:13%;font:900 italic calc(var(--w)*.62)/.8 'BC',Impact,sans-serif;letter-spacing:-.04em;color:rgba(242,193,78,.13);pointer-events:none}
.tkc .tcp{position:absolute;inset:0}.tkc .tcp img,.tkc .tcp svg{width:100%;height:100%;object-fit:cover;object-position:50% 18%;display:block}
.tkc .tcf.ph::after{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(0,0,0,.45),transparent 28%,transparent 50%,rgba(0,0,0,.88) 90%)}
.tkc .tkst{display:flex;align-items:baseline;gap:calc(var(--w)*.075);margin:calc(var(--w)*.02) 0 0;white-space:nowrap;position:relative;text-shadow:0 1px 0 #000,0 0 6px rgba(0,0,0,.9)}
.tkc .tkst::before{content:"";position:absolute;left:-12px;right:-6px;top:-4px;bottom:-4px;z-index:-1;background:linear-gradient(90deg,rgba(0,0,0,.62),rgba(0,0,0,.5) 75%,rgba(0,0,0,0));filter:blur(4px);pointer-events:none}
.tkc .tkst span{flex:none;display:inline-flex;align-items:baseline}
.tkc .tkst i{order:1;font:900 italic calc(var(--w)*.085)/1 'BC',sans-serif;color:#d8d4cc;margin-right:2px}
.tkc .tkst b{order:2;font:800 italic calc(var(--w)*.13)/1 'BC',sans-serif;color:#fff}
.tkc .tkst .hi b{font-weight:900;font-size:calc(var(--w)*.145)}
.tkc .tkst.lit span{opacity:.55}.tkc .tkst.lit b{font-size:calc(var(--w)*.12)}.tkc .tkst.lit i{color:#8f8c86}
.tkc .tkst.lit .on{opacity:1}.tkc .tkst.lit .on b{font-weight:900;font-size:calc(var(--w)*.16)}.tkc .tkst.lit .on i{color:#fff}
.tkc .tkst+.tcc{margin-top:calc(var(--w)*.025)}.tkc .tcc{text-shadow:0 1px 0 #000,0 0 6px rgba(0,0,0,.9)}
.tcs .tcmat.many .tkc .tkst,.tlrow .tkc .tkst,.twcd .tkc .tkst{display:none}
.tkc .tct{position:absolute;left:5px;top:6px;z-index:3;max-width:calc(100% - 5px);font:800 italic calc(var(--w)*.105)/1.15 'BC',sans-serif;letter-spacing:.04em;text-transform:uppercase;padding:2px 10px 2px 6px;background:#1e1e22;color:var(--text);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.tkc .tct.must{background:var(--gold);color:#111}.tkc .tct.feud{background:var(--red);color:#fff}.tkc .tct.hot{background:#22382a;color:var(--good)}.tkc .tct.rub{background:#2a2a40;color:#b9b6ff}.tkc .tct.gold{background:#2c2410;color:var(--gold2)}.tkc .tct.stale{background:#3a2c14;color:#f0b25a}
.tkc .tcgo{position:absolute;right:5px;top:0;height:calc(var(--w)*.2);min-height:13px;display:flex;align-items:center;gap:2px;padding:0 calc(var(--w)*.04);background:#000;box-shadow:inset 0 0 0 1px var(--gold3);color:var(--gold2);font:800 calc(var(--w)*.12)/1 'BC',sans-serif;letter-spacing:.02em;white-space:nowrap}.tkc .tcgo.on{color:var(--good);box-shadow:inset 0 0 0 1px currentColor}.tkc .tct.tgoal{background:#111;color:var(--gold2)}
.tkc .tcb{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:0 5px 6px 9px}
.tkc .tcn{display:block;font:900 italic calc(var(--w)*.15)/.92 'BC',sans-serif;text-transform:uppercase;letter-spacing:.005em;text-wrap:balance;overflow-wrap:anywhere;text-shadow:0 1px 0 #000}.tkc .tcn.ln{font-size:calc(var(--w)*.135)}.tkc .tcn.xl{font-size:calc(var(--w)*.09)}
.tkc .tcc{display:block;margin-top:3px;font:700 calc(var(--w)*.11)/1 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--good)}.tkc .tcc.t{color:var(--gold)}.tkc .tcc.n{color:var(--mut)}.tkc .hlb{position:absolute;right:calc(var(--w)*.05);top:0;z-index:3;width:calc(var(--w)*.2);height:calc(var(--w)*.25);display:flex;align-items:center;justify-content:center;background:var(--gold)}.hlb svg{width:84%;height:88%;display:block}.hlb rect{fill:rgba(20,15,2,.28)}.hlb .on{fill:#140f02}.tcmini .hlb,.tlrow .tkc .hlb,.twcd .tkc .hlb{display:none}.tkc.hln .tct{max-width:calc(100% - var(--w)*.27 - 5px)}.tkc.hln .tcnew{top:calc(var(--w)*.25 + 5px)}.tkc .tcc.b{color:var(--bad)}
.tkc.ch .tcb{padding-bottom:calc(var(--w)*.2)}
.tkc .tcbelt{position:absolute;left:5px;right:0;bottom:0;height:calc(var(--w)*.17);display:flex;align-items:center;padding-left:5px;font:900 italic calc(var(--w)*.1)/1 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#140f02;background:linear-gradient(90deg,var(--gold3),var(--gold),var(--gold3));white-space:nowrap;overflow:hidden}
/* ---- the fixed zones (fzCard) ---- */
.fz .tcf.ph::after,.fz .tkst::before{display:none}
.tkc.fz .tcb{--row:max(calc(var(--w)*.1),9px);text-align:left;background:#0c0d10;padding:calc(var(--w)*.025) calc(var(--w)*.058) calc(var(--w)*.048)}
.tkc.fz .tcb::after{content:"";position:absolute;left:0;right:0;bottom:calc(100% - 1px);height:calc(var(--w)*.17);z-index:-1;background:linear-gradient(transparent,var(--pl,#0c0d10));pointer-events:none}
.tkc.fz .tcn{position:relative}
.tkc.fz .tcn::after{content:"";position:absolute;left:0;right:0;bottom:calc(var(--w)*-.011);height:max(1px,calc(var(--w)*.014));background:var(--side);pointer-events:none}
html.lk-hy .wd-pic.tcwd:after{display:none}.fz .tcstrp{display:flex;flex-direction:column;position:absolute;left:0;right:0;bottom:calc(100% - 1px)}
.tkc.fz .tct{position:static;margin:0;display:flex;align-items:center;height:calc(var(--w)*.125);max-width:none;padding:0 0 0 calc(var(--w)*.03);font-size:max(calc(var(--w)*.095),8px);line-height:1;letter-spacing:.03em;background:#3c3c45}
.tkc.fz .tct>span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tkc.fz .tct.inf.g{color:var(--good)}.tkc.fz .tct.inf.t{color:var(--gold)}.tkc.fz .tct.inf.b{color:var(--bad)}.fz .tcbp{position:absolute;z-index:4;right:calc(var(--w)*.012);bottom:0;width:calc(var(--w)*.35);height:calc(var(--w)*.235);object-fit:contain;object-position:100% 100%;filter:drop-shadow(0 0 calc(var(--w)*.01) #000) drop-shadow(0 calc(var(--w)*.012) calc(var(--w)*.015) rgba(0,0,0,.7))}.fz .tcbp.px{image-rendering:pixelated}.tkc.fz.ch .tct{padding-right:calc(var(--w)*.36)}.fz.ch .tct>span{padding-right:.12em}.fz.ch .tct .gi{margin:0 .1em 0 0}
.tkc.fz .tct.must{background:#f4f1ea;color:#111}.tkc.fz .tct.feud{background:#6e1a20;color:#fff}.tkc.fz .tct.hot{background:#23482f}.tkc.fz .tct.rub{background:#38385a}.tkc.fz .tct.gold{background:#4d3d12}.tkc.fz .tct.stale{background:#523a14}.tkc.fz .tct.tgoal{background:#3c3c45;color:#f4f1ea}
.tkc.fz .tcbelt{position:static;height:calc(var(--w)*.125);padding-left:calc(var(--w)*.03);font-size:calc(var(--w)*var(--fs));letter-spacing:.03em}
.tkc.fz .tcr1{display:flex;align-items:baseline;gap:calc(var(--w)*.04);white-space:nowrap}
.fz.worn .tcb::before{display:none}.tkc.fz .tcr1{min-height:var(--row)}.tkc.fz .tcfn{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font:800 italic calc(var(--w)*var(--fs))/1 'BC',sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#c9c4b8}
.tkc.fz .tcn{font-size:calc(var(--w)*var(--fs));line-height:1;height:calc(var(--w)*.155);display:flex;align-items:center;white-space:nowrap;overflow-wrap:normal;text-shadow:none}
.tkc.fz.one .tcn{height:calc(var(--row) + var(--w)*.155);margin-top:calc(var(--row)*-1)}.tkc.fz.two .tcr1{min-height:calc(var(--w)*.155);align-items:flex-start}.tkc.fz.two .tcfn{line-height:.93;margin-top:0;text-overflow:clip;overflow:visible}.tkc.fz.two .tcn{height:calc(var(--w)*.115)}
.tkc.fz .tcc{flex:none;margin:0;font-size:max(calc(var(--w)*.1),9px);letter-spacing:.02em;text-shadow:none}.tkc.fz .tcs1{margin-left:auto}
.tkc.fz .tkst{justify-content:space-between;gap:0;margin-top:calc(var(--w)*.015);text-shadow:none}.tkc.fz .tkst b,.tkc.fz .tkst .hi b{font-size:max(calc(var(--w)*.135),10px)}.tkc.fz .tkst i{color:#9a958c}
.tkc.fz .tkst.lit .on b{font-size:max(calc(var(--w)*.155),11.5px)}.tkc.fz .tkst.lit .on i{color:#fff}
.tkc.fz .tcfg{position:absolute;left:0;top:0;z-index:2;flex-direction:column;flex-wrap:nowrap;gap:0;margin:0}.tkc.fz .tcfg i{background:rgba(10,10,12,.8);box-shadow:none}
.tkc.fz .hlb{right:0}.tkc.fz .tcgo{top:0;right:0;z-index:2;background:rgba(10,10,12,.8);box-shadow:none;color:#f4f1ea}.tkc.fz .tcgo.on{color:var(--good);box-shadow:none}.tkc.fz.hln .tcgo{top:calc(var(--w)*.25)}
.tkc.fz .tcg{top:8%;right:4%}
:is(.tcmini,.tlrow,.twcd,.tthand,.acard.sm,.acard.xs) .tkc.fz :is(.tcfg,.tcgo,.hlb){display:none}
.tkc.worn .tcp,.tkc.worn .tcg{filter:saturate(.3) brightness(.7)}.tkc.worn .tcf{background-blend-mode:luminosity}.tkc.worn .tcb::before{content:"";position:absolute;left:0;right:0;bottom:0;height:400%;z-index:-1;background:repeating-linear-gradient(115deg,transparent 0 9px,rgba(255,255,255,.04) 9px 10px);pointer-events:none}
/* v326: stamp sits on the card itself — on the photo layer it wiped out the name shading, and inset:auto cancelled the centring */
.tkc.used::after{content:"ON CARD";position:absolute;left:50%;top:44%;z-index:6;pointer-events:none;transform:translate(-50%,-50%) rotate(-14deg);font:900 italic calc(var(--w)*.15)/1 'BC',sans-serif;letter-spacing:.06em;color:var(--gold);border:2px solid var(--gold);padding:2px 6px;background:rgba(0,0,0,.65);white-space:nowrap}
.tkc .tcw{position:absolute;left:50%;top:-12px;z-index:5;transform:translateX(-50%);font:900 italic 12px/1 'BC',sans-serif;letter-spacing:.08em;text-transform:uppercase;background:var(--gold);color:#111;padding:3px 9px 2px;clip-path:var(--slant);white-space:nowrap}.tkc .tcw.pin{background:#1d1e23;color:var(--bad);box-shadow:inset 0 0 0 1px var(--bad)}
.tkc .tccr{position:absolute;left:50%;top:-16px;z-index:6;transform:translateX(-50%);width:38px;height:28px;display:flex;align-items:center;justify-content:center;font-size:15px;line-height:1;background:#141417;border:0;box-shadow:inset 0 0 0 1.5px var(--gold3);clip-path:var(--slant);cursor:pointer;filter:grayscale(.85) brightness(1.1);opacity:.9;touch-action:manipulation}
.tkc .tccr:hover,.tkc .tccr:focus-visible{filter:none;opacity:1;box-shadow:inset 0 0 0 2px var(--gold)}.tkc .tccr:active{transform:translateX(-50%) scale(.92)}
.tkc .tcw.pin+.tccr{top:12px}
.tcs .tcsg{display:flex;flex-direction:column;gap:6px;align-items:stretch}.tcs .tcsg .tcside{justify-content:center}
.tcs .tccol{display:flex;flex-direction:column;gap:5px}
/* v641: the winner is a quiet label under the card — the quality read is what the slot puts first */
.tcwin{display:flex;align-items:center;justify-content:center;gap:5px;min-height:26px;padding:0 8px;font:900 italic 11px/1 'BC',sans-serif;letter-spacing:.08em;text-transform:uppercase;background:transparent;color:var(--mut);border:0;box-shadow:none;clip-path:var(--slant);cursor:pointer;touch-action:manipulation}
.tcwin b{font-size:12px;filter:grayscale(1) brightness(1.2);opacity:.75}.tcwin:not(.on):active{transform:scale(.96)}.tcwin:not(.on):hover,.tcwin:not(.on):focus-visible{color:var(--gold);box-shadow:inset 0 0 0 1.5px var(--gold)}
.tcwin.on{background:transparent;color:var(--gold);box-shadow:none;cursor:default}.tcwin.on b{filter:none;opacity:1}.tcwin:disabled:not(.on){opacity:.5;cursor:default}
.momd{width:1.6em;height:1em;display:inline-block;vertical-align:-.08em;overflow:visible;fill:none;stroke-width:6}.momd .t{stroke:#4d4c55}.momd .f{stroke:var(--mut)}.momd.mhot .f{stroke:var(--good)}.momd.mcold .f{stroke:var(--bad)}.momd .n{fill:#f4f0e6;stroke:none}
.momc{display:inline-flex;align-items:center;gap:3px;font:800 italic 11.5px/1 'BC',sans-serif;letter-spacing:.02em;text-transform:none;white-space:nowrap}.momc.mhot{color:var(--good)}.momc.mcold{color:var(--bad)}.momc em{color:var(--mut);margin-right:1px}.momcs{display:flex;flex-wrap:wrap;gap:5px 10px;margin-top:6px}.tcempty .momcs{justify-content:center;margin:10px 0}.momc.mheat{color:#ff9a66}.momc.mwrap{white-space:normal}.tx.on .momc,.tx.on .momc em{color:#131216}.tx.on .momd .t{stroke:#a88434}.tx.on .momd .f,.tx.on .momd .n{stroke-width:6}.tx.on .momd .f{stroke:#131216}.tx.on .momd .n{fill:#131216;stroke:none}
.tkc .tkst span.pup,.tkc .tkst span.pdn{opacity:1!important;filter:none!important}.tkc .tkst span.pup b,.tkc .tkst span.pup i{color:var(--good)!important;opacity:1}.tkc .tkst span.pdn b,.tkc .tkst span.pdn i{color:var(--bad)!important;opacity:1}
.tkc .tcfg .tcmo{font-style:normal;font-size:max(9px,calc(var(--w)*.1));line-height:1}.tkc .tcfg .tcmo .momd{display:block;width:1.6em;height:1em}.tkc .tcfg .tcmo.near{opacity:.7}
.tcpin{min-height:24px;padding:0 6px;font:800 italic 11px/1 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;background:#141417;color:var(--mut);border:0;box-shadow:inset 0 0 0 1px #3d3e46;clip-path:var(--slant);cursor:pointer;white-space:nowrap;touch-action:manipulation}
.tcs .tcmat.fld{gap:8px}.tcs .tcmat.fld .tcside{flex:0 0 auto}
.tcq .tcf{border:max(1px,calc(var(--w)*.028)) solid var(--gold3);background:repeating-linear-gradient(135deg,#18181c 0 10px,#1d1d22 10px 20px)}.tcq .tcg{font-size:40px;color:var(--gold)}
.tcpin.on{background:var(--red);color:#fff;box-shadow:none}.tcpin:not(.on):hover,.tcpin:not(.on):focus-visible{color:var(--text);box-shadow:inset 0 0 0 1px var(--bad)}
.tkc.win .tcf{box-shadow:0 0 0 2px var(--gold),var(--card-lift)}/* the ring sits outside the card, where the picture can't cover it */
.tkc.pinned .tcf{box-shadow:0 0 0 2px var(--red),var(--card-lift)}.tkc.pinned .tcp,.tkc.pinned .tcg{filter:saturate(.5) brightness(.8)}
.tkc:focus-visible{outline:2px solid var(--gold2);outline-offset:2px}
/* the table */
.tcrord{display:flex;flex-direction:column;gap:10px;margin-bottom:12px}
.tcs{position:relative;display:grid;grid-template-columns:16px 1fr;background:#141417;box-shadow:inset 0 0 0 1px var(--line);cursor:pointer;transition:box-shadow .2s,background .2s}
.tcs.act{box-shadow:inset 0 0 0 2px var(--gold)}.tcs.drag-ok{box-shadow:inset 0 0 0 1px rgba(242,193,78,.45)}.tcs.over{box-shadow:inset 0 0 0 3px var(--gold);background:#1d1a12}
.tcs .tcnum{background:#2a2a30;color:var(--gold);font:900 italic 12px/1 'BC',sans-serif;display:flex;align-items:center;justify-content:center;touch-action:none}.tcs.opt .tcnum{background:#1d1e23}.tcs.me .tcnum{background:var(--red);color:#fff}
.tcs .tcin{padding:9px 12px 12px;min-width:0}
.tcs .tchd{display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap}.tcs .tctl{order:3;flex-basis:100%;display:flex;gap:6px;flex-wrap:wrap}.tcs .tcmat.many .tkc{--w:62px}.tcs .tcmat.many .tcdrop{width:62px}.tcs .tcmat.many .tcs [data-tcon].over .tcf{box-shadow:0 0 0 3px rgba(242,193,78,.35)}.tcs [data-tcon].over{transform:scale(1.05)}
.tcdrop.mini{width:30px}.tcs .tclb{flex:1;min-width:0;font:800 italic 14px/1.1 'BC',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--gold)}
.tcs .tctl .tell{margin:0}.tcs .tcbk{font:800 italic 12px/1 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:4px 10px 3px;background:var(--gold);color:#111;clip-path:var(--slant)}.tcs.opt .tcbk{background:none;color:var(--gold);box-shadow:inset 0 0 0 1.5px var(--gold)}.tcs .tcopt{font:500 12px/1 'Barlow',sans-serif;letter-spacing:0;text-transform:none;color:var(--mut);margin-left:4px}
.tcs .tcclr{flex:none;width:28px;height:26px;margin-left:6px;padding:0;border:0;background:var(--s2,#26262b);color:#9c978d;font:700 13px/1 sans-serif;cursor:pointer}.tcs .tcclr:active{color:#fff}
.tcs .tcdet{font:800 italic 13px/1 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:6px 12px 5px;background:transparent;color:var(--gold);box-shadow:inset 0 0 0 1.5px var(--gold);clip-path:var(--slant);border:0;cursor:pointer}
.tcwant{display:flex;align-items:center;gap:8px;width:100%;margin:12px 0 0;padding:8px 10px;border:0;background:rgba(242,193,78,.12);box-shadow:inset 3px 0 0 var(--gold);color:var(--text);font:600 14px/1.3 'Barlow',sans-serif;text-align:left}button.tcwant{cursor:pointer;touch-action:manipulation}.tcwant>span:nth-child(2){flex:1;min-width:0}.tcwant b{color:var(--gold)}.tcwant .twy{color:var(--gold);font-weight:800}.tcwant.ok{padding:0;background:none;box-shadow:none;color:var(--mut)}.tcwant.ok>span:nth-child(2){flex:none}.tcwant.ok .twy{color:var(--good)}.dkrow>.tcwant{grid-column:1/-1;grid-row:3}
.tcwhy.arcw{color:var(--gold)}.tctab.arcw::after{content:'';display:inline-block;width:7px;height:7px;margin-left:5px;background:var(--gold);vertical-align:middle}.tctab.on.arcw::after{background:currentColor}
.tcs .tcsum{font-size:13px;color:var(--mut);margin-top:3px}.tcs .tcsum b{color:var(--text);font-weight:600}
.tcs .tcmat{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;row-gap:16px;margin-top:14px}
.tcs .tcside{display:flex;gap:4px;align-items:stretch;position:relative}.tcs .tcside .tkc{--w:76px}
.tcs .tcvs{font:900 italic 18px/1 'BC',sans-serif;color:var(--red)}
.tcdrop{flex:none;width:76px;aspect-ratio:3/4;border:2px dashed #3d3e46;display:flex;align-items:center;justify-content:center;text-align:center;padding:4px;font:800 italic 12px/1.1 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);transition:border-color .15s,background .15s,color .15s}
.tcdrop.mini{width:36px;aspect-ratio:auto;font-size:18px}.tcdrop.live{border-color:var(--gold);color:var(--gold);background:rgba(242,193,78,.06);animation:tcpulse 1.1s ease-in-out infinite}.tcdrop.over{background:rgba(242,193,78,.22);border-style:solid}
@keyframes tcpulse{50%{background:rgba(242,193,78,.15)}}
.tcs .tcmods{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 0;margin-top:12px}
/* v689: stipulation · finish · run-in read as links on the row itself (the desktop booking desk's look), a dot between each */
.tcs .tcm{padding:3px 0;background:none;font:600 13.5px/1.3 'Barlow',sans-serif;letter-spacing:0;text-transform:none;color:#cfc9bc;text-decoration:underline dotted rgba(255,255,255,.3);text-underline-offset:3px}.tcs .tcm.g{color:var(--gold)}.tcs .tcm.seen{color:#f0a35e;text-decoration:none}.tcs .tcm.hl{text-decoration:none!important}.tcs .tcm.q{color:var(--mut)}
/* a dot hangs before each link; the one that starts a line falls in the clipped margin, so no line starts with a dot (desk.js does the same) */
@media (max-width:1099px){.tcs .tcmods{margin-left:-22px;clip-path:inset(-10px -10px -10px 22px)}.tcs .tcmods .tcm{position:relative;margin-left:22px}.tcs .tcmods .tcm::before{content:'·';position:absolute;left:-22px;width:22px;text-align:center;color:#55524c;text-decoration:none}}
/* v641: the quality read — right under the wrestlers, straight on the row (v689: no box), each part with what's carrying it */
.tcmeat .fg-beef .fgi{width:14px;height:14px;margin:-2px 4px 0 0;vertical-align:middle}
.tcs .tcpl{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 8px;margin-top:14px;font:800 italic 13px/1 'BC','Barlow Condensed',sans-serif;letter-spacing:.03em;text-transform:uppercase;color:#a9a397}.tcs .tcpl>span{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0;white-space:nowrap}.tcs .tcpl>span>.pipm{margin-top:auto;display:flex;width:100%;max-width:68px}.tcs .tcpl>span>.pipm i{flex:1 1 0;min-width:0}.tcs .tcpl .pipm i{width:12px;height:7px;transition:none}@media (max-width:359px){.tcs .tcpl{font-size:12px;letter-spacing:.01em}}/* Star power fits its quarter on the narrowest phones */
.tcs .tcpl .tcpc{grid-column:1/-1;display:block;white-space:normal;margin-top:-2px;padding-top:8px;border-top:1px solid var(--line);font-size:12px;color:var(--gold2);letter-spacing:.04em}
button.tcm{border:0;margin:0;cursor:pointer;color:inherit;touch-action:manipulation}
.tctabs{gap:0;padding-bottom:12px}
.tctab{flex:1 0 auto;background:none;border:0;border-bottom:2px solid var(--line);color:var(--mut);font:800 italic 13px/1 'BC',sans-serif;letter-spacing:.08em;text-transform:uppercase;padding:10px 10px 9px;cursor:pointer}
.tctab.on{color:var(--gold);border-bottom-color:var(--gold)}
@media(max-width:420px){html.lk-hy .tctab{min-height:44px;padding-inline:clamp(4px,1.4vw,8px);letter-spacing:.055em}}
.tcshc .chip.dis{opacity:.45}
/* what a promo or a belt does (promofx.js) */
.txfx{display:flex;flex-wrap:wrap;gap:6px 14px}.txfx b{display:flex;align-items:center;gap:7px;font-size:13px;line-height:1;font-weight:600}.txfx svg{width:17px;height:17px;flex:none;fill:var(--gold)}.txfx b.fxh{color:#ff9a66;font-weight:700;min-height:17px}.fxh span{display:flex;gap:3px}.txfx .fxh svg{width:12px;height:12px;fill:var(--ember)}.txfx b.fxu{font-weight:700;min-height:17px;gap:5px}.fxu span{display:flex;gap:1px}.txfx .fxu svg{width:10px;height:10px}.tx.on .txfx b{color:#1a1406}.tx.on .txfx b svg{fill:#1a1406}
.tcnote{grid-column:1/-1;font-size:12px;line-height:1.4}
.tcnote .chip{margin:0}
html.lk-hy .tcrun{display:grid;gap:12px;padding:16px;min-width:0}
html.lk-hy .tcrsection{display:grid;gap:8px;min-width:0}
html.lk-hy .tcrsection+.tcrsection{border-top:1px solid var(--line);padding-top:12px}
html.lk-hy .tcrun .tcgx,html.lk-hy .tcrun .tcgrid{padding:0}
html.lk-hy .tcrun button.tx{font-family:inherit;border:0;border-radius:0;box-shadow:inset 0 0 0 1px var(--line);text-align:left;color:var(--text)}
html.lk-hy .tcrun .tx.on{color:#111}
html.lk-hy .tcrun .tcwhy{margin:0;border:0;padding:0}
.tcrhead,.tcrline{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0}
.tcrhead span{font-size:13px;color:var(--mut)}
.tcrbk{display:grid;gap:4px;background:#1d1e23;padding:6px 8px 10px 12px;font-size:14px}
.tcrbk .mini{flex:none;background:none;color:var(--mut);min-width:44px;min-height:44px}
.tcrbk .chip:not(.on){box-shadow:inset 0 0 0 1px var(--line)}
.tcrn{border:0;background:none;color:var(--text);font:inherit;font-weight:700;padding:10px 0;text-decoration:underline;text-decoration-color:var(--gold);text-underline-offset:4px;cursor:pointer}
.tcrcrowd{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;font-size:12px}.tcrcrowd .txc{margin:0}
.tcrun .tcnote{font-weight:500}
html.lk-hy .tcrun :is(.chip,.mini){margin:0;min-height:36px}

.tcgrid .tkc.pickd{outline:3px solid var(--gold);outline-offset:3px}
.tcrord.tclock .tcs{cursor:default}.tcrord.tclock .tcm,.tcrord.tclock .tcwin:disabled{text-decoration:none!important}.tcrord.tclock .dkopt{display:none!important}@media (max-width:1099px){.row.sb+.tcrord.tclock{margin-top:10px}}
/* the locked-in card over the running order: what it waits for, and the way back in */
.lkcd{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px 16px}.lkcd>.btn{flex:none;width:auto;margin:0;min-height:36px;padding:8px 14px;font-size:14px}
/* the hand */
.tcdock{position:sticky;bottom:var(--navh,72px);z-index:5;margin:10px -16px 0;padding:14px 0 8px;background:linear-gradient(180deg,rgba(9,9,10,0),var(--bg,#09090a) 14px)}
.tcdock.shut{padding:10px 0 6px}
.tcpull{display:flex;align-items:center;gap:12px;width:calc(100% - 32px);margin:0 16px;padding:8px 14px 9px;background:#141417;box-shadow:inset 0 0 0 1px var(--gold3);border:0;color:var(--text);text-align:left;cursor:pointer;clip-path:var(--slant);position:relative;touch-action:none}
.tcpull .tcgrip{position:absolute;left:50%;top:4px;width:36px;height:3px;margin-left:-18px;background:#3d3e46;border-radius:2px}
.tcpull .tcpt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding-top:4px}.tcpull .tcpt b{font:900 italic 16px/1 'BC',sans-serif;text-transform:uppercase;letter-spacing:.04em;color:var(--gold)}.tcpull .tcpt span{font-size:12px;color:var(--mut)}
.tcpull .tcpa{font-size:14px;color:var(--gold)}
.tcpull.open{width:72px;margin:-6px auto 4px;padding:8px 0 6px;background:none;box-shadow:none;clip-path:none;justify-content:center}.tcpull.open .tcgrip{position:static;margin:0;width:44px;height:4px;background:#55565e}
.tcdock .tcpks{display:flex;gap:5px;padding:0 16px 8px;overflow-x:auto;scrollbar-width:none}.tcdock .tcpks::-webkit-scrollbar{display:none}
.tcpk{flex:1 0 auto;display:flex;align-items:center;justify-content:center;gap:4px;font:800 italic 12px/1 'BC',sans-serif;letter-spacing:.03em;text-transform:uppercase;padding:7px 10px 6px 9px;background:#1d1e23;color:var(--mut);clip-path:var(--slant);border:0;white-space:nowrap;overflow:hidden;cursor:pointer}
.tcpk i{font-style:italic;font-weight:900;color:var(--gold)}.tcpk.done{color:var(--text);box-shadow:inset 0 -2px 0 var(--good)}.tcpk.sp{opacity:.7}
.tcpk.on{background:var(--gold);color:#111}.tcpk.on i{color:#111}.tcpk.over{background:var(--gold2);color:#111}
.tcdock .tcbar{display:flex;align-items:center;gap:8px;padding:0 16px 4px;touch-action:none}.tcdock .tcpks{touch-action:pan-x}
.tcdt{flex:1;min-width:0;font:800 italic 13px/1.2 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tcdt b{color:var(--gold)}
.tcseg{display:flex}.tcseg button{font:800 italic 12px/1 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:6px 11px 5px;background:#1d1e23;color:var(--mut);clip-path:var(--slant);border:0;cursor:pointer}.tcseg button.on{background:var(--gold);color:#111}
.tchand{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:16px 16px 4px;min-height:140px;align-items:flex-start}.tchand::-webkit-scrollbar{display:none}
.tchand .tkc{touch-action:none;cursor:grab}.tchand .tkc.sel{transform:translateY(-14px)}
.tchand .tkc.deal,.tchand .tx.deal{animation:tcdeal .36s cubic-bezier(.2,.9,.3,1.15) both}@keyframes tcdeal{from{transform:translateY(60px) rotate(8deg);opacity:0}}
/* an option in a booking tab: a box with its name, description, marks, then what it costs along the bottom */
.tx{display:flex;flex-direction:column;gap:5px;min-height:var(--txh,0);min-width:0;padding:10px;background:#141417;box-shadow:inset 0 0 0 1px var(--line);touch-action:manipulation;user-select:none;-webkit-user-select:none;cursor:pointer}
.tx.on{background:var(--gold);color:#111}.tx.arcw{box-shadow:inset 3px 0 0 var(--gold)}.tx.arcw:not(.on){background:#2a2312}
.tx.dis{cursor:default}.tx.dis:not(.on){background:none}.tx.dis:not(.on) .txn,.tx.dis:not(.on) .txd{color:#85817a}.txno{margin-top:auto;padding-top:3px;font-size:12px;font-weight:700;line-height:1.2;color:var(--mut)}.tx.on .txno{color:#3a2e0a}
.tx .txn{font:900 italic 17px/1 'BC',sans-serif;text-transform:uppercase;overflow-wrap:anywhere}
.tx .txd{font-size:13px;font-weight:500;line-height:1.2;color:var(--mut)}
.txm{display:flex;flex-wrap:wrap;align-items:center;gap:5px 10px;margin-top:auto;padding-top:3px}.txm .momcs,.txm .txfx{display:contents}.txm .txfx b{gap:5px}.tx .momc{font-size:13px}.tx .txc{margin:0;padding:0;border:0;font-size:12px;line-height:1.1}
.txr{display:flex;align-items:center;justify-content:space-between;gap:10px;white-space:nowrap}.txn~.txr:not(.txm~.txr){margin-top:auto}.tx .txk{font:800 italic 12px/1.1 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--mut)}.tx .txk.num{margin-left:auto;font-size:15px;letter-spacing:.02em;color:var(--gold)}
.tx.on .txk,.tx.on .txd{color:#3a2e0a}
.tcdeck{flex:none;width:64px;align-self:stretch;min-height:120px;border-radius:3px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:#141417;box-shadow:inset 0 0 0 1px var(--line);border:0;font:800 italic 12px/1.1 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--gold);cursor:pointer}.tcdeck b{font-size:22px}
.tcempty{padding:30px 0;color:var(--mut);font-size:13px}
.tchint{font-size:12px;color:var(--mut);padding:2px 16px 0}
.tccf{margin:0 16px 8px;background:#1d1e23;padding:10px 12px;display:flex;align-items:center;gap:8px;font-size:13px}.tccf span{flex:1}
html.tcards .tkc.tcghost,.tx.tcghost{position:fixed!important;z-index:200;pointer-events:none;transition:none!important;animation:none!important;margin:0;opacity:.95}html.tcards .tkc.tcghost{--w:92px}.tx.tcghost{box-shadow:inset 0 0 0 2px var(--gold),0 14px 30px rgba(0,0,0,.6)}html.tcards .tkc.tcghost .tcf{box-shadow:0 14px 30px rgba(0,0,0,.6)}
body.tcbody .lvdock{margin-bottom:6px}body.tcbody #toast{bottom:auto;top:calc(76px + env(safe-area-inset-top,0px))}
body.tcdragging{user-select:none;-webkit-user-select:none}.tcs,.tcdock{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
/* the office line */
#modal .tcline{position:relative;transition:transform .3s cubic-bezier(.2,.9,.3,1.1),opacity .25s;touch-action:pan-y}
#modal .sheet.tcb1{box-shadow:0 -7px 0 -3px #23242a,0 -1px 0 0 var(--gold3)}#modal .sheet.tcb2{box-shadow:0 -7px 0 -3px #23242a,0 -13px 0 -6px #1a1b20,0 -1px 0 0 var(--gold3)}
#modal .tclh{display:flex;gap:12px;align-items:flex-end;margin:6px 0 12px}#modal .tclc{display:flex;gap:6px;flex:none}#modal .tclc .tkc{--w:100px;cursor:default}#modal .tclc .tkc:only-child{--w:116px}
#modal .tclt{min-width:0;display:flex;flex-direction:column;gap:4px;padding-bottom:4px}#modal .tclk{font:800 italic 12px/1.1 'BC',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--gold)}#modal .tclt b{font:900 italic 21px/1.02 'BC',sans-serif;text-transform:uppercase;text-wrap:balance}
#modal .tcdown{cursor:pointer}#modal .tcdown .tcback{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:#0c0c0e var(--cardbg) center/cover;box-shadow:inset 0 0 0 2px var(--gold3);border-radius:3px;font:900 italic 30px/1 'BC',sans-serif;color:var(--gold);transition:transform .35s,opacity .35s}#modal .tcdown .tcback small{font:700 11px/1 'BC',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}#modal .tcdown.up .tcback{transform:perspective(500px) rotateY(90deg);opacity:0}
#modal .tcq .tcqn{font-size:12px;color:var(--mut);margin-left:16px}
#modal .tcq .ibx-a{clip-path:none;width:26px;height:34px;opacity:1;background:#0c0c0e var(--cardbg) center/cover;box-shadow:inset 0 0 0 1px var(--gold3);margin-right:-10px;transform:rotate(-4deg)}
#modal .tcq .ibx-a>*{opacity:0}#modal .tcq .ibx-a.on{display:none}
.tcstamp{position:absolute;top:18px;z-index:9;font:900 italic 24px/1 'BC',sans-serif;letter-spacing:.05em;text-transform:uppercase;padding:4px 12px;border:3px solid;opacity:0;pointer-events:none;max-width:60%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:rgba(0,0,0,.7)}
.tcstamp.y{left:16px;color:var(--good);transform:rotate(-10deg)}.tcstamp.n{right:16px;color:var(--bad);transform:rotate(10deg)}
/* the reveal: each segment flips over before its stars fill */
html.tcards .twpair .twh[data-k]{animation:tcflip .5s cubic-bezier(.2,.9,.3,1.1) both;transform-origin:50% 50%;backface-visibility:hidden}
html.tcards .twpair .twh[data-k]+.twh[data-k]{animation-delay:.12s}
@keyframes tcflip{from{transform:perspective(700px) rotateY(88deg);filter:brightness(.4)}to{transform:none;filter:none}}
/* v296: the tug of war in the panel look (v284/v285) — flat straight-edged panels with an accent edge, plates like the
   Home fan-war name plates, and the same thin rope with a round knot. No slants, skews, glows or tinted fills. */
html.tcards.lk-hy .twsc{gap:10px;margin-top:6px}
html.tcards.lk-hy .twsc>div{align-items:flex-start;gap:4px;padding:10px 10px 10px 12px;background:#1d1e23;box-shadow:inset 3px 0 0 var(--heel)}
html.tcards.lk-hy .twsc>div.me{box-shadow:inset 3px 0 0 var(--gold)}
html.tcards.lk-hy .twsc>div:last-child{align-items:flex-end;padding:10px 12px 10px 10px;box-shadow:inset -3px 0 0 var(--heel)}
html.tcards.lk-hy .twsc span{font:700 11px/1 'BC',sans-serif;letter-spacing:.12em}
html.tcards.lk-hy .twsc .me span{color:var(--gold)}
html.tcards.lk-hy .twsc b,html.tcards.lk-hy .twsc .me b{font-size:24px;line-height:1.05;min-height:26px;color:var(--text);text-shadow:none}
html.tcards.lk-hy .twsc .me b{color:var(--gold)}
html.tcards.lk-hy .twsc em{font-size:10px;letter-spacing:.12em}
html.tcards.lk-hy .twrope{height:6px;margin:16px 4px 10px;border:0;background:linear-gradient(90deg,var(--gold) 0 50%,var(--heel) 50%)}
html.tcards.lk-hy .twrope::before{top:-6px;bottom:-6px;width:1px;background:var(--mut)}
html.tcards.lk-hy .twrope i{width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;transform:none;background:var(--gold2);box-shadow:0 0 0 3px #141417}
html.tcards.lk-hy .twrope i.ring::after{border-radius:50%;border-color:var(--gold)}
html.tcards.lk-hy .twrope.jolt{animation:none}
html.tcards.lk-hy .twrd b{color:var(--red)}
html.tcards.lk-hy .twh{background:#141417;clip-path:none;border:0;padding:10px 10px 10px 14px;box-shadow:inset 3px 0 0 var(--mut),inset 0 0 0 1px var(--line)}
html.tcards.lk-hy .twh.p{box-shadow:inset 3px 0 0 var(--gold),inset 0 0 0 1px var(--line)}
html.tcards.lk-hy .twh.ai,html.tcards.lk-hy .twh.x{box-shadow:inset 3px 0 0 var(--heel),inset 0 0 0 1px var(--line)}
html.tcards.lk-hy .twpair.main .twh{box-shadow:inset 3px 0 0 var(--red),inset 0 0 0 1px var(--line)}
html.tcards.lk-hy .twpair.main .twh.p{box-shadow:inset 3px 0 0 var(--red),inset 0 0 0 1px var(--gold3)}
html.tcards.lk-hy .twh.won{background:#141417;box-shadow:inset 3px 0 0 var(--gold),inset 0 0 0 1px var(--gold3)}
html.tcards.lk-hy .twh.won .twl::after,html.tcards.lk-hy .twh.tie .twl::after{color:var(--gold)}
html.tcards.lk-hy .twh.empty{opacity:.45}
html.tcards.lk-hy .twh.flash::after{background:rgba(242,193,78,.12)}
html.tcards.lk-hy .twpl{background:#1d1e23;clip-path:none;padding:6px 8px 6px 12px;box-shadow:inset 3px 0 0 var(--heel);transform:none;filter:none}
html.tcards.lk-hy .twpl.fc{box-shadow:inset 3px 0 0 var(--face)}
html.tcards.lk-hy .twpl::before{display:none}
html.tcards.lk-hy .twpl .o{font-size:16px;background:#0c0c0e;color:var(--gold)}
html.tcards.lk-hy .tww{background:var(--gold);color:var(--ink);transform:scale(0);font-size:11px;letter-spacing:.06em}
html.tcards.lk-hy .twh.dn .twpl.rw{background:#24252b;transform:none;animation:none;box-shadow:inset 3px 0 0 var(--heel),inset 0 0 0 1px var(--gold)}
html.tcards.lk-hy .twh.dn .twpl.rw.fc{box-shadow:inset 3px 0 0 var(--face),inset 0 0 0 1px var(--gold)}
html.tcards.lk-hy .twh.dn .twpl.rw .tww{transform:none;animation:none}
html.tcards.lk-hy .twh.dn .twpl.rl{filter:none;opacity:.5;transform:none}
html.tcards.lk-hy .tws{text-shadow:none;color:var(--gold)}
/* party TV */
/* every tile, avatar and sheet in the card style (v280) */
html.tcards .cgrid{gap:16px 10px;justify-items:center}html.tcards .cgrid .tkc{--w:min(28vw,124px);width:var(--w)}
html.tcards .eslot .tkc{--w:min(30vw,112px);width:var(--w);margin:0 auto}html.tcards .vscol .tkc{--w:min(30vw,112px);width:var(--w);margin:0 auto}
html.tcards .tkc.sel .tcf{box-shadow:0 0 0 2px rgba(242,193,78,.3),var(--card-lift)}html.tcards .tkc.dis{opacity:.45;cursor:default}
.tkc .tcnew{position:absolute;right:4px;top:6px;z-index:3;font:900 italic 10px/1 'BC',sans-serif;letter-spacing:.08em;text-transform:uppercase;padding:3px 8px 2px;background:var(--red);color:#fff;clip-path:var(--slant)}
html.tcards .wc.empty{aspect-ratio:5/7;width:min(30vw,112px);margin:0 auto;background:none;border:2px dashed #3d3e46;clip-path:none;box-shadow:none;color:var(--gold);font:800 italic 13px/1.1 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase}
html.tcards.lk-hy .fav,html.tcards.lk-hy .lr .fav,html.tcards.lk-hy .duo .fav,html.tcards.lk-hy .tmrow .tmf .fav{width:26px;height:36px;border-radius:2px;clip-path:none;border:0;background:#0c0c0e var(--cardbg) center/cover;box-shadow:inset 3px 0 0 var(--face),inset 0 0 0 1px #3a3b42}
html.tcards.lk-hy .fav.ah,html.tcards.lk-hy .duo .fav.ah{border:0;box-shadow:inset 3px 0 0 var(--heel),inset 0 0 0 1px #3a3b42}html.tcards.lk-hy .fav.af,html.tcards.lk-hy .duo .fav.af{border:0}
html.tcards #modal:not(.lobbyM) .sheet:not(.tv-live-sheet){background:#15161a;border-top:0;box-shadow:0 -1px 0 var(--gold3);padding-top:26px}
html.tcards #modal:not(.lobbyM) .sheet:not(.tv-live-sheet):before{display:block;top:8px;width:44px;height:4px;margin-left:-22px;background:#55565e;border-radius:2px;clip-path:none}
html.tcards #modal .mhd{background:none;-webkit-background-clip:border-box;background-clip:border-box;color:var(--text);-webkit-text-fill-color:currentColor;font-size:24px;line-height:1.02;text-wrap:balance}
html.tcards .wd-pic.tcwd{width:auto;aspect-ratio:auto;overflow:visible;clip-path:none;box-shadow:none}html.tcards .wd-pic.tcwd .tkc{--w:118px;cursor:default}
/* menus as cards (v284): straight edges everywhere; containers are the table, things are cards */
html.tcards.lk-hy{--cut:none;--slant:none;--sl:none;--band:none}
/* v512: only cards (wrestlers, belts, saved games) get card corners — panels, buttons, chips, tiles and tabs are square */
html.tcards.lk-hy .hyb i{transform:none}html.tcards.lk-hy nav.tabs button.on:before{display:none}
.tcbk2{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;width:var(--bw,66px);aspect-ratio:5/7;border-radius:3px;background:#0c0c0e var(--cardbg) center/cover;box-shadow:inset 0 0 0 1.5px var(--gold3),0 6px 14px rgba(0,0,0,.5);font:900 italic calc(var(--bw,66px)*.36)/1 'BC',sans-serif;color:var(--gold)}
html.tcards.lk-hy .showcard{background:linear-gradient(rgba(0,0,0,.62),rgba(0,0,0,.62)),#0c0c0e var(--cardbg) center/cover;box-shadow:inset 0 4px 0 var(--red),inset 0 0 0 1px var(--gold3);padding-bottom:16px}html.tcards.lk-hy .showcard .kicker{color:var(--gold)}html.tcards.lk-hy .showcard .kicker i{background:var(--red);box-shadow:0 0 8px var(--red)}
html.tcards .bstrip .bsn{display:flex;align-items:center}.tcstk{position:relative;display:block;width:42px;height:58px}.tcstk .tcbk2{position:absolute;inset:0;--bw:42px}.tcstk .tcbk2:first-child{transform:rotate(-8deg) translate(-3px,2px)}.tcstk .tcbk2:last-child{transform:rotate(5deg) translate(3px,0)}
/* menu screens (v283): every panel is the same flat tile as the table, headed by a gold label */
html.tcards.lk-hy .card:not(.showcard):not(.ttape){background:#141417;border:0;box-shadow:inset 0 0 0 1px var(--line)}
html.tcards.lk-hy .card.mine{box-shadow:inset 3px 0 0 var(--gold),inset 0 0 0 1px var(--line);border-top:0}
html.tcards.lk-hy .card.warn,html.tcards.lk-hy .card.bstrip.hot{background:#141417;border-top:0;box-shadow:inset 3px 0 0 var(--red),inset 0 0 0 1px var(--line)}
html.tcards.lk-hy .card .h.small{font:800 13px/1.2 'BC','Barlow Condensed',sans-serif!important;font-style:italic!important;letter-spacing:.12em;text-transform:uppercase;color:var(--gold)}
html.tcards.lk-hy .bstrip .bst b{font:900 italic 19px/1 'BC',sans-serif;text-transform:uppercase}html.tcards.lk-hy .bstrip .bsn{color:var(--gold)}
.tcrow .tkc.tccon{--w:92px;width:92px}.tcmore{flex:none;width:92px;aspect-ratio:5/7;border:2px dashed #3d3e46;background:none;color:var(--mut);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:800 italic 12px/1.1 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;text-align:center;cursor:pointer;padding:6px}.tcmore b{font-size:24px;color:var(--gold)}
.tcr .tcrm{display:flex;gap:3px;flex:none;margin-right:10px}.tcr .tcrm .tcmini .tkc{--w:28px;width:28px}
/* one look everywhere (v282): cutscenes, live plates, the reveal, the draft */
.tcmini{display:inline-flex;flex:none;vertical-align:middle}.tcmini .tkc,html.tcards .tcmini .tkc{--w:30px;width:30px;cursor:inherit;pointer-events:none}.tcmini .tkc .tcb,.tcmini .tkc .tct,.tcmini .tkc .tcbelt,.tcmini .tkc .tcf::after,.tcmini .tkc::after{display:none}.tcmini .tkc .tcf{box-shadow:none}
html.tcards .sdph.tcin{aspect-ratio:5/7;height:92%;background:none;clip-path:none;box-shadow:none;overflow:visible}html.tcards .sdph.tcin>.tkc{--w:150px;width:100%;height:100%;cursor:default}

html.tcards .lvp.tcl{background:none;box-shadow:none;padding:0;align-items:center;gap:6px}html.tcards .lvp.tcl .lvcs{display:flex;gap:4px;justify-content:center}html.tcards .lvp.tcl .tkc{--w:88px;width:var(--w);cursor:default}html.tcards .lvfo.many .lvp.tcl .tkc,html.tcards .lvp.tcl .lvcs.n3 .tkc{--w:62px}html.tcards .lvp.tcl .lvcs.n2 .tkc{--w:72px}
html.tcards .lvp.tcl .lvpn{font-size:15px;text-align:center}
html.tcards .twpl .tcmini{margin-right:8px}html.tcards .twpl .tcmini .tkc{--w:34px;width:34px}
html.tcards .tt-pic.tcin{width:auto;height:auto;overflow:visible;clip-path:none;background:none}html.tcards .tt-pic.tcin .tkc{--w:114px}html.tcards .ttape .tt-bg{display:none}
/* cutscenes on a phone (v289): a shorter stage, cards sized to sit inside it */
html.tcards #modal .sd .sdph.tcin{left:50%;bottom:6%;top:auto;height:82%;width:auto;max-width:90%;aspect-ratio:5/7;transform:translateX(-50%);clip-path:none;box-shadow:none;background:none;overflow:visible}
html.tcards #modal .sd .sdph.tcin>.tkc{--w:130px;width:auto;height:100%;max-width:100%;aspect-ratio:5/7}
html.tcards #modal .sd.solo .sdph.tcin{height:84%}
html.tcards #modal .sd .sdc>:not(.sdph){z-index:3}
@media (max-width:620px){html.tcards #modal .sd{aspect-ratio:16/9}}
@media (max-width:620px) and (max-height:720px){html.tcards #modal .sd{aspect-ratio:21/9}html.tcards #modal .sdw .lvhd{padding-top:8px;padding-bottom:8px}html.tcards #modal .sdw .lvhd .lvt{font-size:24px;line-height:1}}




/* roster, titles and home in cards (v280) */
.tcrg{display:grid;grid-template-columns:repeat(3,1fr);gap:16px 10px;justify-items:center;margin-top:12px}html.tcards .tcrg .tkc{--w:min(28vw,124px);width:var(--w)}
@media(min-width:620px){.tcrg{grid-template-columns:repeat(5,1fr)}html.tcards .tcrg .tkc{--w:112px}}
.tlrow .tlc{display:flex;gap:4px;flex:none}.tlrow .tlc .tkc{--w:58px}
.tcfan{display:flex;justify-content:center;gap:8px;margin:14px 0 4px}.tcfan .tkc{--w:min(24vw,96px)}.tcfan .tkc:nth-child(1){transform:rotate(-5deg) translateY(4px)}.tcfan .tkc:nth-child(3){transform:rotate(5deg) translateY(4px)}
.tcrow{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;padding:2px 2px 8px;margin:0 -2px}.tcrow::-webkit-scrollbar{display:none}.tcrow .tkc{--w:84px}
/* the pick sheet (v280) */
.tcscrim{position:fixed;inset:0;z-index:14;background:rgba(0,0,0,.45)}.tcscrim.enter{animation:tcfade .2s ease both}@keyframes tcfade{from{opacity:0}}
.tcdock.tcsheet{position:fixed;left:0;right:0;bottom:0;z-index:15;max-width:640px;margin:0 auto;padding:6px 0 env(safe-area-inset-bottom,0px);max-height:min(66vh,600px);display:flex;flex-direction:column;background:#15161a;box-shadow:0 -1px 0 var(--gold3)}.tcdock.tcsheet.enter{animation:tcup .3s cubic-bezier(.2,.9,.3,1) both}
@keyframes tcup{from{transform:translateY(100%)}}
.tcsheet .tcpull.open{flex:none;margin:0 auto 2px}
/* v332: one full-height sheet that slides on transform — normal size just sits lower */
.tcdock.tcsheet{--tcH:calc(100dvh - env(safe-area-inset-top,0px) - 10px);height:var(--tcH);max-height:none;transform:translateY(max(0px,calc(var(--tcH) - min(66vh,600px))));transition:transform .38s cubic-bezier(.2,.8,.2,1);will-change:transform;backface-visibility:hidden}
.tcdock.tcsheet.big{transform:none}.tcdock.tcsheet{contain:layout paint style}.tcdock.tcsheet::after{content:'';position:absolute;left:0;right:0;top:100%;height:40px;background:#101115}
.tcdock.tcsheet.enter{animation:tcupS .34s cubic-bezier(.22,1,.36,1) backwards}@keyframes tcupS{from{transform:translateY(100%)}}
.tcscrim{touch-action:none;overscroll-behavior:none}.tcdock.tcsheet{overscroll-behavior:none}.tcdock.tcsheet .tcsc,.tcdock.tcsheet .tcshc{touch-action:pan-x;overscroll-behavior:contain}.tcdock.tcsheet .tccf,.tcdock.tcsheet .tcsf{touch-action:none}
.tcdock.tcsheet .tcsb{flex:1}.tcdock.tcsheet:not(.tall) .tcsb{padding-bottom:max(0px,calc(var(--tcH) - min(66vh,600px)))}.tcdock.tcsheet.drag .tcsb{overscroll-behavior:none}
@media (hover:none) and (pointer:coarse){.tcdock.tcsheet:not(.tall) .tcsb{overflow:hidden;touch-action:none}.tcdock.tcsheet .tcpull,.tcdock.tcsheet .tcsh{touch-action:none}}
.tcsh{flex:none;display:flex;align-items:flex-end;gap:10px;padding:0 16px 10px;touch-action:none}
.tcst{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.tcsk{font:800 italic 12px/1 'BC',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--gold)}
.tcst b{font:900 italic 21px/1.02 'BC',sans-serif;text-transform:uppercase;text-wrap:balance}
.tcsx{flex:none;width:40px;height:36px;border:0;background:#1d1e23;color:var(--mut);clip-path:var(--slant);font:900 17px/1 'BC',sans-serif;cursor:pointer}
.tcdrop.ghost{opacity:.5;pointer-events:none}.tcshp{padding-bottom:8px}.stn.ok{color:var(--good)}.stn.mid{color:var(--gold)}.stn.low{color:var(--bad)}.shf{font-style:normal;letter-spacing:.02em;margin-left:6px;white-space:nowrap}html.tcards #tcdock .tcshp .chip.on{background:var(--text);color:var(--ink);box-shadow:none}
.tcfgr .chip.fgc{min-width:40px;padding-left:9px;padding-right:9px;display:flex;align-items:center;justify-content:center}.chip.fgc .fgi{margin:0;width:18px;height:18px}.chip.fgc.on span{color:#140f02}
.tcsc,.tcshc{flex:none;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:0 16px 10px}.tcsc::-webkit-scrollbar,.tcshc::-webkit-scrollbar{display:none}.tcsc .chip,.tcshc .chip{flex:none;margin:0}
.tcsb{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;border-top:1px solid var(--line);touch-action:pan-y}
.tcgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 8px;justify-items:center;padding:14px 12px 20px;container-type:inline-size}
html.tcards .tcgrid .tkc{--w:min(29vw,118px);--w:min(calc((100cqw - 40px)/3),150px)}/* v346: cards fill their column instead of floating in gaps */html.tcards .tcgrid .tkc{width:var(--w)}
.tcgrid .tkc:active{transform:scale(.95)}/* v335: only the first rows deal in (the rest are below the fold anyway) — thirty cards animating at once was the early-swipe stutter */
.tcgrid .tkc.deal{animation:tcdeal .32s cubic-bezier(.2,.9,.3,1.15) backwards}
.tcwhy{grid-column:1/-1;justify-self:stretch;font:800 italic 12px/1 'BC',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--mut);border-top:1px solid var(--line);padding-top:14px}.tcwhy:first-child{border:0;padding-top:0}.tcab{background:none;border-left:0;border-right:0;border-bottom:0;text-align:left;cursor:pointer;width:100%}.tcab:hover,.tcab.on{color:var(--gold)}

.tcgx{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(160px,calc(50% - 3px)),1fr));gap:6px;padding:12px}.tcgx .tcwhy{padding-bottom:2px}.tcgx .tcfin{display:flex;justify-content:space-between;align-items:center}.tcfin .momc{font-size:13px;margin-right:12px}.fgv svg{margin:0 1px}.tcgx .tcwhy:not(:first-child){border:0;padding-top:8px}
.tcsheet .tcempty{padding:28px 16px;text-align:center}
.tcsf{flex:none;display:flex;gap:8px;padding:10px 16px;border-top:1px solid var(--line)}.tcsf .btn{margin:0}
.tcsheet .tccf{margin:0 16px 10px}
.tcdrop{cursor:pointer;flex-direction:column;gap:4px}.tcdrop b{font:900 26px/1 'BC',sans-serif;color:var(--gold)}.tcdrop.mini b{font-size:20px}
.tcs .tcside .tkc{--w:84px}.tcs .tcdrop{width:84px}.tcs .tcdrop.mini{width:36px}.tcs .tcmat.many .tcdrop{width:62px}
@media (prefers-reduced-motion:reduce){.tcscrim,.tcdock.tcsheet,.tkc,.tx,.tchand .tkc.deal,html.tcards .twpair .twh[data-k]{animation:none!important;transition:none!important}}
`;document.head.appendChild(css);
window.TCARD=TC;
})();
