/* Tony Khan Simulator — a glimpse at what each kind of promo is good for, on its tile in the Promo type tab (v864).
   General on purpose: no numbers and nothing worked out for the pair picked, just a label and a three-bar meter for each thing
   that kind of promo has its impact on (0 = no meter, it just happens). Heat's bars follow the order the game really stirs it
   up in (plainPromo: QP_BEATS, QP_HX); keep them matching when you change how much heat a kind of promo builds.
   solo / duo replace a tile's list when one or two wrestlers are picked. */
'use strict';
(function(){
const H=n=>['Heat',n];
const FX={callout:[H(1)],battle:[H(2)],openc:[H(1),['Sets up a match',0]],attack:[H(3)],
 interview:{solo:[['Morale',3],['Mic skill',3]],duo:[['Morale',3],['Mic skill',3],H(2)]},
 contract:[['PPV hype',3],H(2)],
 rally:{solo:[['Faction morale',2]],duo:[['Chemistry',3]]},
 champ:{solo:[['Prestige',3]],duo:[['Prestige',3],H(1)]},
 turn:{solo:[['Switches sides',0]],duo:[['Switches sides',0],H(2)]},
 vignette:{solo:[['Popularity',2]],duo:[['Popularity',2],['Chemistry',3]]}};
window.promoChips=function(type,b){const f=FX[type];if(!f)return '';const l=Array.isArray(f)?f:b?f.duo:f.solo;
 return `<span class="txfx">${l.map(([t,n])=>`<span class="fxr"><b>${t}</b>${n?`<span class="fxm" role="img" aria-label="${n} of 3">${[1,2,3].map(x=>`<i class="${x<=n?'on':''}"></i>`).join('')}</span>`:''}</span>`).join('')}</span>`};
})();
