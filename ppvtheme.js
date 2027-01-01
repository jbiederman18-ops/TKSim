/* v506: PPV reveals. Each pay-per-view's reveal gets its own stage, styled after the real show's look: Royal Rumble's
   entrant numbers, Revolution's neon hexagon and grid, WrestleMania’s gold frame, Double or Nothing's felt, neon and
   card suits, Money in the Bank's ladders and briefcase, All In's stadium lights, SummerSlam's sunset, All Out's
   Chicago stripes and stars, Full Gear's desert sunset and gold-rimmed gear.
   Only the stage changes: the fonts, plates, chart lines and straight edges stay the game's own. Picked by the show's
   name (o.title), so a PPV that isn't listed keeps the standard reveal. Static; nothing here animates. */
(function(){
const PX_BASE=`
#modal[class*="px-"] .sheet{position:relative;isolation:isolate}
#modal[class*="px-"] .pxd{position:absolute;left:0;right:0;top:0;height:330px;z-index:-1;pointer-events:none;overflow:hidden}
#modal[class*="px-"] .sr-top{position:relative;margin:6px 0 14px}
#modal[class*="px-"] .sr-title{font-size:40px;line-height:.95;letter-spacing:-.01em;margin-top:12px}
#modal[class*="px-"] .pxtag{margin-top:8px;font:700 11px/1.2 'BC',sans-serif;letter-spacing:.22em;text-transform:uppercase}
#modal[class*="px-"] .twh{background:rgba(12,12,14,.7)}
/* desktop: the poster starts higher, so what stands beside the title goes up with it */
@media (min-width:1100px){#modal#modal .pxd .clk{top:9px}#modal#modal .pxd .suits{top:33px}.px-gear .pxd .cog,.px-asslammy .pxd .ring{display:none}}
`;
const PX_T={
rumble:{name:'Royal Rumble',wk:4,css:`
.px-rumble .sheet{background:linear-gradient(180deg,#0a1628 0,#08101c 400px,#0b0c10 100%)}
.px-rumble .pxd .clk{position:absolute;left:14px;right:18px;top:50px;display:flex;justify-content:space-between;font:900 italic 50px/1 'BC',sans-serif;color:rgba(143,184,255,.5);white-space:nowrap}
.px-rumble .sr-title{color:#fff;text-shadow:0 0 22px rgba(143,184,255,.55)}
.px-rumble .pxtag{color:#8fb8ff}
.px-rumble .livebug b{background:#8fb8ff;color:#08101e}
.px-rumble .pxx{display:inline-flex;align-items:stretch;margin-top:10px;box-shadow:0 0 0 1px #2c4a78;background:#050a14}
.px-rumble .pxx b{display:flex;align-items:center;padding:4px 9px;background:#8fb8ff;color:#08101e;font:900 italic 20px/1 'BC',sans-serif}
.px-rumble .pxx span{display:flex;align-items:center;padding:0 9px;font:700 10px 'BC',sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#9fb6da}
.px-rumble .pxx i{display:flex;align-items:center;padding:0 10px;font:900 italic 22px/1 'BC',sans-serif;color:#ff5a4e;font-style:italic;letter-spacing:.02em;border-left:1px solid #2c4a78}
.px-rumble .twrd b,.px-rumble .twnext{color:#cfe0ff}
.px-rumble .winban.w{background:linear-gradient(180deg,#e9f1ff,#8fb8ff);color:#08101e}`,
 deco:`<div class="clk"><span>29</span><span>30</span></div>`,after:`<div class="pxx"><b>#29</b><span>Next entrant</span><i>0:10</i></div>`},
revolution:{name:'Revolution',wk:8,css:`
.px-revolution .sheet{background:radial-gradient(ellipse 90% 300px at 50% 150px,#3a1066 0,#1a0838 55%,#0c0618 100%) no-repeat,#0b0a10}
.px-revolution .pxd{top:0;bottom:0;height:auto}
.px-revolution .pxd .dots{position:absolute;left:0;right:0;top:0;height:200px;background:radial-gradient(circle,rgba(226,92,255,.55) 1.1px,transparent 1.6px) 0 0/9px 9px;-webkit-mask:radial-gradient(ellipse 60% 55% at 50% 45%,transparent 30%,#000 75%);mask:radial-gradient(ellipse 60% 55% at 50% 45%,transparent 30%,#000 75%);opacity:.7}
.px-revolution .pxd .dots{-webkit-mask:linear-gradient(90deg,#000,transparent 30%,transparent 70%,#000);mask:linear-gradient(90deg,#000,transparent 30%,transparent 70%,#000)}
.px-revolution .pxd .hx2{position:absolute;left:8px;right:8px;top:8px;height:98px;clip-path:polygon(28px 0,calc(100% - 28px) 0,100% 50%,calc(100% - 28px) 100%,28px 100%,0 50%);background:linear-gradient(90deg,#ffb23e,#38d6ff 30%,#ff4fd8 50%,#38d6ff 70%,#ffb23e);opacity:.85}
.px-revolution .pxd .hx2::after{content:"";position:absolute;inset:2px 3px;clip-path:inherit;background:transparent;background:linear-gradient(180deg,#1a0838,#12062a)}
.px-revolution .grid{position:fixed;left:-20%;right:-20%;bottom:-20px;height:170px;background:repeating-linear-gradient(90deg,rgba(214,77,255,.55) 0 1px,transparent 1px 34px),repeating-linear-gradient(180deg,rgba(214,77,255,.55) 0 1px,transparent 1px 16px);transform:perspective(160px) rotateX(55deg);transform-origin:50% 0;-webkit-mask:linear-gradient(180deg,#000,transparent 85%);mask:linear-gradient(180deg,#000,transparent 85%)}
.px-revolution .sr-ctl,.px-revolution .twfoot{position:relative;z-index:1}
.px-revolution .grid::before{content:"";position:absolute;left:0;right:0;top:-2px;height:3px;background:#f07cff;box-shadow:0 0 14px 4px rgba(240,124,255,.7)}
.px-revolution .sr-title{position:relative;z-index:1;font-size:46px;color:#ffd21f;background:linear-gradient(180deg,#fff27a,#ffd21f 45%,#e8a10c);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(2px 3px 0 #7a3d00) drop-shadow(0 0 14px rgba(255,190,40,.45));letter-spacing:.01em}
.px-revolution .livebug b{background:#ffd21f;color:#2a0b52}
.px-revolution .qhcap span,.px-revolution .twrd b,.px-revolution .twnext{color:#ffe27a}
.px-revolution .winban.w{background:linear-gradient(180deg,#fff27a,#ffd21f 55%,#e8a10c);color:#2a0b52;box-shadow:0 0 24px rgba(214,77,255,.6)}`,
 deco:'<div class="hx2"></div><div class="dots"></div><div class="grid"></div>'},
mania:{name:'WrestleMania',wk:12,css:`
.px-mania .sheet{background:linear-gradient(180deg,#1b0f33 0,#0e0918 420px,#0b0a0e 100%)}
.px-mania .pxd{background:repeating-conic-gradient(from 0deg at 50% 120px,rgba(245,207,104,.07) 0 4deg,transparent 4deg 12deg);-webkit-mask:radial-gradient(circle at 50% 120px,#000 10%,transparent 70%);mask:radial-gradient(circle at 50% 120px,#000 10%,transparent 70%)}
.px-mania .sr-title{display:table;margin:16px auto 4px;padding:12px 18px 10px;color:#f5cf68;background:#140a24;box-shadow:0 0 0 2px #140a24,0 0 0 5px #f5cf68,inset 0 0 0 1px rgba(245,207,104,.55)}
.px-mania .sr-title::before,.px-mania .sr-title::after{content:'★';font:22px/1 sans-serif;vertical-align:.22em;margin:0 12px 0 0}
.px-mania .sr-title::after{margin:0 0 0 14px}
.px-mania .pxtag{color:#d9c3ff}
.px-mania .livebug b{background:#f5cf68;color:#1b0f33}
.px-mania .winban.w{background:linear-gradient(180deg,#fff1c0,#f5cf68 55%,#b8862a);color:#1b0f33;box-shadow:0 0 28px rgba(245,207,104,.5)}`,deco:''},
don:{name:'Double or Nothing',wk:16,css:`
.px-don .sheet{background:radial-gradient(ellipse 120% 380px at 50% 60px,#145236 0,#0b2b1d 55%,#0a0f0c 100%) no-repeat,#0b0c0d}
.px-don .pxd::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;background:repeating-linear-gradient(90deg,#f5cf68 0 18px,#0b2b1d 18px 24px,#c8302a 24px 42px,#0b2b1d 42px 48px)}
.px-don .pxd .suits{position:absolute;left:0;right:0;top:20px;display:flex;justify-content:center;gap:22px;font:24px/1 sans-serif;color:#f5ecd2}
.px-don .pxd .suits i{font-style:normal}.px-don .pxd .suits i::before{content:attr(data-s)}.px-don .pxd .suits .r{color:#f0483f}.px-don .pxd .suits i:nth-child(2){margin-right:112px}
.px-don .sr-title{color:#fff5d6;text-shadow:0 0 2px #7a3000,0 0 7px rgba(255,154,46,.85),0 0 26px rgba(255,90,140,.6)}
.px-don .pxtag{color:#e8f3ec}
.px-don .livebug b{background:#f5cf68;color:#0b2b1d}
.px-don .winban.w::after{content:'  ×2';color:#0b2b1d}
.px-don .winban.w{background:#f5cf68;color:#0b2b1d}
.px-don .winban.l{background:#141414;color:#e8f3ec;box-shadow:inset 0 0 0 2px #c8302a}`,deco:'<div class="suits"><i data-s="♠&#xFE0E;"></i><i class="r" data-s="♥&#xFE0E;"></i><i data-s="♣&#xFE0E;"></i><i class="r" data-s="♦&#xFE0E;"></i></div>'},
mitb:{name:'Money in the Bank',wk:20,css:`
.px-mitb .sheet{background:linear-gradient(180deg,#0f2417 0,#0b120e 400px,#0b0c0d)}
.px-mitb .pxd::before,.px-mitb .pxd::after{content:"";position:absolute;top:0;bottom:0;width:22px;border-left:3px solid #3c6b4a;border-right:3px solid #3c6b4a;background:repeating-linear-gradient(180deg,transparent 0 30px,#3c6b4a 30px 34px);-webkit-mask:linear-gradient(180deg,#000 50%,transparent);mask:linear-gradient(180deg,#000 50%,transparent)}
.px-mitb .pxd::before{left:-6px}.px-mitb .pxd::after{right:-6px}
.px-mitb .pxd .case{position:absolute;top:0;width:52px;height:64px;background:linear-gradient(#c9d6cc,#c9d6cc) 50% 0/2px 20px no-repeat,var(--bc) 50% 12px/52px 52px no-repeat}
.px-mitb .pxd .case:nth-child(1){left:calc(50% - 158px)}.px-mitb .pxd .case:nth-child(2){left:calc(50% + 106px)}
.px-mitb .sr-title{color:#e9f5ec;text-shadow:0 0 20px rgba(127,207,143,.35)}
.px-mitb .pxtag{color:#7fcf8f}
.px-mitb .livebug b{background:#7fcf8f;color:#0f2417}
.px-mitb .winban.w{background:linear-gradient(180deg,#a9efb4,#7fcf8f);color:#0f2417}`,deco:'<div class="case"></div><div class="case"></div>'},
allin:{name:'All In',wk:24,css:`
.px-allin .sheet{background:linear-gradient(180deg,#05081a 0,#090b16 420px,#0a0a0d)}
.px-allin .pxd{height:420px;background:
 conic-gradient(from 150deg at 34px 20px,transparent 0deg,rgba(220,230,255,.24) 8deg,transparent 20deg) ,
 conic-gradient(from 190deg at calc(100% - 34px) 20px,transparent 0deg,rgba(220,230,255,.24) 12deg,transparent 24deg),
 conic-gradient(from 168deg at 30% 0,transparent 0deg,rgba(220,230,255,.08) 6deg,transparent 14deg),
 conic-gradient(from 176deg at 70% 0,transparent 0deg,rgba(220,230,255,.08) 8deg,transparent 16deg)}
.px-allin .pxd .lt{position:absolute;top:10px;padding:4px;display:grid;grid-template-columns:repeat(4,8px);gap:3px;background:#1a2242;box-shadow:0 0 26px 6px rgba(200,215,255,.3)}
.px-allin .pxd .lt i{width:8px;height:8px;border-radius:50%;background:#fff;box-shadow:0 0 6px 1px rgba(225,233,255,.9)}
.px-allin .sr-title{font-size:58px;color:#fff;letter-spacing:.01em;text-shadow:0 0 30px rgba(200,215,255,.5)}
.px-allin .pxtag{color:#b9c6ef}
.px-allin .livebug b{background:#fff;color:#05081a}
.px-allin .winban.w{background:#fff;color:#05081a;box-shadow:0 0 30px rgba(220,230,255,.45)}`,
 deco:`${['left','right'].map(x=>`<div class="lt" style="${x}:14px">${'<i></i>'.repeat(8)}</div>`).join('')}`},
slam:{name:'SummerSlam',wk:28,css:`
.px-slam .sheet{background:linear-gradient(180deg,#ff8a3d 0,#d23d6a 150px,#3a1440 300px,#120c14 420px,#0b0a0d)}
.px-slam .pxd .sun{position:absolute;left:50%;top:16px;width:220px;height:220px;margin-left:-110px;border-radius:50%;background:linear-gradient(180deg,#ffe27a,#ff9a3d);-webkit-mask:repeating-linear-gradient(180deg,#000 0 14px,transparent 14px 20px);mask:repeating-linear-gradient(180deg,#000 0 14px,transparent 14px 20px);opacity:.75}
.px-slam .sr-title{color:#fff;text-shadow:0 0 2px #3a1440,0 0 2px #3a1440,3px 3px 0 #3a1440}
.px-slam .pxtag{color:#fff0d6}
.px-slam .livebug b{background:#3a1440;color:#ffe27a}
.px-slam .qhcap span{color:#fff6e0}.px-slam .qhcap em{color:#ffd9c4}
.px-slam .winban.w{background:linear-gradient(180deg,#ffe27a,#ff8a3d);color:#3a1440}`,deco:'<div class="sun"></div>'},
allout:{name:'All Out',wk:32,css:`
.px-allout .sheet{background:linear-gradient(180deg,#10161c 0,#0b0d10 420px,#0b0b0c)}
.px-allout .pxd .flag{position:absolute;left:0;right:0;top:0;height:58px;background:linear-gradient(180deg,transparent 0 4px,#7fc4ec 4px 11px,transparent 11px 50px,#7fc4ec 50px 57px,transparent 57px)}
.px-allout .pxd .flag b{position:absolute;left:0;right:0;top:17px;display:flex;justify-content:center;gap:12px;color:#e8362a}
/* two stars each side of the On Air tag */
.px-allout .pxd .flag b span{width:28px;height:28px;background:currentColor;clip-path:polygon(50% 0,60% 32.7%,93.3% 25%,70% 50%,93.3% 75%,60% 67.3%,50% 100%,40% 67.3%,6.7% 75%,30% 50%,6.7% 25%,40% 32.7%)}
.px-allout .pxd .flag b span:nth-child(2){margin-right:124px}
.px-allout .sr-title{color:#fff;font-size:52px}
.px-allout .sr-title::after{content:"";display:block;margin:8px auto 0;width:120px;height:4px;background:linear-gradient(90deg,#7fc4ec 0 40%,#e8362a 40% 60%,#7fc4ec 60%)}
.px-allout .pxtag{color:#a9d8f2}
.px-allout .livebug b{background:#e8362a;color:#fff}
.px-allout .winban.w{background:#fff;color:#111;box-shadow:inset 0 -4px 0 #7fc4ec}`,deco:'<div class="flag"><b><span></span><span></span><span></span><span></span></b></div>'},
gear:{name:'Full Gear',wk:36,css:`
.px-gear .sheet{background:linear-gradient(180deg,#2a1830 0,#6a2420 34px,#c4471f 72px,#f08a38 100px,#f6b85c 114px,#9a5226 126px,#5a3018 160px,#24160c 240px,#120c08 100%)}
.px-gear .pxd{height:250px;-webkit-mask:linear-gradient(180deg,#000 70%,transparent);mask:linear-gradient(180deg,#000 70%,transparent)}
.px-gear .cog{position:absolute;top:4px;width:150px;height:150px;background:var(--cg) 50%/100% 100% no-repeat}
.px-gear .sr-title{position:relative;z-index:1;font-size:48px;background:linear-gradient(180deg,#ffffff,#d4d7dd 48%,#9aa0a9 52%,#e9ebef);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #b8862a) drop-shadow(0 0 10px rgba(0,0,0,.75))}
.px-gear .sr-title::after{content:"";display:block;margin:6px auto 0;width:150px;height:5px;background:linear-gradient(90deg,#8a5a1c,#ffd84a 50%,#8a5a1c)}
.px-gear .livebug b{background:#ffd84a;color:#1a120b}
.px-gear .qhcap span,.px-gear .twrd b{color:#f2d79a}
.px-gear .winban.w{background:linear-gradient(180deg,#fff3b0,#ffd84a 50%,#c08a22);color:#1a120b}`,deco:`<i class="cog" style="left:calc(50% - 246px)"></i><i class="cog" style="left:calc(50% + 96px)"></i>`},
/* All Stars (AS_PPV_NAMES, yearcal.js): the same PPVs, shows from across wrestling history. as:1 entries are only picked in an
   All Stars game; Money in the Bank and All In keep their own stages there. */
asrumble:{name:'Royal Rumble',as:1,wk:4,css:`
.px-asrumble .sheet{background:linear-gradient(180deg,#0d2160 0,#081440 260px,#070b1c 420px,#0a0b10 100%)}
.px-asrumble .pxd{height:360px;background:repeating-linear-gradient(180deg,transparent 0 2px,rgba(0,0,0,.28) 2px 3px),conic-gradient(from 160deg at 8% 0,transparent 0,rgba(170,205,255,.18) 7deg,transparent 15deg),conic-gradient(from 185deg at 92% 0,transparent 0,rgba(170,205,255,.18) 8deg,transparent 16deg);-webkit-mask:linear-gradient(180deg,#000 55%,transparent);mask:linear-gradient(180deg,#000 55%,transparent)}
.px-asrumble .pxd::before{content:"";position:absolute;left:0;right:0;top:0;height:9px;background:linear-gradient(180deg,#c8102e 0 3px,#fff 3px 6px,#1d3fa6 6px)}
.px-asrumble .pxd .clk{position:absolute;left:14px;right:18px;top:50px;display:flex;justify-content:space-between;font:900 italic 50px/1 'BC',sans-serif;color:rgba(160,200,255,.55);white-space:nowrap}
.px-asrumble .sr-title{background:linear-gradient(180deg,#fff 0,#d6e8ff 42%,#2a5bd0 50%,#8fc0ff 62%,#fff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(3px 3px 0 #c8102e) drop-shadow(0 0 16px rgba(120,170,255,.4))}
.px-asrumble .livebug b{background:#c8102e;color:#fff}
.px-asrumble .twrd b,.px-asrumble .twnext{color:#cfe0ff}
.px-asrumble .winban.w{background:linear-gradient(180deg,#fff 0,#cfe2ff 48%,#8fb8ff 52%,#e6f0ff);color:#0d2160;box-shadow:inset 0 -4px 0 #c8102e}`,
 deco:`<div class="clk"><span>29</span><span>30</span></div>`},
asbrawl:{name:'SuperBrawl',as:1,wk:8,css:`
.px-asbrawl .sheet{background:radial-gradient(ellipse 80% 260px at 50% 110px,#3a3d44 0,#16171a 60%,#0b0b0c 100%) no-repeat,#0b0b0c}
.px-asbrawl .pxd{background:repeating-linear-gradient(60deg,rgba(255,255,255,.06) 0 3px,transparent 3px 16px),repeating-linear-gradient(-60deg,rgba(255,255,255,.06) 0 3px,transparent 3px 16px);-webkit-mask:radial-gradient(ellipse 70% 80% at 50% 0,transparent 25%,#000 70%);mask:radial-gradient(ellipse 70% 80% at 50% 0,transparent 25%,#000 70%)}
.px-asbrawl .sr-title{font-size:50px;background:linear-gradient(180deg,#fff 0,#e6e8ec 40%,#7c828c 50%,#c7cbd2 64%,#fff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 1px #000) drop-shadow(2px 3px 0 #000) drop-shadow(0 0 18px rgba(255,255,255,.25))}
.px-asbrawl .livebug b{background:#d0021b;color:#fff}
.px-asbrawl .twrd b,.px-asbrawl .twnext{color:#e6e8ec}
.px-asbrawl .winban.w{background:linear-gradient(180deg,#fff,#c7cbd2 50%,#8a9099 52%,#e6e8ec);color:#111;box-shadow:inset 0 -4px 0 #d0021b}`,deco:''},
asmania:{name:'WrestleMania',as:1,wk:12,css:`
.px-asmania .sheet{background:linear-gradient(180deg,#0c1f57 0,#0a1640 240px,#08102a 400px,#0a0b10 100%)}
.px-asmania .pxd{height:340px}
.px-asmania .pxd::before{content:"";position:absolute;left:0;right:0;top:0;height:10px;background:linear-gradient(180deg,#c8102e 0 4px,#fff 4px 7px,#1d3fa6 7px)}
.px-asmania .pxd .dome{position:absolute;left:-35%;right:-35%;top:-170px;height:330px;border-radius:50%;background:repeating-linear-gradient(90deg,rgba(235,240,255,.22) 0 1px,transparent 1px 30px),repeating-radial-gradient(ellipse at 50% 0,transparent 0 22px,rgba(235,240,255,.2) 22px 23px),radial-gradient(ellipse at 50% 30%,rgba(210,222,255,.4),rgba(120,150,220,.12) 70%);-webkit-mask:radial-gradient(ellipse at 50% 0,#000 55%,transparent 71%);mask:radial-gradient(ellipse at 50% 0,#000 55%,transparent 71%)}
.px-asmania .sr-title{display:table;margin:14px auto 0;padding:10px 18px 8px;font-size:48px;color:#fff;background:#0c1f57;text-shadow:2px 2px 0 #c8102e,4px 4px 0 #1d3fa6;box-shadow:0 0 0 3px #f5cf68,0 0 0 6px #c8102e,0 0 0 9px #fff,0 0 0 12px #1d3fa6,0 0 36px 12px rgba(245,207,104,.25)}
.px-asmania .sr-top{margin-bottom:22px}
.px-asmania .livebug b{background:#f5cf68;color:#0c1f57}
.px-asmania .qhcap span,.px-asmania .twrd b,.px-asmania .twnext{color:#ffe9a8}
.px-asmania .winban.w{background:linear-gradient(180deg,#fff1c0,#f5cf68 55%,#c89a2e);color:#0c1f57;box-shadow:inset 0 -4px 0 #c8102e,0 0 26px rgba(245,207,104,.45)}`,
 deco:'<div class="dome"></div>'},
asslammy:{name:'Slammiversary',as:1,wk:16,css:`
.px-asslammy .sheet{background:radial-gradient(ellipse 90% 300px at 50% 120px,#3a0a0e 0,#1a0709 60%,#0b0909 100%) no-repeat,#0b0a0a}
.px-asslammy .pxd .ring{position:absolute;left:50%;top:5px;width:384px;height:108px;margin-left:-192px;opacity:.5;background:var(--hx) 50%/100% 100% no-repeat}
.px-asslammy .sr-title{position:relative;z-index:1;font-size:46px;color:#fff;text-shadow:0 2px 0 #000,0 0 14px rgba(225,37,47,.9),0 0 30px rgba(225,37,47,.5)}
.px-asslammy .livebug b{background:#e1252f;color:#fff}
.px-asslammy .twrd b,.px-asslammy .twnext{color:#ffd0d2}
.px-asslammy .winban.w{background:#e1252f;color:#fff;box-shadow:inset 0 0 0 2px #fff}`,deco:'<div class="ring"></div>'},
asheat:{name:'Heat Wave',as:1,wk:28,css:`
.px-asheat .sheet{background:linear-gradient(180deg,#2b0f06 0,#4a1706 90px,#2a0d05 230px,#120907 400px,#0b0a09 100%)}
.px-asheat .pxd{height:340px}
.px-asheat .pxd .haze{position:absolute;left:-10%;right:-10%;top:60px;height:220px;background:radial-gradient(ellipse at 50% 60%,rgba(255,120,30,.38),transparent 65%),repeating-linear-gradient(180deg,transparent 0 9px,rgba(255,150,60,.05) 9px 11px)}
.px-asheat .pxd .wire{position:absolute;left:0;right:0;top:4px;height:18px;background:var(--bw) 50% 0/60px 18px repeat-x}
.px-asheat .sr-title{font-size:52px;background:linear-gradient(180deg,#fff3b0 0,#ffc23a 35%,#ff6a1a 70%,#c8240e 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(2px 3px 0 #000) drop-shadow(0 0 16px rgba(255,110,30,.5))}
.px-asheat .livebug b{background:#ff6a1a;color:#1a0904}
.px-asheat .twrd b,.px-asheat .twnext{color:#ffd2a8}
.px-asheat .winban.w{background:linear-gradient(180deg,#ffe07a,#ff8a2a 60%,#d8400e);color:#1a0904}`,
 deco:'<div class="haze"></div><div class="wire"></div>'},
asbash:{name:'Bash at the Beach',as:1,wk:32,css:`
.px-asbash .sheet{background:linear-gradient(180deg,#19b8c9 0,#1287a8 110px,#0c4f74 220px,#0b2338 340px,#0a0c10 100%)}
.px-asbash .pxd{height:340px}
.px-asbash .pxd .sun{position:absolute;right:-112px;top:-128px;width:300px;height:300px;border-radius:50%;background:repeating-conic-gradient(rgba(255,240,160,.22) 0 7deg,transparent 7deg 18deg);-webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%)}
.px-asbash .pxd .sun::after{content:"";position:absolute;left:50%;top:50%;width:68px;height:68px;margin:-34px;border-radius:50%;background:#ffd23a}
.px-asbash .pxfl .grid.grid.grid{bottom:50px!important}
.px-asbash .grid{height:40px;background:radial-gradient(circle at 15px 24px,transparent 13px,rgba(160,240,255,.32) 13.5px 15px,transparent 15.5px) 0 0/30px 20px repeat-x,radial-gradient(circle at 15px 24px,transparent 13px,rgba(160,240,255,.16) 13.5px 15px,transparent 15.5px) 15px 18px/30px 20px repeat-x}
.px-asbash .pxd .stripe{position:absolute;left:0;right:0;top:0;height:8px;background:repeating-linear-gradient(90deg,#ff3fa4 0 24px,#ffd23a 24px 48px,#19d3c5 48px 72px,#fff 72px 96px)}
.px-asbash .sr-title{font-size:48px;color:#ffe94a;text-shadow:3px 3px 0 #ff3fa4,6px 6px 0 #0b2338}
.px-asbash .livebug b{background:#ff3fa4;color:#fff}
.px-asbash .qhcap span,.px-asbash .twrd b,.px-asbash .twnext{color:#c9fbff}
.px-asbash .winban.w{background:#ffe94a;color:#0b2338;box-shadow:inset 0 -4px 0 #ff3fa4}`,
 deco:'<div class="stripe"></div><div class="sun"></div><div class="grid"></div>'},
ashavoc:{name:'Halloween Havoc',as:1,wk:36,css:`
.px-ashavoc .sheet{background:radial-gradient(ellipse 100% 300px at 50% 80px,#2c1046 0,#160926 60%,#0b0810 100%) no-repeat,#0b0a0d}
.px-ashavoc .pxd{height:340px}
.px-ashavoc .pxd .moon{position:absolute;left:calc(50% + 111px);top:2px;width:46px;height:46px;border-radius:50%;background:#e2f59a}
.px-ashavoc .pxd .bats{position:absolute;left:calc(50% - 168px);top:3px;width:336px;height:70px;background:var(--bt) 0 0/100% 100% no-repeat}
.px-ashavoc .pxfl .grid.grid.grid{bottom:46px!important}
.px-ashavoc .grid{height:64px;background:#0d0814;-webkit-mask:radial-gradient(circle at 26px 22px,#000 16px,transparent 16.5px) 0 0/110px 64px repeat-x,linear-gradient(90deg,transparent 10px,#000 10px 42px,transparent 42px) 0 22px/110px 42px repeat-x,radial-gradient(circle at 81px 34px,#000 11px,transparent 11.5px) 0 0/110px 64px repeat-x,linear-gradient(90deg,transparent 70px,#000 70px 92px,transparent 92px) 0 34px/110px 30px repeat-x,linear-gradient(#000,#000) 0 52px/100% 12px no-repeat;mask:radial-gradient(circle at 26px 22px,#000 16px,transparent 16.5px) 0 0/110px 64px repeat-x,linear-gradient(90deg,transparent 10px,#000 10px 42px,transparent 42px) 0 22px/110px 42px repeat-x,radial-gradient(circle at 81px 34px,#000 11px,transparent 11.5px) 0 0/110px 64px repeat-x,linear-gradient(90deg,transparent 70px,#000 70px 92px,transparent 92px) 0 34px/110px 30px repeat-x,linear-gradient(#000,#000) 0 52px/100% 12px no-repeat}
.px-ashavoc .pxfl::before{content:"";position:absolute;left:0;right:0;bottom:30px;height:120px;background:radial-gradient(ellipse at 30% 80%,rgba(140,255,120,.16),transparent 60%),radial-gradient(ellipse at 75% 85%,rgba(170,110,255,.2),transparent 60%)}
.px-ashavoc .sr-title{font-size:48px;background:linear-gradient(180deg,#e8ff9a 0,#9be22a 55%,#4e9a12 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(3px 3px 0 #5a1c8a) drop-shadow(0 0 16px rgba(160,240,60,.35))}
.px-ashavoc .livebug b{background:#9be22a;color:#1a0a2a}
.px-ashavoc .twrd b,.px-ashavoc .twnext{color:#dcffa0}
.px-ashavoc .winban.w{background:linear-gradient(180deg,#e8ff9a,#9be22a);color:#1a0a2a;box-shadow:inset 0 -4px 0 #7a2cc0}`,
 deco:'<div class="moon"></div><div class="bats"></div><div class="grid"></div>'},
asstarr:{name:'Starrcade',as:1,wk:40,css:`
.px-asstarr .sheet{background:radial-gradient(ellipse 90% 320px at 50% 110px,#1d2350 0,#0d1030 60%,#090a14 100%) no-repeat,#0a0a0f}
.px-asstarr .pxd{height:350px}
.px-asstarr .pxd .st{position:absolute;width:var(--s);height:var(--s);background:#f5cf68;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);opacity:var(--o,.8);filter:drop-shadow(0 0 4px #f5cf68)}
.px-asstarr .sr-title{font-size:52px;background:linear-gradient(180deg,#fff7d0 0,#ffe08a 40%,#c8902a 52%,#ffe9a8 66%,#fff7d0 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(2px 3px 0 #2a1a00) drop-shadow(0 0 18px rgba(245,207,104,.45))}
.px-asstarr .livebug b{background:#f5cf68;color:#0d1030}
.px-asstarr .qhcap span,.px-asstarr .twrd b,.px-asstarr .twnext{color:#ffe9a8}
.px-asstarr .winban.w{background:linear-gradient(180deg,#fff1c0,#f5cf68 55%,#c89a2e);color:#0d1030;box-shadow:0 0 28px rgba(245,207,104,.5)}`,
 deco:[[6,14,16,.9],[18,58,9,.6],[30,8,12,.75],[70,12,14,.85],[84,60,10,.6],[92,20,18,.9],[52,4,8,.5],[12,100,7,.45],[88,104,8,.45],[40,118,6,.35],[64,96,6,.4]].map(([x,y,s,o])=>`<i class="st" style="left:${x}%;top:${y}px;--s:${s}px;--o:${o}"></i>`).join('')},
};
/* what stands on a PPV's face-down banners, in the colours matchcard.js gives the event (MC_PX): one thing each side of the label, or
   one scene behind it. Same fields as a show look's backdrop (brand.js ART), drawn with its helpers (brKit); banners run from about
   90px to 200px tall, so a drawing is sized by the banner's height with a cap */
const PX_ART=(()=>{let K;const F=100,
 flip=s=>`<g transform="matrix(-1 0 0 1 ${F} 0)">${s}</g>`,
 /* the same drawing each side of the label, mirrored (r: its partner). x and y where it sits, h its size; on a wide banner the two stay
    within reach of the label unless they belong at the edges */
 pair=(s,o={})=>{const {y='50%',x=5,h='min(74%,104px)',r=flip(s),edge}=o,l=edge?`${x}%`:`max(${x}%,calc(50% - 230px))`,q=edge?`${100-x}%`:`min(${100-x}%,calc(50% + 230px))`;return `${K.svg(F,F,s)} ${l} ${y}/auto ${h} no-repeat,${K.svg(F,F,r)} ${q} ${y}/auto ${h} no-repeat`},
 poly=(n,R,r,x=50,y=50,t0=-.5)=>'M'+Array.from({length:n*2},(_,i)=>{const q=i%2?r:R,t=Math.PI*(i/n+t0);return `${(x+q*Math.cos(t)).toFixed(1)} ${(y+q*Math.sin(t)).toFixed(1)}`}).join('L')+'Z',
 /* a struck-metal star: each point half in light, half in shade */
 medal=(c,d)=>{const P=Array.from({length:10},(_,i)=>{const q=i%2?18:46,t=Math.PI*(i/5-.5);return [(50+q*Math.cos(t)).toFixed(1),(53+q*Math.sin(t)).toFixed(1)]});return P.map((p,i)=>{const n=P[(i+1)%10];return `<path d="M50 53L${p}L${n}Z" fill="${i%2?c:d}"/>`}).join('')},
 cog=(c,hole)=>{const n=12,R=47,r=37,p=[];for(let i=0;i<n;i++)[[-.3,r],[-.19,R],[.19,R],[.3,r]].forEach(([o,q])=>{const t=(i+o)*2*Math.PI/n;p.push(`${(50+q*Math.cos(t)).toFixed(1)} ${(50+q*Math.sin(t)).toFixed(1)}`)});return `<path d="M${p.join('L')}Z" fill="${c}"/><circle cx="50" cy="50" r="27" fill="none" stroke="${hole}" stroke-width="3"/><circle cx="50" cy="50" r="13" fill="${hole}"/>`},
 palm=c=>`<g fill="${c}"><path d="M43 36Q50 66 36 100H47Q58 66 49 34Z"/>${[[-42,10],[-34,-16],[-8,-30],[22,-28],[42,-8],[40,18]].map(([x,y])=>`<path d="M46 36Q${46+x*.45} ${36+y*.5-15} ${46+x} ${36+y}Q${46+x*.5} ${36+y*.5-3} 46 36Z"/>`).join('')}</g>`,
 chip=(c,suit)=>`<circle cx="50" cy="50" r="46" fill="${c}"/><circle cx="50" cy="50" r="40" fill="none" stroke="#fff5d6" stroke-width="12" stroke-dasharray="14 27.9" stroke-dashoffset="7"/><circle cx="50" cy="50" r="30" fill="#fff5d6"/>${suit}`,
 spade='<path d="M50 30C55 40 68 46 68 56A9 9 0 0 1 53 61Q54 67 58 70H42Q46 67 47 61A9 9 0 0 1 32 56C32 46 45 40 50 30Z" fill="#14181a"/>',
 heart='<path d="M50 69C40 60 31 53 31 44A9.6 9.6 0 0 1 50 41A9.6 9.6 0 0 1 69 44C69 53 60 60 50 69Z" fill="#d8302a"/>',
 briefcase=(c,g)=>`<path d="M36 32V20H64V32" fill="none" stroke="${c}" stroke-width="7"/><path d="M6 30H94V86H6Z" fill="${c}"/><path d="M6 56H94V86H6Z" fill="#000" fill-opacity=".22"/><path d="M6 54H94V58H6Z" fill="#000" fill-opacity=".6"/><path d="M20 48H32V64H20ZM68 48H80V64H68Z" fill="${g}"/>`,
 lamps=c=>`<linearGradient id="l" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".42"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient><path d="M8 34H66L100 100H40Z" fill="url(#l)"/><path d="M4 8H70V40H4Z" fill="#26315f"/>${[0,1,2,3].flatMap(i=>[16,32].map(y=>`<circle cx="${13+i*16}" cy="${y}" r="6" fill="#fff"/>`)).join('')}`,
 pumpkin=(c)=>`<path d="M46 26Q44 14 54 8L60 13Q54 18 55 27Z" fill="#6f9a2a"/><ellipse cx="50" cy="58" rx="45" ry="33" fill="${c}"/><g fill="none" stroke="#000" stroke-opacity=".28" stroke-width="3"><ellipse cx="50" cy="58" rx="29" ry="33"/><ellipse cx="50" cy="58" rx="11" ry="33"/></g><path d="M24 54L34 38L42 54ZM58 54L66 38L76 54ZM45 64L50 56L55 64ZM20 65L32 69L37 65L43 71H57L63 65L68 69L80 65Q72 86 50 86Q28 86 20 65Z" fill="#1a0a04"/>`,
 /* three ring ropes across the banner, a padded corner post at each end */
 ropes=c=>{const rope=(y,q)=>`linear-gradient(180deg,rgba(255,255,255,.45) 0 1px,transparent 1px 4px,rgba(0,0,0,.4) 4px),linear-gradient(${q},${q})`.split(/,(?=linear)/).map(g=>`${g} 0 ${y}%/100% 6px no-repeat`).join(','),
  post=K.svg(30,100,`<path d="M9 0H21V100H9Z" fill="#8b95a6"/><path d="M9 0H13V100H9Z" fill="#fff" fill-opacity=".4"/>${[20,50,80].map((y,i)=>`<path d="M3 ${y-9}H27V${y+9}H3Z" fill="${c[i]}"/><path d="M3 ${y+5}H27V${y+9}H3Z" fill="#000" fill-opacity=".3"/>`).join('')}`,1);
  return `${post} 12px 0/30px 100% no-repeat,${post} calc(100% - 12px) 0/30px 100% no-repeat,${rope(20,c[0])},${rope(50,c[1])},${rope(80,c[2])}`},
 tint=(c,o)=>`linear-gradient(0deg,${K.al(c,o)},transparent)`,
 wire=()=>`${K.svg(40,12,'<g fill="none" stroke="#c9c2b8" stroke-width="2"><path d="M0 7Q10 3 20 6T40 7M0 5Q10 9 20 6T40 5"/><path d="M16 1L24 11M24 1L16 11"/></g>')} 50% 50%/27px 8px repeat-x`,
 A={
 rumble:(a,b)=>({bk:ropes([b,'#f2f5fa',a])}),
 asrumble:()=>({bk:ropes(['#d6203a','#f2f5fa','#3a66e0'])}),
 revolution:(a,b)=>({bk:`${pair([[0,b,1],[15,a,.9],[30,a,.45]].map(([d,c,o])=>`<path d="M${34+d} 6L${6+d} 50L${34+d} 94" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="5"/>`).join(''),{x:4,h:'min(80%,120px)'})},${tint(a,.14)}`}),
 mania:(a,b)=>({bk:`linear-gradient(${a},${a}) 50% 7px/calc(100% - 14px) 1.5px no-repeat,linear-gradient(${a},${a}) 50% calc(100% - 5px)/calc(100% - 14px) 1.5px no-repeat,${pair(medal('#ffe9a8','#c8942e'),{h:'min(66%,92px)',x:7})},${tint(b,.2)}`}),
 don:()=>({bk:pair(chip('#c8302a',spade),{r:chip('#1d8a58',heart)})}),
 mitb:(a,b)=>({bk:`${pair(briefcase(a,b),{x:5,h:'min(62%,92px)'})},${tint(a,.14)}`}),
 allin:()=>({bk:pair(lamps('#dfe7ff'),{edge:1,x:0,y:'0',h:'min(100%,150px)'})}),
 slam:(a,b)=>({bk:`${pair(palm('#1a0614'),{edge:1,y:'100%',x:2,h:'min(94%,140px)'})},${K.svg(200,100,`<g fill="#ffdc8a"><path d="M10 100A90 90 0 0 1 190 100Z"/></g><clipPath id="s"><path d="M10 100A90 90 0 0 1 190 100Z"/></clipPath><path clip-path="url(#s)" d="M0 52H200V56H0ZM0 67H200V72H0ZM0 82H200V89H0Z" fill="#8a2240"/>`)} 50% 100%/auto min(90%,140px) no-repeat,linear-gradient(0deg,${K.al(b,.62)},${K.al(b,.12)})`}),
 allout:(a,b)=>({bk:`linear-gradient(180deg,transparent 12%,${b} 12% 23%,transparent 23% 77%,${b} 77% 88%,transparent 88%),${pair(`<path d="${poly(6,24,9.5,25)}${poly(6,24,9.5,75)}" fill="${a}"/>`,{x:3,h:'min(82%,88px)'})}`}),
 gear:(a,b)=>({bk:`${pair(cog(a,'#1c110a'),{x:2,h:'min(78%,104px)'})},${tint(b,.34)}`}),
 asbrawl:(a,b)=>({...brArt('steel',a,b),hd:0}),
 asmania:(a,b)=>({bk:`linear-gradient(180deg,${b} 0 7%,#fff 7% 14%,transparent 14% 86%,#fff 86% 93%,${a} 93%),${pair(K.star(50,54,46,'#fff',1),{h:'min(52%,76px)',x:8})}`}),
 asslammy:(a,b)=>({bk:`${K.svg(300,100,[[0,b],[9,a],[18,a]].map(([d,c],i)=>{const k=d*2.2;return `<path d="M${70+k*.5} ${6+d}H${230-k*.5}L${294-k} 50L${230-k*.5} ${94-d}H${70+k*.5}L${6+k} 50Z" fill="${i===2?'#000':'none'}" fill-opacity=".35" stroke="${c}" stroke-width="3"/>`}).join('')+[[70,6],[230,6],[294,50],[230,94],[70,94],[6,50]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="#d9dce2"/>`).join(''))} 50% 50%/auto min(90%,150px) no-repeat,${tint(a,.16)}`}),
 asheat:(a,b)=>({bk:`${K.flames(a,b,.9)} 50% 100%/auto min(58%,84px) repeat-x,${tint(a,.3)}`,rl:wire(),rh:'8px'}),
 asbash:(a,b)=>({bk:`${K.svg(40,16,`<path d="M0 16V8Q10 -4 20 8T40 8V16Z" fill="${a}"/><path d="M0 8Q10 -4 20 8T40 8" fill="none" stroke="#fff" stroke-width="2"/>`)} 50% 100%/40px 16px repeat-x,${pair(palm('#03222b'),{edge:1,y:'100%',x:3,h:'min(94%,140px)'})},${K.svg(100,50,`<circle cx="50" cy="50" r="46" fill="${b}"/>`)} 50% 100%/auto min(86%,140px) no-repeat,linear-gradient(0deg,${K.al(a,.6)},${K.al(a,.16)})`}),
 ashavoc:(a,b)=>({bk:`${pair(pumpkin(a),{x:5,h:'min(68%,92px)'})},${tint(b,.3)}`}),
 asstarr:(a,b)=>({bk:`${pair(`<g stroke="${a}" stroke-linecap="square" stroke-width="3"><path d="M2 76L38 62" stroke-opacity=".8"/><path d="M0 92L46 74" stroke-opacity=".5"/><path d="M14 58L34 50" stroke-opacity=".5"/></g><g transform="translate(34 0) scale(.66)">${medal('#fff0b8','#c8942e')}</g>`,{x:3,h:'min(74%,88px)'})},${tint(b,.22)}`})};
 const f=(k,a,b)=>{K=window.brKit;if(!K||!A[k])return null;return Object.assign({fd:K.NOFADE,gn:'none'},A[k](a,b),{hd:`linear-gradient(180deg,${K.al(b,.2)},transparent 110px)`})};f.draw={briefcase,cog};return f})();
/* the 2026 calendar's stages by name, and All Stars' (its own stages first, then the 2026 ones it shares: Money in the Bank, All In) */
const PX_KEY={},PX_ASKEY={};Object.keys(PX_T).forEach(k=>{if(!PX_T[k].as)PX_KEY[PX_T[k].name.toLowerCase()]=k});Object.keys(PX_T).forEach(k=>{if(PX_T[k].as)PX_ASKEY[PX_T[k].name.toLowerCase()]=k});Object.keys(PX_KEY).forEach(n=>{if(!PX_ASKEY[n])PX_ASKEY[n]=PX_KEY[n]});
/* every rule only applies under the themed modal; .sheet backgrounds win over the base sheet style */
const css=(PX_BASE+Object.values(PX_T).map(x=>x.css).join('\n')).replace(/(\.sheet\{background:[^}]*)\}/g,'$1 !important}').replace(/(^|\n|,)\s*(\.px-|#modal\[)/g,(m,a,b)=>a+'html '+(b==='.px-'?'#modal.px-':b));
/* the drawings the stages above name as variables */
const PX_DRAW=()=>{const {svg}=window.brKit,bat=(x,y,k)=>`<path transform="translate(${x} ${y}) scale(${k})" d="M0 -5L3 -10L5 -5Q16 -18 34 -12Q26 -8 26 2Q18 -3 13 5Q8 1 0 11Q-8 1 -13 5Q-18 -3 -26 2Q-26 -8 -34 -12Q-16 -18 -5 -5L-3 -10Z" fill="#0a0510" stroke="#a95cff" stroke-width="1.5"/>`;
 return {bc:svg(100,100,PX_ART.draw.briefcase('#5ed68a','#e9c45c')),cg:svg(100,100,PX_ART.draw.cog('#33241c','#e8913f')),hx:svg(384,124,[[0,'#fff'],[9,'#e1252f']].map(([d,c])=>`<path d="M${46+d*.55} ${8+d}H${338-d*.55}L${376-d*1.1} 62L${338-d*.55} ${116-d}H${46+d*.55}L${8+d*1.1} 62Z" fill="none" stroke="${c}" stroke-width="2.5"/>`).join('')+[[46,8],[338,8],[376,62],[338,116],[46,116],[8,62]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="#d9dce2"/>`).join('')),
  bw:svg(60,18,'<g fill="none" stroke="#c9c2b8" stroke-width="2"><path d="M0 10Q15 5 30 9T60 10M0 8Q15 13 30 9T60 8"/><path d="M24 1L36 17M36 1L24 17"/></g>'),bt:svg(336,70,bat(40,26,1)+bat(300,26,.6))}};
const st=document.createElement('style');st.id='pxcss';st.textContent=css+`
html #modal[class*="px-"] .srv .pxfl{position:absolute;left:-16px;right:-16px;bottom:-24px;height:170px;z-index:-1;pointer-events:none;overflow:hidden}
html #modal[class*="px-"] .srv .pxfl .grid{position:absolute!important;left:-20%!important;right:-20%!important;top:auto!important;bottom:-20px!important}
@media (min-width:700px){html #modal[class*="px-"] .sr-title{font-size:46px}}`;try{st.textContent+=`html #modal[class*="px-"]{${Object.entries(PX_DRAW()).map(([k,v])=>`--${k}:${v}`).join(';')}}`}catch(e){console.warn('ppv art',e)}document.head.appendChild(st);
function pxClear(){const m=document.getElementById('modal');if(!m)return;m.className=m.className.replace(/\bpx-\S+/g,'').replace(/\s+/g,' ').trim();m.querySelectorAll('.pxd,.pxfl').forEach(e=>e.remove())}
/* the theme for a reveal: its show's name, PPVs only */
function pxKey(o){if(!o||!o.ppv)return null;const sb=typeof sbsPpvKey==='function'&&sbsPpvKey(o.title);if(sb&&PX_T[sb])return sb;const n=String(o.title||'').toLowerCase();const M=typeof S!=='undefined'&&S&&S.as?PX_ASKEY:PX_KEY;const k=Object.keys(M).find(k=>n===k||n.startsWith(k));return k?M[k]:null}
function pxApply(o){pxClear();const k=pxKey(o);if(!k)return;const t=PX_T[k],m=document.getElementById('modal');const sh=m&&m.querySelector('.sheet');const v=document.getElementById('srv');if(!sh||!v)return;
 m.classList.add('px-'+k);
 /* the floor grid (Revolution) sits at the bottom of the reveal; everything else is behind the header */
 const tmp=document.createElement('div');tmp.innerHTML=t.deco||'';const g=tmp.querySelector('.grid');if(g){g.remove();const f=document.createElement('div');f.className='pxfl';f.appendChild(g);v.appendChild(f)}
 const d=document.createElement('div');d.className='pxd';d.innerHTML=tmp.innerHTML;sh.insertBefore(d,sh.firstChild)}
if(typeof openModal==='function'){hookStep('openModal','ppvtheme.js',{before(ctx){pxClear();}})}
if(typeof closeModal==='function'){hookStep('closeModal','ppvtheme.js',{before(ctx){pxClear();}})}
if(typeof srStage==='function'){hookStep('srStage','ppvtheme.js',{after(ctx,r,o){try{pxApply(o)}catch(e){console.warn('ppv theme',e)}return r}})}
Object.assign(window,{pxApply,pxArt:PX_ART,pxClear,PX_T});
})();
