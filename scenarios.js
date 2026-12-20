/* Tony Khan Simulator — extra promo scenes.
   Merged into SCENES by index.html. Same fields as the built-in ones, plus these filters so every
   option fits the people involved:
     al / vs      {A} / {B} must be a face ('f') or heel ('h')
     nff:1        not face-vs-face (faces don't ambush or cheat against other faces)
     sty / bsty   {A} / {B} must have one of these styles ('fl|sh'): fl High-Flyer, te Technician, br Brawler, pw Powerhouse, sh Showman
     nsty         {A} must NOT have one of these styles
     mt           match type ('tag|trios|eight', 'triple|four'), matches only
     stip         stipulation keys or groups ('ladder', 'hard', 'nodq' = anything with no disqualifications), matches only
     bd:1         {B} is a heel, or it's a no-DQ match (for {B} bringing in weapons)
     held:1       {A} holds a title (promos) · fac:1 {A} is in a faction (promos)
     star:1 / und:1   {A} is a big star (popularity 72+) / an underdog (58 or less) · bstar:1 {B} is a big star */
'use strict';
/* extra promo openers and choices, by promo type — merged into SCENES */
const SCENES_MORE={
callout:{solo:{texts:[
 {al:'f',t:"{A} jogs down the aisle, slapping every outstretched hand, and grabs a mic with a grin."},
 {kk:'security',al:'h',t:"{A} walks out flanked by security they definitely didn't need and demands the lights come up."},
 {und:1,t:"{A} walks out to a surprised crowd. It's been a while since they've had a mic in their hand."},
 {star:1,t:"{A}'s music hits and the crowd rises. The biggest star in the building has something to say."}],ch:[
 {sty:'te',t:"Break down exactly how they'd dismantle anyone in the back",s:'mic',d:.15,p:3},
 {sty:'br',t:"Promise to fight anyone, anywhere, tonight",s:'ring',d:.05,p:2},
 {sty:'fl',t:"Promise to do something nobody's ever seen",s:'pop',d:.1,p:3},
 {sty:'pw',t:"Flip the announce desk to make a point",s:'ring',d:.05,p:2},
 {sty:'sh',t:"Turn the promo into a full-on show",s:'pop',d:.15,p:4},
 {und:1,al:'f',t:"Admit nobody believed in them — then promise to prove it",s:'mic',d:.1,p:4},
 {und:1,al:'h',t:"Blame the office for holding them down",s:'mic',d:.1,p:3},
 {star:1,al:'h',t:"Remind the fans who pays for their tickets",s:'mic',d:.1,p:3},
 {star:1,al:'f',t:"Promise this is the best they've ever been",s:'mic',d:.1,p:3},
 {al:'f',t:"Invite the whole crowd to sing their entrance",s:'pop',d:.05,p:3},
 {al:'h',t:"Take a selfie with the boos in the background",s:'luck',d:.05,p:2}]},
 duo:{texts:[
 {kk:'folder',al:'f',vs:'h',t:"{A} walks out holding a folder of {B}'s dirty tricks."},
 {kk:'here celebration',al:'h',vs:'f',t:"{A} interrupts {B}'s victory celebration and starts clapping, slowly."},
 {kk:'sign',al:'f',vs:'f',t:"{A} walks out and points at the sign in the arena: '{B} vs {A} — WHO'S BETTER?'"},
 {al:'h',vs:'h',t:"{A} storms out, furious that {B} is getting all the attention."}],ch:[
 {nff:1,t:"Promise to take something from {B}",s:'mic',d:.1,h:12,p:2},
 {hk:'folder',al:'f',vs:'h',t:"Read out {B}'s crimes from the folder",s:'mic',d:.15,h:14,p:3},
 {hk:'folder',t:"Hand the folder to the referee as evidence",s:'luck',d:.05,h:10,p:2},
 {al:'f',vs:'h',gone:'no',t:"Tell {B} there's nowhere left to hide",s:'mic',d:.1,h:12,p:3},
 {al:'h',vs:'f',t:"Say {B}'s fans will be crying by the end of the night",s:'mic',d:.1,h:14,p:2},
 {nhk:'screen',al:'h',vs:'f',gone:'ok g',t:"Slap {B} across the face — then run",s:'luck',d:.05,h:16,p:1},
 {al:'f',vs:'f',t:"Challenge {B} to prove it in the ring, winner takes the spotlight",ch:1,s:'mic',d:.05,h:10,p:3},
 {al:'f',vs:'f',t:"Admit {B} is great — but not as great as {A}",s:'mic',d:.1,h:9,p:3},
 {al:'h',vs:'h',gone:'no',t:"Offer {B} a partnership — with {A} in charge",s:'mic',d:.15,h:12,p:2},
 {nhk:'here',sty:'pw|br',nff:1,gone:'no b',ri:'rough',t:"Drag {B} out of the back by force",s:'ring',d:.15,h:16,p:1}]}},
attack:{duo:{texts:[
 {kk:'lot car',al:'h',t:"{B} is saying goodbye to their family in the parking lot when {A} pulls up."},
 {kk:'ring gloat',al:'f',vs:'h',t:"{B} is gloating in the ring about their last win when {A}'s music hits."},
 {kk:'ring bully',al:'f',vs:'h',t:"{B} is still beating down a young wrestler after the bell when {A}'s music hits."},
 {kk:'ring',al:'f',vs:'f',t:"{B} is shaking hands with fans at ringside when {A} comes running down the ramp to make a point."}],ch:[
 {al:'f',vs:'f',t:"Jump {B} to prove a point — then offer a hand up",s:'mic',d:.1,h:12,p:2},
 {al:'f',vs:'f',t:"Hit {B} with their own finisher to send a message",s:'ring',d:.15,h:14,p:3},
 {al:'f',vs:'f',t:"Stand tall over {B} with the crowd split down the middle",s:'pop',d:.05,h:10,p:2},
 {hk:'lot',al:'h',gone:'no b',t:"Throw {B} into the side of a car",s:'ring',d:.1,h:20,p:1},
 {hk:'lot',nff:1,t:"Slam the car door on {B} and peel out",s:'ring',d:.1,h:16,p:2},
 {hk:'ring',sty:'pw',nff:1,gone:'no',t:"Powerbomb {B} through the announce table",s:'ring',d:.15,h:22,p:2},
 {hk:'ring|ramp',sty:'fl',nff:1,t:"Dive off the stage onto {B}",s:'ring',d:.2,h:18,p:2},
 {sty:'te',nff:1,t:"Lock in a submission until the refs pull them off",s:'ring',d:.1,h:16,p:1},
 {al:'h',t:"Attack {B}, then pose with {B}'s gear",s:'luck',d:.05,h:14,p:2},
 {hk:'bully',al:'f',vs:'h',gone:'no b',t:"Save the young wrestler {B} is beating down",s:'pop',d:.05,h:10,p:4}]}},
interview:{solo:{texts:[
 {star:1,t:"The lights dim and {A} sits in a leather chair for a career-spanning interview."},
 {und:1,t:"{A} sits down nervously — it's their first big interview."},
 {kk:'gym',sty:'br',t:"{A} does the interview from the gym, sweat dripping."}],ch:[
 {und:1,t:"Talk about the long road to get here",s:'mic',d:.1,p:4},
 {star:1,t:"Reflect on what's left to prove",s:'mic',d:.1,p:3},
 {star:1,al:'h',t:"List everything {A} has won and dare anyone to match it",s:'mic',d:.05,p:3},
 {al:'f',t:"Talk about who they wrestle for",s:'mic',d:.1,p:4},
 {al:'h',t:"Answer every question with 'next question'",s:'mic',d:.1,p:2},
 {sty:'sh',t:"Turn the interview into a stand-up bit",s:'mic',d:.15,p:3},
 {sty:'te',t:"Break down tape of their last match",s:'mic',d:.1,p:2}]},
 duo:{texts:[
 {al:'f',vs:'h',t:"{A} sits across from {B}, who won't stop smirking."},
 {al:'f',vs:'f',t:"{A} and {B} sit side-by-side with mutual respect — and a match to sell."}],ch:[
 {al:'f',vs:'f',t:"Talk about the history between them",s:'mic',d:.1,h:8,p:3},
 {al:'f',vs:'f',t:"Point out {B}'s one weakness, respectfully",s:'mic',d:.15,h:10,p:2},
 {al:'f',vs:'h',t:"Keep calm while {B} tries to get under their skin",s:'mic',d:.15,h:9,p:3},
 {al:'h',vs:'f',t:"Tell {B} they're only popular because they're nice",s:'mic',d:.1,h:10,p:2},
 {sty:'te',t:"Explain move by move how the match will go",s:'mic',d:.15,h:9,p:2}]}},
contract:{duo:{texts:[
 {al:'f',vs:'h',t:"The contract signing is set up in the ring. {B} is already sitting, smirking."},
 {kk:'lawyer',al:'h',vs:'f',t:"{A} arrives at the contract signing with a lawyer."}],ch:[
 {al:'f',vs:'f',t:"Sign it and shake hands — may the best one win",s:'pop',d:.05,h:6,p:3},
 {hk:'lawyer',al:'h',t:"Have the lawyer add fine print",s:'mic',d:.15,h:14,p:2},
 {hk:'checked',t:"Point out that the only weapon in the ring is {A}",s:'mic',d:.1,h:12,p:3},
 {hk:'chair',al:'h',t:"Sign — then fold the steel chair over {B}'s back",s:'ring',d:.1,h:16,p:2},
 {hk:'security',al:'h',t:"Have security hold {B} back while {A} signs",s:'luck',d:.05,h:14,p:2},
 {ri:'power',al:'f',vs:'h',gone:'no b',t:"Refuse to sign until {B} apologizes to the fans",s:'mic',d:.1,h:12,p:3},
 {sty:'pw',nff:1,t:"Press {B} over their head and drop them on the table",s:'ring',d:.15,h:20,p:2}]}},
rally:{solo:{texts:[
 {fac:1,t:"{F} marches down the ramp in formation."},
 {al:'h',fac:1,t:"{F} storms out and surrounds the ring. {A} holds the mic."}],ch:[
 {fac:1,t:"Introduce every member of {F}",s:'pop',d:.05,p:2,c:2},
 {fac:1,al:'f',t:"Promise {F} will protect the locker room",s:'mic',d:.1,p:3,c:2},
 {fac:1,al:'h',t:"Declare {F} runs this company now",s:'mic',d:.1,p:3,c:2},
 {t:"Call for new recruits",s:'mic',d:.15,p:2},
 {al:'f',t:"Lead the crowd in the faction chant",s:'pop',d:.05,p:3},
 {al:'h',t:"Ban the crowd from chanting",s:'mic',d:.1,p:2}]},
 duo:{texts:[{al:'f',t:"{A} brings {B} out as the newest member."},{al:'h',t:"{A} and {B} stand on the stage like they own it."}],ch:[
 {t:"Show off the new team's handshake",s:'pop',d:.05,c:3,p:2},
 {al:'f',t:"Promise the fans a team they can believe in",s:'mic',d:.1,c:2,p:3},
 {al:'h',t:"Threaten every tag team in the back",s:'mic',d:.1,c:2,p:2},
 {sty:'pw|br',t:"Flex together and dare anyone to come out",s:'pop',d:.05,c:2,p:2}]}},
champ:{solo:{texts:[
 {al:'f',t:"{A} comes out with the {T} title held high and a proud smile."},
 {al:'h',t:"{A} walks out with the {T} title draped over their shoulder like they own the place."}],ch:[
 {al:'h',t:"Announce they'll only defend it on their terms",s:'mic',d:.1,p:2},
 {al:'h',t:"Rename the title after themselves",s:'mic',d:.15,p:3},
 {sty:'te',t:"Promise a title defense that'll be a wrestling clinic",s:'mic',d:.1,p:2},
 {sty:'sh',t:"Unveil a custom version of the belt",s:'pop',d:.1,p:3}]},
 duo:{texts:[{al:'f',vs:'h',t:"The champion {A} is interrupted by the challenger {B}."},{al:'h',vs:'f',t:"{B} marches out and stares at {A}'s title."}],ch:[
 {t:"Hold the belt in {B}'s face",s:'mic',d:.05,h:10,p:2},
 {al:'f',t:"Accept the challenge — any time, anywhere",ch:1,s:'mic',d:.05,h:10,p:3},
 {al:'f',vs:'f',t:"Hand {B} the belt to hold — then take it back",s:'pop',d:.05,h:8,p:3}]}},
vignette:{solo:{texts:[
 {kk:'tape gym',sty:'br',t:"A grainy film shows {A} training in a dingy boxing gym."},
 {kk:'tape roof',sty:'fl',t:"A slow-motion vignette shows {A} flipping off rooftops at dawn."},
 {kk:'tape study',sty:'te',t:"A black-and-white vignette shows {A} studying tape in a dark room."},
 {kk:'tape truck',sty:'pw',t:"A vignette shows {A} dragging a truck across a parking lot."},
 {kk:'tape stage',sty:'sh',t:"A glitzy vignette shows {A} under stage lights, rehearsing a new entrance."}],ch:[
 {hk:'gym',sty:'br',t:"Hit the heavy bag until it bursts",s:'ring',d:.05,p:2},
 {sty:'fl',t:"Show off a new aerial move",s:'ring',d:.15,p:3},
 {sty:'te',t:"Explain a new submission in chilling detail",s:'mic',d:.1,p:2},
 {sty:'pw',t:"Lift something impossibly heavy",s:'ring',d:.1,p:3},
 {sty:'sh',end:'g',t:"Tease a big announcement",s:'mic',d:.1,p:3},
 {hk:'dayoff',al:'h',t:"Buy out a restaurant so nobody else can eat there",s:'mic',d:.05,p:2}]},
 duo:{texts:[{kk:'tape train',al:'f',vs:'f',t:"A vignette shows {A} and {B} training together, with a hint of rivalry."},{kk:'tape absent',nff:1,t:"A vignette shows {A} watching tape of {B} in a dark room."}],ch:[
 {nff:1,t:"Circle {B}'s mistakes on a whiteboard",s:'mic',d:.1,h:9,p:2},
 {hk:'train',nhk:'absent',al:'f',vs:'f',t:"Spar hard — a little too hard",s:'ring',d:.1,h:10,p:2},
 {al:'h',t:"Burn {B}'s photo",s:'luck',d:.05,h:12,p:2},
 {al:'f',vs:'h',t:"Promise {B} their time is up",s:'mic',d:.1,h:10,p:3}]}},
turn:{solo:{ch:[
 {al:'f',sty:'te',t:"Declare that the fans never appreciated real wrestling",s:'mic',d:.1,p:3},
 {al:'f',sty:'sh',t:"Rip off their colorful gear to reveal all black",s:'pop',d:.05,p:3},
 {al:'h',sty:'br',t:"Admit they were only ever fighting for themselves — until now",s:'mic',d:.1,p:3},
 {al:'h',und:1,t:"Thank the fans for sticking by them",s:'mic',d:.1,p:4}]}}};
