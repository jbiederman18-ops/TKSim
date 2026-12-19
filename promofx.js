/* Tony Khan Simulator — a glimpse at what each kind of promo is good for, on its tile in the Promo type tab (v866).
   General on purpose: no numbers, and nothing worked out for the pair picked. Heat is one to four up arrows for how much that
   kind of promo raises it, in the feuds' orange, always the first line, so tiles compare at a glance; under it, a flat icon and a word for anything else that kind of promo does. Icons are drawn here (no emojis, and no bars: those rate what you've booked).
   The arrows follow the order the game really stirs heat up in (plainPromo: QP_BEATS, QP_HX); keep them matching when you
   change how much heat a kind of promo builds. solo / duo replace a tile's list when one or two wrestlers are picked. */
'use strict';
(function(){
const P={
 up:'<path d="M12 4l10 16H2z"/>',
 ticket:'<path d="M2 6h20v4a2 2 0 0 0 0 4v4H2v-4a2 2 0 0 0 0-4zm12.200 2v2h1.800V8zm0 3v2h1.800v-2zm0 3v2h1.800v-2z" fill-rule="evenodd"/>',
 smile:'<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM7.200 8.200h2.600v3H7.200zm7 0h2.600v3h-2.600zM6.500 13.500h11a5.500 5.200 0 0 1-11 0z"/>',
 mic:'<path d="M12 1.500a4 4 0 0 0-4 4v6a4 4 0 0 0 8 0v-6a4 4 0 0 0-4-4zM4.500 10.500h2.200v1a5.300 5.300 0 0 0 10.600 0v-1h2.200v1a7.500 7.500 0 0 1-6.400 7.400v1.600H17v2H7v-2h3.900v-1.600a7.500 7.500 0 0 1-6.400-7.400z"/>',
 link:'<path fill-rule="evenodd" d="M8.500 5.500a6.500 6.500 0 1 0 3.500 12 6.500 6.500 0 1 0 0-11 6.500 6.500 0 0 0-3.500-1zm0 2.300a4.200 4.200 0 0 1 1.700.4 6.500 6.500 0 0 0 0 7.600 4.200 4.200 0 1 1-1.700-8zm7 0a4.200 4.200 0 1 1-1.700 8 6.500 6.500 0 0 0 0-7.600 4.200 4.200 0 0 1 1.700-.4z"/>',
 crown:'<path d="M2 6l5 4.500L12 3l5 7.500L22 6l-2 11H4zM4 18.800h16V21H4z"/>',
 swap:'<path d="M15 2.500l6.500 5-6.500 5V9H3V6h12zM9 11.500V15h12v3H9v3.500l-6.500-5z"/>',
 crowd:'<path d="M12 4a3.600 3.600 0 1 1 0 7.200A3.600 3.600 0 0 1 12 4zM5 7.500a2.600 2.600 0 1 1 0 5.200 2.600 2.600 0 0 1 0-5.200zm14 0a2.600 2.600 0 1 1 0 5.200 2.600 2.600 0 0 1 0-5.200zM6.800 20c0-4.400 2-7.300 5.200-7.300s5.200 2.900 5.200 7.300zM.8 20c0-3.600 1.400-6 4-6 .7 0 1.300.2 1.800.5-1 1.500-1.500 3.400-1.500 5.500zm18.100 0c0-2.100-.5-4-1.500-5.500.5-.3 1.100-.5 1.800-.5 2.600 0 4 2.400 4 6z"/>',
 bolt:'<path d="M14 1.500L4 13.500h6.500L9 22.500l11-13h-6.700z"/>',
 cal:'<path fill-rule="evenodd" d="M6 1.500h2.500V4h7V1.500H18V4h4v18H2V4h4zM4.300 9.500v10.200h15.400V9.500zM7 12h4v4H7z"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
const MOR=['smile','Morale'],MIC=['mic','Mic skill'],CH=['link','Chemistry'],PR=['crown','Prestige'],TU=['swap','Switches sides'],POP=['crowd','Popularity'];
/* [heat arrows, 0 to 4: about one for every 9 heat it adds to a new feud on average, ...what else it does] */
const FX={callout:[2],battle:[3],openc:[1,['cal','Sets up a match']],attack:[4],
 interview:{solo:[0,MOR,MIC],duo:[3,MOR,MIC]},contract:[3,['ticket','PPV hype']],
 rally:{solo:[0,['smile','Faction morale']],duo:[0,CH]},champ:{solo:[0,PR],duo:[2,PR]},
 turn:{solo:[0,TU],duo:[2,TU]},vignette:{solo:[0,POP],duo:[0,POP,CH]}};
const HW=['','Builds some heat','Builds more heat','Builds a lot of heat','Builds the most heat'];
window.promoChips=function(type,b){const f=FX[type];if(!f)return '';const [h,...l]=Array.isArray(f)?f:b?f.duo:f.solo;
 return `<span class="txfx">${h?`<b class="fxh" role="img" aria-label="${HW[h]}">Heat<span>${svg('up').repeat(h)}</span></b>`:''}${l.map(([i,t])=>`<b>${svg(i)}${t}</b>`).join('')}</span>`};
/* the Title tab: what putting this belt on the line does, at a glance. Arrows are in proportion to the most a belt can give
   (prestige 100 = three), worked out from the engine's own formulas — titleBon for the match, presF for the casual fans —
   so they follow the math if it changes. The match bonus runs down to almost nothing; the fan draw never drops below a
   third. Then the stamina everyone in the match spends (TITLE_FAT). */
const TW=['Barely any','A little','More','A lot'];
window.titleChips=function(T){if(!T||typeof presF!=='function'||typeof titleBon!=='function')return '';const top={prestige:100};
 const n=(v,mx)=>Math.max(0,Math.min(3,Math.round(3*v/mx)));
 const row=(l,k)=>`<b class="fxu" role="img" aria-label="${TW[k]} ${l==='Match'?'lift to the match':'casual fans'}">${l}<span>${k?svg('up').repeat(k):'–'}</span></b>`;
 const f=typeof TITLE_FAT!=='undefined'?Math.round((TITLE_FAT-1)*100):0;
 return `<span class="txfx">${row('Match',n(titleBon(T),titleBon(top)))}${row('Casuals',n(presF(T),presF(top)))}${f?`<b>${svg('bolt')}+${f}% stamina</b><i class="fxs">They leave it all in the ring</i>`:''}</span>`};
})();
