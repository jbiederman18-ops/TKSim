/* Tony Khan Simulator — a glimpse at what each kind of promo is good for, on its tile in the Promo type tab (v863).
   General on purpose: no numbers and nothing worked out for the pair picked, just where that kind of promo has its impact.
   Heat is one to three flames, the same order the game really stirs it up in (plainPromo: QP_BEATS, QP_HX); keep them matching
   when you change how much heat a kind of promo builds. solo / duo replace a tile's line when one or two wrestlers are picked. */
'use strict';
(function(){
const H1='🔥 Heat',H2='🔥🔥 Heat',H3='🔥🔥🔥 Heat';
const FX={callout:[H1],battle:[H2],openc:[H1,'📅 Sets up a match'],attack:[H3],
 interview:{solo:['😀 Morale','🎤 Mic skill'],duo:['😀 Morale','🎤 Mic skill',H2]},
 contract:['🎟️ PPV hype',H2],
 rally:{solo:['😀 Faction morale'],duo:['🤝 Chemistry']},
 champ:{solo:['🏆 Title prestige'],duo:['🏆 Title prestige',H1]},
 turn:{solo:['🔄 Switches sides'],duo:['🔄 Switches sides',H2]},
 vignette:{solo:['⭐ Popularity'],duo:['⭐ Popularity','🤝 Chemistry']}};
window.promoChips=function(type,b){const f=FX[type];if(!f)return '';const l=Array.isArray(f)?f:b?f.duo:f.solo;
 return `<span class="txfx">${l.map(t=>`<i>${t}</i>`).join('')}</span>`};
})();
