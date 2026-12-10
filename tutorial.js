'use strict';
/* ===================== ROOKIE GM ORIENTATION =====================
   A guided tour that spotlights the real screens, plus coach tips that come up the first time you open a screen (never again after that, and no tour ever moves you to another tab on its own).

   KEEPING IT CURRENT — read this before changing a game system:
   • Every stop lists the systems it explains in `sys`. When you change one of those systems, update the stop's text.
   • Numbers come from the game itself through tv() (cardMatches, SEASON, PPVS, FAT_OK, UPKEEP_AT, FTIER…), so they
     follow the code. If a constant is renamed, tv() falls back and records it in TUT_MISS, and
     tools/check-tutorial.py fails until the stop is fixed.
   • Bump TUT_REV and set the stop's `since` to it when a change is worth re-showing. Players who already took the
     tour get a "what's new" replay of just those stops.
   • Keep each stop under TUT_WORDS words — it's a card on a phone. The full detail belongs in HOWTO (the ⚙️ rulebook).
   • Run `python3 tools/check-tutorial.py` — it plays every stop and tip in a headless browser and fails on any
     missing target, stale value, stop over the word limit, or text that reads like patch notes.
   WRITING A STOP — the reader has never seen this game, its changelog or its design notes:
   • Teach only what they need to do to win, and why it pays: "Give each crowd a match of its own", not how the engine works.
   • Describe the game as it is. Never mention what it doesn't have, used to have, or was changed to ("there's no
     forecast", "no longer", "instead of the old…") — a new player wouldn't expect any of it.
   • No designer rationale or reassurance ("money in the bank doesn't win the fan war", "money's tight early", "exact
     numbers stay hidden"). If a choice matters, state the choice and its payoff.
   • Skip what the screen already makes obvious; keep thresholds the player acts on (35+ heat, stamina 65).
   • When a system changes, REWRITE the stop from scratch for a first-timer — don't append the change to the old text.
     Appending is how stops drift into patch notes.
   • tools/check-tutorial.py fails on history/design phrasing (TUT_BANNED). If it flags a line, rewrite it, don't
     dodge the pattern. */
const TUT_REV=119;
const TUT_KEY='tksim_tut';
const TUT_WORDS=190;  /* longest a stop may be (checked by tools/check-tutorial.py) */
const TUT_MISS=[];

/* a live value from the game, with a fallback so the tour never breaks if a name changes */
function tv(k,f,fb){try{const v=f();if(v===undefined||v===null||(typeof v==='number'&&!isFinite(v)))throw 0;return v}catch(e){if(!TUT_MISS.includes(k))TUT_MISS.push(k);return fb}}
const tvMoney=n=>tv('money',()=>money(n),'$'+Math.round(n/1000)+'K');
const tvCap=()=>tv('draft cap',()=>S.draft.cap,0);
const tvRival=()=>tv('rival name',()=>ON()?'the other GMs':esc(S.rival),'the rival');

/* ---------- look (theme tokens, so every Look restyles it) ---------- */
(function(){const c=document.createElement('style');c.id='tutcss';c.textContent=`
#tut{position:fixed;inset:0;z-index:40;pointer-events:auto}
#tut.nohole{background:rgba(0,0,0,.72);animation:fadein .2s}
#tut .tut-hole{position:fixed;display:none;border-radius:4px;box-shadow:0 0 0 2px var(--gold),0 0 22px 2px rgba(216,180,73,.45),0 0 0 200vmax rgba(0,0,0,.72);transition:top .28s ease,left .28s ease,width .28s ease,height .28s ease;pointer-events:none}
#tut .tut-card{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));width:min(440px,calc(100vw - 24px));max-height:46vh;overflow:auto;background:linear-gradient(180deg,var(--st1),var(--st2));box-shadow:inset 0 0 0 1px var(--gold),0 18px 50px rgba(0,0,0,.7);clip-path:var(--cut);padding:14px 16px 12px;color:var(--text);animation:tutin .22s ease}
#tut .tut-card.at-top{bottom:auto;top:calc(12px + env(safe-area-inset-top))}
#tut .tut-card.at-side{bottom:auto;top:50%;transform:translateY(-50%);max-height:80vh}
#tut .tut-card.at-mid{bottom:auto;top:50%;transform:translate(-50%,-50%);max-height:80vh}
@keyframes tutin{from{opacity:0;margin-top:8px}to{opacity:1;margin-top:0}}
#tut .tut-k{display:flex;justify-content:space-between;font-family:'BC','Barlow Condensed',sans-serif;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:.08em;font-size:12.5px;color:var(--gold2)}
#tut .tut-bar{height:3px;background:var(--line);margin:7px 0 2px}#tut .tut-bar i{display:block;height:100%;background:var(--gold);transition:width .25s}
#tut .tut-t{font-family:'BC','Barlow Condensed',sans-serif;font-weight:800;font-style:italic;text-transform:uppercase;font-size:23px;line-height:1.1;margin:8px 0 6px;letter-spacing:.02em}
#tut .tut-b{font-size:15px;line-height:1.45;color:var(--text)}#tut .tut-b b{color:var(--gold2)}
#tut .tut-row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px}/* v372: on a long stop the buttons stay pinned to the bottom of the card while the text scrolls */
#tut .tut-row.col{flex-direction:column;align-items:stretch}
#tut .tut-card>.tut-row{position:sticky;bottom:-12px;margin:12px -16px -12px;padding:10px 16px 12px;background:var(--st2);box-shadow:0 -16px 14px -6px var(--st2)}
html.lk-hy #tut .tut-card>.tut-row{background:#1a1a1e;box-shadow:0 -16px 14px -6px #1a1a1e}
#tut .tut-nav{display:flex;gap:8px;align-items:center}
#tut .tut-go{border:0;background:var(--gold);color:#120d02;font-family:'BC','Barlow Condensed',sans-serif;font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:.06em;font-size:16px;padding:9px 18px 8px;clip-path:var(--slant);cursor:pointer}
#tut .tut-row.col .tut-go{font-size:18px;padding:12px}
#tut .tut-skip{background:none;border:0;color:var(--mut);font-size:13.5px;text-decoration:underline;padding:6px 0;cursor:pointer}
`;document.head.appendChild(c)})();

/* the first card on the page whose heading matches */
function tutCard(re){return [...document.querySelectorAll('main .card')].find(c=>{const h=c.querySelector('.h');return h&&re.test(h.textContent)})}

/* ---------- the stops ---------- */
const TUT_STEPS=[
/* ---- the draft ---- */
{id:'d.hello',track:'draft',since:77,sys:['goal','draft'],t:'Draft day',
 b:()=>`Welcome to the draft! <b>You win the season with the bigger audience</b>, so every pick should help you put on shows people want to watch.<br><br>Three things decide a good draft: how you spend your cap, covering all five crowds, and filling your men's and women's divisions.`},
{id:'d.cap',track:'draft',since:77,sys:['draft','cap','money'],sel:'main .dpin .capbox',t:'Stars or savings',
 b:()=>`You have ${tvCap()?tvMoney(tvCap())+' a week':'a weekly cap'} for ${tv('draft rounds',()=>S.draft.rounds||24,24)} wrestlers, and stars cost far more than the midcard.<br><br><b>Draft to the cap</b> for a stronger roster from week 1, or <b>leave room</b>: the room goes into your bank, and free agents are always on the market (the names change). Signing one takes a signing bonus, and ${tvRival()} may bid for the big names too. The network pays for names: leave much room and season 1's TV deal shrinks, as the cap meter shows. Either path can win.<br><br>Don't hoard stars: with more than ${tv('EGO_ROOM',()=>EGO_ROOM,10)}, the ones you leave out of the spotlight get restless.`},
{id:'d.tape',track:'draft',since:77,sys:['ratings','popularity'],sel:'main .card.ttape .tt-g',t:'Reading a wrestler',
 b:()=>`<b>Ring</b> shows their quality in the ring. <b>Mic</b> is their ability in promos. <b>Pop</b> (popularity) draws the crowd and grows your audience fastest.<br><br>Salary is what they cost you every week, out of your cap.`},
{id:'d.crowds',track:'draft',since:115,sys:['fan groups','fans','draft','chemistry','traits','roster makeup'],sel:'main .chips.flfg',t:'Draft every style',
  b:()=>{const L=g=>tv('fgLbl',()=>fgLbl(g,FG_S[g]),({tech:'Technical',blood:'Violent',flip:'Flippy',chaos:'Chaotic',beef:'Beefy'})[g]),C=g=>tv('FG_N',()=>fgLbl(g),({cas:'Casuals',tech:'Technical Purists',blood:'Bloodhounds',flip:'Flippy Shit Aficionados',chaos:'Chaos Fiends',beef:'Meatheads'})[g]);
  const n=tv('draft rounds',()=>S.draft.rounds||24,24),k=g=>tv('DC_SHARE',()=>Math.max(2,Math.round(n*DC_SHARE[g])),5);
  return `Every wrestler has a <b>style</b>, shown by the symbol on their card, and each style draws its own crowd: ${L('tech')} wrestlers draw ${C('tech')}, ${L('blood')} draw ${C('blood')}, ${L('flip')} draw ${C('flip')}, ${L('chaos')} draw ${C('chaos')} and ${L('beef')} draw ${C('beef')}. Each crowd needs a match of its own every week or it drifts away.<br><br><b>A balanced ${n}:</b> about ${k('tech')} of each style, then the best talent left. The bar pinned to the top counts yours; <b>a red tile is a style you're behind on</b>.<br><br>${C('cas')}, your biggest crowd, come for <b>star power</b>, so big names (high Pop) matter in every style.<br><br>${L('tech')} <b>clashes</b> with ${L('chaos')} and ${L('beef')}: their matches rate lower, though a <b>trait</b> from a style the other side gets along with can bridge part of the gap.<br><br><b>Tap a symbol</b> to see only that style.`}},
{id:'d.div',track:'draft',since:87,sys:['divisions','titles','alignment','stamina'],sel:()=>[...document.querySelectorAll('main .chips')].find(e=>/women/i.test(e.textContent)),t:'Fill your divisions',
 b:()=>`Your show has men's and women's titles, including tag titles, so <b>draft enough women and tag partners</b> to fill both divisions.<br><br>Mix <span class="face">faces</span> and <span class="heel">heels</span>: face vs heel is how feuds catch fire.<br><br>Draft depth, not just headliners: tired stars have bad nights and can be injured more easily.`},
{id:'d.pick',track:'draft',since:107,sys:['draft'],sel:'main .card.ttape [onclick^="pDraft"]',t:'Make your pick',
 b:()=>`<b>Make the pick</b> drafts the best available wrestler. Below it, <b>Top picks for you</b> lists the best fits for the crowds and divisions you still need, priced for this round: stars early, cheaper wrestlers later. To take anyone else, tap their card and draft them from their profile.<br><br>In a hurry? <b>Auto-pick</b> takes the best fit for the crowds you're short on, and <b>${tv('online',()=>ON()?'Auto-draft me':'Sim rest','Sim rest')}</b> finishes your draft.`},

/* ---- the first week: the essentials only — everything else is a coach tip the first time it comes up. v541: the first-week
   tour is your show and a line per tab; a stop with a `page` waits for the first time that tab is opened in a game ---- */
{id:'s.show',track:'season',since:93,tab:'home',sel:'main .card.showcard',sys:['shows','calendar','goal','fans','fan groups','rival'],t:'Your show',
 b:()=>`Each week you book ${tv('show name',()=>esc(curShow().mine),'your show')} while ${tvRival()} ${ON()?'book':'books'} ${ON()?'theirs':tv('rival show',()=>esc(curShow().theirs),'theirs')}. Whoever gains ${ON()&&nSeats()>2?'the most':'more'} fans tonight wins the night, and <b>the bigger audience wins the season</b>.<br><br>Grow it by giving each of your crowds what it wants every week. A crowd you ignore drifts away.${tv('rival extras',()=>!ON()&&S.diff!=='easy'?' Your rival runs arcs and chases weekly goals and chants too, so claim your own.':'','')} PPVs swing the most. ${tv('next PPV',()=>{const n=nextPPV();return n?`Next up: <b>${esc(n.n)}</b> in ${n.in} week${n.in===1?'':'s'}.`:''},'')}`},
/* one stop per tab, so the gold box lights only the tab being described */
...[["home","Home","Your week at a glance: the fan war, backstage news, your running arcs and anyone waiting outside your office.",["tabs", "navigation", "office"]],
 ["book","Book","Where you build tonight's show, with your to-do list and the crowds your card serves.",["tabs", "navigation", "booking"]],
 ["roster","Roster","Your wrestlers, free agents and prospects.",["tabs", "navigation", "roster"]],
 ["arcs","Arcs","Storylines for your wrestlers, both the ones running and the ones you can start.",["tabs", "navigation", "arcs"]],
 ["titles","Titles","Your champions, vacant belts, owed title shots and each title's last defense.",["tabs", "navigation", "titles"]],
 ["office","Office","The business side: finances, expiring contracts, trades and tag teams.",["tabs", "navigation", "money", "calendar"]]]
 .map(([k,n,txt,sys])=>({id:'s.tab.'+k,track:'season',since:88,tab:'home',sel:`nav.tabs button[onclick="go('${k}')"]`,sys,t:n+' tab',
  b:()=>k==='office'?txt+'<br><br>Open <b>Book</b>, <b>Arcs</b> or <b>Titles</b> for a closer look at each.':txt})),
{id:'s.attn',track:'season',since:113,tab:'book',page:'book',sel:'main .card.attn',sys:['weekly goals','chants','promises','pitches','contracts','titles','morale','backstage heat','briefing','mandates','inbox','arcs'],t:'Needs your attention',
 b:()=>`Tonight's to-do list, checked off as you book. Anything on top has to be done before you go live: empty slots, a match you promised. Below it are chances for bonus fans, your arcs' next steps and warnings worth a look. An opportunity you said yes to at the office lands here as a promo to book. Tap an item's button to jump straight to the fix.<br><br>The network's exec brings each <b>📺 mandate</b> to your office; it then sits in <b>Goals</b> above tonight's card, one line beside your running arcs and the crowd's chant, and on this list. Deliver it by the PPV for a big cash and fan bonus; story mandates pay the most.<br><br>Wrestlers who need a decision line up <b>🚪 outside your office</b>. What you agree to there lands on this list. Keep your word and they deliver; break it and the locker room hears about it.`},
{id:'s.suggest',track:'season',since:56,tab:'book',page:'book',opt:true,sel:'main [onclick="suggestFill()"]',sys:['booking'],t:'Need a starting point?',
 b:()=>`<b>Suggest the rest</b> fills your empty slots with the statistically best available match and leaves what you've booked alone. It doesn't keep promises, build feuds, feed your crowds, or watch stamina and morale, so check its picks before you go live.`},
{id:'s.buzz',track:'season',since:119,tab:'book',page:'book',sel:()=>document.querySelector('main .tcs.act')||document.querySelector('main .tcs')||document.querySelector('main .rord.pips .slot .mpip')||document.querySelector('main .slot .tellrow')||document.querySelector('main .slot:not(.done)'),sys:['ratings','chemistry','risk','card','card table'],t:'Book a match',
 b:()=>`<b>Tap an empty slot</b> to pick who's in the segment. For a match, the row along the top sets its shape: Singles, Tag, a Triple threat. For a promo, pick who's on the mic and the sheet turns to <b>Promo type</b>: every kind and what it does. Tap the tab headers to add a stipulation, make it a title match (if available), change the finish or book a run-in, and <b>👑 Win</b> picks the winner.<br><br>Once one side is in, a <span class="pr-no">✕</span> on a card means their crowd clashes with the other side's and the match will rate lower; a gold link means a trait bridges the clash. <br><br>Under the wrestlers, every booked match reads its <b>Basics</b>, <b>Story</b> and <b>Spectacle</b>, as pips; <b>Why?</b> says what's behind each. In a tag match, the feud heat is shared by the whole ring, so one hot pair is worth less unless the others are feuding too. A stipulation's price, tiredness and injury risk sit there too. <b>Why?</b> has the full reasons.<br><br>Your <b>last match is the main event</b> and counts the most: put your biggest names and hottest feud there.`},
{id:'s.feuds',track:'season',since:88,tab:'book',page:'book',sel:()=>tutCard(/your feuds/i),sys:['feuds','heat','repetition','stories'],t:'Feuds make the matches',
 b:()=>`Put the same two people in matches and promos week after week and heat builds, fastest with face vs heel and a title on the line. However, fans quickly tire of seeing the same match several times in a row, so vary it up with tags and multi-person matches, promos, run-ins and more. A match with no story rates low; a rivalry makes its matches much better and hooks the casuals.<br><br>Once it's hot (35+), pay it off with a clean finish: at a PPV for the biggest swing, or on TV with <b>Make it the blow-off</b>.`},
{id:'s.arcs',track:'season',since:111,tab:'arcs',page:'arcs',sel:()=>document.querySelector('main .aseg')||document.querySelector('main .card'),sys:['arcs','stories','development','popularity'],t:'Arcs',
 b:()=>`An arc is a storyline you buy for one wrestler. Pick one under <b>Potential</b>: it lays out a few stops to book, one a week, and a payoff. A stop counts the night you book it, and a promo they'd cut alone also counts with a tag partner, faction-mate or friend beside them. Each stop grows the skill it used: Mic for a promo, In-ring for a match.<br><br>You have five weeks to book the stops, so space them out if you like. The payoff opens the week after the last stop. Land it before the deadline and it rates higher and changes them: a turn, a new skill, a team, a jump in popularity. Better-rated stops and payoff make the reward a bit bigger. Miss the deadline and they're let down.<br><br>If someone an arc needs is unavailable, <b>hold the story</b> to keep your finished stops, or drop it and get the unfinished part of the price back.<br><br>${tv('ARC_SLOTS',()=>ARC_SLOTS,2)} can run at once, and each arc runs once a season. Your running arcs and their next stops sit on Home and the Book screen.`},
{id:'s.tpic',track:'season',since:20,tab:'titles',page:'titles',sel:'main .card.belt',sys:['titles','prestige'],t:'Crown your champions',
 b:()=>`Your titles start vacant, at most one world, midcard and tag title per division. <b>Put one on the line in any match</b> and the winner is your first champion.<br><br>Defenses build the champion and the belt's prestige; changing hands too fast drains it. Men's and women's titles stay in their division, so intergender matches are non-title.`},
{id:'s.live',track:'season',since:98,tab:'book',page:'book',sel:()=>{const b=document.querySelector('main .btn.live');return b&&b.getClientRects().length?b:document.querySelector('header.top .dkgo')},sys:['live','calls','production','fan groups'],t:'Go live',
 b:()=>`Pick tonight's <b>🎆 production</b> above Go live. Bigger production lifts the whole show.<br><br>When an arc asks you to decide its ending, you choose right before the payoff.<br><br>At the end of the reveal, tap the rival’s fan total to scout their crowds.`},

/* ---- the first show's reveal: it pauses on your first segment while these walk the screen (tutReveal) ---- */
{id:'r.stars',track:'reveal',since:110,sel:'#mc .mcr.cur .mcmid',sys:['ratings','live','fans'],t:'Star ratings',
 b:()=>`The stars show <b>how good the segment was</b>, up to 5★. <b>Solid basics</b> (good workers in a matchup that clicks) get you about 3½★. A real story and some spectacle take it the rest of the way.<br><br>Every crowd expects 3½★. A segment that lands under it loses fans and wears this mark beside its fans: <span class="twfi" style="opacity:1;vertical-align:middle"><i class="twlo">${typeof QH_LO_IC!=='undefined'?QH_LO_IC:'⬇'}</i></span> Better workers, a matchup that clicks and a hot story lift it back over.`},
{id:'r.chart',track:'reveal',since:117,sel:'#mc .mcr.cur',sys:['shows','fans','rival','goal','live'],t:'The match card',
 b:()=>`Each show's card plays out as a poster, <b>opener at the bottom, main event at the top</b>. Under the stars, every crowd the segment moved shows the <b>fans won or lost</b>, with its total on the right; your running total is along the bottom. <b>After the bell</b> covers what moves fans beyond the segments.<br><br><b>Whoever gains more fans wins the night</b>, even with a lower star rating. The season goes to the <b>bigger total audience</b>.`},

/* ---- one-time coach tips ---- */
{id:'t.wwe',track:'tip',opt:true,since:101,sel:'main .card.showcard',sys:['calendar','wwe','rumble','money in the bank'],t:'PPVs',
 b:()=>`Both brands run competing PPVs once a month. Two of them set up title shots:<br><br>🏟️ <b>${tv('Rumble',()=>esc(PPVS[RR_WEEK]),'Royal Rumble')}</b> (week ${tv('RR_WEEK',()=>RR_WEEK,4)}): your intergender Rumble's winner earns their division's world title shot at <b>${tv('Mania',()=>esc(PPVS[WM_WEEK]),'WrestleMania')}</b>.<br>💼 <b>${tv('MITB',()=>esc(PPVS[MITB_WEEK]),'Money in the Bank')}</b> (week ${tv('MITB_WEEK',()=>MITB_WEEK,20)}): the ladder match winner can cash in on a world champion any time for a year, even right after the champion's match. Book the champion, then look in that match's <b>Finish</b> tab.`},
{id:'t.card',track:'tip',opt:true,since:116,sel:'main .slot, main .tcs',sys:['card','promos','squash'],t:'The running order',
 b:()=>`Weekly TV is ${tv('cardMatches',()=>cardMatches(false),3)} matches and 2 promos, plus a <b>bonus promo</b> when you have something worth saying. PPVs are ${tv('cardMatches ppv',()=>cardMatches(true),5)} matches.<br><br>Promos build heat without tiring anyone, and a promo with both sides of a later match hypes that match. A promo's stars come from the talker's <b>Mic</b> and the heat of their feud. Pick the kind that does the job: a <b>Callout</b> names a rival who isn't there, a <b>Promo Battle</b> puts two talkers face to face for the most heat, an <b>Open Challenge</b> gets answered by someone at their level and makes next week's match, and a <b>Backstage Vignette</b> gets a wrestler or a team over.<br><br>A 💪 <b>Squash</b> is a quick win that builds someone up but tops out around ${tv('SQ_CAP',()=>SQ_CAP,2.5)}★.`},
{id:'t.flow',track:'tip',opt:true,since:114,sel:'main .rord',sys:['crowd read','fans','fan groups'],t:'Your crowds',
 b:()=>`The symbols above tonight's card light up for each crowd that should grow tonight. Every crowd expects about 3½★, and each has its own taste:<br><br>${tv('fgLbl',()=>fgLbl('tech'),'Technical Purists')} are the hardest to please and spend the most on merch. Only a technician on <b>every side</b> truly satisfies them.<br>${tv('fgLbl',()=>fgLbl('flip'),'Flippy fans')} just want someone flying. Easy to win, easy to lose; a multi-person spotfest with several flyers thrills them.<br>${tv('fgLbl',()=>fgLbl('blood'),'Bloodhounds')} want Violent vs Violent and stipulations that draw blood.<br>${tv('fgLbl',()=>fgLbl('chaos'),'Chaos Fiends')} love run-ins, screwy finishes, brawls, wild promos and their Chaotic favorites.<br>${tv('fgLbl',()=>fgLbl('beef'),'Meatheads')} stay as long as a Beefy wrestler is on the show. A squash or a <b>Meat Madness</b> (three or more Beefy wrestlers, nobody else) makes them happier.<br>${tv('fgLbl',()=>fgLbl('cas'),'Casuals')} are most of your viewers. Star power, spectacle and hot feuds keep them, and a hotter show steals them. A great segment can turn them into fans of its crowd.`},
{id:'t.stam',track:'tip',opt:true,since:78,sel:'main details.lrd:not(.fbd)',sys:['stamina','injuries','durability'],t:'Stamina',
 b:()=>`Every match drains stamina, and a wrestler who works this week barely recovers. A week off, or a week of only promos, refills it. A wrestler labeled <b>Tired</b> will perform a bit worse in matches, and <b>Exhausted</b> wrestlers are at higher risk of injury, so varying who you book is essential.<br><br>A wrestler's <b>Durability</b>, on their profile in your Roster, affects how quickly they lose stamina: some bodies hold up better than others.`},
{id:'t.stars',track:'tip',opt:true,since:84,sel:()=>{const g=document.querySelector('main .cgrid, main .tcrg');return g&&g.firstElementChild},sys:['popularity','the rub','development'],t:'Making new stars',
 b:()=>`Your top names make the next ones. Beating someone more popular gives a wrestler <b>the rub</b> (an upset even more), and teaming with a star rubs off too.<br><br>Popularity climbs slower past 80 and 90, and stars at ${tv('UPKEEP_AT',()=>UPKEEP_AT,85)}+ slip in weeks they aren't featured. At ${tv('UPKEEP_TOP',()=>UPKEEP_TOP,90)}+ only a main event, a PPV win or a ${tv('UPKEEP_TOP_ST',()=>UPKEEP_TOP_ST,4)}★ match keeps them there. In-ring and Mic grow with good matches and promos, and fastest through <b>arcs</b> on the Arcs tab. Arcs cost less for less popular wrestlers and lift them further, and a superstar in the payoff gives the rub. Anyone can become a megastar, but some learn faster than others. For current top stars (${tv('ARC_STAR',()=>ARC_STAR,85)}+ popularity), arcs grant a bigger payoff, popularity and heat, but can't give them the same boost a rising star gets, so choose your arcs accordingly.`},
{id:'t.traits',track:'tip',opt:true,since:100,sel:()=>tutTraitsSec(),sys:['traits','chemistry','stipulations'],t:'Traits',
 b:()=>`<b>Traits</b> are special strengths, listed here on each wrestler's page. They affect who a wrestler has chemistry with and which stipulations suit them, and some have extra perks: a Showstopper shines in the main event, and a Workhorse tires less.<br><br>Everyone starts with one. Staying over earns more: a second once they hold ${tv('TR_TIERS',()=>TR_TIERS[0],70)} popularity for ${tv('TR_HOLD',()=>TR_HOLD,4)} shows, a third once they hold ${tv('TR_TIERS',()=>TR_TIERS[1],85)}. You pick from three, so you choose who they reach: their own style's crowd, another one, or an all-rounder skill. A trait from another style can help smooth a clashing matchup.`},
{id:'t.morale',track:'tip',opt:true,since:66,sel:'main .card.phead',sys:['morale','contracts','promises','grievances','pitches','friends'],t:'Keep them happy',
 b:()=>`TV time, wins, main events and kept promises lift morale; sitting at home, clean losses, exhaustion and low pay drag it down. Below ${tv('MOR_SLUMP',()=>MOR_SLUMP,50)} they phone it in; above ${tv('MOR_FIRE',()=>MOR_FIRE,75)} they go the extra mile. Tap anyone to see their <b>Mood</b> and why.<br><br><b>Backstage friends:</b> your locker room is full of dynamic relationships, and many wrestlers join your roster with close connections. Friends share in some of each other's accomplishments, and can get frustrated over how a friend is treated. Breaking promises or neglecting your talent ripples through the locker room, so treat your stars the best you can.`},
{id:'t.fa',track:'tip',opt:true,since:65,sel:()=>document.querySelector('main .cgrid')||tutCard(/on the market/i),sys:['free agency','offers','prospects','ROH','farm'],t:'Free agents & prospects',
 b:()=>`Free agents stay on the market for a few weeks. Big names (55+ popularity) want an offer, money plus promises, and ${tvRival()} can bid too, sealed. Undrafted wrestlers you sign in season 1 arrive with a chip on their shoulder: happier, sharper and gaining popularity for their first ${tv('PTW_WK',()=>PTW_WK,4)} weeks.<br><br>Under <b>Scouting</b>, sign prospects to your <b>🏟️ ROH</b> roster, which books itself. When one's ready for a call-up, they come to your office.`},
{id:'t.titles',track:'tip',opt:true,since:67,sel:'main .card.tpic',sys:['titles','title shots','feuds','heat'],t:'The title picture',
 b:()=>`Every title shot you owe shows up here, with when it's due and how hot things are with the champion. Earning a shot starts the rivalry (🔥${tv('TP_SEED',()=>TP_SEED,15)}). Build it past the gold line (🔥${tv('TP_READY',()=>TP_READY,35)}) before the night: <b>🎤 Build it</b> books them face to face.`},
{id:'t.money',track:'tip',opt:true,since:114,sel:()=>tutCard(/finances/i),sys:['money','production','wages','stipulations'],t:'The money',
 b:()=>`<b>Coming in:</b> your TV deal (with a bonus in season 1) and ads grow with your casuals. Tickets, merch and PPV buys come mostly from your other crowds, the Technical Purists most of all. A big PPV audience brings the network's <b>viewership bonus</b>.<br><br><b>Your budget:</b> stipulations and production come out of the bank, after this week's payroll. What you can't afford is greyed out, so save up for big nights. Blood & Guts, Money in the Bank and an arc's payoff always go ahead: the network fronts what you're short and takes it back from the TV deal.<br><br>Miss payroll and morale slips.`},
{id:'t.editor',track:'tip',since:118,sel:'#modal .det',sys:['ratings','chemistry','risk','stipulations'],t:'Match details',
 b:()=>`A match is rated in parts, each shown as pips:<br><br><b>Basics</b>: how good the workers are in the ring, whether their styles click, face vs heel, traits and history together. Tap <b>?</b> to see which styles mesh.<br><b>Story</b>: feud heat, an arc's payoff, a title on the line, a promise kept, a promo with both sides earlier tonight. A blood feud or an arc payoff is worth the most.<br><b>Spectacle</b>: a PPV crowd, a stipulation that suits them, the finish. Casual fans love it.<br><b>Star power</b>: how big the names are. It never changes the stars, but it's what draws the Casuals.<br><br>Tired or unhappy wrestlers cost a little, under <b>Holding back</b>.<br><br>Stack great basics, a hot story and real spectacle to go past 5★: that's an <b>instant classic</b>, and the extra stars pay out in fans, popularity and morale.<br><br>A <b>stipulation</b> pays when it suits the wrestlers in it. Every wrestler also secretly shines in one match type (🎯); you find out the first time they work it.`},
{id:'t.results',track:'tip',since:1,opt:true,sel:'#modal .whyd',sys:['ratings'],t:'Why that rating?',
 b:()=>`Open this under any segment to see exactly why it got its stars. The top line adds it up; below, every line names who and what earned it: the Basics against the crowd's 3½★ (with what would get you there), the Story, the Spectacle, Condition (tired legs, morale) and the luck of the night. It's the fastest way to learn what works.`},
{id:'t.ppv',track:'tip',since:1,sel:'main .card.showcard',sys:['ppv','feuds','titles','hype'],t:"It's PPV week",
 b:()=>`Bigger card, bigger crowd, bigger fan swings. Blow off your hot feuds (35+ heat) with a clean finish and pay off the title shots you owe.<br><br>The 🎟️ <b>hype meter</b> you built over the last few weeks pays off tonight in ticket sales and extra fans. Build the next one by announcing PPV matches and nailing the go-home show.`}
];

/* ---------- saved progress (per device, never in the game save) ---------- */
function tutStore(){try{return JSON.parse(localStorage.getItem(TUT_KEY))||{}}catch(e){return {}}}
function tutPut(o){try{localStorage.setItem(TUT_KEY,JSON.stringify(Object.assign(tutStore(),o)))}catch(e){}}
function tutTipsOn(){return tutStore().tips===true}
/* the games that have had their first-week tour */
function tutWeekSeen(){const l=tutStore().wk;return Array.isArray(l)&&l.includes(S.seed)}
function tutWeekMark(seed){const l=Array.isArray(tutStore().wk)?tutStore().wk:[];if(!l.includes(seed))tutPut({wk:l.slice(-29).concat(seed)})}
/* v541: the tab walkthroughs each game still has coming, as [seed, [tabs]]. Finishing the first-week tour lines up all of
   them; skipping it drops them. A game with no entry has none waiting. */
const TUT_PAGES=[...new Set(TUT_STEPS.filter(s=>s.page).map(s=>s.page))];
/* v615: a screen gets its walkthrough or coach tips the first time it's opened, and never again. `vis` lists the screens
   (on this device) that have had that first visit. Nothing in this file ever moves you to another tab on its own. */
function tutVisited(k){const l=tutStore().vis;return Array.isArray(l)&&l.includes(k)}
function tutVisit(k){const l=Array.isArray(tutStore().vis)?tutStore().vis:[];if(!l.includes(k))tutPut({vis:l.concat(k)})}
function tutPagesAll(){const l=tutStore().pg;return Array.isArray(l)?l:[]}
function tutPagesLeft(seed){const e=tutPagesAll().find(x=>x[0]===seed);return e?e[1]:[]}
/* v616: the walkthrough tabs each game has already opened. A walkthrough starts only on a tab's very first open in a game
   (TUT_FIRST holds that tab for the length of the visit, so a sheet that's up when you arrive delays it without losing it). */
let TUT_FIRST=null;
function tutOpenAll(){const l=tutStore().op;return Array.isArray(l)?l:[]}
function tutOpened(seed){const e=tutOpenAll().find(x=>x[0]===seed);return e?e[1]:[]}
function tutOpenPut(seed,pages){tutPut({op:tutOpenAll().filter(x=>x[0]!==seed).slice(-29).concat([[seed,pages]])})}
function tutPagesPut(seed,left){tutPut({pg:tutPagesAll().filter(x=>x[0]!==seed).slice(-29).concat([[seed,left]])})}

/* ---------- the overlay ---------- */
let TUT=null;   /* {steps,i,track,label} while a tour is running */
let TUT_OFFER=null;

function tutEl(){let e=document.getElementById('tut');if(!e){e=document.createElement('div');e.id='tut';e.innerHTML='<div class="tut-hole"></div><div class="tut-card" role="dialog" aria-live="polite"></div>';document.body.appendChild(e)}return e}
function tutHide(){const e=document.getElementById('tut');if(e)e.remove();document.removeEventListener('keydown',tutKey)}
function tutFind(st){try{if(!st.sel)return null;const e=typeof st.sel==='function'?st.sel():document.querySelector(st.sel);return e&&e.getClientRects().length?e:null}catch(e){return null}}

function tutStart(track,ids,page){if(!S||(typeof TV!=='undefined'&&TV))return;
 const phaseOk=track==='draft'?S.phase==='draft':S.phase==='season'||S.phase==='over';
 if(!phaseOk&&!ids)return toast(track==='draft'?'The draft tour runs during the draft.':'The tour starts once the draft is done.');
 let steps=TUT_STEPS.filter(s=>s.track===track&&(ids||s.page===page));if(ids)steps=steps.filter(s=>ids.includes(s.id));if(!steps.length)return;
 tutOfferClose();if(typeof closeModal==='function'&&!document.getElementById('modal').classList.contains('hidden'))closeModal();
 TUT={steps,i:0,track,page,seed:S.seed,back:typeof tab!=='undefined'?tab:'home',rf:typeof rf!=='undefined'?rf:'mine'};document.body.classList.add('lock');
 document.addEventListener('keydown',tutKey);tutShow(1)}

function tutKey(e){if(!TUT&&!TUT_OFFER)return;if(e.key==='Escape')return TUT?tutEnd(false):tutOfferClose();if(!TUT)return;if(e.key==='ArrowRight'||e.key==='Enter'){e.preventDefault();tutNext()}if(e.key==='ArrowLeft'){e.preventDefault();tutPrev()}}
function tutNext(){if(!TUT)return;const st=TUT.steps[TUT.i];if(st.after)try{st.after()}catch(e){}if(TUT.i>=TUT.steps.length-1)return tutEnd(true);TUT.i++;tutShow(1)}
function tutPrev(){if(!TUT||TUT.i===0)return;const st=TUT.steps[TUT.i];if(st.after)try{st.after()}catch(e){}TUT.i--;tutShow(-1)}

/* move to the stop's screen, find what it points at, skip optional stops whose target isn't on screen */
function tutShow(dir){if(!TUT)return;const st=TUT.steps[TUT.i];
 if(st.prep)try{st.prep()}catch(e){}
 /* only a replay the player started from the game menu walks between screens; every automatic tour stays where you are */
 if(st.tab&&typeof go==='function'&&TUT.back==='menu'&&(tab!==st.tab||st.prep))go(st.tab);
 setTimeout(()=>{if(!TUT||TUT.steps[TUT.i]!==st)return;const el=tutFind(st);
  if(st.sel&&!el&&st.opt){const j=TUT.i+dir;if(j>=0&&j<TUT.steps.length){TUT.i=j;return tutShow(dir)}}
  if(st.sel&&!el&&!st.opt&&!TUT_MISS.includes('target '+st.id))TUT_MISS.push('target '+st.id);
  if(el){const r=el.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-90)el.scrollIntoView({block:r.height>innerHeight*.6?'start':'center',behavior:'instant'})}
  tutPaint(st,el)},st.tab?260:30)}

function tutPaint(st,el){if(!TUT)return;const box=tutEl(),hole=box.querySelector('.tut-hole'),card=box.querySelector('.tut-card');
 const n=TUT.steps.length,i=TUT.i,lab=TUT.track==='draft'?'Draft tour':TUT.track==='reveal'?'Your first show':TUT.track==='tip'?'Coach tip':TUT.page?`The ${TUT.page[0].toUpperCase()+TUT.page.slice(1)} tab`:TUT.ids?"What's new":'Your first week';
 card.innerHTML=`<div class="tut-k"><span>🎓 ${lab}</span>${n>1?`<span>${i+1} / ${n}</span>`:''}</div>${n>1?`<div class="tut-bar"><i style="width:${(i+1)/n*100}%"></i></div>`:''}<div class="tut-t">${typeof st.t==='function'?st.t():st.t}</div><div class="tut-b">${st.b()}</div>
 <div class="tut-row">${n>1?`<button class="tut-skip" onclick="tutEnd(false)">${i===n-1?'':(TUT.track==='tip'?'Skip tips':'Skip tour')}</button>`:'<span></span>'}<span class="tut-nav">${i>0?'<button class="mini" onclick="tutPrev()">‹ Back</button>':''}<button class="tut-go" onclick="tutNext()">${i===n-1?(TUT.track==='tip'||TUT.page?'Got it':TUT.track==='reveal'?'Back to the show':'Let\'s go'):'Next ›'}</button></span></div>`;
 box.dataset.id=st.id;tutPlace(el)}

function tutPlace(el){const box=document.getElementById('tut');if(!box||!TUT)return;const hole=box.querySelector('.tut-hole'),card=box.querySelector('.tut-card');
 /* in page pixels: on a scaled-up big screen (desk.js pageZ) screen pixels are divided back down */
 const Z=window.pageZ?pageZ():1,R=e=>{const q=e.getBoundingClientRect();return {top:q.top/Z,bottom:q.bottom/Z,left:q.left/Z,right:q.right/Z,width:q.width/Z,height:q.height/Z}};
 const H=innerHeight/Z,W=innerWidth/Z;let top=true;
 if(el){const r=R(el),p=6;const t=Math.max(r.top-p,8),b=Math.min(r.bottom+p,H-8);
  hole.style.cssText=`display:block;top:${t}px;left:${Math.max(r.left-p,6)}px;width:${Math.min(r.width+p*2,W-12)}px;height:${Math.max(b-t,24)}px`;
  top=(t+b)/2>H/2;box.classList.remove('nohole')}
 else{hole.style.cssText='display:none';box.classList.add('nohole')}
 card.classList.toggle('at-top',el?top:false);card.classList.toggle('at-mid',!el);
 /* v374: on a computer screen the card sits beside what it points at when there's room, instead of on top of it */
 let side=null;if(el&&W>=1100&&!(typeof TV!=='undefined'&&TV)){const r=R(el),cw=Math.min(440,W-24)+32;if(W-r.right>=cw)side=Math.round(r.right+16);else if(r.left>=cw)side=Math.round(r.left-cw+16);
  /* a tall target leaves no room above or below either: hug the window edge with more space so less of it is covered */
  else if(r.height>H*.45)side=W-r.right>=r.left?Math.round(W-cw+16):16}
 card.classList.toggle('at-side',side!=null);card.style.left=side!=null?side+'px':'';
 /* pointing at a tab in the bottom bar: the card sits right above it */
 const low=el&&el.closest('nav.tabs')&&R(el).top>H/2;if(low)card.classList.remove('at-top','at-side');
 card.style.bottom=low?Math.round(H-R(el).top+16)+'px':''}

function tutEnd(done){if(!TUT)return;const T=TUT;TUT=null;tutHide();
 const st=T.steps[T.i];if(st&&st.after)try{st.after()}catch(e){}
 if(T.track==='reveal'){if(T.done)T.done();return}
 /* a tab walkthrough leaves you on that tab; skipping it only skips that tab's */
 if(T.page){tutVisit(T.page);tutPagesPut(T.seed,tutPagesLeft(T.seed).filter(p=>p!==T.page));document.body.classList.remove('lock');
  if(typeof rf!=='undefined')rf=T.rf;if(typeof render==='function')render();return}
 if(T.track==='season'&&!T.ids)tutPagesPut(T.seed,done?TUT_PAGES.filter(p=>!tutOpened(T.seed).includes(p)):[]);
 if(T.track!=='tip'){const o={};o[T.track]=TUT_REV;if(T.track==='season'){if(tutStore().tips===undefined)o.tips=true;if(!T.ids)tutWeekMark(T.seed)}tutPut(o);document.body.classList.remove('lock');
  if(typeof rf!=='undefined')rf=T.rf;if(T.track==='season')tutVisit('home');
  if(T.track==='season'&&T.back==='menu'&&typeof go==='function'&&S&&S.phase==='season')go('menu')
  else if(typeof render==='function')render();
  if(!done&&T.track!=='tip')toast('Replay the tour any time from ⚙️ → Rookie orientation.')}}

/* ---------- offering the tour ---------- */
function tutOffer(track,ids){if(TUT||TUT_OFFER)return;TUT_OFFER={track,ids};const box=tutEl();box.classList.add('nohole','offer');box.querySelector('.tut-hole').style.display='none';
 const card=box.querySelector('.tut-card');card.classList.add('at-mid');
 const what=ids?`The tour has ${ids.length} new stop${ids.length>1?'s':''} since you took it — a quick look at what's changed.`:track==='draft'?'New to the job? A one-minute walk through the draft: the cap, what the numbers mean and who to look for.':"Your first week is here. Take a minute to see how you win the fan war and what each tab is for.";
 card.innerHTML=`<div class="tut-k"><span>🎓 Rookie orientation</span></div><div class="tut-t">${ids?"What's new":track==='draft'?'Draft day':'Welcome to week 1'}</div><div class="tut-b">${what}</div>
 <div class="tut-row col"><button class="tut-go" onclick="tutAccept()">${ids?'Show me':'Show me around'}</button><button class="mini" onclick="tutDecline()">${ids?'Not now':'I know the ropes'}</button></div>`;
 document.addEventListener('keydown',tutKey)}
function tutOfferClose(){if(!TUT_OFFER)return;TUT_OFFER=null;if(!TUT)tutHide();const b=document.getElementById('tut');if(b)b.classList.remove('offer')}
function tutAccept(){const o=TUT_OFFER;TUT_OFFER=null;tutHide();if(o)tutStart(o.track,o.ids);if(TUT&&o&&o.ids)TUT.ids=o.ids}
function tutDecline(){const o=TUT_OFFER;tutOfferClose();if(!o)return;const p={};p[o.track]=o.ids?TUT_REV:-TUT_REV;if(o.track==='season'&&!o.ids)p.tips=true;tutPut(p);
 if(!o.ids)toast('No problem — the tour lives in ⚙️ → Rookie orientation.')}

/* who sees what, after every render */
function tutAuto(){/* v238: a draft-tour offer left unanswered (say, on auto-draft) must not linger into the season or over a live show */
 if(TUT_OFFER&&S&&((TUT_OFFER.track==='draft'&&S.phase!=='draft')||(typeof LIVE!=='undefined'&&LIVE)||(typeof partyLiveTurn==='function'&&partyLiveTurn())))tutOfferClose();
 if(!S||TUT||TUT_OFFER||(typeof TV!=='undefined'&&TV))return;
 if(typeof LIVE!=='undefined'&&LIVE)return;const m=document.getElementById('modal');if(m&&!m.classList.contains('hidden'))return;
 const st=tutStore();
 /* v412: the draft tour starts on its own (no offer to wave off), so every new GM drafts knowing what to look for.
    Skip tour is still there, and finishing or skipping it marks it done on this device. Not in the WWE supplemental draft,
    and not for someone who has already started picking. */
 if(xrIntroDue())return xrIntro();
 if(S.phase==='draft'&&!(st.draft>0)&&S.draft&&!S.draft.supp&&!(typeof draftRoster==='function'&&draftRoster('p').length))return tutStart('draft');
 if(S.phase!=='season'||typeof tab==='undefined')return;
 /* every new game, once (remembered by the game's seed, so having taken it in another game doesn't count): the first two
    weeks of the first year */
 if(S.week<=2&&!(S.season>1)&&tab==='home'&&!tutWeekSeen())return tutStart('season');
 /* took the tour before: offer just the stops that changed since */
 if(st.season>0&&st.season<TUT_REV&&tab==='home'){const ids=TUT_STEPS.filter(s=>s.track==='season'&&!s.page&&s.since>st.season).map(s=>s.id);if(ids.length)return tutOffer('season',ids);tutPut({season:TUT_REV})}
 /* each tab's walkthrough, the first time you open it in this game */
 if(TUT_FIRST===tab&&tutPagesLeft(S.seed).includes(tab)){TUT_FIRST=null;return tutStart('season',null,tab)}
 if(!tutTipsOn())return;
 /* v186: players who took the long tour already saw what the new coach tips teach */
 if(st.season>0&&st.season<18&&!st.mig18){const seen=st.seen||{};TUT_STEPS.filter(s=>s.track==='tip'&&s.since===18).forEach(s=>seen[s.id]=TUT_REV);tutPut({seen,mig18:true});return}
 /* v615: a screen's coach tips come up the first time you open that screen, once, and never on a later visit or week. A tour or
    walkthrough that ran on the screen counts as that first visit (tutVisit in tutEnd). */
 const pk=tab==='roster'&&typeof rf!=='undefined'?'roster:'+rf:tab;
 const ids=({
  home:()=>['t.wwe'],
  book:()=>[tv('curShow',()=>curShow().ppv,false)?'t.ppv':null,'t.card','t.flow',tv('FAT_OK',()=>ownList('p').some(w=>!w.inj&&sta(w)<100-FAT_OK),false)?'t.stam':null],
  titles:()=>['t.titles'],
  office:()=>['t.money'],
  'roster:fa':()=>['t.fa'],
  'roster:mine':()=>['t.stars','t.morale']
 })[pk];
 if(!ids||tutVisited(pk))return;
 tutVisit(pk);tutTips(ids().filter(Boolean))}

/* ---------- v413: the cold open. A brand-new game opens with X Redditino, your Head of PR, waking you up for the draft.
   Plays once per game (remembered on this device by the game's seed), before the draft tour, and holds the draft until
   you're up. Not in the WWE supplemental draft, not on the TV, not once you've made a pick. */
let XR_INTRO=false;
function xrIntroSeen(){const l=tutStore().xri;return Array.isArray(l)&&l.includes(S.seed)}
function xrIntroDue(){return !!(S&&S.phase==='draft'&&S.draft&&!S.draft.supp&&S.season===1&&!(typeof TV!=='undefined'&&TV)
 &&!(typeof draftRoster==='function'&&draftRoster('p').length)&&!xrIntroSeen())}
function xrIntroLine(){const ss=tv('show names',()=>showNames(),{});
 const rk=ON()?tv('league seats',()=>localSeats().find(k=>k!=='p'),'ai'):'ai';
 const rn=tv('rival name',()=>nameOf(rk),''),rs=ss[rk]||'',mine=ss.p||'your show';
 const known=rn&&!/^(open seat|waiting for a gm|bye week)$/i.test(rn);
 const who=known?`${rn}’s show${rs?' '+rs:''}`:rs?`The competition over at ${rs}`:'The competition';
 const cap=tvCap();const bank=cap?`${tvMoney(cap)} a week`:tvMoney(tv('START_BANK',()=>START_BANK,350));
 /* v560: All Stars is the 90s, so Fax Hotlineo calls you instead (era90.js) */
 if(typeof AS90==='function'&&AS90())return [`Boss! You’re finally awake! I’ve been calling for an hour! ${who} is snatching up legends left and right, and every caller on the hotline is saying you’ve lost your touch and they’re losing the feeling!`,
  `Show them you’re wrong, boss. I know you can be the greatest wrestling booker to have ever lived. You’ve got ${bank} to build your perfect roster, and ${mine} goes live this week.`,
  `The network’s counting on you, and I’m counting on you. I can’t go back to writing the radio jingles for Wendy’s, man. I can’t.`];
 return [`Boss! You’re finally awake! Good Lord, I don’t know how you fell asleep at a time like this! ${who} is snatching up wrestlers left and right, and all the socials are saying you’ve lost your touch and they’re losing the feeling!`,
  `Show them you’re wrong, boss. I know you can be the greatest wrestling booker to have ever lived. You’ve got ${bank} to build your perfect roster, and ${mine} goes live this week.`,
  `The network’s counting on you, and I’m counting on you. I can’t go back to doing the Wendy’s tweets, man. I can’t.`]}
function xrIntro(){if(XR_INTRO||typeof openModal!=='function')return;
 const lines=xrIntroLine();XR_INTRO={lines,i:0};xrIntroPage()}
/* v418: it plays like a highlight reel — the live stage with X Redditino on camera, his name tab on the dialogue box, each
   paragraph typed out with the dialogue blips, a BOSS! shout to wake you, and a LET'S GO! as you head into the draft.
   Tap the box (or the button on the last page) to keep it moving; a tap mid-line finishes the line. */
const xrIs90=()=>typeof AS90==='function'&&AS90();
const xrRM=()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
function xrBtn(){return `<span class="key"><span>A</span></span><div>✨ "Let's go make some magic."</div>`}
function xrStage(){return `<div class="sd solo xr-sd" id="sd" onclick="xrIntroTap()"><div class="sdpan" id="sdpan"><div class="sdc ca xr-c">
 <div class="sdph tcin xr-ph" id="xrPh"><div class="tkc"><div class="tcf ph"><div class="tcp"><img src="${xrIs90()?'fax-hotlineo.webp':'x-redditino.webp'}" alt=""></div><div class="tcb"><b class="tcn">${xrIs90()?'Fax Hotlineo':'X Redditino'}</b><span class="tcc t">Head of PR</span></div></div></div></div></div></div>
 <div class="sdflash" id="sdflash"></div><div class="sdfx" id="sdfx"></div></div>`}
function xrBox(){return `<div class="sdbox k-q" id="sdbox" onclick="xrIntroTap()"><div class="sdtab other">${xrIs90()?'Fax Hotlineo':'X Redditino'}</div><div class="sdsay" id="sdsay"></div><span class="sdnx" id="sdnx">▼</span></div>`}
function xrLow(last){return last?`<button class="choice xr-go" id="xriGo" onclick="xrIntroTap()">${xrBtn()}</button>`:`<div class="sdhint" id="xriGo">Tap to continue</div>`}
function xrIntroPage(){const X=XR_INTRO;if(!X)return;
 openModal(`<div class="sdw xr-w">${typeof liveHd==='function'?liveHd('','Draft day','Wake up, boss',[],xrIs90()?'☎️ Incoming call':'📱 Incoming'):''}${xrStage()}${xrBox()}<div id="xriLow">${xrLow(false)}</div></div>`);
 const m=document.getElementById('modal');if(m)m.dataset.xri='1';
 xrShout('Boss!','',()=>xrType())}
/* a shout across the stage, with the flash and the shake */
function xrShout(t,kind,then){const fx=document.getElementById('sdfx'),sd=document.getElementById('sd'),fl=document.getElementById('sdflash');
 if(!fx||xrRM()){if(then)then();return}
 fx.innerHTML=`<div class="sdshout ${kind}"><span>${esc(t)}</span></div>`;
 if(fl){fl.classList.remove('on');void fl.offsetWidth;fl.classList.add('on')}
 if(sd){sd.classList.remove('shake');void sd.offsetWidth;sd.classList.add('shake')}
 try{if(window.SFX)SFX.play(kind==='gold'?'pop':'door')}catch(e){}
 const X=XR_INTRO;if(X)X.busy=true;
 setTimeout(()=>{if(XR_INTRO!==X)return;fx.innerHTML='';if(X)X.busy=false;if(then)then()},kind==='gold'?750:820)}
/* type the current paragraph; the whole line is laid out first so the box never grows while it types */
function xrType(){const X=XR_INTRO;if(!X)return;const el=document.getElementById('sdsay'),nx=document.getElementById('sdnx'),ph=document.getElementById('xrPh');
 const t=X.lines[X.i],last=X.i>=X.lines.length-1;if(!el)return;if(nx)nx.classList.remove('on');
 const low=document.getElementById('xriLow');if(low)low.innerHTML=xrLow(false);
 if(ph){ph.classList.remove('talk');void ph.offsetWidth;ph.classList.add('talk')}
 const fin=()=>{clearInterval(X.iv);X.iv=null;X.typing=null;el.textContent=t;if(nx)nx.classList.add('on');
  if(last&&low){low.innerHTML=xrLow(true);try{MODAL_AT=Date.now()}catch(e){}/* the tap that finished the line can't also fire the button */}};
 if(xrRM()){fin();return}
 const A=document.createTextNode(''),H=document.createElement('span');H.className='sdtw';H.textContent=t;el.textContent='';el.append(A,H);
 let i=0;X.typing=fin;X.iv=setInterval(()=>{i+=2;A.data=t.slice(0,i);if(H.firstChild)H.firstChild.data=t.slice(i);try{if(window.SFX)SFX.blip()}catch(e){}if(i>=t.length)fin()},20)}
window.xrIntroTap=function(){const X=XR_INTRO;if(!X||X.busy)return;
 if(X.typing)return X.typing();
 if(X.i>=X.lines.length-1){X.busy=true;return xrShout("Let's go!",'gold',()=>xrIntroDone())}
 X.i++;xrType()};
window.xrIntroNext=window.xrIntroTap;
/* however the sheet closes (the button, swipe-down, back, tapping outside), the opening counts as played and the draft
   tour starts right away, even on a device that has seen it before */
function xrIntroEnd(){if(!XR_INTRO)return;XR_INTRO=false;const md=document.getElementById('modal');if(md)delete md.dataset.xri;const l=tutStore().xri;const seen=Array.isArray(l)?l.slice(-30):[];if(S&&!seen.includes(S.seed))seen.push(S.seed);tutPut({xri:seen});
 if(S&&S.phase==='draft'&&S.draft&&!S.draft.supp&&!TUT){try{tutStart('draft')}catch(e){}}
 if(!TUT)setTimeout(()=>{try{tutAuto()}catch(e){}},250)}
window.xrIntroDone=function(){const X=XR_INTRO;if(X&&X.iv)clearInterval(X.iv);if(typeof closeModal==='function')closeModal();xrIntroEnd()};
(function(){const c=document.createElement('style');c.textContent=`
.xr-sd .sdpan{width:100%}
html.tcards #modal .xr-w .sd.xr-sd{aspect-ratio:16/9}
@media (max-width:620px){html.tcards #modal .xr-w .sd.xr-sd{aspect-ratio:4/3}}
html.tcards #modal .xr-w .sd.solo .sdph.xr-ph{height:90%;bottom:5%}
html.tcards #modal .xr-w .sdph.xr-ph>.tkc{--w:170px}
@media (max-width:620px) and (max-height:720px){html.tcards #modal .xr-w .sd.xr-sd{aspect-ratio:16/9}html.tcards #modal .xr-w .sdph.xr-ph>.tkc{--w:118px}}
html.tcards .xr-ph .tkc .tcf::before{background:var(--gold)}
html.tcards .xr-ph .tkc .tcp{inset:3% 2% 0 6px}html.tcards .xr-ph .tkc .tcp img{object-fit:contain;object-position:50% 100%}
.xr-w .sdbox{min-height:150px}
.xr-go{margin-top:12px;animation:sdin .3s ease-out}`;document.head.appendChild(c)})();

/* v418: the draft holds still — the rival stays off the clock and "The pick is in" waits — while the opening or the draft tour
   is up, while either is still due to start (the gap of a render or two before tutAuto opens them), and while any sheet is open.
   Matches tutAuto's own rules for when the opening and the tour start, so the hold always lifts. Never on the TV. */
function draftHold(){if(!S||S.phase!=='draft'||(typeof TV!=='undefined'&&TV))return false;
 if(TUT||TUT_OFFER||XR_INTRO)return true;
 const m=document.getElementById('modal');if(m&&!m.classList.contains('hidden'))return true;
 if(xrIntroDue())return true;
 return !(tutStore().draft>0)&&!!S.draft&&!S.draft.supp&&!(typeof draftRoster==='function'&&draftRoster('p').length)}
window.draftHold=draftHold;

/* v350: a tip counts as seen only if it was seen after its text last changed (its `since`), so a reworded tip comes up again once */
function tipSeen(seen,id){const v=seen[id];if(!v)return false;const s=TUT_STEPS.find(x=>x.id===id);return !(typeof v==='number'&&s&&s.since>v)}
/* v532: the Traits section of an open wrestler page (profile.js), where the traits tip points */
function tutTraitsSec(){const m=document.getElementById('modal');if(!m||m.classList.contains('hidden'))return null;
 return [...m.querySelectorAll('.pf-sec')].find(x=>{const h=x.querySelector('.pf-h');return h&&/^\s*Traits\b/.test(h.textContent)})||null}
/* a one-time coach tip, shown the first time it applies */
function tutTip(id,force){if(TUT||TUT_OFFER||(typeof TV!=='undefined'&&TV))return;if(!force&&!tutTipsOn())return;const st=tutStore(),seen=st.seen||{};if(!force&&tipSeen(seen,id))return;
 const step=TUT_STEPS.find(s=>s.id===id);if(!step)return;
 setTimeout(()=>{if(TUT||TUT_OFFER)return;const el=tutFind(step);if(!el){if(!step.opt&&!TUT_MISS.includes('target '+id))TUT_MISS.push('target '+id);return}
  seen[id]=TUT_REV;tutPut({seen});TUT={steps:[step],i:0,track:'tip'};document.addEventListener('keydown',tutKey);
  const r=el.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-90)el.scrollIntoView({block:'center',behavior:'instant'});tutPaint(step,el)},380)}

/* v615: all of a screen's coach tips, one after another, the first time it's opened */
function tutTips(ids){if(TUT||TUT_OFFER||(typeof TV!=='undefined'&&TV))return;const st=tutStore(),seen=st.seen||{};ids=ids.filter(id=>!tipSeen(seen,id));if(!ids.length)return;
 setTimeout(()=>{if(TUT||TUT_OFFER)return;const steps=ids.map(id=>TUT_STEPS.find(s=>s.id===id)).filter(s=>s&&tutFind(s));if(!steps.length)return;
  steps.forEach(s=>{seen[s.id]=TUT_REV});tutPut({seen});TUT={steps,i:0,track:'tip'};document.addEventListener('keydown',tutKey);tutShow(1)},380)}

/* ---------- the first show's reveal ---------- */
/* Once per new game (remembered by the game's seed), in the week 1 two-show reveal: when your first segment has landed and its line has drawn. Returns a promise that settles when the player is done (the reveal waits on
   it), or null when there's nothing to show. Never on the TV. */
function tutReveal(){if(TUT||!S||(typeof TV!=='undefined'&&TV)||typeof SRV==='undefined'||!SRV||SRV.tv||!SRV.two)return null;
 const o=SRV.o;if(!o||o.week!==1||(S.season||1)!==1)return null;
 const seen=Array.isArray(tutStore().rvl)?tutStore().rvl:[];if(seen.includes(S.seed))return null;
 const steps=TUT_STEPS.filter(s=>s.track==='reveal');if(!steps.every(s=>tutFind(s)))return null;
 tutPut({rvl:seen.slice(-29).concat(S.seed)});tutOfferClose();
 return new Promise(done=>{TUT={steps,i:0,track:'reveal',done};document.addEventListener('keydown',tutKey);tutShow(1)})}
window.tutReveal=tutReveal;

/* ---------- Game menu card ---------- */
function tutMenuCard(){if(!S)return '';const dr=S.phase==='draft',on=tutTipsOn();
 return `<div class="card mt"><div class="h small">🎓 Rookie orientation</div><p class="muted" style="margin-top:0">${dr?'A quick walk through the draft — the cap, the numbers and who to look for.':'How you win the fan war and what each tab is for. Book, Arcs and Titles then walk you through the first time you open them.'}</p>
 <button class="btn" onclick="tutStart('${dr?'draft':'season'}')">${dr?'Take the draft tour':'Take the tour'}</button>
 <div class="row sb mt"><span class="muted">Coach tips the first time something new comes up</span><button class="mini" onclick="tutPut({tips:${!on}${on?'':',seen:{}'}});render()">${on?'On':'Off'}</button></div></div>`}

/* ---------- hooks into the game ---------- */
(function(){
 hookStep('render','tutorial: keep the spotlight placed',{after(){
  if(TUT){const st=TUT.steps[TUT.i];setTimeout(()=>{if(TUT&&TUT.steps[TUT.i]===st)tutPlace(tutFind(st))},40)}
  else setTimeout(()=>{try{tutAuto()}catch(e){}},420)}});
 /* v616: note the first time each game opens a walkthrough tab; leaving a tab ends its first visit */
 if(typeof go==='function'){hookStep('go','tutorial: first open of a tab',{before(ctx,t){try{if(!S||t===tab)return;TUT_FIRST=null;
  if(S.phase==='season'&&TUT_PAGES.includes(t)){const o=tutOpened(S.seed);if(!o.includes(t)){tutOpenPut(S.seed,o.concat(t));TUT_FIRST=t}}}catch(e){}}})}
 if(typeof closeModal==='function'){hookStep('closeModal','tutorial.js',{after(ctx,out){try{xrIntroEnd()}catch(e){}return out}})}
 if(typeof segDetails==='function'){hookStep('segDetails','tutorial.js',{after(ctx,out){try{tutTip('t.editor')}catch(e){}return out}})}
 /* v532: the traits tip comes up the first time you open a wrestler's page (showW loads after this file, so watch openModal) */
 if(typeof openModal==='function'){hookStep('openModal','tutorial: traits tip on a wrestler page',{after(ctx,out){try{if(tutTraitsSec())tutTip('t.traits')}catch(e){}return out}})}
 if(typeof showResults==='function'){hookStep('showResults','tutorial.js',{after(ctx,out,rv){/* the solo reveal shows this tip itself once it finishes */if(rv!==true)try{tutTip('t.results')}catch(e){}return out}})}
 let raf=0;const re=()=>{if(!TUT||raf)return;raf=requestAnimationFrame(()=>{raf=0;if(TUT)tutPlace(tutFind(TUT.steps[TUT.i]))})};
 addEventListener('resize',re);addEventListener('scroll',re,true);
 setTimeout(()=>{try{tutAuto()}catch(e){}},900);
})();
