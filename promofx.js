/* Tony Khan Simulator — a glimpse at what each kind of promo is good for, on its tile in the Promo type tab (v865).
   General on purpose: a few words each, no numbers, and nothing worked out for the pair picked. Words only: the bars (pips)
   elsewhere rate what you've booked, so they'd read wrong here. A line starting with * is what that kind of promo does best (gold).
   Some / Big / Most heat follow the order the game really stirs it up in (plainPromo: QP_BEATS, QP_HX); keep them matching
   when you change how much heat a kind of promo builds. solo / duo replace a tile's list when one or two wrestlers are picked. */
'use strict';
(function(){
const FX={callout:['Some heat'],battle:['Big heat'],openc:['*Sets up a match','Some heat'],attack:['*Most heat'],
 interview:{solo:['*Best for morale','*Grows mic skill'],duo:['*Best for morale','*Grows mic skill','Big heat']},
 contract:['*Builds PPV hype','Big heat'],
 rally:{solo:['*Lifts faction morale'],duo:['*Builds chemistry']},
 champ:{solo:['*Builds title prestige'],duo:['*Builds title prestige','Some heat']},
 turn:{solo:['*Switches sides'],duo:['*Switches sides','Big heat']},
 vignette:{solo:['*Builds popularity'],duo:['*Builds popularity','Builds chemistry']}};
window.promoChips=function(type,b){const f=FX[type];if(!f)return '';const l=Array.isArray(f)?f:b?f.duo:f.solo;
 return `<span class="txfx">${l.map(t=>t[0]==='*'?`<b class="top">${t.slice(1)}</b>`:`<b>${t}</b>`).join('')}</span>`};
})();
