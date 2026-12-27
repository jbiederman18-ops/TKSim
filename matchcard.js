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
 /* Dynamite: white slanted letters on a lit fuse (mcLetters), purple falling to deep blue (brand.js ART.echo) */
 dynamite:{bg:'#081430',bg2:'#24104f',row:'#1d1650',row2:'#0a0e2a',rule:'#b04dff',a:'#ffc93a',b:'#c04dff',ink:'none',edge:'#4a1a9e',lt:1,tf:"'Russo One'",tk:.84,tl:'.02em',
  get art(){return brArt('echo',this.a,this.b,['#6a3cff','#ff2f5e','#24104f','#0d1440','#ffc52e'])}},
 /* Collision: yellow letters crashing together (mcCrash) where red beams meet (brand.js ART.hud) */
 collision:{bg:'#0b0c10',bg2:'#1a2836',row:'#262a32',row2:'#101216',rule:'#ff2f2a',a:'#ffd60a',b:'#ff2f2a',wash:'#1a2836',ink:'linear-gradient(180deg,#ffff30 0,#ffd80c 50%,#ffa012 100%)',edge:'#1a0a04',lt:2,tf:"'Russo One'",tk:.86,tl:'0',
  get art(){return brArt('hud',this.a,this.b)}},
 rampage:{bg:'#050f08',bg2:'#0c2410',row:'#0f2a12',row2:'#07170a',rule:'#8cf03c',a:'#c2ff5c',b:'#f2f2f2',ink:'linear-gradient(180deg,#f6ffe6 0,#c2ff5c 50%,#52b81c 100%)',edge:'#0b2908'},
 roh:{bg:'#0c0909',bg2:'#260709',row:'#2a090d',row2:'#150506',rule:'#c8a646',a:'#e3c160',b:'#e0242c',ink:'linear-gradient(180deg,#fff4cf 0,#e3c160 55%,#9c7a22 100%)',edge:'#6b0a10'},
 dream:{bg:'#0d0d10',bg2:'#1f1a0c',row:'#1d1a12',row2:'#121012',rule:'#d9b458',a:'#f2d27a',b:'#f2f2f2',ink:'linear-gradient(180deg,#ffffff 0,#f2d27a 55%,#b48a2c 100%)',edge:'#3a2a08'}};
const MC_TV_KEY={dynamite:'dynamite',collision:'collision',rampage:'rampage','ring of honor':'roh'};
/* PPVs: [bg, bg2, accent, second accent] — the same events ppvtheme.js stages */
const MC_PX={rumble:['#081428','#10294a','#8fb8ff','#ff5a4e'],revolution:['#120626','#2c0c55','#ea6bff','#38d6ff'],mania:['#0d0a22','#26164a','#ffd36b','#9b7bff'],
 don:['#04170f','#0b3322','#56e6a0','#ff4fc0'],mitb:['#06150c','#103020','#5ed68a','#e9c45c'],allin:['#070b22','#141d4e','#7d97ff','#ffffff'],
 slam:['#1e0a18','#4a1426','#ffa040','#ff5a86'],allout:['#08121b','#14273a','#ff3b30','#7cc8ff'],gear:['#160d06','#3a2410','#eeb050','#d0582c'],
 asrumble:['#081430','#14306a','#7aa4ff','#ffd34a'],asbrawl:['#0d0e11','#262a31','#c9ced8','#e2332b'],
 asmania:['#080c26','#16245e','#5d84ff','#ff4545'],asslammy:['#160506','#3a0b0f','#ff3b3b','#f2f2f2'],asheat:['#1a0703','#45160a','#ff7a30','#ffd23a'],
 asbash:['#04141c','#0c3446','#45d6ff','#ffd23a'],ashavoc:['#12081a','#2c1042','#ff8a24','#a95cff'],asstarr:['#0a0b1e','#1d2150','#f4d672','#6f7cff']};
/* any other show name gets one of these, always the same one for that name */
const MC_ANY=[['#071618','#0e3438','#4fe0d0','#ffd23a'],['#160a1c','#36124a','#e46cff','#ffd23a'],['#0f1114','#262b33','#e6eaf0','#ff4a3a'],
 ['#170f04','#3a2508','#ffc04a','#4ab0ff'],['#04101c','#0c2a4a','#5cc0ff','#ff6a4a'],['#14060a','#3a0c18','#ff5a7a','#ffd8a0']];
const mix=(a,b,t)=>{const p=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));const A=p(a),B=p(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
function mcPal([bg,bg2,a,b]){return {bg,bg2,row:mix(bg2,'#ffffff',.06),row2:bg,rule:a,a,b,ink:`linear-gradient(180deg,#ffffff 0,${mix(a,'#ffffff',.55)} 40%,${a} 62%,${mix(a,'#ffffff',.4)} 100%)`,edge:mix(bg,'#000000',.4)}}
function mcHash(s){let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h}
/* the PPV's theme key, by its name (o.title), the same way ppvtheme.js picks its stage */
function mcPxKey(o){if(!o||!o.ppv||typeof window.PX_T!=='object')return null;const sb=typeof sbsPpvKey==='function'&&sbsPpvKey(o.title);if(sb&&PX_T[sb])return sb;const n=String(o.title||'').toLowerCase();const as=typeof S!=='undefined'&&S&&S.as;
 const hit=k=>{const nm=PX_T[k].name.toLowerCase();return n===nm||n.startsWith(nm)};const ks=Object.keys(PX_T);return ks.find(k=>!!PX_T[k].as===!!as&&hit(k))||ks.find(k=>hit(k))||null}
/* the show a block is: its own name (block.sh, or the label's first part for shows aired before it was kept) */
function mcShow(o,b){if(b.brand==='x')return String(b.label||'Dream matches').replace(/^[^A-Za-z0-9]+/,'');if(o.ppv)return o.title;return b.sh||String(b.label||'').split(' — ')[0]||o.title}
/* what a poster is called: the show on a TV night; on a PPV every booker runs the same event, so it's whose card it is */
function mcWho(o,b){if(b.brand==='x'||!o.ppv)return mcShow(o,b);const k=b.brand;const n=String(srNm(k)||'').trim();/* a booker who left their name blank is "You" */return /^you$/i.test(n)?'Your card':`${n}’s card`}
/* a look (brand.js brThemeId) as a theme */
const mcLook=br=>Object.assign(mcPal(br.pal),br.ink?{ink:br.ink}:{},br.edge?{edge:br.edge}:{},{wash:br.wash,tw:br.w,tf:br.f,tk:br.k,tl:br.ls,tt:br.tt,sh:br.sh,art:br.art});
function mcTheme(o,b){if(b.brand==='x')return MC_TV.dream;const nm=mcShow(o,b);
 if(o.ppv){const k=mcPxKey(o);if(k&&MC_PX[k])return mcPal(MC_PX[k])}
 /* the look its GM picked (brand.js): its colours and its title lettering */
 /* o.look: the shows' looks by the stage's own keys, when the stage renamed them (p/ai/c/d don't mean this screen's seats there) */
 const br=o.look?(typeof brThemeId==='function'&&brThemeId(o.look[b.brand])):typeof brTheme==='function'&&brTheme(b.brand);if(br)return mcLook(br);
 const tk=MC_TV_KEY[String(nm).toLowerCase()];if(tk)return MC_TV[tk];
 /* a solo show by another name keeps the classic look of the slot it plays in */
 if(typeof S!=='undefined'&&S&&!S.online&&b.brand==='p')return MC_TV.dynamite;return mcPal(MC_ANY[mcHash(nm)%MC_ANY.length])}
const mcVars=t=>`--mc-bg:${t.bg};--mc-bg2:${t.bg2};--mc-row:${t.row};--mc-row2:${t.row2};--mc-rule:${t.rule};--mc-a:${t.a};--mc-b:${t.b};--mc-ink:${t.ink};--mc-edge:${t.edge}${t.tf?`;--mc-tf:${t.tf};--mc-tw:${t.tw||400};--mc-ts:normal;--mc-tk:${t.tk};--mc-tl:${t.tl};--mc-fit:155cqw${t.tt?`;--mc-tt:${t.tt}`:''}`:''}${t.art?Object.entries({hd:t.art.hd,bk:t.art.bk,rl:t.art.rl,rh:t.art.rh,fd:t.art.fd,ho:t.art.hold,gh:t.art.hd&&'none',gn:t.art.gn,...Object.fromEntries(Object.entries(t.art.lb||{}).map(([k,v])=>[k==='c'?'lc2':'l'+k,v]))}).filter(e=>e[1]).map(([k,v])=>`;--mc-${k}:${v}`).join(''):''}${t.sh?`;--mc-sh:${t.sh};--mc-lc:${t.ink&&t.tf?t.a:'#fff'};--mc-ink:none;--mc-fl:none;--mc-dk:36px`:''}${t.wash?`;--mc-w:${t.wash}`:''}`;
/* a poster with one banner still face down, for the look picker (brand.js); no id: the classic look */
/* Dynamite's lettering: white letters whose sides run from gold through magenta to purple across the word; the fuse under them burns towards the end */
window.mcLetters=nm=>{const c=[...String(nm)],n=Math.max(1,c.length-1);return `<span class="mclt" role="img" aria-label="${esc(nm)}">${c.map((x,i)=>{const t=i/n*2;return `<i style="--s:${t<1?mix('#ffb81e','#ff2f8e',t):mix('#ff2f8e','#8a3cff',t-1)}">${x===' '?'&ensp;':esc(x)}</i>`}).join('')}</span>`};
/* the fuse's lit end, the flash behind the letters and the crack between them, as pictures for the styles below */
const mcPic=(w,h,s)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" viewBox="0 0 ${w} ${h}">${s}</svg>`)}")`;
const mcRay=(x,y,n,r,q,o=0)=>`M${Array.from({length:n*2},(_,i)=>{const k=i%2?q:r*(.72+.28*((i*5%7)/6)),t=o+i*Math.PI/n;return `${(x+k*Math.cos(t)).toFixed(1)} ${(y+k*Math.sin(t)).toFixed(1)}`}).join('L')}Z`;
const MC_SPARK=mcPic(100,112,`<radialGradient id="g"><stop stop-color="#fff3a0" stop-opacity=".95"/><stop offset=".45" stop-color="#ff9a1e" stop-opacity=".5"/><stop offset="1" stop-color="#ff3d6a" stop-opacity="0"/></radialGradient><path d="M0 107.5C34 109 52 98 54 62" fill="none" stroke="#1a0c2e" stroke-width="13"/><path d="M0 107.5C34 109 52 98 54 62" fill="none" stroke="#8a6236" stroke-width="8.6"/><path d="M0 107.5C34 109 52 98 54 62" fill="none" stroke="#f0d9a8" stroke-width="8.6" stroke-dasharray="6 4"/><circle cx="54" cy="46" r="46" fill="url(#g)"/><path d="${mcRay(54,46,9,42,11,.2)}" fill="#ffb01e"/><path d="${mcRay(54,46,7,27,8,.5)}" fill="#fff"/><g fill="#ffd84a"><circle cx="90" cy="22" r="3"/><circle cx="18" cy="20" r="2.6"/><circle cx="92" cy="66" r="2.4"/></g>`),
 MC_BURST=mcPic(460,200,`<radialGradient id="g"><stop stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="#ffd21e" stop-opacity=".6"/><stop offset="1" stop-color="#ff3a1e" stop-opacity="0"/></radialGradient><ellipse cx="230" cy="100" rx="225" ry="96" fill="url(#g)"/><g transform="translate(230 100) scale(1.5 1)"><path d="${mcRay(0,0,15,98,26,.1)}" fill="#ff3a1e" fill-opacity=".7"/><path d="${mcRay(0,0,11,84,20,.35)}" fill="#ff9a1e" fill-opacity=".9"/></g>`),
 MC_CRACK=mcPic(42,162,'<path d="M24 0L6 46L25 64L4 102L24 116L15 162L36 110L16 98L37 58L17 44L32 0Z" fill="#1c0605"/>');
const mcCrash=nm=>{const c=[...String(nm)],m=(c.length-1)/2;return `<span class="mccr" role="img" aria-label="${esc(nm)}">${c.map((x,i)=>{const d=m?(i-m)/m:0;return x===' '?'<i>&ensp;</i>':`<i style="--k:${(d<0?-13:d>0?13:0)};--d:${Math.sign(d)};font-size:${(1.32-.32*Math.abs(d)).toFixed(3)}em">${esc(x)}</i>`}).join('')}</span>`};
const mcLogo=(t,nm)=>`<div class="mclogo${t.lt?' lt':''}" style="--n:${Math.max(6,nm.length)}">${t.lt===2?mcCrash(nm):t.lt?mcLetters(nm):esc(nm)}</div>`;
/* any word in a poster's lettering (p: the poster), for the winner's banner (bout.js) */
window.mcWord=(p,w)=>mcLogo({lt:p&&p.querySelector('.mccr')?2:p&&p.querySelector('.mclt')?1:0},w);
window.mcSample=(id,nm)=>{const br=brThemeId(id),t=br?mcLook(br):MC_TV[MC_TV_KEY[String(nm).toLowerCase()]]||MC_TV.dynamite;return `<div class="mcp on" style="${mcVars(t)}"><div class="mch" data-nm="${esc(nm)}">${mcLogo(t,nm)}<div class="mcsub">Week 1</div></div><div class="mcrows"><div class="mcr me"><div class="mcbk"><b>Main event</b></div></div></div></div>`};
/* names the way a poster prints them: the first name small over the last name */
function mcName(w){const own=typeof posterName==='function'&&posterName(w.name);if(own)return own;const p=String(w.name).trim().split(/\s+/);let last=p.pop();/* a particle stays with the name it belongs to: Andrade / El Ídolo */while(p.length>1&&/^(el|la|los|las|de|del|da|di|do|dos|van|von|der|le|du|st\.?)$/i.test(p[p.length-1]))last=p.pop()+' '+last;return `${p.length?`<small>${esc(p.join(' '))}</small>`:''}<b${last.length>10?' class="l3"':last.length>7?' class="l2"':''}>${esc(last)}</b>`}
/* the wrestler standing in the banner: everyone's card photo, fading into the banner around them */
function mcFig(w){return `<span class="mcfg">${typeof portrait==='function'?portrait(w):''}</span>`}
/* the belt over a name is the one they walked in with: titles as they stood before the show (airPair's result keeps them as ch0, and that result becomes S.last),
   so a new champion isn't crowned on the banner before the result turns over */
hookStep('airPair','matchcard: belts before the show',{before(ctx){const h=ctx.ch0={};try{for(const k in S.titles)h[k]=(S.titles[k].holders||[]).slice()}catch(e){}},
 after(ctx,out){try{if(out&&typeof out==='object')out.ch0=ctx.ch0}catch(e){}}});
function mcBelt(id,o){const h=o&&o.ch0;if(!h)return typeof titlesOf==='function'?titlesOf(id)[0]:null;const k=Object.keys(h).find(k=>S.titles[k]&&h[k].includes(id));return k?S.titles[k]:null}
function mcSide(c,dir,o,s){const w=S.w[c.id];if(!w)return '';const t=mcBelt(c.id,o);
 return `<div class="mcsd ${dir}${c.r?' r'+c.r:''}${typeof sbsOn==='function'&&sbsOn()?' c-'+w.fgc:''}"><span class="mcph">${mcFig(w)}<i class="mcwin">WIN</i>${typeof window.sxStrip==='function'?window.sxStrip(s,c.id):''}</span><span class="mcnm">${t?`<em class="mcch">${esc(t.n)}</em>`:''}${mcName(w)}${c.info?`<span class="mcpt">${esc(c.info)}</span>`:''}</span></div>`}
/* what moved the Casuals, on a line of its own under the crowds (seg.mx, fbMix in fanbase.js): [[factor, arrows]…]. Nights aired in
   v1096–v1099 kept star power and quality only: 1, or [star power, quality with a drop as positive] */
const MC_MIX={star:'Star power',q:'Quality',title:'Title',spec:'Match type',feud:'Feud',prod:'Production',trait:'Trait'};
function mcMix(s){let m=s.mx;if(!m)return '';if(m===1)m=[1,1];if(!Array.isArray(m[0]))m=[['star',m[0]],['q',-m[1]]];
 const ar=v=>v==='e'?'<b class="nil">counted earlier</b>':v?`<b class="${v>0?'up':'dn'}">${(v>0?'▲':'▼').repeat(Math.abs(v))}</b>`:'<b class="nil">–</b>';
 return `<div class="mcmx" title="What moved the Casuals most${m.some(x=>x[1]==='e')?'. A big name pulls them in once a night, in their first segment':''}">${typeof fgIc==='function'?fgIc('cas'):''}${m.filter(x=>MC_MIX[x[0]]).map(([k,v])=>`<span>${MC_MIX[k]} ${ar(v)}</span>`).join('')}</div>`}
/* the crowds this segment moved and by how much: only the ones that changed, biggest first, then the segment's total */
function mcFans(o,it){const s=it.s,tot=qhFd(o,it),g=s.fg;let chips='';
 const mx=mcMix(s);
 if(g&&typeof g==='object'&&typeof fgIc==='function'){chips=Object.keys(g).filter(k=>Math.round(Math.abs(g[k])/100)>0&&FG_C[k]).sort((a,b)=>Math.abs(g[b])-Math.abs(g[a]))
  .map((k,i)=>`<span class="mcc ${g[k]>0?'up':'dn'}" style="--fgc:${FG_C[k]};--i:${i}" title="${esc(FG_N[k]||k)}">${fgIc(k)}<b>${qhFmt(g[k])}</b></span>`).join('')}
 else if(s.fi&&s.fi.length&&typeof fgIc==='function')chips=s.fi.map(([k,v],i)=>`<span class="mcc ${v>0?'up':'dn'}" style="--fgc:${FG_C[k]||'#fff'};--i:${i}" title="${esc(FG_N[k]||k)}">${fgIc(k)}<b>${v>0?'▲':'▼'}</b></span>`).join('');
 const lo=typeof qhLoIcon==='function'?qhLoIcon(s):'';
 return `<div class="mcfx">${chips||'<span class="mcc nil">No crowd moved</span>'}<span class="mctot ${tot>0?'good':tot<0?'bad':''}">${lo?`<span class="twfi">${lo}</span>`:''}${qhFmt(tot)}</span>${mx}</div>`}
/* a belt's first champion made at a PPV (applyMatch's note): its own gold box, whatever else happened in the match */
const MC_BIG=/^👑 ((?:A star is|Stars are) made!) (.+)$/u;
function mcNote(s){const bg=(s.notes||[]).map(n=>MC_BIG.exec(n)).filter(Boolean),ns=(s.notes||[]).filter(n=>!MC_BIG.test(n));
 /* the arc stops on this segment, any GM's: the segment carries them (seg.ae, arcs.js); a night aired before v976 has only this GM's own */
 const evOf=n=>(s.ae||[]).find(e=>e.t===n)||(typeof arcEvOf==='function'?arcEvOf(n):null);const ev=ns.map(evOf).filter(Boolean);
 /* v759: a new feud storyline announced on this segment (feuddir.js) plays in its own box, like an arc step */
 const fdo=typeof window.fdEvOf==='function'?window.fdEvOf:()=>null;const fe=ns.map(fdo).filter(Boolean);
 /* v904: what happened in the match (a situation, an approved spot, who answered an open challenge) always tells its story here,
    with who got hurt in it; otherwise the segment's first note */
 const big=ns.filter(n=>/^(⚡|🎤)/u.test(n)),hurt=ns.some(n=>n.startsWith('⚡'))?ns.filter(n=>/^(🚑 Serious|🩹)/u.test(n)):[];
 const leads=big.length?big.concat(hurt):ns.filter(n=>!evOf(n)&&!fdo(n)).slice(0,1);
 const mw=s.bd&&s.bd.mw;
 /* v772: the stats this segment moved, counted up or down with the reason (statpop.js) */const sx=typeof window.sxHtml==='function'?window.sxHtml(s):'';
 /* the pieces of the Ace's spade this segment won (seg.ax, acefx.js) */const ax=s.ax&&s.ax.length&&typeof aceSegHtml==='function'?s.ax.map(aceSegHtml).join(''):'';
 return bg.length||leads.length||ev.length||mw||fe.length||sx||ax?`<div class="mcnote">${bg.map(x=>`<div class="mcbig"><b>👑 ${esc(x[1])}</b><span>${esc(x[2])}</span></div>`).join('')}${leads.map(n=>`<div class="twnote">${esc(n)}</div>`).join('')}${mw?`<div class="twnote mwhy">${esc(mw)}</div>`:''}${sx}${ev.map(arcEvHtml).join('')}${ax}${fe.map(window.fdEvHtml).join('')}</div>`:''}
/* Meatopia (v986): each side of a banner stands in their own home city, by fan style (cityw-*.webp, 400x200), and the two meet
   at the VS. Once the result is in, the winner's city takes the whole banner. Two from the same city get two different parts of it */
const MC_CT=['tech','blood','flip','chaos','beef'];
function mcCity(cs){if(typeof sbsOn!=='function'||!sbsOn()||!cs||!cs.length)return '';const k=cs.map(c=>S.w[c.id]&&S.w[c.id].fgc);if(!k.every(x=>MC_CT.includes(x)))return '';
 return k.map((x,i)=>`<i class="mcci ${x} ${cs.length<2?'one':i?'r':'l'}${cs[i].r?' c'+cs[i].r:''}${i&&k[0]===x?' twin':''}" aria-hidden="true"></i>`).join('')}
function mcRow(o,b,bi,si){const s=b.segs[si],n=b.segs.length,main=n>1&&si===n-1,cs=srPick(s),city=mcCity(cs);const it={s,b,bi,si};
 const kind=String(s.sub||'').split(' · ').pop()||'';const vs=s.wi==null||s.wi<0?'&amp;':'vs';
 const mid=`<div class="mcmid">${kind?`<span class="mck">${esc(kind)}</span>`:''}${cs&&cs.length>1?`<i class="mcvs">${vs}</i>`:''}<span class="mcst">${SR_GHOST}</span></div>`;
 const face=cs&&cs.length?(cs.length>1?mcSide(cs[0],'l',o,s)+mid+mcSide(cs[1],'r',o,s):`<div class="mcone">${mcSide(cs[0],'l',o,s)}${mid}</div>`):`<div class="mctx"><span>${esc(s.txt)}</span>${mid}</div>`;
 return `<div class="mcr${main?' me':''}" id="srw-${bi}-${si}" data-k="${bi}-${si}"><div class="mcbk"><span class="mcno" aria-hidden="true">${String(si+1).padStart(2,'0')}</span><b>${main?'Main event':'Segment '+(si+1)}</b>${main?SR_DRUM:''}</div>
 <div class="mcfr${cs&&cs.length>1?'':' solo'}${city?' cty':''}">${city}${face}</div>${mcFans(o,it)}${mcNote(s)}</div>`}
/* one poster: the show's name, its banners top (main event) to bottom (opener), the night's fans */
function mcPoster(o,k,i){const bi=o.blocks.findIndex(b=>b.brand===k);if(bi<0)return '';const b=o.blocks[bi],t=mcTheme(o,b),nm=mcWho(o,b);
 const sub=k==='x'?`Week ${o.week}`:`${esc(o.ppv?o.title:srNm(k))}`;
 const rows=b.segs.map((s,si)=>mcRow(o,b,bi,si)).reverse().join('');
 return `<div class="mcp${i?'':' on'}" data-k="${k}" style="${mcVars(t)}"><div class="mch" data-nm="${esc(mcShow(o,b))}">${mcLogo(t,nm)}<div class="mcsub">${sub}</div></div>
 <div class="mcrows">${rows||'<div class="muted center">Nothing aired.</div>'}</div>
 ${k==='x'?'':`<div class="mcft" id="srs-${k}"><span class="mcfl">Fans tonight</span><b>+0</b><em class="mcto"></em></div>`}</div>`}
function mcHtml(R){const o=R.o;const ks=R.ks.filter(k=>o.blocks.some(b=>b.brand===k));if(o.blocks.some(b=>b.brand==='x'))ks.push('x');R.mck=ks;mcFitSoon();
 return `<div class="mcwrap${ks.length>2?' many':''}" id="mc" style="--mcn:${ks.length}">${ks.map((k,i)=>mcPoster(o,k,i)).join('')}<div class="mchint" id="mc-hint" hidden></div></div>`}
/* every name on the card fits its banner: each one steps down a pixel at a time until it's no wider than its space (a
   main event's bigger portraits and stars leave less of it), and only a name that can't fit at the smallest size is cut */
function mcFit(root){root=root||document.getElementById('mc');if(!root)return;root.querySelectorAll('.mcpn').forEach(mcFitOwn);root.querySelectorAll('.mcnm b,.mcnm small,.mcch,.mck').forEach(e=>{e.style.fontSize='';
 /* the text against the room inside the padding, to the fraction: a name over by half a pixel still gets cut to "…" */
 if(!e.clientWidth)return;const rg=document.createRange();rg.selectNodeContents(e);const pad=parseFloat(getComputedStyle(e).paddingRight)+parseFloat(getComputedStyle(e).paddingLeft),z=e.getBoundingClientRect().width/e.offsetWidth||1;
 /* a name on several lines (Meatopia) also has to fit the lines it's allowed */const clamp=e.tagName==='SMALL'&&getComputedStyle(e).whiteSpace!=='nowrap';
 const over=()=>e.scrollWidth>e.clientWidth||clamp&&e.scrollHeight>e.clientHeight+parseFloat(getComputedStyle(e).fontSize)/2||rg.getBoundingClientRect().width>e.getBoundingClientRect().width-pad*z+.02;
 if(!over())return;const min=e.tagName==='B'?9:8;let f=parseFloat(getComputedStyle(e).fontSize);while(f>min&&over()){f-=1;e.style.fontSize=f+'px'}
 /* widths are measured in whole pixels: one more step clears the fraction that's left over */if(f>min)e.style.fontSize=Math.max(min,f-1)+'px'})}
/* a name set line by line (posterName, sbs.js) steps down as one piece until its widest word and its height both fit the banner */
function mcFitOwn(e){e.style.fontSize='';const pl=e.parentNode,fr=pl.closest('.mcfr');if(!fr||!e.clientWidth)return;
 const over=()=>[e,...e.children].some(x=>x.scrollWidth>x.clientWidth+1)||pl.offsetHeight+parseFloat(getComputedStyle(pl).marginBottom)>fr.clientHeight*(fr.clientHeight>200&&fr.clientWidth<fr.clientHeight*1.25?.5:1)-4;/* a tall banner's plate sits over the body: never up to the face */
 let f=parseFloat(getComputedStyle(e).fontSize);while(f>9&&over()){f-=1;e.style.fontSize=f+'px'}}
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
 if(!(SRV&&SRV.tv&&!SRV.lg))try{if(!(window.boutView&&boutView(h)))h.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(e){}}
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
.mcp{display:none;position:relative;--mc-tex:linear-gradient(180deg,color-mix(in srgb,var(--mc-bg2) 90%,var(--mc-w,var(--mc-b))) 0,transparent 150px);
 background:var(--mc-tex),linear-gradient(180deg,var(--mc-bg2) 0,var(--mc-bg) 220px,var(--mc-bg) calc(100% - 160px),var(--mc-bg2) 100%);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--mc-rule) 35%,transparent);color:#fff;overflow:hidden}
/* the poster's lettering: heavy, upright, condensed */
.mcp{--mc-f:'BCU','BC','Barlow Condensed',Impact,sans-serif}
.mcp.on{display:block}
.mcp.in{animation:mcIn .45s cubic-bezier(.2,.9,.3,1)}
@keyframes mcIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
/* the poster's print: a halftone dot screen top and bottom, a split bar in the show's two colours along the top edge */
.mcp>*{position:relative;z-index:1}
.mcp::before{content:'';position:absolute;inset:0;z-index:0;pointer-events:none;background:var(--mc-hd,radial-gradient(circle,color-mix(in srgb,var(--mc-a) 30%,transparent) 1.1px,transparent 1.7px) 0 0/7px 7px);
 -webkit-mask:linear-gradient(180deg,#000 var(--mc-ho,0px),transparent 170px,transparent calc(100% - 150px),#000 100%);mask:linear-gradient(180deg,#000 var(--mc-ho,0px),transparent 170px,transparent calc(100% - 150px),#000 100%)}
.mch::after{content:'';position:absolute;left:0;right:0;top:0;height:5px;background:linear-gradient(90deg,var(--mc-b) 0 50%,var(--mc-a) 50% 100%)}
.mch{position:relative;container-type:inline-size;padding:20px 12px 14px;text-align:center;overflow:hidden}
/* the show's name again, huge and outlined, behind the logo (a look with a backdrop of its own has that there instead) */
.mch::before{content:attr(data-nm);display:var(--mc-gh,block);position:absolute;left:50%;top:50%;transform:translate(-50%,-52%);font:var(--mc-tw,800) 118px/1 var(--mc-tf,var(--mc-f));text-transform:var(--mc-tt,uppercase);letter-spacing:-.01em;white-space:nowrap;
 color:transparent;-webkit-text-stroke:1.5px color-mix(in srgb,var(--mc-a) 22%,transparent);pointer-events:none}
.mclogo,.mcsub{position:relative}
.mclogo{display:inline-block;font:var(--mc-ts,italic) var(--mc-tw,900) min(44px,calc(640px * var(--mc-tk,1) / var(--n)),calc(var(--mc-fit,220cqw) * var(--mc-tk,1) / var(--n)))/.9 var(--mc-tf,'BC'),Impact,sans-serif;text-transform:var(--mc-tt,uppercase);letter-spacing:var(--mc-tl,.01em);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:.4em .4em;margin:-.4em -.32em -.36em;max-width:calc(100% + .64em);
 background:var(--mc-ink);-webkit-background-clip:text;background-clip:text;color:var(--mc-lc,transparent);text-shadow:var(--mc-sh,none);filter:var(--mc-fl,drop-shadow(0 3px 0 var(--mc-edge)) drop-shadow(0 -1px 0 var(--mc-edge)))}
.mclt{--spark:${MC_SPARK}}.mccr{--burst:${MC_BURST};--crack:${MC_CRACK}}
.mclogo.lt{overflow:visible;background:none;filter:none;color:#fff;font-style:italic;letter-spacing:.03em;padding:.06em .1em .2em;margin:0;max-width:none}
/* the fuse starts under the first letter and curls up past the last one */
.mclt{position:relative;display:inline-block;color:#fff;line-height:1;white-space:nowrap}
.mclt i{position:relative;z-index:1;font-style:italic;color:#fff;text-shadow:${Array.from({length:12},(_,i)=>`${(.04*Math.cos(i*Math.PI/6)).toFixed(3)}em ${(.04*Math.sin(i*Math.PI/6)).toFixed(3)}em 0 #12082c`).join(',')},${Array.from({length:7},(_,i)=>`${(.035+(i+1)*.015).toFixed(3)}em ${(.03+(i+1)*.011).toFixed(3)}em 0 ${i<5?'var(--s)':'color-mix(in srgb,var(--s) 45%,#000)'}`).join(',')}}
.mclt{margin-right:.62em}
.mclt::after{content:'';position:absolute;z-index:0;left:.05em;right:-.1em;bottom:-.17em;height:.085em;border-radius:.05em;background:linear-gradient(180deg,rgba(255,255,255,.35),transparent 45%,rgba(0,0,0,.45)),repeating-linear-gradient(115deg,#f0d9a8 0 .06em,#8a6236 .06em .1em);box-shadow:0 0 0 .022em #1a0c2e}
.mclt::before{content:'';position:absolute;z-index:2;right:-.92em;bottom:-.17em;width:1em;height:1.12em;background:var(--spark) 100% 100%/100% 100% no-repeat}
@media (prefers-reduced-motion:no-preference){.mch .mclt::before{animation:mcSpark .9s steps(1) infinite}}
@keyframes mcSpark{0%,100%{filter:none}30%{filter:brightness(1.25)}55%{filter:brightness(.88)}80%{filter:brightness(1.12)}}
.mccr{position:relative;display:inline-flex;align-items:center;justify-content:center;line-height:1;isolation:isolate}
.mccr i{font-style:normal;display:inline-block;transform:skewX(calc(var(--k) * 1deg));color:#ffe11a;margin:0 .012em;text-shadow:${Array.from({length:12},(_,i)=>`${(.036*Math.cos(i*Math.PI/6)).toFixed(3)}em ${(.036*Math.sin(i*Math.PI/6)).toFixed(3)}em 0 #1c0605`).join(',')},${Array.from({length:7},(_,i)=>`calc(var(--d) * ${(.03+(i+1)*.017).toFixed(3)}em) ${(.02+(i+1)*.006).toFixed(3)}em 0 ${i<5?'#ff3324':'#8a0f0c'}`).join(',')},0 .05em .3em #000}
.mccr::before{content:'';position:absolute;z-index:-1;left:50%;top:50%;width:4.6em;height:2em;transform:translate(-50%,-50%);background:var(--burst) 50%/100% 100% no-repeat}
.mccr::after{content:'';position:absolute;z-index:2;left:50%;top:50%;width:.2em;height:1.5em;transform:translate(-50%,-50%);background:var(--crack) 50%/100% 100% no-repeat}
.mcsub{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:8px;font:800 11px/1 var(--mc-f);letter-spacing:.22em;text-transform:uppercase;color:#fff}
.mcsub::before,.mcsub::after{content:'';flex:0 1 44px;height:2px;background:var(--mc-b)}
.mcrows{display:flex;flex-direction:column;container-type:inline-size;
 --lh:clamp(92px,25cqw,124px);--fw:clamp(80px,25cqw,124px)}
.mcr{position:relative;background:linear-gradient(90deg,color-mix(in srgb,var(--mc-b) 16%,transparent) 0,transparent 34% 66%,color-mix(in srgb,var(--mc-a) 13%,transparent) 100%),linear-gradient(180deg,color-mix(in srgb,var(--mc-row) 55%,transparent),color-mix(in srgb,var(--mc-row2) 85%,transparent));transition:background .3s}
.mcr.me{--lh:clamp(116px,32cqw,156px);--fw:clamp(96px,27cqw,150px)}
.mcr::before,.mcr:last-child::after{content:'';position:absolute;left:0;right:0;top:0;height:var(--mc-rh,2px);z-index:4;pointer-events:none;
 background:var(--mc-rl,linear-gradient(90deg,color-mix(in srgb,var(--mc-rule) 45%,transparent),var(--mc-rule) 18%,color-mix(in srgb,var(--mc-rule) 45%,#fff) 50%,var(--mc-rule) 82%,color-mix(in srgb,var(--mc-rule) 45%,transparent)))}
.mcr:last-child::after{top:auto;bottom:0}
/* face down: a match still to be announced — the banner's number huge and outlined behind its label, on a dot screen that clears toward the middle */
.mcbk{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:10px;overflow:hidden;z-index:2;transition:opacity .25s .2s;
 background:var(--mc-fd,radial-gradient(42% 90% at 50% 50%,var(--mc-row2) 30%,transparent 100%)),var(--mc-bk,radial-gradient(circle,color-mix(in srgb,var(--mc-b) 26%,transparent) 1px,transparent 1.6px) 0 0/6px 6px),var(--mc-row2)}
.mcno{display:var(--mc-gn,block);position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:800 calc(var(--lh) * 1.15)/1 var(--mc-f);letter-spacing:-.02em;color:transparent;
 -webkit-text-stroke:1.5px color-mix(in srgb,var(--mc-a) 26%,transparent);pointer-events:none}
.mcbk b{position:relative;font:var(--mc-lfs,normal) 800 calc(13px * var(--mc-lk,1))/1 var(--mc-f);letter-spacing:var(--mc-lsp,.2em);text-transform:uppercase;color:var(--mc-lc2,#fff);padding:6px 12px 5px;background:var(--mc-lbg,color-mix(in srgb,var(--mc-b) 24%,#000));box-shadow:var(--mc-lbx,inset 0 0 0 1.5px var(--mc-b));text-shadow:var(--mc-lts,none)}
.mcr.me .mcbk b{font-size:calc(18px * var(--mc-lk,1));padding:7px 16px 6px;color:var(--mc-lc2,#111);background:var(--mc-lbg,var(--mc-a));box-shadow:var(--mc-lbx,none)}
.mcbk .twdrum{position:relative;display:none;color:var(--mc-a);background:#000;padding:4px 6px}.mcr.drum .mcbk .twdrum{display:inline-flex}
/* next up: the label and the number light */
.mcr.cur:not(.up) .mcbk{box-shadow:inset 0 0 0 2px var(--mc-a)}
/* the line on its edges turns with it, whatever the look draws there */
.mcr.cur:not(.up)::before,.mcr.cur:not(.up):last-child::after{height:2px;background:var(--mc-a)}
.mcr.cur:not(.up) .mcbk b{color:#111;background:var(--mc-a);box-shadow:none;text-shadow:none}
.mcr.cur:not(.up) .mcno{-webkit-text-stroke-color:color-mix(in srgb,var(--mc-a) 45%,transparent)}
.mcr.up .mcbk{opacity:0;pointer-events:none}
/* v942: the turn-over's 3D ends with it. A banner left in its own 3D layer (a held end frame, backface-visibility, perspective on the
   rows) is repainted in pieces on an iPhone, and thin lines showed through the name and the WIN tag where the pieces met */
.mcr.up:not(.now) .mcfr{animation:mcFlip .5s cubic-bezier(.25,.9,.35,1) backwards;transform-origin:50% 50%}
@keyframes mcFlip{from{transform:perspective(900px) rotateX(-90deg);opacity:.3}to{transform:perspective(900px) rotateX(0deg);opacity:1}}
/* face up. Banner and photo sizes are whole pixels: a part-pixel edge blurs, and leaves a line when only part of it is redrawn */
@supports (width:round(down,1.5px,1px)){.mcr{--lh:round(down,clamp(92px,25cqw,124px),1px);--fw:round(down,clamp(80px,25cqw,124px),1px)}
 .mcr.me{--lh:round(down,clamp(116px,32cqw,156px),1px);--fw:round(down,clamp(96px,27cqw,150px),1px)}}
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
@supports (width:round(down,1.5px,1px)){@container (max-width:380px){.mcr.me{--fw:round(down,clamp(80px,26cqw,150px),1px)}}}
.mcph{position:absolute;top:0;bottom:0;left:0;width:var(--fw);overflow:hidden;pointer-events:none}
.mcsd.r .mcph{left:auto;right:0}
.mcfg{position:absolute;left:0;right:0;top:0;bottom:0;-webkit-mask:radial-gradient(70% 85% at 50% 30%,#000 50%,transparent 100%);mask:radial-gradient(70% 85% at 50% 30%,#000 50%,transparent 100%)}
.mcfg img,.mcfg svg{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 10%}
.mcwin{position:absolute;left:0;right:0;bottom:0;width:max-content;margin:0 auto;padding:2px 8px 1px;font:800 11px/14px var(--mc-f);letter-spacing:.16em;text-align:center;color:#111;background:var(--mc-a);transform:translateY(20px);transition:transform .3s;z-index:1}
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
/* the same strip inline, after a name on the line under the banner (the wrestlers a banner doesn't picture) */
.mcsv.inl{position:static;display:inline-flex;gap:4px;padding:0;background:none;text-shadow:none}
.mcsv.inl b{font-size:14px}.mcsv.inl .hi b{font-size:15px}.mcsv.inl i{font-size:9px}
.mcsv .land{animation:mcsvUp 1.2s ease-out}.mcsv .dn.land{animation-name:mcsvDn}
@keyframes mcsvUp{0%{background:#6fe39a88}100%{background:transparent}}
@keyframes mcsvDn{0%{background:#ff6b5f88}100%{background:transparent}}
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
.mcch{font:800 clamp(8.5px,2.5cqw,11px)/1.15 var(--mc-f);font-style:normal;letter-spacing:.08em;text-transform:uppercase;color:var(--mc-a);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;text-wrap:balance;margin-bottom:2px}
.mcpt{font:600 10px/1.2 'Barlow',sans-serif;color:rgba(255,255,255,.75);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:3px}
/* home cities (mcCity): the picture is drawn at a whole number of screen pixels on a phone, and never smaller than the banner */
.mcci{position:absolute;top:0;bottom:0;width:50%;z-index:-1;image-rendering:pixelated;background-size:max(400px,100cqw) auto;background-position:calc(50% + var(--cx,0px)) 0;transition:width .55s cubic-bezier(.3,.9,.3,1),background-position .55s cubic-bezier(.3,.9,.3,1)}
.mcci.l,.mcci.one{left:0;--cx:26px}.mcci.r{right:0;--cx:-26px}.mcci.one{width:100%}.mcci.twin{--cx:-150px}
.mcci.tech{background-image:url(cityw-tech.webp)}.mcci.blood{background-image:url(cityw-blood.webp)}.mcci.flip{background-image:url(cityw-flip.webp)}.mcci.chaos{background-image:url(cityw-chaos.webp)}.mcci.beef{background-image:url(cityw-beef.webp)}
.mcci::after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,rgba(6,4,20,.72),rgba(6,4,20,0) 26px),linear-gradient(90deg,rgba(6,4,20,0) 50%,rgba(6,4,20,.5) 96%)}
.mcci.r::after{background:linear-gradient(0deg,rgba(6,4,20,.72),rgba(6,4,20,0) 26px),linear-gradient(270deg,rgba(6,4,20,0) 50%,rgba(6,4,20,.5) 96%)}
.mcr.dn .mcci.cw{width:100%;--cx:0px}.mcr.dn .mcci.cl{width:0}
.cty .mcfg:has(img[class^=ct-]){-webkit-mask:none;mask:none}
.cty .mcsv{background:none}
.cty .mcsd{--ct:#4a90d8;--pl:#0e1c34}.cty .c-blood{--ct:#d83848;--pl:#2a0c18}.cty .c-flip{--ct:#2fa860;--pl:#0a2820}.cty .c-chaos{--ct:#8c50d8;--pl:#1e0f3c}.cty .c-beef{--ct:#d8902c;--pl:#2e1a0c}
/* the name on a plate in the city's colours, above the line of stats */
.cty .mcnm{flex:0 1 auto;align-self:flex-end;margin-bottom:19px;padding:4px 6px 3px 7px;background:var(--pl);border-top:2px solid var(--ct);text-shadow:none}
.cty .mcnm small,.mcr.me .cty .mcnm small{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;font-size:clamp(11.5px,3.2cqw,17px);text-wrap:balance}
.cty .mcnm:not(:has(.mcpt)) small{-webkit-line-clamp:4}
.mcpn{display:block;font:800 clamp(17px,5.6cqw,27px)/.95 var(--mc-f);text-transform:uppercase;color:#fff}
.mcr.me .mcpn{font-size:clamp(19px,6cqw,30px)}
.mcpn>span{display:block;text-wrap:balance}.mcpn .ps{font-size:max(.58em,7px);line-height:1.05;letter-spacing:.01em}.mcpn .pb+.ps,.mcpn .ps+.pb{margin-top:.1em}
.mcpn .pb:has(i){white-space:nowrap}.mcpn i{font-style:normal;font-size:.58em}.mcpn .px{display:none}
.cty .mcsd.l{padding-left:calc(var(--fw) * .74)}.cty .mcsd.r{padding-right:calc(var(--fw) * .74)}
@container (max-width:380px){.cty .mcsd.l{padding-left:calc(var(--fw) * .6)}.cty .mcsd.r{padding-right:calc(var(--fw) * .6)}.cty .mcnm{padding:4px 4px 3px 5px}}
.cty .mcst{padding:2px 5px 1px;background:rgba(8,6,24,.86)}
.cty .mcvs{text-shadow:2px 2px 0 #08061a,-2px 2px 0 #08061a,2px -2px 0 #08061a,-2px -2px 0 #08061a}
/* the middle of the banner: the match plate, VS, the stars */
.mcmid{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:64px}
.mck{font:800 clamp(9px,2.6cqw,12px)/1 var(--mc-f);letter-spacing:.1em;text-transform:uppercase;color:#fff;white-space:nowrap;max-width:clamp(84px,26cqw,140px);overflow:hidden;text-overflow:ellipsis;
 padding:4px 7px 3px;background:color-mix(in srgb,var(--mc-b) 28%,#000);box-shadow:inset 0 0 0 1.5px var(--mc-b)}
.mcone .mck,.mctx .mck{max-width:min(200px,46cqw)}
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
.mcmx{flex:0 0 100%;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;font:700 11px/1.4 'BC',sans-serif;letter-spacing:.04em;color:rgba(255,255,255,.78);white-space:nowrap}.mcmx .fgi{width:12px;height:12px;margin:0 -4px 0 0;color:rgba(255,255,255,.6)}.mcmx b{font-size:10px;letter-spacing:0}.mcmx b.up{color:#6fe39a}.mcmx b.dn{color:#ff6b5f}.mcmx b.nil{color:rgba(255,255,255,.5);font-size:11px}
.mctot{margin-left:3px;padding-left:8px;box-shadow:inset 1px 0 0 rgba(255,255,255,.22);display:inline-flex;align-items:center;gap:4px;font:800 19px/1 var(--mc-f);color:#fff}
.mctot.good{color:#6fe39a}.mctot.bad{color:#ff6b5f}
.mctot .twfi{opacity:1;margin:0}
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
.mcwrap.fold .mclogo{font-size:min(26px,calc(300px * var(--mc-tk,1) / var(--n)),calc(var(--mc-fit,220cqw) * var(--mc-tk,1) / var(--n)))}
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
.mcp.tap:not(.sel):not(.win){opacity:.6}
.mcp.tap.sel::after{content:'';position:absolute;left:50%;bottom:0;margin-left:-7px;border:7px solid transparent;border-bottom-color:var(--mc-a)}
/* the party TV: every show's poster side by side, played left to right */
@media (prefers-reduced-motion:reduce){.mcp.in,.mcr.up .mcfr,.mcr.nt .mcc,.mcr.flash,.mcsv .land{animation:none!important}}`;
document.head.appendChild(c);
})();
