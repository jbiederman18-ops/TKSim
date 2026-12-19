/* ===================== THE MATCH CARD (the reveal's scoreboard) =====================
   The reveal (index.html srStage / srPlay) shows each show's card as a fight-night poster in that show's own colours: the
   show's name across the top, one banner per segment with the main event at the top, and the night's fans along the
   bottom. Every banner starts face down (the show's name running across it). They turn over one at a time from the
   bottom, first segment to main event: the wrestlers come up, the stars fill in, then the crowds that segment moved,
   each with its fans won or lost (only the crowds that changed), and the show's total along the bottom.
   Shows play one after another (one poster at a time). After the last main
   event the posters fold to one tile each — show name and fans tonight — which are the switch between the shows' crowds.
   Each segment's crowds come from airing (seg.fg, fans per crowd in tenths of a K, adding up to seg.fdr). Older shows
   only kept which way each crowd moved (seg.fi), so their banners show arrows instead of numbers. */
(function(){
/* a theme: page (bg, bg2), banner (row), banner rule, accent a (names, logo), accent b (VS, kickers), logo fill (ink), logo edge */
const MC_TV={
 dynamite:{bg:'#0a0c2c',bg2:'#170d40',row:'#121647',row2:'#0c0e30',rule:'#e0ad3c',a:'#f6cf62',b:'#5bb4ff',ink:'linear-gradient(180deg,#ffffff 0,#fff3c4 38%,#d9a03a 58%,#fff0bd 100%)',edge:'#1c3aa6'},
 collision:{bg:'#170504',bg2:'#330904',row:'#3a0c07',row2:'#1d0604',rule:'#ff7a1a',a:'#ffd23a',b:'#ff4a26',ink:'linear-gradient(180deg,#fffbd0 0,#ffd23a 35%,#ff8a1c 65%,#e8291c 100%)',edge:'#5c0c05'},
 rampage:{bg:'#050f08',bg2:'#0c2410',row:'#0f2a12',row2:'#07170a',rule:'#8cf03c',a:'#c2ff5c',b:'#f2f2f2',ink:'linear-gradient(180deg,#f6ffe6 0,#c2ff5c 50%,#52b81c 100%)',edge:'#0b2908'},
 roh:{bg:'#0c0909',bg2:'#260709',row:'#2a090d',row2:'#150506',rule:'#c8a646',a:'#e3c160',b:'#e0242c',ink:'linear-gradient(180deg,#fff4cf 0,#e3c160 55%,#9c7a22 100%)',edge:'#6b0a10'},
 dream:{bg:'#0d0d10',bg2:'#1f1a0c',row:'#1d1a12',row2:'#121012',rule:'#d9b458',a:'#f2d27a',b:'#f2f2f2',ink:'linear-gradient(180deg,#ffffff 0,#f2d27a 55%,#b48a2c 100%)',edge:'#3a2a08'}};
const MC_TV_KEY={dynamite:'dynamite',collision:'collision',rampage:'rampage','ring of honor':'roh'};
/* PPVs: [bg, bg2, accent, second accent] — the same events ppvtheme.js stages */
const MC_PX={rumble:['#081428','#10294a','#8fb8ff','#ff5a4e'],revolution:['#120626','#2c0c55','#ea6bff','#38d6ff'],mania:['#0d0a22','#26164a','#ffd36b','#9b7bff'],
 don:['#04170f','#0b3322','#56e6a0','#ff4fc0'],mitb:['#06150c','#103020','#5ed68a','#e9c45c'],allin:['#070b22','#141d4e','#7d97ff','#ffffff'],
 slam:['#1e0a18','#4a1426','#ffa040','#ff5a86'],allout:['#08121b','#14273a','#ff3b30','#7cc8ff'],gear:['#160d06','#3a2410','#eeb050','#d0582c'],
 survivor:['#0c0e11','#22262c','#d4dbe4','#e2332b'],asrumble:['#081430','#14306a','#7aa4ff','#ffd34a'],asbrawl:['#0d0e11','#262a31','#c9ced8','#e2332b'],
 asmania:['#080c26','#16245e','#5d84ff','#ff4545'],asslammy:['#160506','#3a0b0f','#ff3b3b','#f2f2f2'],asheat:['#1a0703','#45160a','#ff7a30','#ffd23a'],
 asbash:['#04141c','#0c3446','#45d6ff','#ffd23a'],ashavoc:['#12081a','#2c1042','#ff8a24','#a95cff'],asstarr:['#0a0b1e','#1d2150','#f4d672','#6f7cff']};
/* any other show name gets one of these, always the same one for that name */
const MC_ANY=[['#071618','#0e3438','#4fe0d0','#ffd23a'],['#160a1c','#36124a','#e46cff','#ffd23a'],['#0f1114','#262b33','#e6eaf0','#ff4a3a'],
 ['#170f04','#3a2508','#ffc04a','#4ab0ff'],['#04101c','#0c2a4a','#5cc0ff','#ff6a4a'],['#14060a','#3a0c18','#ff5a7a','#ffd8a0']];
const mix=(a,b,t)=>{const p=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));const A=p(a),B=p(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
function mcPal([bg,bg2,a,b]){return {bg,bg2,row:mix(bg2,'#ffffff',.06),row2:bg,rule:a,a,b,ink:`linear-gradient(180deg,#ffffff 0,${mix(a,'#ffffff',.55)} 40%,${a} 62%,${mix(a,'#ffffff',.4)} 100%)`,edge:mix(bg,'#000000',.4)}}
function mcHash(s){let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h}
/* the PPV's theme key, by its name (o.title), the same way ppvtheme.js picks its stage */
function mcPxKey(o){if(!o||!o.ppv||typeof window.PX_T!=='object')return null;const n=String(o.title||'').toLowerCase();const as=typeof S!=='undefined'&&S&&S.as;
 const hit=k=>{const nm=PX_T[k].name.toLowerCase();return n===nm||n.startsWith(nm)};const ks=Object.keys(PX_T);return ks.find(k=>!!PX_T[k].as===!!as&&hit(k))||ks.find(k=>hit(k))||null}
/* the show a block is: its own name (block.sh, or the label's first part for shows aired before it was kept) */
function mcShow(o,b){if(b.brand==='x')return String(b.label||'Dream matches').replace(/^[^A-Za-z0-9]+/,'');if(o.ppv)return o.title;return b.sh||String(b.label||'').split(' — ')[0]||o.title}
/* what a poster is called: the show on a TV night; on a PPV every booker runs the same event, so it's whose card it is */
function mcWho(o,b){if(b.brand==='x'||!o.ppv)return mcShow(o,b);const k=b.brand;const n=String(srNm(k)||'').trim();/* a booker who left their name blank is "You" */return /^you$/i.test(n)?'Your card':`${n}’s card`}
function mcTheme(o,b){if(b.brand==='x')return MC_TV.dream;const nm=mcShow(o,b);
 if(o.ppv){const k=mcPxKey(o);if(k&&MC_PX[k])return mcPal(MC_PX[k])}
 /* the look its GM picked (brand.js): its colours and its title lettering */
 /* o.look: the shows' looks by the stage's own keys, when the stage renamed them (p/ai/c/d don't mean this screen's seats there) */
 const br=o.look?(typeof brThemeId==='function'&&brThemeId(o.look[b.brand])):typeof brTheme==='function'&&brTheme(b.brand);if(br)return Object.assign(mcPal(br.pal),{tf:br.f,tk:br.k,tl:br.ls});
 const tk=MC_TV_KEY[String(nm).toLowerCase()];if(tk)return MC_TV[tk];return mcPal(MC_ANY[mcHash(nm)%MC_ANY.length])}
const mcVars=t=>`--mc-bg:${t.bg};--mc-bg2:${t.bg2};--mc-row:${t.row};--mc-row2:${t.row2};--mc-rule:${t.rule};--mc-a:${t.a};--mc-b:${t.b};--mc-ink:${t.ink};--mc-edge:${t.edge}${t.tf?`;--mc-tf:${t.tf};--mc-tw:400;--mc-ts:normal;--mc-tk:${t.tk};--mc-tl:${t.tl}`:''}`;
/* names the way a poster prints them: the first name small over the last name */
function mcSplit(w){const p=String(w.name).trim().split(/\s+/);let last=p.pop();/* a particle stays with the name it belongs to: Andrade / El Ídolo */while(p.length>1&&/^(el|la|los|las|de|del|da|di|do|dos|van|von|der|le|du|st\.?)$/i.test(p[p.length-1]))last=p.pop()+' '+last;return [p,last]}
function mcName(w){const [p,last]=mcSplit(w);return `${p.length?`<small>${esc(p.join(' '))}</small>`:''}<b${last.length>10?' class="l3"':last.length>7?' class="l2"':''}>${esc(last)}</b>`}
/* the wrestler standing in the banner: everyone's card photo, fading into the banner around them */
function mcFig(w){return `<span class="mcfg">${typeof portrait==='function'?portrait(w):''}</span>`}
/* the belt over a name is the one they walked in with: titles as they stood before the show (airPair's result keeps them as ch0, and that result becomes S.last),
   so a new champion isn't crowned on the banner before the result turns over */
hookStep('airPair','matchcard: belts before the show',{before(ctx){const h=ctx.ch0={};try{for(const k in S.titles)h[k]=(S.titles[k].holders||[]).slice()}catch(e){}},
 after(ctx,out){try{if(out&&typeof out==='object')out.ch0=ctx.ch0}catch(e){}}});
function mcBelt(id,o){const h=o&&o.ch0;if(!h)return typeof titlesOf==='function'?titlesOf(id)[0]:null;const k=Object.keys(h).find(k=>S.titles[k]&&h[k].includes(id));return k?S.titles[k]:null}
function mcSide(c,dir,o,s){const w=S.w[c.id];if(!w)return '';const t=mcBelt(c.id,o);
 return `<div class="mcsd ${dir}${c.r?' r'+c.r:''}"><span class="mcph">${mcFig(w)}<i class="mcwin">WIN</i>${typeof window.sxStrip==='function'?window.sxStrip(s,c.id):''}</span><span class="mcnm">${t?`<em class="mcch">${esc(t.n)}</em>`:''}${mcName(w)}${c.info?`<span class="mcpt">${esc(c.info)}</span>`:''}</span></div>`}
/* the crowds this segment moved and by how much: only the ones that changed, biggest first, then the segment's total */
function mcFans(o,it){const s=it.s,tot=qhFd(o,it),g=s.fg;let chips='';
 if(g&&typeof g==='object'&&typeof fgIc==='function'){chips=Object.keys(g).filter(k=>Math.round(Math.abs(g[k])/100)>0&&FG_C[k]).sort((a,b)=>Math.abs(g[b])-Math.abs(g[a]))
  .map((k,i)=>`<span class="mcc ${g[k]>0?'up':'dn'}" style="--fgc:${FG_C[k]};--i:${i}" title="${esc(FG_N[k]||k)}">${fgIc(k)}<b>${qhFmt(g[k])}</b></span>`).join('')}
 else if(s.fi&&s.fi.length&&typeof fgIc==='function')chips=s.fi.map(([k,v],i)=>`<span class="mcc ${v>0?'up':'dn'}" style="--fgc:${FG_C[k]||'#fff'};--i:${i}" title="${esc(FG_N[k]||k)}">${fgIc(k)}<b>${v>0?'▲':'▼'}</b></span>`).join('');
 const lo=typeof qhLoIcon==='function'?qhLoIcon(s):'';
 return `<div class="mcfx">${chips||'<span class="mcc nil">No crowd moved</span>'}<span class="mctot ${tot>0?'good':tot<0?'bad':''}">${lo?`<span class="twfi">${lo}</span>`:''}${qhFmt(tot)}</span></div>`}
function mcNote(s){const ns=s.notes||[];const ev=typeof arcEvOf==='function'?ns.map(arcEvOf).filter(Boolean):[];
 /* v759: a new feud storyline announced on this segment (feuddir.js) plays in its own box, like an arc step */
 const fdo=typeof window.fdEvOf==='function'?window.fdEvOf:()=>null;const fe=ns.map(fdo).filter(Boolean);
 const lead=ns.find(n=>!(typeof arcEvOf==='function'&&arcEvOf(n))&&!fdo(n));
 const mw=s.bd&&s.bd.mw;
 /* v772: the stats this segment moved, counted up or down with the reason (statpop.js) */const sx=typeof window.sxHtml==='function'?window.sxHtml(s):'';
 return lead||ev.length||mw||fe.length||sx?`<div class="mcnote">${lead?`<div class="twnote">${esc(lead)}</div>`:''}${mw?`<div class="twnote mwhy">${esc(mw)}</div>`:''}${sx}${ev.map(arcEvHtml).join('')}${fe.map(window.fdEvHtml).join('')}</div>`:''}
/* v849: everyone in a segment is on its banner, each with their own Ring, Mic and Popularity (statpop.js keeps them as s.sv).
   A side of one is the big poster layout; a side of two or more pictures its two biggest names as mini cards (photo, last
   name, stats); everyone else (the third of a trios team, the rest of a multi-person match) gets a row along the bottom of
   the banner. Shows aired before the stats were kept (no s.sv) use srPick's one-a-side layout. */
function mcTeams(s){if(!s||!s.sv||!S.w)return null;const by=x=>x.filter(id=>S.w[id]).sort((a,b)=>S.w[b].pop-S.w[a].pop);
 const sd=(s.sd||[]).map(by),wi=s.wi==null?-1:s.wi;let sides=[];const ex=[];
 if(sd.length<=2){sides=sd.map((x,i)=>({ids:x,r:wi<0?'':wi===i?'w':'l'})).filter(x=>x.ids.length);if(wi>0)sides.sort((a,b)=>(a.r==='w'?0:1)-(b.r==='w'?0:1))}
 else{const W=sd[wi]||sd[0],ot=by(sd.filter(x=>x!==W).flat());sides=[{ids:W,r:wi>=0?'w':''},{ids:ot,r:wi>=0?'l':''}].filter(x=>x.ids.length)}
 /* up to four a side, two to a row: a side of three or four makes the whole banner two rows tall */
 sides.forEach((x,i)=>{x.d=i?'r':'l';x.ids.slice(4).forEach(id=>ex.splice(i?ex.length:0,0,{id,d:x.d,r:x.r}));x.ids=x.ids.slice(0,4)});
 const seen=new Set([...sides.flatMap(x=>x.ids),...ex.map(x=>x.id)]);Object.keys(s.sv).forEach(id=>{if(!seen.has(id)&&S.w[id])ex.push({id,d:sides.length?'r':'l',r:''})});
 return {sides,ex}}
const mcSx=(s,id,inl)=>typeof window.sxStrip==='function'?window.sxStrip(s,id,inl):'';
/* a side of two: a mini card each, the bigger name on the outside */
function mcTag(x,o,s){return `<div class="mcsd ${x.d} tag${x.ids.length>2?' g2':''}${x.r?' r'+x.r:''}">${x.ids.map(id=>{const w=S.w[id],t=mcBelt(id,o);
 return `<span class="mcmi"><span class="mcph">${mcFig(w)}${mcSx(s,id)}</span><span class="mcmn">${t?`<em class="mcch">${esc(t.n)}</em>`:''}<b>${esc(mcSplit(w)[1])}</b></span></span>`}).join('')}<i class="mcwin">WIN</i></div>`}
/* the rest of the match, along the bottom of the banner under their own side; a big match lists the ones whose stats moved */
function mcRest(ex,s){if(!ex.length)return '';let l=ex,more=0;
 if(ex.length>6){const mv=x=>{const v=s.sv[x.id];return v&&(v[0]!==v[3]||v[1]!==v[4]||v[2]!==v[5])};l=ex.filter(mv).slice(0,6);more=ex.length-l.length}
 const chip=x=>`<span class="mcxc${x.r?' r'+x.r:''}"><b>${esc(mcSplit(S.w[x.id])[1])}</b>${mcSx(s,x.id,1)}</span>`;
 return `<div class="mcxr"><div class="mcxa">${l.filter(x=>x.d==='l').map(chip).join('')}</div><div class="mcxa r">${l.filter(x=>x.d!=='l').map(chip).join('')}${more?`<span class="mcxm">+${more} more</span>`:''}</div></div>`}
function mcRow(o,b,bi,si){const s=b.segs[si],n=b.segs.length,main=n>1&&si===n-1,T=mcTeams(s);if(T)return mcRowT(o,b,bi,si,s,n,main,T);const cs=srPick(s);const it={s,b,bi,si};
 const kind=String(s.sub||'').split(' · ').pop()||'';const vs=s.wi==null||s.wi<0?'&amp;':'vs';
 const mid=`<div class="mcmid">${kind?`<span class="mck">${esc(kind)}</span>`:''}${cs&&cs.length>1?`<i class="mcvs">${vs}</i>`:''}<span class="mcst">${SR_GHOST}</span></div>`;
 const face=cs&&cs.length?(cs.length>1?mcSide(cs[0],'l',o,s)+mid+mcSide(cs[1],'r',o,s):`<div class="mcone">${mcSide(cs[0],'l',o,s)}${mid}</div>`):`<div class="mctx"><span>${esc(s.txt)}</span>${mid}</div>`;
 return `<div class="mcr${main?' me':''}" id="srw-${bi}-${si}" data-k="${bi}-${si}"><div class="mcbk"><span class="mcno" aria-hidden="true">${String(si+1).padStart(2,'0')}</span><b>${main?'Main event':'Segment '+(si+1)}</b>${main?SR_DRUM:''}</div>
 <div class="mcfr${cs&&cs.length>1?'':' solo'}">${face}</div><div class="mcres">${mcFans(o,it)}${mcNote(s)}</div></div>`}
function mcRowT(o,b,bi,si,s,n,main,T){const it={s,b,bi,si},sd=T.sides;
 const kind=String(s.sub||'').split(' · ').pop()||'';const vs=s.wi==null||s.wi<0?'&amp;':'vs';
 const mid=`<div class="mcmid">${kind?`<span class="mck">${esc(kind)}</span>`:''}${sd.length>1?`<i class="mcvs">${vs}</i>`:''}<span class="mcst">${SR_GHOST}</span></div>`;
 const side=x=>x.ids.length>1?mcTag(x,o,s):mcSide({id:x.ids[0],r:x.r},x.d,o,s);
 const face=sd.length?(sd.length>1?side(sd[0])+mid+side(sd[1]):`<div class="mcone">${side(sd[0])}${mid}</div>`):`<div class="mctx"><span>${esc(s.txt)}</span>${mid}</div>`;
 return `<div class="mcr${main?' me':''}${sd.some(x=>x.ids.length>2)?' two':''}" id="srw-${bi}-${si}" data-k="${bi}-${si}"><div class="mcbk"><span class="mcno" aria-hidden="true">${String(si+1).padStart(2,'0')}</span><b>${main?'Main event':'Segment '+(si+1)}</b>${main?SR_DRUM:''}</div>
 <div class="mcfr${sd.length>1?'':' solo'}">${face}</div>${mcRest(T.ex,s)}<div class="mcres">${mcFans(o,it)}${mcNote(s)}</div></div>`}
/* one poster: the show's name, its banners top (main event) to bottom (opener), the night's fans */
/* v851: on a computer (desk.js) each show's poster is laid out for the card that was booked, like a puzzle. Every banner
   asks for the room its wrestlers need (mcNeed, in "photo widths": a side of one stands with its name beside it, a side of
   two to four needs a mini card each, the plate and stars sit between); banners fill rows in running order until the next
   one wouldn't fit, then each row is stretched to the full width in proportion (24 columns). The main event always has a
   row of its own, and a row holding a side of three or four stands a little taller. Phones keep one banner under another. */
/* the room each banner needs, in photo widths: a side of one is its photo and name (2), a side of two to four a mini card
   each, the plate and stars between them (1.1) */
function mcNeed(s){const T=mcTeams(s);const n=T?T.sides.map(x=>x.ids.length):(srPick(s)||[]).map(()=>1);
 if(!n.length)return {w:3,big:false};return {w:n.reduce((a,k)=>a+(k<=1?2:k),0)+1.1,big:n.some(k=>k>2),two:n.length===2}}
/* how many photo widths fit across a row when the poster has r rows: the rows share the poster's height (the main event's
   row a third taller), a photo is .82 of its banner's height, and each banner gives ~56px to its crowds and note */
function mcWH(){return [Math.min(1700,(window.innerWidth||1400)*.96),Math.max(420,(window.innerHeight||900)-230)]}
function mcCap(r,main){const [W,H]=mcWH();const h=H/(r+(main?.35:0))-56;return W/Math.max(40,.82*h)}
function mcPack(ix,b,cap){const n=b.segs.length,rows=[];let cur=null;
 ix.forEach(si=>{const main=n>1&&si===n-1,nd=mcNeed(b.segs[si]);
  if(main||!cur||cur.w+nd.w>cap){cur={it:[],w:0,main,big:false};rows.push(cur)}
  cur.it.push({si,w:nd.w,two:nd.two});cur.w+=nd.w;cur.big=cur.big||nd.big;if(main)cur=null});return rows}
function mcLayout(b){const ix=b.segs.map((s,si)=>si).reverse(),n=b.segs.length,hasMain=n>1;
 /* the fewest rows that hold the card: try 1, 2, 3… rows until packing at that row height needs no more rows than that */
 let rows=null;for(let r=1;r<=n;r++){const t=mcPack(ix,b,mcCap(r-(hasMain?1:0),hasMain));if(t.length<=r){rows=t;break}}
 rows=rows||mcPack(ix,b,99);
 const cs={},mid={};rows.forEach(r=>{let left=24;r.it.forEach((x,k)=>{const c=k===r.it.length-1?left:Math.max(4,Math.round(24*x.w/r.w));cs[x.si]=c;left-=c})});
 /* a two-sided banner with room to spare between its sides shows its crowds and note there, under the stars, instead of in a strip below */
 const [W,H]=mcWH(),fr=rows.reduce((a,r)=>a+(r.main?1.35:r.big?1.15:1),0);
 rows.forEach(r=>{const fw=.82*H*(r.main?1.35:r.big?1.15:1)/fr;r.it.forEach(x=>{if(x.two&&W*cs[x.si]/24-x.w*fw>=280)mid[x.si]=1})});
 return {cs,mid,gr:rows.map(r=>r.main?'minmax(0,1.35fr)':r.big?'minmax(0,1.15fr)':'minmax(0,1fr)').join(' ')}}
function mcPoster(o,k,i){const bi=o.blocks.findIndex(b=>b.brand===k);if(bi<0)return '';const b=o.blocks[bi],t=mcTheme(o,b),nm=mcWho(o,b);
 const sub=k==='x'?`Week ${o.week}`:`${esc(o.ppv?o.title:srNm(k))} · Week ${o.week}`;
 const L=mcLayout(b);const rows=b.segs.map((s,si)=>mcRow(o,b,bi,si).replace('<div class="mcr',`<div style="--cs:${L.cs[si]}" class="mcr${L.mid[si]?' mid':''}`)).reverse().join('');
 return `<div class="mcp${i?'':' on'}" data-k="${k}" style="${mcVars(t)}"><div class="mch" data-nm="${esc(mcShow(o,b))}"><div class="mclogo" style="--n:${Math.max(6,nm.length)}">${esc(nm)}</div><div class="mcsub">${sub}</div></div>
 <div class="mcrows" style="--mcgr:${L.gr}">${rows||'<div class="muted center">Nothing aired.</div>'}</div>
 ${k==='x'?'':`<div class="mcft" id="srs-${k}"><span class="mcfl">Fans tonight</span><b>+0</b><em class="mcto"></em></div>`}</div>`}
function mcHtml(R){const o=R.o;const ks=R.ks.filter(k=>o.blocks.some(b=>b.brand===k));if(o.blocks.some(b=>b.brand==='x'))ks.push('x');R.mck=ks;mcFitSoon();
 return `<div class="mcwrap${ks.length>2?' many':''}" id="mc" style="--mcn:${ks.length}">${ks.map((k,i)=>mcPoster(o,k,i)).join('')}<div class="mchint" id="mc-hint" hidden></div></div>`}
/* every name on the card fits its banner: each one steps down a pixel at a time until it's no wider than its space (a
   main event's bigger portraits and stars leave less of it), and only a name that can't fit at the smallest size is cut */
function mcFit(root){root=root||document.getElementById('mc');if(!root)return;root.querySelectorAll('.mcnm b,.mcnm small,.mcch,.mcmn b,.mcxc>b').forEach(e=>{e.style.fontSize='';
 if(!e.clientWidth||e.scrollWidth<=e.clientWidth)return;const min=e.tagName==='B'?9:8;let f=parseFloat(getComputedStyle(e).fontSize);while(f>min&&e.scrollWidth>e.clientWidth){f-=1;e.style.fontSize=f+'px'}
 /* widths are measured in whole pixels: one more step clears the fraction that's left over */if(f>min)e.style.fontSize=Math.max(min,f-1)+'px'})}
function mcFitSoon(){requestAnimationFrame(()=>{mcFit();mcPaint(document.querySelector('#mc .mcp.on'))});/* the poster's own lettering may still be on its way the first time: fit again once it's in */
 if(document.fonts&&document.fonts.load)document.fonts.load("800 20px BCU").then(()=>mcFit(),()=>{});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>mcFit())}
window.addEventListener('resize',()=>{if(document.getElementById('mc'))mcFit()});
/* on a TV night the whole reveal screen takes the poster's colours and the poster runs edge to edge; a PPV keeps its own
   stage (ppvtheme.js), and once the posters fold the screen goes back to the game's own */
const MC_VARS=['--mc-bg','--mc-bg2','--mc-rule','--mc-a','--mc-b'];
function mcPaint(p){const m=document.getElementById('modal');if(!m)return;const sh=m.querySelector('.sheet');
 if(!p||!sh||(SRV&&(SRV.tv&&!SRV.lg||SRV.o&&SRV.o.ppv))||!document.getElementById('srv')){m.classList.remove('mcfill');return}
 MC_VARS.forEach(v=>sh.style.setProperty(v,p.style.getPropertyValue(v)));m.classList.add('mcfill')}
/* the poster for this show comes up (the others step aside on a phone); true when it changed */
function mcOn(k){const el=document.getElementById('mc');if(!el)return false;const p=el.querySelector(`.mcp[data-k="${k}"]`);if(!p||p.classList.contains('on'))return false;
 el.querySelectorAll('.mcp.on').forEach(x=>x.classList.remove('on','in'));p.classList.add('on','in');mcFit(p);mcPaint(p);
 /* the next show's fans so far are measured against the best total already in */
 const R=SRV;if(R&&k!=='x'){const done=R.ks.filter(x=>x!==k&&R.seen.some(it=>it.b.brand===x));const to=p.querySelector('.mcto');
  if(to&&done.length){const best=done.map(x=>[x,R.seen.filter(it=>it.b.brand===x).reduce((a,it)=>a+qhFd(R.o,it),0)]).sort((a,b)=>b[1]-a[1])[0];to.innerHTML=`To beat: ${esc(mcShowOf(best[0]))} ${qhFmt(best[1])}`}}
 try{if(!R||!R.tv||R.lg)el.scrollIntoView({block:'nearest'})}catch(e){}return true}
function mcShowOf(k){const R=SRV,b=R&&R.o.blocks.find(x=>x.brand===k);return b?mcWho(R.o,b):srNm(k)}
/* the banner being played is lit; the one before it closes its note */
function mcCur(h){const el=document.getElementById('mc');if(!el)return;el.querySelectorAll('.mcr.cur').forEach(x=>{if(x!==h)x.classList.remove('cur')});if(!h)return;h.classList.add('cur');
 if(!(SRV&&SRV.tv&&!SRV.lg))try{h.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(e){}}
/* a banner face up with everything showing, straight away */
function mcSettle(it){const h=srHalfEl(it);if(!h)return;h.classList.remove('drum');h.classList.add('up','dn','nt','now');mcKeepSoon(h);const sv=h.querySelector('.mcst');if(sv&&!sv.querySelector('.twfg'))sv.innerHTML=srStars(it.s.stars,'',it.s.ov)}
/* after the last main event: each poster folds to a tile (name and fans tonight) — every show's side by side */
function mcFold(){const el=document.getElementById('mc');if(!el||el.classList.contains('fold'))return;mcPaint(null);el.classList.add('fold');el.querySelectorAll('.mcp').forEach(p=>{p.classList.remove('in');p.classList.toggle('on',p.dataset.k!=='x')});el.querySelectorAll('.mcr.cur').forEach(x=>x.classList.remove('cur'))}
/* v774: once a segment's results are in (its crowds, note, arc step, stat changes), the whole banner and everything under
   it is scrolled into the part of the screen you can actually see, and it stays there until you tap on. The reveal's sheet
   runs past the bottom of the screen (room to swipe it down), so the sheet's own box can't be trusted for "visible". */
function mcKeep(h){if(!h||!h.isConnected||(SRV&&SRV.tv&&!SRV.lg))return;const sh=h.closest('.sheet');if(!sh)return;
 const z=typeof window.pageZ==='function'?window.pageZ():1,sr=sh.getBoundingClientRect(),vh=window.visualViewport?visualViewport.height:innerHeight;
 const vt=Math.max(sr.top,0)+8,vb=Math.min(sr.bottom,vh)-8;let t=h.getBoundingClientRect().top,b=h.getBoundingClientRect().bottom;
 const n=h.querySelector('.mcnote');if(n&&n.offsetParent){const r=n.getBoundingClientRect();t=Math.min(t,r.top);b=Math.max(b,r.bottom)}
 let d=b>vb?b-vb:0;if(t-d<vt)d=t-vt;/* taller than the screen: its top goes to the top, the rest a scroll away */
 if(Math.abs(d)>=2)try{sh.scrollBy({top:d/z,behavior:'smooth'})}catch(e){sh.scrollTop+=d/z}}
function mcKeepSoon(h){if(!h)return;requestAnimationFrame(()=>mcKeep(h));setTimeout(()=>mcKeep(h),600)/* again once an arc step has opened */}
if(typeof srChart==='function')hookStep('srChart','matchcard.js: keep the results in view',{after(c,out,it){try{if(typeof srHalfEl==='function')mcKeepSoon(srHalfEl(it))}catch(e){console.warn(e)}}});
/* autoplay: how much longer to hold on a banner so its note, arc step and stat changes can be read (about 260 words a minute,
   less the time the round already gave them) */
function mcReadMs(){const n=document.querySelector('#mc .mcr.cur.nt .mcnote');if(!n||!n.offsetParent)return 0;
 const w=(n.innerText||'').split(/\s+/).filter(Boolean).length;return Math.max(0,Math.min(6000,w*230-2500))}
function mcHint(t){const h=document.getElementById('mc-hint');if(h){h.textContent=t||'';h.hidden=!t}}
Object.assign(window,{mcKeep,mcReadMs,mcHtml,mcOn,mcCur,mcSettle,mcFold,mcHint,mcTheme,mcShow,mcWho,mcFit,mcPaint});
if(typeof openModal==='function')hookStep('openModal','matchcard.js: the poster fill',{before(){const m=document.getElementById('modal');if(m)m.classList.remove('mcfill')}});
if(typeof closeModal==='function')hookStep('closeModal','matchcard.js: the poster fill',{before(){const m=document.getElementById('modal');if(m)m.classList.remove('mcfill')}});

const c=document.createElement('style');c.id='mccss';c.textContent=`
.mcwrap{position:relative;margin:4px auto 6px;max-width:600px}
/* the poster fills the screen */
html.lk-hy #modal.mcfill:has(#srv){background:var(--mc-bg)}
html.lk-hy #modal.mcfill:has(#srv)>.sheet{background:linear-gradient(180deg,var(--mc-bg2) 0,var(--mc-bg) 420px,var(--mc-bg) 100%);transition:background .35s}
#modal.mcfill .mcp{background:var(--mc-tex);box-shadow:none}
#modal.mcfill .mch{background:none}
#modal.mcfill .mcft{background:color-mix(in srgb,var(--mc-bg2) 70%,#000)}
#modal.mcfill .sr-title{color:var(--mc-a)}
#modal.mcfill .livebug span{background:rgba(0,0,0,.35)}
#modal.mcfill .twnext,#modal.mcfill .sr-ctl .muted{color:color-mix(in srgb,var(--mc-a) 75%,#fff)}
#modal.mcfill .sr-ctl .mini{background:rgba(0,0,0,.35)}#modal.mcfill .sr-ctl .mini.on{background:var(--gold);color:var(--ink)}
@media (max-width:699px){#modal.mcfill .mcwrap:not(.fold){margin-left:-16px;margin-right:-16px;max-width:none}}
.srv.mcard .twpair[hidden]{display:none}
.mcp{display:none;position:relative;--mc-tex:linear-gradient(180deg,color-mix(in srgb,var(--mc-bg2) 90%,var(--mc-b)) 0,transparent 150px);
 background:var(--mc-tex),linear-gradient(180deg,var(--mc-bg2) 0,var(--mc-bg) 220px,var(--mc-bg) calc(100% - 160px),var(--mc-bg2) 100%);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--mc-rule) 35%,transparent);color:#fff;overflow:hidden}
/* the poster's lettering: heavy, upright, condensed */
.mcp{--mc-f:'BCU','BC','Barlow Condensed',Impact,sans-serif}
.mcp.on{display:block}
.mcp.in{animation:mcIn .45s cubic-bezier(.2,.9,.3,1)}
@keyframes mcIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
/* the poster's print: a halftone dot screen top and bottom, a split bar in the show's two colours along the top edge */
.mcp>*{position:relative;z-index:1}
.mcp::before{content:'';position:absolute;inset:0;z-index:0;pointer-events:none;background:radial-gradient(circle,color-mix(in srgb,var(--mc-a) 30%,transparent) 1.1px,transparent 1.7px) 0 0/7px 7px;
 -webkit-mask:linear-gradient(180deg,#000 0,transparent 170px,transparent calc(100% - 150px),#000 100%);mask:linear-gradient(180deg,#000 0,transparent 170px,transparent calc(100% - 150px),#000 100%)}
.mch::after{content:'';position:absolute;left:0;right:0;top:0;height:5px;background:linear-gradient(90deg,var(--mc-b) 0 50%,var(--mc-a) 50% 100%)}
.mch{position:relative;padding:20px 12px 14px;text-align:center;overflow:hidden}
/* the show's name again, huge and outlined, behind the logo */
.mch::before{content:attr(data-nm);position:absolute;left:50%;top:50%;transform:translate(-50%,-52%);font:var(--mc-tw,800) 118px/1 var(--mc-tf,var(--mc-f));text-transform:uppercase;letter-spacing:-.01em;white-space:nowrap;
 color:transparent;-webkit-text-stroke:1.5px color-mix(in srgb,var(--mc-a) 22%,transparent);pointer-events:none}
.mclogo,.mcsub{position:relative}
.mclogo{display:inline-block;max-width:100%;font:var(--mc-ts,italic) var(--mc-tw,900) min(44px,calc(640px * var(--mc-tk,1) / var(--n)))/.9 var(--mc-tf,'BC'),Impact,sans-serif;text-transform:uppercase;letter-spacing:var(--mc-tl,.01em);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 .08em .04em;
 background:var(--mc-ink);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 var(--mc-edge)) drop-shadow(0 -1px 0 var(--mc-edge))}
.mcsub{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:8px;font:800 11px/1 var(--mc-f);letter-spacing:.22em;text-transform:uppercase;color:#fff}
.mcsub::before,.mcsub::after{content:'';flex:0 1 44px;height:2px;background:var(--mc-b)}
.mcrows{display:flex;flex-direction:column;perspective:900px;container-type:inline-size;
 --lh:clamp(92px,25cqw,124px);--fw:clamp(80px,25cqw,124px)}
.mcr{position:relative;background:linear-gradient(90deg,color-mix(in srgb,var(--mc-b) 16%,transparent) 0,transparent 34% 66%,color-mix(in srgb,var(--mc-a) 13%,transparent) 100%),linear-gradient(180deg,color-mix(in srgb,var(--mc-row) 55%,transparent),color-mix(in srgb,var(--mc-row2) 85%,transparent));transition:background .3s}
.mcr.me{--lh:clamp(116px,32cqw,156px);--fw:clamp(96px,27cqw,150px)}
.mcr::before,.mcr:last-child::after{content:'';position:absolute;left:0;right:0;top:0;height:2px;z-index:4;pointer-events:none;
 background:linear-gradient(90deg,color-mix(in srgb,var(--mc-rule) 45%,transparent),var(--mc-rule) 18%,color-mix(in srgb,var(--mc-rule) 45%,#fff) 50%,var(--mc-rule) 82%,color-mix(in srgb,var(--mc-rule) 45%,transparent))}
.mcr:last-child::after{top:auto;bottom:0}
/* face down: a match still to be announced — the banner's number huge and outlined behind its label, on a dot screen that clears toward the middle */
.mcbk{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:10px;overflow:hidden;z-index:2;transition:opacity .25s .2s;
 background:radial-gradient(42% 90% at 50% 50%,var(--mc-row2) 30%,transparent 100%),radial-gradient(circle,color-mix(in srgb,var(--mc-b) 26%,transparent) 1px,transparent 1.6px) 0 0/6px 6px,var(--mc-row2)}
.mcno{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:800 calc(var(--lh) * 1.15)/1 var(--mc-f);letter-spacing:-.02em;color:transparent;
 -webkit-text-stroke:1.5px color-mix(in srgb,var(--mc-a) 26%,transparent);pointer-events:none}
.mcbk b{position:relative;font:800 13px/1 var(--mc-f);letter-spacing:.2em;text-transform:uppercase;color:#fff;padding:6px 12px 5px;background:color-mix(in srgb,var(--mc-b) 24%,#000);box-shadow:inset 0 0 0 1.5px var(--mc-b)}
.mcr.me .mcbk b{font-size:18px;padding:7px 16px 6px;color:#111;background:var(--mc-a);box-shadow:none}
.mcbk .twdrum{position:relative;display:none;color:var(--mc-a);background:#000;padding:4px 6px}.mcr.drum .mcbk .twdrum{display:inline-flex}
/* next up: the label and the number light */
.mcr.cur:not(.up) .mcbk{box-shadow:inset 0 0 0 2px var(--mc-a)}
.mcr.cur:not(.up) .mcbk b{color:#111;background:var(--mc-a);box-shadow:none}
.mcr.cur:not(.up) .mcno{-webkit-text-stroke-color:color-mix(in srgb,var(--mc-a) 45%,transparent)}
.mcr.up .mcbk{opacity:0;pointer-events:none}
.mcr.up:not(.now) .mcfr{animation:mcFlip .5s cubic-bezier(.25,.9,.35,1) both;transform-origin:50% 50%;backface-visibility:hidden}
@keyframes mcFlip{from{transform:rotateX(-92deg);opacity:.3}to{transform:none;opacity:1}}
/* face up */
.mcfr{position:relative;isolation:isolate;overflow:hidden;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:4px;padding:0 6px;height:var(--lh)}
.mcfr.solo{display:block}
/* a segment with no wrestlers keeps the same banner height as the rest, its text centred in it */
.mcfr.solo:has(.mctx){display:grid;grid-template-columns:minmax(0,1fr);height:auto;min-height:var(--lh);padding:8px 10px}
/* one side (or none): the stars still sit in the middle, over the crowds */
.mcone,.mctx{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:6px;height:100%}
/* with one name, the empty side gives most of its room to that name, so a long one (Nightingale, Aficionado) fits on a phone */
.mcone{grid-template-columns:minmax(0,1fr) auto minmax(0,.6fr)}
.mctx>span{font:800 17px/1.1 var(--mc-f);text-transform:uppercase;color:#fff;text-align:left}
/* each side: the wrestler stands at the outer edge of the banner, cut off by its bottom rule, the name beside them */
.mcsd{display:flex;align-items:center;min-width:0;height:100%;padding-left:calc(var(--fw) * .72)}
.mcsd.r{flex-direction:row-reverse;text-align:right;padding-left:0;padding-right:calc(var(--fw) * .72)}
/* on a phone the name tucks further over its portrait (and the main event's portraits are a little narrower), so a long name stays readable */
@container (max-width:380px){.mcr.me{--fw:clamp(80px,26cqw,150px)}.mcsd{padding-left:calc(var(--fw) * .58)}.mcsd.r{padding-left:0;padding-right:calc(var(--fw) * .58)}}
.mcph{position:absolute;top:0;bottom:0;left:0;width:var(--fw);overflow:hidden;pointer-events:none}
.mcsd.r .mcph{left:auto;right:0}
.mcfg{position:absolute;left:0;right:0;top:0;bottom:0;-webkit-mask:radial-gradient(70% 85% at 50% 30%,#000 50%,transparent 100%);mask:radial-gradient(70% 85% at 50% 30%,#000 50%,transparent 100%)}
.mcfg img,.mcfg svg{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 10%}
.mcwin{position:absolute;left:0;right:0;bottom:0;width:max-content;margin:0 auto;padding:2px 8px 1px;font:800 11px/1.3 var(--mc-f);letter-spacing:.16em;text-align:center;color:#111;background:var(--mc-a);transform:translateY(110%);transition:transform .3s;z-index:1}
.mcr.dn .mcsd.rw .mcwin{transform:none}
/* the wrestler's Ring, Mic and Popularity along the bottom of their photo; the WIN tag rises above it. Until the segment's
   results are in, a stat that will move shows the number it started at; then it ticks to the new one and flashes (statpop.js) */
.mcsv{position:absolute;left:0;right:0;bottom:0;z-index:2;display:flex;justify-content:center;align-items:baseline;gap:5px;padding:9px 2px 2px;white-space:nowrap;background:linear-gradient(0deg,rgba(0,0,0,.78),rgba(0,0,0,.5) 60%,rgba(0,0,0,0));text-shadow:0 1px 0 #000,0 0 6px rgba(0,0,0,.9)}
.mcsv>span{flex:none;display:inline-flex;align-items:baseline;padding:0 1px}
.mcsv i{font:900 italic 8px/1 'BC',sans-serif;color:#d8d4cc;margin-right:1px}
.mcsv b{font:800 italic 12px/1 'BC',sans-serif;color:#fff}
.mcsv .hi b{font-weight:900;font-size:13.5px}
.mcr:not(.nt) .mcsv .sxn{font-size:0}.mcr:not(.nt) .mcsv .sxn::after{content:attr(data-a);font-size:12px}.mcr:not(.nt) .mcsv .hi .sxn::after{font-size:13.5px}
.mcr.nt .mcsv .up b{color:#6fe39a}.mcr.nt .mcsv .dn b{color:#ff6b5f}
.mcsv .land{animation:mcsvUp 1.2s ease-out}.mcsv .dn.land{animation-name:mcsvDn}
@keyframes mcsvUp{0%{background:#6fe39a88}100%{background:transparent}}
@keyframes mcsvDn{0%{background:#ff6b5f88}100%{background:transparent}}
/* a side of two: mini cards side by side from the outer edge, each with its last name over its stats; one WIN for the team, from the top */
.mcsd.tag{position:relative;padding:0!important;gap:2px;align-items:stretch;justify-content:flex-start}
.mcmi{position:relative;flex:0 1 var(--fw);min-width:0;height:100%}
.mcsd.tag .mcph{width:100%;left:0;right:0}
.mcsd.tag .mcsv{gap:3px}
.mcmn{position:absolute;left:0;right:0;bottom:17px;z-index:2;display:flex;flex-direction:column;align-items:center;padding:0 2px;line-height:1;text-shadow:0 2px 0 rgba(0,0,0,.55),0 0 8px rgba(0,0,0,.8)}
.mcmn b{max-width:100%;font:800 clamp(11px,3.4cqw,16px)/1 var(--mc-f);text-transform:uppercase;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcmn .mcch{max-width:100%;font-size:8px;margin-bottom:1px}
/* three or four a side: the banner is two rows tall, the mini cards two to a row from the outer edge */
.mcr.two .mcfr{height:calc(var(--lh) * 2)}
.mcsd.tag.g2{flex-wrap:wrap;align-content:stretch;row-gap:2px}
.mcsd.tag.g2>.mcmi{flex:0 0 calc(50% - 1px);max-width:var(--fw);height:calc(50% - 1px)}
.mcsd.tag>.mcwin{top:3px;bottom:auto;z-index:3;transform:translateY(-140%)}
.mcr.dn .mcsd.rl .mcmn{opacity:.6;transition:opacity .4s}
/* the rest of the match: a row along the bottom of the banner, each name with its stats, under their own side */
.mcxr{display:none;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 10px;padding:4px 8px;background:rgba(0,0,0,.3);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--mc-rule) 25%,transparent)}
.mcr.up .mcxr{display:grid}
.mcxa{display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-width:0}.mcxa.r{align-items:flex-end}
.mcxc{display:inline-flex;align-items:baseline;gap:6px;max-width:100%;min-width:0}
.mcxc>b{min-width:0;font:800 13px/1.15 var(--mc-f);text-transform:uppercase;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcsv.inl{position:static;flex:none;padding:0;gap:4px;background:none}
.mcr.dn .mcxc.rl{opacity:.6}
.mcxm{font:700 10px/1.3 'BC',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.55)}
.mcph:has(.mcsv) .mcwin{bottom:17px;opacity:0;transition:transform .3s,opacity .2s}
.mcr.dn .mcsd.rw .mcph .mcwin{opacity:1}
.mcr.dn .mcsd.rl .mcfg{filter:grayscale(.7) brightness(.6);transition:filter .4s}
.mcr.dn .mcsd.rl .mcnm{opacity:.6;transition:opacity .4s}
.mcnm{position:relative;z-index:1;flex:1 1 0;display:flex;flex-direction:column;min-width:0;line-height:1;text-shadow:0 2px 0 rgba(0,0,0,.55),0 0 10px rgba(0,0,0,.7)}
.mcnm small{font:800 clamp(13px,3.9cqw,18px)/1 var(--mc-f);text-transform:uppercase;letter-spacing:.01em;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcnm b{font:800 clamp(20px,6.4cqw,30px)/.92 var(--mc-f);text-transform:uppercase;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:.04em}
.mcnm b.l2{font-size:clamp(17px,5.4cqw,26px)}.mcnm b.l3{font-size:clamp(14px,4.4cqw,22px)}
.mcr.me .mcnm small{font-size:clamp(14px,4.4cqw,21px)}
.mcr.me .mcnm b{font-size:clamp(23px,7.4cqw,36px)}.mcr.me .mcnm b.l2{font-size:clamp(19px,6cqw,30px)}.mcr.me .mcnm b.l3{font-size:clamp(15px,4.8cqw,25px)}
.mcch{font:800 clamp(8.5px,2.5cqw,11px)/1.15 var(--mc-f);font-style:normal;letter-spacing:.08em;text-transform:uppercase;color:var(--mc-a);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:2px}
.mcpt{font:600 10px/1.2 'Barlow',sans-serif;color:rgba(255,255,255,.75);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px}
/* the middle of the banner: the match plate, VS, the stars */
.mcmid{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:64px}
.mck{font:800 clamp(9px,2.6cqw,12px)/1 var(--mc-f);letter-spacing:.1em;text-transform:uppercase;color:#fff;white-space:nowrap;max-width:clamp(84px,26cqw,140px);overflow:hidden;text-overflow:ellipsis;
 padding:4px 7px 3px;background:color-mix(in srgb,var(--mc-b) 28%,#000);box-shadow:inset 0 0 0 1.5px var(--mc-b)}
.mcone .mck,.mctx .mck{max-width:150px}
.mcvs{font:800 clamp(24px,7.6cqw,36px)/.9 var(--mc-f);text-transform:uppercase;color:#fff;text-shadow:0 2px 0 var(--mc-edge)}
.mcr.me .mcvs{font-size:clamp(30px,9.6cqw,46px)}
.mcr.me .mck{background:var(--mc-a);color:#111;box-shadow:none}
.mcst .tws{font-size:15px}.mcr.me .mcst .tws{font-size:18px}
/* the crowds it moved, centred under the stars with the segment's total: hidden until the stars are in */
.mcfx{display:none;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px 5px;padding:6px 8px;background:rgba(0,0,0,.4);box-shadow:inset 0 1px 0 color-mix(in srgb,var(--mc-rule) 30%,transparent)}
.mcr.nt .mcfx{display:flex}
.mcc{display:inline-flex;align-items:center;gap:3px;padding:2px 6px 2px 4px;background:rgba(255,255,255,.06);box-shadow:inset 2px 0 0 var(--fgc)}
.mcr.nt:not(.now) .mcc{animation:mcChip .35s cubic-bezier(.2,1.4,.4,1) both;animation-delay:calc(var(--i) * .12s)}
@keyframes mcChip{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
.mcc .fgi{width:14px;height:14px;margin:0;color:var(--fgc)}
.mcc b{font:800 14px/1 var(--mc-f)}
.mcc.up b{color:#6fe39a}.mcc.dn b{color:#ff6b5f}
.mcc.nil{font:700 10px/1.4 'BC',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.55);box-shadow:none;background:none;padding-left:0}
.mctot{margin-left:3px;padding-left:8px;box-shadow:inset 1px 0 0 rgba(255,255,255,.22);display:inline-flex;align-items:center;gap:4px;font:800 19px/1 var(--mc-f);color:#fff}
.mctot.good{color:#6fe39a}.mctot.bad{color:#ff6b5f}
.mctot .twfi{opacity:1;margin:0}
.mcres{display:contents}
.mcnote{display:none;padding:2px 10px 8px;text-align:left;background:rgba(0,0,0,.4)}
.mcr.cur.nt .mcnote{display:block}
.mcnote .twnote{opacity:1;white-space:normal;color:rgba(255,255,255,.78)}
.mcr.cur.nt .twarc{display:block;animation:twarcIn .5s ease-out both}
.mcr.cur.up{background:linear-gradient(90deg,color-mix(in srgb,var(--mc-row) 80%,var(--mc-a)) 0,var(--mc-row2) 50%,color-mix(in srgb,var(--mc-row) 80%,var(--mc-a)) 100%)}
.mcr.flash{animation:mcFlash .8s ease-out}
@keyframes mcFlash{0%{box-shadow:inset 0 0 0 3px var(--mc-a)}100%{box-shadow:inset 0 0 0 0 transparent}}
/* the bottom of the poster: the night's fans */
.mcft{display:flex;align-items:baseline;gap:10px;padding:12px 14px 13px;background:color-mix(in srgb,var(--mc-bg2) 70%,#000);box-shadow:inset 0 3px 0 var(--mc-rule)}
.mcfl{font:800 17px/1 var(--mc-f);letter-spacing:.02em;text-transform:uppercase;color:#fff}
.mcft>b{font:800 32px/.9 var(--mc-f);color:var(--mc-a);white-space:nowrap}
.mcft>b.punch{animation:twPunch .5s cubic-bezier(.2,1.6,.4,1)}
.mcto{margin-left:auto;font:800 11px/1.2 var(--mc-f);font-style:normal;letter-spacing:.12em;text-transform:uppercase;color:var(--mc-b);text-align:right}
.mchint{font:700 10px/1 'BC',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);text-align:right;padding:6px 2px 0;grid-column:1/-1}
/* the main event: the room dims around its banner */
.srv.dim .mcwrap{position:relative;z-index:2}
.srv.dim .mcr:not(.cur){filter:brightness(.45)}
/* folded: one tile per show, side by side */
.mcwrap.fold{display:grid;grid-template-columns:repeat(min(var(--mcn),2),minmax(0,1fr));gap:8px}
.mcwrap.fold .mcp[data-k="x"]{display:none}
.mcwrap.fold .mcrows{display:none}
.mcwrap.fold .mch{padding:9px 8px 2px}
.mcwrap.fold .mclogo{font-size:min(26px,calc(300px * var(--mc-tk,1) / var(--n)))}
.mcwrap.fold .mcsub{margin-top:4px;font-size:9px;letter-spacing:.14em}
.mcwrap.fold .mcsub::before,.mcwrap.fold .mcsub::after{display:none}
.mcwrap.fold .mcp::before{opacity:.5}
.mcwrap.fold .mch::before{font-size:64px}
.mcwrap.fold .mcft{flex-direction:column;align-items:center;gap:3px;padding:6px 8px 9px;background:none}
.mcwrap.fold .mcfl{font-size:10px;letter-spacing:.14em;color:rgba(255,255,255,.7)}
.mcwrap.fold .mcto{display:none}
.mcwrap.fold .mcp.win{box-shadow:inset 0 0 0 2px var(--mc-a)}
.mcwrap.fold .mcp.win .mcfl::after{content:' · Wins the night';color:var(--mc-a)}
.mcp.tap{cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .2s;min-height:44px}
.mcp.tap:not(.sel){opacity:.55}
.mcp.tap.sel::after{content:'';position:absolute;left:50%;bottom:0;margin-left:-7px;border:7px solid transparent;border-bottom-color:var(--mc-a)}
/* the party TV: every show's poster side by side, played left to right */
@media (prefers-reduced-motion:reduce){.mcp.in,.mcr.up .mcfr,.mcr.nt .mcc,.mcr.flash,.mcsv .land{animation:none!important}}`;
document.head.appendChild(c);
})();
