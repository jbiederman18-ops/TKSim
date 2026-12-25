/* ===================== SHOW IDENTITY =====================
   Each GM picks a look for their show alongside its name: colours, a title font and a backdrop. The look paints that
   show's poster in the reveal (matchcard.js mcTheme), its name wherever the shows are listed, and the title screen's
   Continue plate (title.js). PPVs keep their own stage and colours (ppvtheme.js), so every GM's PPV card wears the event's look.
   A pick is an id: one of the twelve looks ('neon'), or a mix of three of them, 'colours.lettering.backdrop' ('neon.outlaw.steel').
   A game too old to know an id ignores it (brOk). Online, each seat's pick is kept with the league's show names (the
   league's `brands`, seat → id) and copied into S.online.brand (view keys, like S.online.show) by mpApplyNames; any number
   of GMs can wear the same look; solo games keep it in S.brand.p and their show names in S.show (index.html soloShows).
   A show with no pick keeps the look it always had (Dynamite's own, or one picked from its name). */
(function(){
/* the art is small repeating SVG tiles and gradients in the look's own two accents. The address sits inside a style="…"
   attribute, so quotes and brackets are escaped */
const svg=(w,h,s,free)=>`url(data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg"${free?' preserveAspectRatio="none"':''} width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`).replace(/[()']/g,c=>'%'+c.charCodeAt(0).toString(16))})`;
const al=(c,o)=>c+Math.round(o*255).toString(16).padStart(2,'0');
const px=(rows,c,o,z,x,y)=>rows.map((r,j)=>[...r].map((v,i)=>v==='#'?`<rect x="${x+i*z}" y="${y+j*z}" width="${z}" height="${z}" fill="${c}" fill-opacity="${o}"/>`:'').join('')).join('');
const star=(x,y,r,c,o)=>`<path d="M${Array.from({length:10},(_,i)=>{const q=i%2?r*.4:r,t=Math.PI*(i/5-.5);return `${(x+q*Math.cos(t)).toFixed(1)} ${(y+q*Math.sin(t)).toFixed(1)}`}).join('L')}Z" fill="${c}" fill-opacity="${o}"/>`;
/* a backdrop: hd behind the show's name, bk on a face-down banner, rl/rh the line between banners (a: names, b: kickers), fd what clears
   the middle of a banner for its label (else matchcard.js's own fade), hold how far down the page hd stays at full strength,
   lb the label's own style (bg, c, bx its box shadow, ts its text shadow, fs, sp its letter spacing, k its size), gn 'none' leaves the big number out,
   sw a quieter one for the look's own swatch, th its thumbnail in Mix your own, when a banner's crop wouldn't show it. Banners run from 74px tall (the picker) to 200px and more (desktop):
   size or repeat a drawing so it's never cut off or restarted partway ('space' only lays whole tiles). Rays: start half a ray before 0deg
   and use a step that divides 360, or they come out lopsided with a seam. clr: a patch of the page's colour that keeps a busy pattern off the name */
const clr=(o,w,h,y)=>`radial-gradient(${w||230}px ${h||62}px at 50% ${y||48}px,color-mix(in srgb,var(--mc-bg2) ${o},transparent) 30%,transparent)`;
const NOFADE='linear-gradient(transparent,transparent)';
/* lettering ringed in colour, from the inside out: [[how far out in em, colour]…]. Hard text shadows, so it stays sharp at any size */
const rings=l=>l.flatMap(([d,c])=>Array.from({length:d>.12?28:16},(_,i,n=d>.12?28:16)=>`${(d*Math.cos(i*2*Math.PI/n)).toFixed(3)}em ${(d*Math.sin(i*2*Math.PI/n)).toFixed(3)}em 0 ${c}`)).join(',');
/* a solid block behind the lettering: n steps down and to the right, from step k */
const block=(k,n,u,c)=>Array.from({length:n},(_,i)=>`${((i+k)*u).toFixed(3)}em ${((i+k)*u).toFixed(3)}em 0 ${c}`).join(',');
/* the desert at dusk: buttes and saguaros standing on the ground line, black against the sky */
const desert=(o)=>{const cac=(x,k)=>`<g transform="translate(${x} 92) scale(${k})" fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round"><path d="M0 4V-54" stroke-width="11"/><path d="M0 -18H-17V-38M0 -26H17V-46" stroke-width="8"/></g>`;
 return svg(640,100,`<g fill="#000" fill-opacity="${o*.55}"><path d="M0 92V28H40L50 48L64 54L84 92ZM546 92L564 54L578 48L588 28H640V92Z"/><path d="M196 92L212 70L222 66L226 54H262L268 68L284 74L300 92Z"/></g><g opacity="${o}">${cac(170,1)}${cac(476,.82)}${cac(510,.5)}<path d="M0 90Q160 82 320 90T640 90V100H0Z"/></g>`)};
const ART={
 dots:{n:'Halftone',f:()=>({})},
 /* Dynamite: neon edges cutting off the corners, a streak of light between the banners, sticks of dynamite and their sparks in outline behind.
    c: [lower edge, upper edge, sky top, sky bottom, gold] */
 echo:{n:'Neon corners',f:(a,b,c)=>{c=c||[a,b];const [p,q]=c;
  /* a corner cut off by a glowing edge; m turns it into each of the four */
  const cn=(m,x,y)=>svg(80,80,`<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${x}"/><stop offset="1" stop-color="${y}"/></linearGradient><filter id="f" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter><g transform="${m}"><path d="M0 26L54 80H0Z" fill="url(#g)" fill-opacity=".62"/><path d="M0 44L36 80H0Z" fill="#000" fill-opacity=".38"/><path d="M-9 5L84 98" stroke="url(#g)" stroke-width="9" filter="url(#f)"/><path d="M-9 5L84 98" stroke="url(#g)" stroke-width="3.6"/><path d="M-9 5L84 98" stroke="#fff" stroke-opacity=".75" stroke-width="1"/><path d="M-9 20L84 113" stroke="#000" stroke-opacity=".7" stroke-width="3"/></g>`);
  const BL=cn('',p,q),BR=cn('matrix(-1 0 0 1 80 0)',p,q),TL=cn('matrix(1 0 0 -1 0 80)',q,p),TR=cn('matrix(-1 0 0 -1 80 80)',q,p);
  /* two sticks with lit fuses and a loose spark, tiled */
  const spk=(x,y,r)=>`<path d="${Array.from({length:8},(_,i)=>{const t=i*Math.PI/4+.2,k=i%2?.62:1;return `M${(x+r*.35*Math.cos(t)).toFixed(1)} ${(y+r*.35*Math.sin(t)).toFixed(1)}L${(x+r*k*Math.cos(t)).toFixed(1)} ${(y+r*k*Math.sin(t)).toFixed(1)}`}).join('')}"/>`;
  const stick=(t)=>`<g transform="${t}"><rect x="-6" y="-13" width="12" height="28" rx="2.5"/><path d="M-6 -6H6M-6 8H6M0 -13C0 -21 9 -17 9 -25"/>${spk(9.5,-29,6)}</g>`;
  const boom=o=>svg(150,96,`<g fill="none" stroke="${c[2]?'#c98aff':a}" stroke-opacity="${o}" stroke-width="1.5" stroke-linecap="round">${stick('translate(32 56) rotate(-16)')}${stick('translate(108 50) rotate(20)')}${spk(72,20,7)}${spk(68,80,5)}</g>`);
  const four=(z,k,y)=>`${BL} 0 100%/auto ${z} no-repeat,${BR} 100% 100%/auto ${z} no-repeat,${TL} 0 ${y}/auto ${k} no-repeat,${TR} 100% ${y}/auto ${k} no-repeat`;
  const sky=c[2]?`linear-gradient(180deg,${c[2]},transparent 45%,${c[3]})`:`linear-gradient(180deg,${al(b,.2)},transparent 50%,${al(a,.16)})`;
  return {hd:`${clr('96%',300,74,50)},${boom(.34)} 50% 6px/150px 96px repeat-x,`+(c[2]?`radial-gradient(34% 26px at 14% 26px,${al('#ffc52e',.42)},transparent),radial-gradient(34% 26px at 86% 26px,${al('#c04dff',.5)},transparent)`:`radial-gradient(60% 60px at 50% 40px,${al(b,.3)},transparent)`),
   bk:`${four('min(62%,84px)','min(34%,46px)','0')},radial-gradient(130px 40px at 50% 50%,color-mix(in srgb,var(--mc-row2,#0a0e2a) 90%,transparent) 55%,transparent),${boom(.32)} 50% 50%/150px 96px round space,${sky}`,
   rl:`linear-gradient(90deg,transparent,${p} 12%,${c[4]||p} 34%,#fff 50%,${q} 68%,${q} 88%,transparent)`,rh:'3px',fd:NOFADE,hold:'98px',gn:'none',
   lb:{bg:`linear-gradient(90deg,transparent,${c[4]||a} 25%,#fff 50%,${q} 75%,transparent) 50% 100%/100% 2px no-repeat`,c:'#fff',bx:'none',fs:'italic',k:1.7,sp:'.07em',ts:`${rings([[.032,c[4]||b]])},${block(2,4,.02,q)},0 0 .6em #000,0 0 .3em #000`}}}},
 /* Collision: two forces about to hit. Beams narrowing in from both ends and chevrons that brighten towards the middle, in a steel hall lit blue from above */
 hud:{n:'Impact',f:(a,b)=>{
  const side=m=>svg(190,100,`<linearGradient id="t"><stop stop-color="${b}" stop-opacity=".95"/><stop offset="1" stop-color="${b}" stop-opacity=".15"/></linearGradient><linearGradient id="w"><stop stop-color="#e8eef4" stop-opacity=".75"/><stop offset="1" stop-color="#e8eef4" stop-opacity="0"/></linearGradient><g transform="${m}">
   <path d="M0 0H34L20 50L34 100H0Z" fill="#8a94a0" fill-opacity=".16"/><g stroke="#000" stroke-opacity=".5" stroke-width="3">${[8,17,26,35,65,74,83,92].map(y=>`<path d="M0 ${y}H${(20+Math.abs(y-50)*.28-5).toFixed(1)}"/>`).join('')}</g><path d="M34 0L20 50L34 100" fill="none" stroke="#c8d0d8" stroke-opacity=".4" stroke-width="1.4"/>
   <path d="M30 10L190 45.5V47L30 19Z" fill="url(#t)"/><path d="M30 90L190 54.5V53L30 81Z" fill="url(#t)"/><path d="M28 27L176 48.6V49.2L28 31Z" fill="url(#w)"/><path d="M28 73L176 51.4V50.8L28 69Z" fill="url(#w)"/>
   ${[[44,.4],[62,.65],[80,1]].map(([x,o])=>`<path d="M${x} 36H${x+9}L${x+20} 50L${x+9} 64H${x}L${x+11} 50Z" fill="${b}" fill-opacity="${o}"/>`).join('')}</g>`);
  const L=side(''),R=side('matrix(-1 0 0 1 190 0)'),dk=p=>`color-mix(in srgb,var(--mc-row2,#101216) ${p}%,#000)`;
  return {hd:`${clr('90%',150,60,50)},${L} 0 5px/auto 100px no-repeat,${R} 100% 5px/auto 100px no-repeat,radial-gradient(60% 110px at 50% 0,rgba(64,150,220,.42),transparent)`,
   bk:`${L} 0 50%/auto min(100%,150px) no-repeat,${R} 100% 50%/auto min(100%,150px) no-repeat,radial-gradient(150px 60px at 50% 50%,${al(a,.2)},transparent),radial-gradient(70% 60% at 50% 0,rgba(64,150,220,.38),transparent),linear-gradient(180deg,rgba(255,255,255,.04),transparent 45% 62%,rgba(190,200,210,.16))`,
   rl:`linear-gradient(90deg,${al(b,.35)},${b} 44%,#fff 50%,${b} 56%,${al(b,.35)})`,rh:'3px',fd:NOFADE,hold:'108px',gn:'none',
   lb:{bg:`linear-gradient(180deg,#060607,${dk(70)})`,c:a,bx:`-5px 0 0 -1px ${b},5px 0 0 -1px ${b}`,k:1.2,sp:'.12em'}}}},
 prime:{n:'Spotlights',f:(a,b)=>({hd:`repeating-conic-gradient(from 177.5deg at 50% -30px,${al(b,.34)} 0 5deg,transparent 5deg 12deg)`,
  bk:`repeating-conic-gradient(from -3deg at 50% 50%,${al(b,.2)} 0 6deg,transparent 6deg 18deg)`,rh:'3px'})},
 inferno:{n:'Flames',f:(a,b)=>{const fl=(o)=>svg(120,64,`<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><path d="M0 62V40C8 34 6 20 14 8C18 22 28 24 26 40C32 34 32 28 30 18C42 28 44 38 42 46C50 42 54 30 50 4C66 16 72 32 66 46C74 42 76 34 74 24C84 32 86 42 84 50C92 44 96 34 94 14C108 26 104 38 120 40V62Z" fill="${a}" fill-opacity="${o*.6}"/><path d="M0 62V54C8 50 10 44 14 32C20 44 24 48 26 54C36 52 40 48 50 28C60 44 60 50 66 56C76 54 88 52 94 36C102 48 108 54 120 54V62Z" fill="url(#g)" fill-opacity="${o*1.5}"/>`);
  return {hd:`linear-gradient(${al(b,.5)},${al(b,.5)}) 0 105px/100% 90px no-repeat,${fl(.36)} 50% 44px/120px 64px repeat-x`,bk:`${fl(.42)} 50% calc(100% + 2px)/auto max(52px,46%) repeat-x`,rl:`linear-gradient(90deg,${b},${a} 50%,${b})`,rh:'3px'}}},
 neon:{n:'Grid',f:(a,b)=>{const g=(o)=>svg(800,90,`<g stroke="${b}" stroke-opacity="${o}" stroke-width="1.6">${Array.from({length:25},(_,i)=>{const t=(i-12);return `<path d="M${400+t*22} 1L${400+t*92} 90"/>`}).join('')}${[7,16,29,46,68].map(y=>`<path d="M0 ${y}H800"/>`).join('')}</g><path d="M0 1.4H800" stroke="${a}" stroke-opacity="${Math.min(1,o*1.7)}" stroke-width="2.4"/>`,1);
  /* the sun going down behind the name, cut into bars */
  const sun=svg(120,54,`<clipPath id="s"><path d="M6 54A54 54 0 0 1 114 54Z"/></clipPath><g clip-path="url(#s)" fill="${b}" fill-opacity=".42">${[[0,30],[32,6],[41,6],[51,3]].map(([y,h])=>`<rect y="${y}" width="120" height="${h}"/>`).join('')}</g>`);
  return {hd:`${clr('80%',70,13,76)},${g(.5)} 50% 57px/max(800px,100%) 90px no-repeat,${sun} 50% 4px/120px 54px no-repeat`,bk:`${g(.42)} 50% 100%/max(640px,100%) 58% no-repeat`,rl:`linear-gradient(90deg,${a},${b})`}}},
 steel:{n:'Cage',f:(a,b)=>{const m=(o)=>svg(24,24,`<path d="M0 0L24 24M24 0L0 24" stroke="${a}" stroke-opacity="${o}" stroke-width="2.2"/><path d="M9.5 9.5l5 5" stroke="#000" stroke-opacity=".7" stroke-width="4"/><path d="M9 9l6 6" stroke="${a}" stroke-opacity="${o*1.3}" stroke-width="2.2"/>`);
  return {hd:`${clr('82%')},${m(.34)} 50% 0/24px 24px`,bk:`${m(.26)} 50% 50%/24px 24px`,rl:`linear-gradient(180deg,#fff,${a} 40%,#4a5058)`,rh:'4px'}}},
 varsity:{n:'Jersey stripes',f:(a,b)=>{/* a letterman's sleeve: broad stripes, a chenille star each side, the label a stitched patch over them */
  const st=(r)=>Array.from({length:10},(_,i)=>{const q=i%2?r*.5:r,t=Math.PI*(i/5-.5);return `${(50+q*Math.cos(t)).toFixed(1)} ${(52+q*Math.sin(t)).toFixed(1)}`}).join('L');
  const s=svg(100,100,`<g stroke-linejoin="round"><path d="M${st(33)}Z" fill="#000" stroke="#000" stroke-width="19"/><path d="M${st(33)}Z" fill="${a}" stroke="${a}" stroke-width="10"/><path d="M${st(30)}Z" fill="${b}"/><path d="M${st(30)}Z" fill="#000" fill-opacity=".38"/><path d="M${st(23)}Z" fill="none" stroke="${a}" stroke-opacity=".75" stroke-width="1.8" stroke-dasharray="4 3"/></g>`);
  const g=`color-mix(in srgb,${b} 58%,#000)`,pt='color-mix(in srgb,var(--mc-bg2,#222) 60%,#000)',wool=`repeating-linear-gradient(90deg,rgba(0,0,0,.16) 0 1px,transparent 1px 3px)`;
  const band=`linear-gradient(180deg,transparent 27%,${a} 27% 35%,transparent 35% 39%,${g} 39% 61%,transparent 61% 65%,${a} 65% 73%,transparent 73%)`;
  const pin=`repeating-linear-gradient(90deg,transparent 0 11px,${al(a,.09)} 11px 12px,transparent 12px 24px) 50% 0/calc(24px * 80) 100%`;
  return {hd:pin,
  bk:`${s} 5% 50%/auto min(84%,110px) no-repeat,${s} 95% 50%/auto min(84%,110px) no-repeat,${wool},${band},linear-gradient(${al(b,.1)},${al(b,.1)})`,
  rl:`linear-gradient(180deg,#000 0 1px,${a} 1px 3px,#000 3px)`,rh:'4px',fd:NOFADE,gn:'none',
  lb:{bg:pt,c:a,bx:`0 0 0 2px ${pt},0 0 0 4px ${a},0 0 0 7px #000`,k:1.15},sw:pin,th:`${s} 50% 6px/auto 34px no-repeat,${band} 0 0/100% 46px no-repeat`}}},
 hollywood:{n:'Film strip',f:(a,b)=>{/* each banner is a frame of film: a dark edge with sprocket holes, top and bottom; searchlights behind the name */
  const e=svg(22,15,`<rect width="22" height="15" fill="#000" fill-opacity=".55"/><rect x="5.5" y="3.5" width="11" height="8" rx="2" fill="${b}" fill-opacity=".6"/>`);
  return {hd:`repeating-conic-gradient(from -3.5deg at 50% 118px,${al(a,.24)} 0 7deg,transparent 7deg 15deg)`,bk:`${e} 50% 2px/22px 15px repeat-x,${e} 50% 100%/22px 15px repeat-x,linear-gradient(${al(a,.1)},${al(a,.1)})`,rl:`linear-gradient(90deg,${a},${b},${a})`}}},
 arcade:{n:'Pixels',f:(a,b)=>{const inv=['..#...#..','...###...','..#####..','.##.#.##.','#########','#.#####.#','#.#...#.#','...#.#...'],h=['.##.##.','#######','#######','.#####.','..###..','...#...'];
  const t=(o)=>svg(120,80,px(inv,a,o,4,8,8)+px(h,b,o,4,78,36)+[[64,12],[54,60],[108,14],[20,62],[100,68]].map(([x,y],i)=>`<rect x="${x}" y="${y}" width="4" height="4" fill="${i%2?a:b}" fill-opacity="${o}"/>`).join(''));
  return {hd:`${clr('88%')},${t(.42)} 50% 10px/120px 80px`,bk:`${t(.42)} 50% 50%/120px 80px space space`,rl:`repeating-linear-gradient(90deg,${a} 0 8px,transparent 8px 12px,${b} 12px 20px,transparent 20px 24px)`,rh:'4px'}}},
 strong:{n:'Waves',f:(a,b)=>{const w=(o)=>svg(48,24,[[0,24],[48,24],[24,12],[0,0],[48,0]].map(([x,y])=>[22,16,10,4].map(r=>`<circle cx="${x}" cy="${y+12}" r="${r}" fill="${r===22?'#0a0a0c':'none'}" stroke="${a}" stroke-opacity="${o}" stroke-width="1.6"/>`).join('')).slice(0,5).reverse().join(''));
  return {hd:`radial-gradient(circle at 50% 44px,${al(b,.9)} 0 35px,transparent 36px),${w(.2)} 50% 0/48px 24px`,bk:`radial-gradient(circle closest-side,${al(b,.55)} 0 calc(min(86%,52px) - 1px),transparent min(86%,52px)),${w(.16)} 50% 0/48px 24px`,fd:NOFADE,rl:`linear-gradient(${b},${b})`,rh:'3px'}}},
 midnight:{n:'Cathedral',f:(a,b)=>{const c=(o)=>svg(72,480,`<g fill="none" stroke="${a}" stroke-opacity="${o}" stroke-width="2"><path d="M4 480V52Q6 20 36 4Q66 20 68 52V480"/><path d="M12 480V56Q14 42 23 34Q34 42 35 56V480M37 480V56Q38 42 49 34Q58 42 60 56V480"/></g><g opacity="${Math.min(1,o*1.7)}">${[[36,20.5],[40.5,25],[36,29.5],[31.5,25]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4.6" fill="${b}"/>`).join('')}</g>`);
  return {hd:`${clr('80%')},${c(.42)} 50% 6px/72px 480px repeat-x`,bk:`${c(.3)} 50% 4px/72px 480px repeat-x`}}},
 outlaw:{n:'Wild West',f:(a,b)=>{/* sundown in the desert, a rope between the banners */
  const sky=(o)=>`linear-gradient(180deg,transparent 12%,${al(b,o)} 82%,${al(a,o)} 96%)`;
  return {hd:`${desert(.62)} 50% 32px/auto 70px repeat-x,linear-gradient(180deg,transparent 10px,${al(b,.62)} 82px,${al(a,.6)} 98px,transparent 99px)`,
  bk:`${desert(.85)} 50% 100%/auto min(76%,96px) repeat-x,radial-gradient(circle at 50% 78%,${al(b,.95)} 0 min(34%,64px),transparent min(34.5%,65px)),${sky(.4)}`,
  rl:`linear-gradient(180deg,rgba(0,0,0,.35),transparent 40% 60%,rgba(0,0,0,.45)),repeating-linear-gradient(115deg,${a} 0 5px,#6b431c 5px 7px)`,rh:'6px',fd:NOFADE,hold:'95px'}}},
 comic:{n:'Ink & dots',f:(a,b)=>{/* an old four-colour comic: a burst of printed dots, ink lines rushing in from the edges, words in a caption box */
  const dots=(w,h,R,o)=>{let t='';const z=8;for(let y=-1;y*z<h+z;y++)for(let x=-1;x*z*2<w+z;x++)for(const q of [0,1]){const X=x*z*2+q*z,Y=y*z+(q?z/2:0),d=Math.hypot((X-w/2)/R[0],(Y-h/2)/R[1]),k=4.9*(1-d);if(k>.5)t+=`<circle cx="${X}" cy="${Y}" r="${Math.min(5.2,k+.6).toFixed(1)}"/>`}return svg(w,h,`<g fill="${b}" fill-opacity="${o}">${t}</g>`)};
  /* thin black wedges, longer and shorter by turns, all pointing at the middle */
  const ink=(w,h,rx,ry,n,o,free)=>svg(w,h,`<g fill="#000" fill-opacity="${o}">${Array.from({length:n},(_,i)=>{const t=(i+.5)*2*Math.PI/n,v=((i*37)%11)/11,q=.9+v*.75,d=(.35+((i*53)%7)/7)*Math.PI/n*.8,X=w/2,Y=h/2,F=w;return `<path d="M${(X+rx*q*Math.cos(t)).toFixed(1)} ${(Y+ry*q*Math.sin(t)).toFixed(1)}L${(X+F*Math.cos(t-d)).toFixed(1)} ${(Y+F*Math.sin(t-d)).toFixed(1)}L${(X+F*Math.cos(t+d)).toFixed(1)} ${(Y+F*Math.sin(t+d)).toFixed(1)}Z"/>`}).join('')}</g>`,free);
  return {hd:`${ink(800,100,270,40,64,.6,1)} 50% 5px/100% 92px no-repeat,${dots(420,84,[205,46],.85)} 50% 5px/420px 84px no-repeat`,
  bk:`${ink(640,140,205,44,60,.62,1)} 50% 50%/100% 100% no-repeat,${dots(320,140,[160,74],.9)} 50% 50%/320px 140px no-repeat`,
  rl:`linear-gradient(#0a0a0c 0 2px,#f6ead0 2px 6px,#0a0a0c 6px)`,rh:'8px',fd:NOFADE,hold:'98px',gn:'none',
  lb:{bg:'#f6ead0',c:'#111',bx:'inset 0 0 0 2px #0a0a0c,4px 4px 0 #0a0a0c'}}}},
 blacktie:{n:'Art deco',f:(a,b)=>{const t=(o)=>svg(64,64,[[0,64],[64,64],[32,32],[0,0],[64,0]].map(([x,y])=>`<g fill="none" stroke="${a}" stroke-opacity="${o}" stroke-width="1.5"><path d="M${x-32} ${y}A32 32 0 0 1 ${x+32} ${y}M${x-10} ${y}A10 10 0 0 1 ${x+10} ${y}"/>${[30,60,90,120,150].map(g=>{const r=g*Math.PI/180;return `<path d="M${(x+10*Math.cos(r)).toFixed(1)} ${(y-10*Math.sin(r)).toFixed(1)}L${(x+32*Math.cos(r)).toFixed(1)} ${(y-32*Math.sin(r)).toFixed(1)}"/>`}).join('')}</g>`).join(''));
  return {hd:`${clr('85%')},${t(.36)} 50% 0/64px 64px`,bk:`${t(.26)} 50% 50%/64px 64px`,rl:`linear-gradient(180deg,${a} 0 1px,transparent 1px 2.5px,${a} 2.5px)`,rh:'5px'}}}};
/* pal: [page, page 2, accent a (names, logo), accent b (VS, kickers)] as matchcard.js mcPal reads them; ink and edge (optional): the logo's own fill and outline;
   f: the title font; k: how much bigger (or smaller) than the standard lettering it sets, since the fonts run wide or narrow; tt:'none' prints the name as typed; w: a heavier weight for a thin font; sh: rings or a block round the letters, in the look's palette (the name is then one flat colour);
   wash: the tint at the top of the page, where accent b would muddy it */
const BRANDS={
 prime:{n:'Prime Time',pal:['#0a0f2e','#182660','#f5c542','#4f8cff'],f:"'Anton'",k:1.12,ls:'.02em'},
 inferno:{n:'Inferno',pal:['#170504','#3d0d06','#ff7a1a','#ffd23a'],f:"'Alfa Slab One'",k:.8,ls:'0'},
 neon:{n:'Neon',pal:['#0c0620','#2a1056','#38e1ff','#ff4fd8'],f:"'Russo One'",k:.84,ls:'.01em'},
 steel:{n:'Steel',pal:['#0e1013','#2a2f37','#d7dde6','#e2332b'],wash:'#d7dde6',f:"'Black Ops One'",k:.8,ls:'.01em'},
 varsity:{n:'Varsity',pal:['#05140c','#0f3a24','#f1e6c4','#3fd27a'],f:"'Graduate'",k:.8,ls:'.05em',w:700,
  /* a chenille patch: cream felt on a green backing with a dark stitched edge */sh:c=>rings([[.055,c[0]],[.12,`color-mix(in srgb,${c[3]} 70%,#000)`],[.16,c[2]]])},
 hollywood:{n:'Hollywood',pal:['#0d070d','#320c2a','#ff4fa3','#ffd36b'],f:"'Bungee'",k:.72,ls:'0'},
 arcade:{n:'Arcade',pal:['#050a08','#0c2a1e','#5dff8f','#ff5c5c'],wash:'#5dff8f',f:"'Press Start 2P'",k:.52,ls:'-.04em'},
 strong:{n:'Strong Style',pal:['#0a0a0c','#1c1c20','#f4f1ea','#d7263d'],f:"'Dela Gothic One'",k:.7,ls:'0',ink:'linear-gradient(#fff,#f4f1ea)',edge:'#0a0a0c'},
 midnight:{n:'Midnight',pal:['#0a0712','#221238','#c9b2ff','#e0304e'],f:"'Pirata One'",k:1.15,ls:'.01em',tt:'none'},
 outlaw:{n:'Outlaw',pal:['#160d06','#3d2412','#efcf97','#d9622b'],f:"'Rye'",k:.76,ls:'0'},
 comic:{n:'Comic Book',pal:['#0a2a33','#14586a','#ffcf4a','#e8483b'],wash:'#14586a',f:"'Bangers'",k:1.12,ls:'.05em',sh:()=>`${rings([[.05,'#0a0a0c']])},${block(1,9,.012,'#0a0a0c')}`},
 blacktie:{n:'Black Tie',pal:['#070707','#1b1712','#e5c579','#f3ead6'],f:"'Limelight'",k:.86,ls:'.01em'}};
const BR_IDS=Object.keys(BRANDS),AR_IDS=Object.keys(ART);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
/* an id's three parts: [colours, lettering, backdrop] */
function parts(id){if(typeof id!=='string')return null;const p=id.split('.');if(p.length===1&&own(BRANDS,id))return [id,id,id];
 return p.length===3&&own(BRANDS,p[0])&&own(BRANDS,p[1])&&own(ART,p[2])?p:null}
const join=p=>p[0]===p[1]&&p[1]===p[2]?p[0]:p.join('.');
function brOk(id){return !!parts(id)}
/* a show's pick, by the same keys as showNames() (p = you) */
function brandOf(k){if(typeof S==='undefined'||!S||!k)return null;const m=S.online?S.online.brand:S.brand;const id=m&&m[k];return brOk(id)?id:null}
/* what the match card paints a show with: its colours, its lettering and its backdrop */
function brTheme(k){return brThemeId(brandOf(k))}
/* the same, by the look's id (a reveal that renamed its shows keeps each one's look by id: leaguesync.js lgTwPair) */
function brThemeId(id){const p=parts(id);if(!p)return null;const c=BRANDS[p[0]],t=BRANDS[p[1]];return {id,pal:c.pal,ink:c.ink,edge:c.edge,wash:c.wash,w:t.w||400,sh:t.sh&&t.sh(c.pal),f:t.f,k:t.k,ls:t.ls,tt:t.tt,art:ART[p[2]].f(c.pal[2],c.pal[3])}}
/* a show's name in its own lettering (standings and reveal titles, the league card, the title screen) */
function brNameId(id,txt){const t=esc(txt==null?'':txt),b=brThemeId(id);if(!b)return t;return `<span class="brn" style="--br-f:${b.f};--br-a:${b.pal[2]};--br-ls:${b.ls};--br-w:${b.w}${b.tt?`;--br-tt:${b.tt}`:''}">${t}</span>`}
function brName(k,txt){return brNameId(brandOf(k),txt)}

/* ---- the picker: a live poster on top, the looks as small posters, and Mix your own (colours, lettering, backdrop) ---- */
let BRSEL=null,OPEN=false,ALL=false;
function brDefault(){const s=LS.get('tksim_brand');return brOk(s)?s:BR_IDS[0]}
/* o: name (the show), input (the name field to follow), sel (the current pick), classic (solo's extra choice: the show's own look),
   fold (on a phone, only the poster until Change the look is tapped) */
function brPick(o){o=o||{};BRSEL=brOk(o.sel)?o.sel:o.classic?null:brDefault();const p=parts(BRSEL);OPEN=!!p&&join(p).includes('.');
 return `<label>Your show's look</label><div class="brpick"${o.input?` data-in="${o.input}"`:''}${o.classic?' data-cl="1"':''}${o.dflt?` data-nm="${esc(o.dflt)}"`:''}${o.fold?' data-fold="1"':''}>${inner(String(o.name||'').trim()||'Your show',!!o.classic,!!o.fold)}</div>`}
const bk=(id,b)=>{const t=brThemeId(id),a=t.art.bk;return `background:${a?a+',':''}${b?t.pal[0]:t.pal[1]}`};
function inner(nm,cl,fold){const on=BRSEL,q=parts(on)||['prime','prime','prime'],mix=!!on&&on.includes('.');
 const sw=id=>{const b=BRANDS[id],t=brThemeId(id);return `<button type="button" class="brsw${on===id?' on':''}" aria-pressed="${on===id}" onclick="brSel('${id}',this)" style="--b1:${b.pal[1]};--ba:${b.pal[2]};--bb:${b.pal[3]};--bf:${b.f};--bk:${b.k};--bls:${b.ls};--bw:${b.w||400};--btt:${b.tt||'uppercase'};--bart:${t.art.sw||t.art.bk||'none'}"><span class="brsn" style="--bl:${nm.length}">${esc(nm)}</span><span class="brsl">${esc(b.n)}</span></button>`};
 const opt=(i,v,st,txt,lab)=>`<button type="button" class="bropt${q[i]===v&&on?' on':''}" aria-pressed="${q[i]===v&&!!on}" aria-label="${esc(lab)}" title="${esc(lab)}" onclick="brPart(${i},'${v}',this)" style="${st}">${txt}</button>`;
 return `<div class="brpvw">${typeof mcSample==='function'?mcSample(on,nm):''}</div>
 ${fold?`<button type="button" class="mini brmore" aria-expanded="${ALL}" onclick="brAll(this)">${ALL?'Close the looks ▴':'Change the look ▾'}</button>`:''}
 <div class="brall${fold&&!ALL?' shut':''}"><div class="brgrid">${cl?`<button type="button" class="brsw brcl${on===null?' on':''}" aria-pressed="${on===null}" onclick="brSel('',this)"><span class="brsn" style="--bl:${nm.length}">${mcLetters(nm)}</span><span class="brsl">Classic</span></button>`:''}${BR_IDS.map(sw).join('')}</div>
 <details class="brmix"${OPEN?' open':''} ontoggle="brOpen(this.open)"><summary>Mix your own${mix?' <b>✓</b>':''}</summary>
 <span class="brml">Colors</span><div class="bropts c">${BR_IDS.map(id=>{const c=BRANDS[id].pal;return opt(0,id,`background:linear-gradient(90deg,${c[1]} 0 40%,${c[2]} 40% 72%,${c[3]} 72%)`,'',BRANDS[id].n+' colors')}).join('')}</div>
 <span class="brml">Lettering</span><div class="bropts t">${BR_IDS.map(id=>{const b=BRANDS[id];return opt(1,id,`font-family:${b.f},sans-serif;font-weight:${b.w||400};--ok:${b.k}`,'Aa',b.n+' lettering')}).join('')}</div>
 <span class="brml">Backdrop</span><div class="bropts b">${AR_IDS.map(id=>{const c=BRANDS[q[0]].pal,f=ART[id].f(c[2],c[3]),a=f.th||f.bk||`radial-gradient(circle,${al(c[3],.6)} 1px,transparent 1.6px) 0 0/6px 6px`;return opt(2,id,`background:${a},${c[0]}`,`<i>${esc(ART[id].n)}</i>`,ART[id].n+' backdrop')}).join('')}</div></details></div>`}
function brAll(el){ALL=!ALL;redraw(el.closest('.brpick'))}
function redraw(p){if(!p)return;const f=p.dataset.in&&document.getElementById(p.dataset.in);p.innerHTML=inner(String(f&&f.value||'').trim()||p.dataset.nm||'Your show',!!p.dataset.cl,!!p.dataset.fold)}
function brSel(id,el){BRSEL=id||null;OPEN=false;redraw(el&&el.closest('.brpick'))}
/* one part of a mix; from Classic it starts from the first look */
function brPart(i,v,el){const p=(parts(BRSEL)||parts(BR_IDS[0])).slice();p[i]=v;BRSEL=join(p);OPEN=true;redraw(el&&el.closest('.brpick'))}
/* the posters spell out the show's name as it's typed */
document.addEventListener('input',e=>{const t=e.target;if(!t||!t.id)return;const p=document.querySelector(`.brpick[data-in="${t.id}"]`);if(p)redraw(p)});
/* the league's picks (seat → id) into this device's view; a seat that hasn't picked keeps its show's own look */
function brApply(brands){if(!brands||typeof S==='undefined'||!S||!S.online)return;S.online.brand=S.online.brand||{};for(const k in brands)if(brOk(brands[k])&&BK.test(k))S.online.brand[localKey(k)]=brands[k]}
Object.assign(window,{brArt:(k,...c)=>ART[k].f(...c),BRANDS,brandOf,brTheme,brThemeId,brName,brNameId,brPick,brSel,brPart,brAll,brOpen:v=>{OPEN=v},brApply,brOk,brDefault});
Object.defineProperty(window,'BRSEL',{get:()=>BRSEL,set:v=>{BRSEL=v}});
})();
