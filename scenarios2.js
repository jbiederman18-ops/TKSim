/* Tony Khan Simulator — scenario pack 2 (v138): another big round of promo scenes
   so weekly shows repeat less. Same fields and filters as scenarios.js (see the notes at the top of that file).
   Loaded right after scenarios.js and folded into SCENES_MORE before index.html merges it. */
'use strict';
(function(){
/* promo scenes: openers (texts) and choices (ch) by promo type and solo/duo */
const SC2={
callout:{solo:{texts:[
 {kk:'rankings',t:"{A} walks out with a stack of printed rankings and drops them on the mat."},
 {kk:'spotlight',al:'h',t:"{A} has the house lights cut so the only thing on is a spotlight on them."},
 {kk:'shirt',al:'f',t:"{A} jogs out wearing a fan-made shirt and grabs the mic with a grin."}],ch:[
 {t:"Call out whoever thinks they're next in line",s:'mic',d:.1,x:1,hx:10,p:2},
 {t:"Read out their win-loss record like a resume",s:'mic',d:.15,p:3},
 {t:"Promise a surprise at the next PPV",s:'mic',d:.1,p:3},
 {al:'f',t:"Bring a kid from the front row into the ring to help",s:'pop',d:.05,p:4},
 {al:'h',t:"Rank the whole locker room — and put everyone below {A}",s:'mic',d:.15,p:3},
 {hk:'rankings',t:"Tear up the rankings — {A} is done waiting for a number",s:'pop',d:.05,p:3},
 {hk:'rankings',t:"Read the rankings out loud — with {A} at number one",s:'mic',d:.1,p:3},
 {al:'h',t:"Tell the crowd they're lucky {A} showed up tonight",s:'mic',d:.05,p:2},
 {hk:'headset',t:"Keep the headset on and do commentary on their own promo",s:'mic',d:.15,p:3},
 {hk:'security',al:'h',t:"Have the security team form a wall around the ring",s:'luck',d:.05,p:2},
 {hk:'shirt',al:'f',t:"Find the fan who made the shirt and bring them up front",s:'pop',d:.05,p:3},
 {hk:'spotlight',al:'h',t:"Talk only from the spotlight — never once stepping out of it",s:'mic',d:.1,p:3}]},
 duo:{texts:[
 {kk:'poster',t:"{A} walks out with a rolled-up poster of {B} and unrolls it slowly."},
 {kk:'here ramp',nff:1,t:"{A} interrupts {B}'s entrance halfway down the ramp."},
 {kk:'screen',al:'f',vs:'h',t:"{A} walks out to a roar and stares straight at {B} on the big screen."}],ch:[
 {t:"Tell {B} exactly when and where it'll happen",ch:1,s:'mic',d:.05,h:10,p:2},
 {t:"Point out every time {B} has dodged {A}",s:'mic',d:.1,h:12,p:3},
 {hk:'poster',nff:1,t:"Tear the poster of {B} in half",s:'pop',d:.05,h:12,p:2},
 {hk:'poster',t:"Draw a target on {B}'s face on the poster",s:'mic',d:.1,h:12,p:2},
 {hk:'poster',al:'f',vs:'f',t:"Sign the poster of {B} and hand it to a fan",s:'pop',d:.05,h:8,p:3},
 {al:'f',vs:'h',gone:'no',t:"Promise the fans {B} won't escape this time",s:'mic',d:.1,h:12,p:3},
 {al:'h',vs:'f',t:"Mock {B}'s catchphrase in front of their fans",s:'mic',d:.1,h:14,p:2},
 {ri:'brag',rtc:'crowd',al:'f',vs:'f',t:"Ask the crowd who they'd rather see win",s:'pop',d:.1,h:8,p:3},
 {ri:'brag',rtc:'crowd',hk:'sign',al:'f',vs:'f',t:"Point up at the sign and ask the crowd to answer it",s:'pop',d:.1,h:8,p:3}]}},
attack:{duo:{texts:[
 {kk:'back dark',nff:1,t:"{B} is warming up backstage when the lights in the hallway go out."},
 {kk:'ring autographs',al:'h',t:"{B} is signing autographs at ringside when {A} jumps the barricade from the crowd."},
 {kk:'ring gloat',al:'f',vs:'h',t:"{B} is in the middle of mocking {A} on the big screen when {A} appears behind them."}],ch:[
 {t:"Leave {B} laid out with a calling card",s:'mic',d:.1,h:14,p:2},
 {hk:'back|lot',nff:1,t:"Drag {B} into the arena and finish the job in front of everyone",s:'ring',d:.15,h:18,p:2},
 {hk:'ring',nff:1,end:'ok g',t:"Attack from the crowd, then disappear back into it",s:'luck',d:.05,h:16,p:2},
 {hk:'ring',al:'h',t:"Hit {B} with a ring bell",s:'ring',d:.1,h:20,p:1},
 {hk:'gloat',al:'f',vs:'h',gone:'no b',t:"Turn the tables on {B} mid-gloat",s:'pop',d:.05,h:12,p:4},
 {hk:'back|ramp',sty:'br|pw',nff:1,t:"Throw {B} through the backstage curtain",s:'ring',d:.1,h:16,p:2},
 {hk:'entrance',nff:1,t:"Hit {B} with the finisher in the middle of {B}'s own entrance",s:'ring',d:.1,h:16,p:2},
 {hk:'autographs',nff:1,gone:'no b',t:"Sweep the autograph table clean — then put {B} on it",s:'ring',d:.1,h:15,p:2},
 {hk:'dark',nff:1,end:'ok',t:"Strike in the dark and be gone when the lights come back",s:'luck',d:.05,h:15,p:2},
 {hk:'interview',nff:1,t:"Wrap the interviewer's mic cable around {B}'s throat",s:'ring',d:.1,h:16,p:2}]}},
interview:{solo:{texts:[
 {kk:'gym home',t:"{A} sits down for a pre-tape at the gym where they started."},
 {al:'h',t:"{A} insists the interview be done in a dark room with a single lamp."},
 {kk:'family',al:'f',t:"{A} brings their family to the interview."}],ch:[
 {t:"Tell the story of their first-ever match",s:'mic',d:.1,p:3},
 {t:"Reveal a goal they've never said out loud",s:'mic',d:.15,p:4},
 {t:"Talk about the one match they want before they're done",s:'mic',d:.1,x:1,hx:8,p:3},
 {hk:'family',al:'f',t:"Introduce their family to the fans",s:'pop',d:.05,p:4},
 {al:'h',t:"Refuse to answer anything that isn't about winning",s:'mic',d:.1,p:2},
 {al:'h',t:"Turn the questions back on the interviewer",s:'mic',d:.15,p:3}]},
 duo:{texts:[
 {t:"Two chairs, a table and an interviewer who clearly regrets taking this job."},
 {al:'h',vs:'h',t:"{A} and {B} sit down, both refusing to look at each other."},
 {kk:'phone',al:'f',vs:'h',t:"{A} sits calmly while {B} keeps checking their phone."}],ch:[
 {ri:'promise',t:"Lay out exactly why {A} wins the match",s:'mic',d:.1,h:10,p:3},
 {t:"Bring up something personal about {B}",nff:1,s:'mic',d:.15,h:14,p:2},
 {t:"Stay silent until {B} cracks",s:'luck',d:.05,h:8,p:2},
 {hk:'phone',al:'f',vs:'h',t:"Take {B}'s phone and read their messages",s:'luck',d:.1,h:12,p:3},
 {ri:'respect',al:'f',vs:'f',t:"Say this is the match they've wanted their whole career",s:'mic',d:.1,h:6,p:3,c:1},
 {al:'h',end:'ok g b',t:"Flip the table and walk out",nff:1,s:'ring',d:.05,h:14,p:2}]}},
contract:{duo:{texts:[
 {kk:'checked',t:"The contract signing is in the middle of the ring — and the table has already been checked for weapons."},
 {kk:'chair',al:'h',t:"{A} walks out dragging a steel chair and parks it right next to the table."},
 {al:'f',vs:'f',t:"{A} and {B} both arrive early. They sit in silence."}],ch:[
 {ri:'mind',t:"Read the contract out loud, slowly",s:'mic',d:.1,h:10,p:3},
 {t:"Sign — then demand a bigger stage for the match",stp:1,s:'mic',d:.15,h:12,p:3},
 {gone:'ok g',t:"Sign, stand, and stare {B} down until they leave",s:'pop',d:.05,h:10,p:2},
 {ri:'power',al:'f',vs:'h',t:"Make {B} sign first so they can't back out",s:'mic',d:.1,h:12,p:3},
 {al:'h',t:"Sign with {B}'s pen, then snap it",s:'luck',d:.05,h:12,p:2},
 {nhk:'checked',al:'h',vs:'f',ri:'physical',t:"Hide a weapon under the table",s:'luck',d:.1,h:18,p:2}]}},
rally:{solo:{texts:[
 {t:"{A} stands in the middle of the ring as {F} fill the entrance ramp."},
 {kk:'throne',al:'h',t:"{F} have taken over the ring. {A} sits on a throne in the middle."}],ch:[
 {t:"Lay out the group's goals for the year",s:'mic',d:.1,p:3},
 {end:'g',t:"Have each member say one word",s:'pop',d:.1,p:2},
 {t:"Debut new matching entrance music",s:'pop',d:.05,p:3},
 {al:'f',t:"Invite the crowd to join the group's chant",s:'pop',d:.05,p:4},
 {al:'h',t:"Single out {X} and demand they bow to the group",s:'ring',d:.1,x:1,hx:12,p:3},
 {hk:'throne',al:'h',t:"Hold court from the throne — make each member kneel in turn",s:'mic',d:.1,p:3}]},
 duo:{texts:[
 {kk:'jackets',t:"{A} and {B} come out in matching jackets."},
 {kk:'crowd',al:'f',t:"{A} and {B} come out through the crowd, high-fiving everyone."}],ch:[
 {t:"Name their team",s:'mic',d:.1,p:3,c:2},
 {t:"Challenge the tag champions",s:'mic',d:.15,p:3,c:1},
 {t:"Do a synchronized pose",s:'pop',d:.05,p:2,c:2},
 {al:'f',t:"Tell the story of how they met",s:'mic',d:.1,p:3,c:2},
 {al:'h',t:"Promise to embarrass everyone in their way",s:'mic',d:.1,p:2,c:1},
 {hk:'crowd',al:'f',t:"Stop halfway through the crowd and cut the promo from the stands",s:'pop',d:.1,p:4},
 {hk:'jackets',t:"Toss a matching jacket to a kid in the front row",s:'pop',d:.05,p:3}]}},
champ:{solo:{texts:[
 {kk:'mat',t:"{A} walks out to the ring and lays the {T} title on the mat before speaking."},
 {kk:'bag',al:'h',t:"{A} arrives with the {T} title in a velvet bag."}],ch:[
 {t:"Talk about what the {T} title means",s:'mic',d:.1,p:3},
 {t:"Count down the days of the reign",s:'pop',d:.05,p:2},
 {t:"Name the next challenger themselves",s:'mic',d:.1,x:1,hx:12,p:3},
 {al:'f',t:"Hand the title to a fan to hold for a moment",s:'pop',d:.1,p:4},
 {al:'h',t:"Make the ring announcer introduce them as 'the greatest'",s:'mic',d:.1,p:3},
 {hk:'mat',t:"Kneel beside the title and talk to it, not the crowd",s:'mic',d:.1,p:3},
 {hk:'bag',al:'h',t:"Make the crowd beg before taking the title out of the bag",s:'mic',d:.1,p:3}]},
 duo:{texts:[
 {t:"{A} and {B} meet face to face, the {T} title between them."},
 {al:'f',vs:'f',t:"{A} invites {B} into the ring to talk about the {T} title."}],ch:[
 {t:"Set the date for the title match",ch:1,s:'mic',d:.05,h:10,p:3},
 {nff:1,ri:'physical',t:"Drop {B} with the title belt",s:'ring',d:.15,h:16,p:2},
 {al:'f',vs:'f',t:"Promise the best match of the year",s:'mic',d:.1,h:6,p:3,c:1},
 {al:'h',vs:'f',t:"Tell {B} they'll never be good enough",s:'mic',d:.1,h:14,p:2}]}},
turn:{solo:{texts:[
 {al:'f',t:"{A} walks out with no music. The silence is deafening."},
 {al:'f',t:"{A} grabs a mic, looks at the crowd for a long time, and sighs."},
 {al:'h',t:"{A} walks out without their usual entourage."},
 {al:'h',t:"{A} kneels in the middle of the ring."}],ch:[
 {al:'f',t:"Tell the fans they've been taking {A} for granted",s:'mic',d:.1,p:3},
 {al:'f',t:"Attack the ring announcer",s:'ring',d:.05,p:2},
 {al:'h',t:"Tell the crowd they changed {A}'s mind",s:'mic',d:.1,p:4},
 {al:'h',t:"Apologize to the people they've hurt by name",s:'mic',d:.15,p:4}]},
 duo:{texts:[
 {al:'f',t:"{A} is in {B}'s corner tonight — but keeps glancing at the ramp."},
 {al:'h',t:"{B} is surrounded and outnumbered. {A} is watching from the stage."}],ch:[
 {al:'f',t:"Hand {B} a weapon — then take it back and use it on {B}",s:'ring',d:.1,h:16,p:3},
 {al:'f',t:"Walk away and leave {B} alone",s:'luck',d:0,h:12,p:2},
 {al:'h',t:"Clear the ring and help {B} up",s:'ring',d:.05,h:2,p:4,c:2},
 {al:'h',t:"Stand between {B} and their attackers",s:'pop',d:.05,h:2,p:3,c:2}]}},
vignette:{solo:{texts:[
 {kk:'tape car',t:"The camera follows {A} on a long drive at night."},
 {kk:'tape school',al:'f',t:"{A} shows up at a local wrestling school to help train students."},
 {kk:'tape arena',al:'h',t:"{A} is sitting in an empty arena, staring at the ring."}],ch:[
 {t:"Talk to the camera about what drives them",s:'mic',d:.1,p:3},
 {hk:'gym|school|arena',t:"Show off a new move in the training ring",s:'ring',d:.1,p:2},
 {t:"A cryptic hint about the next PPV",s:'mic',d:.15,p:3},
 {hk:'school',al:'f',t:"Spar with a student — and let them win",s:'pop',d:.05,p:4},
 {al:'h',end:'ok g',t:"Sit in silence until the camera crew leaves",s:'mic',d:.1,p:3},
 {al:'h',t:"Burn their old gear in a trash can",s:'luck',d:.05,p:3},
 {hk:'stage',t:"Debut the new entrance in full — lights, music, everything",s:'pop',d:.1,p:4},
 {hk:'study',t:"Freeze the tape on an opponent's weakness and circle it",s:'mic',d:.05,p:3},
 {hk:'truck',t:"Drag the truck across the finish line and collapse beside it",s:'ring',d:.1,p:3},
 {hk:'roof',t:"Land the last flip right in front of the camera at sunrise",s:'ring',d:.15,p:4},
 {hk:'dayoff',al:'f',t:"Coach a kids' football team on their day off",s:'pop',d:.05,p:4},
 {hk:'trespass',al:'h',t:"Get chased off by security — and laugh the whole way",s:'luck',d:.05,p:3},
 {hk:'arena',al:'h',t:"Promise the empty seats will be full of people paying to watch {A} win",s:'mic',d:.1,p:3},
 {hk:'car',t:"Talk to the camera from the driver's seat about what's driving them",s:'mic',d:.05,p:3}]},
 duo:{texts:[
 {kk:'tape back hall',t:"{A} and {B} end up in the same backstage hallway, alone."},
 {kk:'tape back shadows',al:'h',vs:'f',t:"{A} watches {B} warm up from the shadows."},
 {kk:'tape back',al:'f',vs:'h',t:"{A} catches {B} talking about them to another wrestler."}],ch:[
 {nhk:'absent',t:"A long, silent stare-down",s:'pop',d:.05,h:8,p:2},
 {nhk:'absent',t:"Throw a towel in {B}'s face",nff:1,s:'luck',d:.05,h:10,p:2},
 {nhk:'absent',t:"Offer {B} a drink — then pour it out",s:'mic',d:.05,h:10,p:2},
 {nhk:'absent',al:'f',vs:'h',t:"Confront {B} about what they said",s:'mic',d:.1,h:12,p:3},
 {al:'h',vs:'f',t:"Sabotage {B}'s gear before their match",s:'luck',d:.05,h:12,p:2},
 {nhk:'absent',al:'f',vs:'f',t:"Help {B} tape their wrists before their match",s:'pop',d:.05,p:3,c:2},
 {hk:'shadows',nff:1,end:'g',t:"Step out of the shadows the moment {B} turns around",s:'luck',d:.05,h:12,p:2},
 {hk:'absent',t:"Rewind {B}'s best move again and again until {A} finds the flaw",s:'mic',d:.05,h:10,p:3},
 {hk:'catering',nff:1,t:"Knock {B}'s plate out of their hands",s:'luck',d:.05,h:12,p:2}]}}};

if(typeof SCENES_MORE!=='undefined')for(const k in SC2)for(const sd in SC2[k]){const x=SC2[k][sd];SCENES_MORE[k]=SCENES_MORE[k]||{};const b=SCENES_MORE[k][sd];
 if(!b){SCENES_MORE[k][sd]={texts:x.texts||[],ch:x.ch||[]};continue}
 b.texts=(b.texts||[]).concat(x.texts||[]);b.ch=(b.ch||[]).concat(x.ch||[])}
})();
