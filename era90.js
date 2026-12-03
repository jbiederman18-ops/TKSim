/* v560: All Stars goes back in time. In an All Stars game (asOn(), allstars.js) the game takes on an 80s/90s skin:
   - html.as90 swaps the photo cards' background (--cardbg) for the laser grid (card-bg-80s.jpg)
   - X Redditino becomes Fax Hotlineo, and his timeline becomes calls to the 1-900 hotline (XR90 below, read by xrfeed.js)
   - the network's board phones in from the 90s boardroom (netboard90 and netexecs90 images, text in inbox.js)
   Lines are the same banks, [tags] and tokens as XR_POSTS (see xrfeed.js); ^ shouts in caps.
   Casual calls keep their capitals here (they're transcribed voicemails, not lowercase posts). */
const XR90={seen:'faxSeen',keepCase:true,
H:{cas:['Big Mike from Tulsa','Tommy, age 11','A dad in Scranton','Caller from Boise','Darlene from Akron','Kevin, calling from his mom’s phone','A trucker on I-80','Some guy at a bowling alley','Grandma Jean, Fort Wayne','Two brothers in Fresno'],
 tech:['Gerald, tape trader, Dayton','Newsletter subscriber, Portland','Marty from the dirt sheets','A guy with 400 Japan tapes','Phil, calling collect','Caller who “has notes”','Dennis, Coliseum Video collector','A college kid with a VCR'],
 blood:['Caller from the bingo hall','Skull from South Philly','Some guy screaming in a bar','Unknown caller, Jersey','Razor Ray, Allentown','Caller with no shirt on','A guy named Tank'],
 flip:['Danny from Tijuana','A kid with a backyard ring','Caller with a lucha mask on','Ricky, Cruiserweight fan','Two teens on a cordless phone','Hector, calling from the trampoline'],
 chaos:['Caller from the parking lot','A guy with an nWo shirt','Vince from Stamford (not that one)','Caller who wants a swerve','Bubba, Crash TV fan','Mystery caller, line cut out']},
P:{
/* v586: every call says only what actually happened (the [tags] and pronoun tokens of xrfeed.js's XR_POSTS) */
cas:{
 love:["That was awesome! I don’t know who won but it was awesome!","Me and my dad yelled so loud the neighbors called. Great show.","Taped it on the VCR. Already watched it twice. Rewinding again.",
  "Haven’t watched since Hulkamania and it’s still the best thing on TV.","I stayed up past my bedtime for this and I regret NOTHING.","My whole Little League team watched at Kevin’s. We were all screaming.",
  "Turned it on for the main event and stayed for the whole thing. Didn’t know half of them. Didn’t matter.","Best show since the one with the thing. You know the one.",
  "[*cage] They put them in a CAGE! I had to call somebody! You’re somebody!","[*ri] Somebody ran in out of NOWHERE and my mom dropped the meatloaf.",
  "[*tc] Somebody won a belt and my brother jumped off the couch. Who was it? Doesn’t matter!","[*ppv] My dad ordered the pay-per-view and didn’t even complain about the price. That’s how good it was."],
 loveM:["[own] {F} is the coolest one on TV. Cooler than Knight Rider.","[two] {A} versus {B}! I’m gonna be talking about that at school all week!","[m] When {A} did that thing at the end I spilled my Surge everywhere.",
  "[own,m] My little brother’s been doing {F}’s moves on the couch since the show ended.","[m] {M}! That’s what I paid two dollars a minute to tell you! {M}!",
  "[m,w] {W} WON! I KNEW IT! I told everybody at the bus stop!","[duo,w] {W} beat {L}! My cousin owes me five bucks!",
  "[tc] {W} is the new champion! I’m making {him:W} a sign for next week!","[ret] {W} kept the belt! Good. {He:W} {is:W} my favorite.",
  "[p] {A} was SO mad on the microphone. I’d never make {him:A} that mad.","[ric,w] {X} ran in and cost {L} the match! That’s not fair! I loved it!"],
 stars:["All the big ones from the posters were there! All of ’em!","Everybody on my lunchbox was on the show tonight. That’s how you do it.","Those are the ones from the action figures. That’s who I want to see."],
 titles:["A title match! My dad says those are the important ones.","Big gold belt on the line. That’s the whole point, right?","When the belt’s on the line I don’t even blink.",
  "[*tc] NEW CHAMPION! I’m gonna need a new action figure!","[!*tc] Nobody lost the belt but it was close! I was holding my breath!"],
 story:["I don’t know what happened but those two REALLY hate each other.","My mom started watching for the drama. Now she won’t miss a week.",
  "[two] {A} and {B} can’t stand each other! I need to know what happens next!","[ric] {X} ran in! Now it’s personal! I love it!"],
 spec:["It was a special match with special rules! Best show ever!","[*cage] A CAGE! I don’t need to know anything else!","[*lad] There was a ladder! Somebody fell off the ladder! Best show ever!",
  "[*tbl] They put a TABLE in there. Then they put somebody THROUGH it."],
 meh:["It was okay. I had it on while I did my homework.","Pretty good, I guess. My dad fell asleep.","Fine show. Nothing I’m telling my friends about.","It was on. I watched it. That’s about it."],
 hate:["Changed the channel to Wheel of Fortune. Sorry.","My dad turned it off and made us watch the news. Thanks a lot.","Boring. Who are any of these people?","I fell asleep and nobody woke me up for anything good."],
 hateS:["Who are any of these people? Where’s the ones from the commercials?","None of them are on my trading cards.","I didn’t know a single one. Not one."],
 hateQ:["All the famous ones were there and it STILL stunk. How?","Usually it’s way better than that. What happened?","Even the big names couldn’t save that one."],
 hateF:["Nobody was even mad at anybody. Why were they fighting?","Nobody said anything mean to anybody. What’s the point?"],
 hateT:["No belts? Then what was the point?","Not one title match. My dad said it was a waste of a Monday."],
 hateX:["No cage, no ladder, no tables. Just regular wrestling. Boring.","Where’s the gimmick matches? I want a cage!"],
 sw:["Switched to {OT}. My dad had the remote."],swS:["{OT} had the famous ones, so we watched that."],swT:["{OT} had a belt match. Sorry!","[*tc] {OT} had a new champion! I had to see it!"],
 swF:["[two] {OT} had {OM} and those two HATE each other."],swX:["{OT} had a special match. Obviously I watched that.","[*cage] {OT} had a cage! A CAGE!"],swQ:["{OT} was better tonight. Don’t tell anybody I called."],
 swin:["Came over from {OT}. This one was better!"],swinS:["{OT} had nobody I’ve heard of, so I switched to you guys."],swinQ:["{OT} was so boring my dad changed it to you."],
 swinF:["Nobody was mad at anybody on {OT}. Came here."],swinT:["{OT} didn’t have one belt match. Came here."],swinX:["{OT} was all regular matches. Came here for the special one."]},
tech:{
 love:["Show of the year candidate. I’ll be writing it up for the newsletter.","I’m dubbing copies for my whole tape list. Every match delivered.","Finally, a show I can recommend to the guys in my tape-trading circle who only watch Japan.",
  "Workrate from top to bottom. Most of your callers won’t appreciate it, and that’s fine.","Two hours of actual wrestling. I didn’t fast forward once.",
  "[*cl] Clean finishes all night. Somebody in that office has been reading my letters.","[*hi] I’ve got a match on there I’m giving four stars. In the newsletter. In ink."],
 loveM:["[m,ab] {M}. {ST} stars from me. Go back and watch the first ten minutes.","[duo] {A} and {B} told a story the whole way through. That’s wrestling.",
  "[m,hi] {M} is going on my best-of tape. Right after the Japan stuff.","[duo,w] {L} sold for {W} like {his:L} career depended on it. Give that performer a raise.",
  "[m,cl,w] {W} won it clean. No funny business. That’s how you make a star.","[tc,cl] {W} won the {T} title clean. Title changes used to mean something. Tonight one did.",
  "[five] {M}. {ST} stars. I don’t give those out. I’m giving one out."],
 meh:["One good match and a lot of filler.","Watchable. Nothing I’m dubbing for anybody.","Fine. The undercard was sloppy.","[*ri] Decent, until the usual run-in nonsense."],
 mehM:["[m] {M} was building to something good, then went home early. Of course.","[m] {M} needed five more minutes and a better finish.",
  "[cheat,duo,w] {W} put {his:W} feet on the ropes to beat {L}. It was decent until then.","[ric] {M} was going somewhere until {X} ran in. Stop it."],
 hate:["Worst in-ring show in months. I watched it so nobody else has to.","I’m pulling this tape out of the rotation. Embarrassing.","That’s two hours I’m not getting back."],
 hateM:["[m] {M} at {ST} is generous. Some of you callers will clap for anything.","[two] {A} and {B} looked like they met in the parking lot that afternoon.","[m,lo] {M} was a botchfest. Not going on any tape of mine."],
 ign:["Nothing for actual wrestling fans tonight. Again.","Not one match I’d trade a tape for.","I’m going back to my Japan tapes. Call me when there’s wrestling on."],
 runin:["[*ric] A run-in finish. Of course. Can’t trust the audience to care about a clean one.","[*ric] The match was going great until somebody ran in. Classic.","A run-in decided a match tonight. Naturally."],
 screw:["[*cheat] Feet on the ropes. Cheap. Beneath everybody involved.","[*dq] A DQ finish. Nobody needed that.","[*co] A count-out. On purpose. Somebody booked a count-out on purpose.","A screwy finish. Nobody needed that."],
 sw:["{OT} had the better wrestling tonight. Obviously I watched that."],
 swM:["{OT} had {OM}. Anyone with taste was taping that."],
 swin:["Came over from {OT}. Their in-ring tonight was an embarrassment."],
 swinI:["{OT} had zero real wrestling, so I came here out of necessity."],
 swinM:["Left {OT} for {M}. The correct decision."]},
blood:{
 love:["^I’M CALLING FROM THE BAR AND EVERYBODY HERE IS SCREAMING","^REAL FUCKING VIOLENCE ON TV FOR ONCE","^THEY BEAT THE HELL OUT OF EACH OTHER. THAT’S WRESTLING",
  "[*bld] ^HOLY SHIT SOMEBODY GOT SPLIT WIDE OPEN","[*bld] ^THAT WAS THE BLOODIEST THING I EVER SAW AND I’VE BEEN TO THE BINGO HALL","[*bld] ^MY SHIRT IS RED NOW. NOT MY BLOOD. GOOD SHOW",
  "[*wpn] ^CHAIRS. TRASH CANS. A STOP SIGN. HELL YEAH","[*cage] ^THEY LOCKED THE CAGE AND LET THEM BLEED. EVERY WEEK. DO IT EVERY WEEK"],
 loveM:["[two] ^{A} AND {B} BEAT THE SHIT OUT OF EACH OTHER","[bld,duo,w] ^{W} BUSTED {L} WIDE THE FUCK OPEN","[bld] ^{M} WAS A BLOODBATH. DO IT AGAIN",
  "[bld,duo] ^{A} WAS WEARING A CRIMSON MASK AND STILL KEPT SWINGING","[inj] ^THEY CARRIED {I} OUT. THAT’S HOW YOU KNOW IT WAS REAL","[wpn] ^{M} HAD EVERYTHING BUT THE KITCHEN SINK. NEXT TIME BRING THE SINK"],
 meh:["^NOT ENOUGH. NEVER ENOUGH","^I NEEDED A CHAIR SHOT AND GOT A HEADLOCK","[*bld] ^ONE LITTLE TRICKLE. THAT’S IT?"],
 mehM:["[m] ^{M} WAS OK. SOMEBODY SHOULDA GONE THROUGH A TABLE","[bld] ^{M} SHOULD HAVE BEEN A BLOODBATH. GOT A PAPER CUT","[bld,duo] ^{A} BARELY BLED. SOFT"],
 hate:["^SOFT ASS FUCKING SHOW","^WHAT IS THIS, SATURDAY MORNING CARTOONS?","[!*bld] ^NOBODY BLED. I WANT MY TWO DOLLARS BACK"],
 hateM:["[m,!bld] ^{M} AND NOBODY BLED. FUCKING EMBARRASSING","[two,!wpn] ^{A} AND {B} DIDN’T EVEN USE A CHAIR. WHY","[duo] ^{A} HIT {B} LIKE {he:A} {was:A} SCARED. HURT SOMEBODY"],
 ign:["^I’M GOING TO THE BINGO HALL NEXT WEEK. AT LEAST THEY BLEED THERE","[!*bld] ^NO BLOOD ALL NIGHT. FUCK OFF","[!*wpn] ^NOT ONE WEAPON. NOT ONE"],
 sw:["^WENT TO {OT}. THEY WERE ACTUALLY FIGHTING OVER THERE","[*wpn] ^WENT TO {OT}. AT LEAST THEY HIT EACH OTHER WITH SHIT"],
 swM:["^{OT} HAD {OM}. THAT SHIT WAS VIOLENT"],
 swin:["^LEFT {OT}. TOO FUCKING SOFT OVER THERE"],
 swinI:["^{OT} HAD ZERO VIOLENCE. ZERO. I’M HERE NOW"],
 swinM:["^LEFT {OT} FOR {M}. HELL YEAH"]},
flip:{
 love:["^THE DIVES TONIGHT WERE UNREAL","Everybody flew! I tried one off my bed and my mom is so mad.","I taped the whole thing just to rewind the dives in slow motion.",
  "Best cruiserweight stuff I’ve seen outside of a Mexico tape.","Somebody did a moonsault off the top and I dropped the phone. Sorry if this cuts out.","[*lad] A LADDER MATCH! I’m building one in the backyard tomorrow!"],
 loveM:["[own,m] {F} hit a dive to the floor I’m still thinking about.","[m] {M}! Did you SEE that? Did everybody see that?","[two] {A} and {B} were flying all over the place. Best match of the night.",
  "[lad,w] {W} climbed all the way up and grabbed it! I screamed so loud!","[own,m] {F} can FLY. I mean it. I think {he:F} can actually fly."],
 meh:["One dive all night. One.","Some flips. Not enough flips."],
 mehM:["[m] {M} had one good dive and that’s it.","[own,m] {F} was about to fly and then didn’t. Why?"],
 hate:["Boring. Nobody flew. Nobody did anything.","It was all headlocks. I fell asleep on the trampoline."],
 hateM:["[two] {A} versus {B} and nobody left the ground. What a waste."],
 ign:["Zero dives. Zero.","Nobody went to the top rope. Not one person."],
 sw:["Switched to {OT}. At least people were flying over there."],
 swM:["{OT} had {OM}. Obviously I’m watching that."],
 swin:["Came from {OT}. Nobody flew over there."],
 swinI:["{OT} was all mat wrestling. Switched over."],
 swinM:["Left {OT} for {M}. Right call."]},
chaos:{
 love:["^THAT WAS PURE CHAOS AND I LOVED IT","I don’t know who’s a good guy anymore and that’s the best part.","That’s why I watch. Nobody knew what was gonna happen. Not even the announcers.",
  "[*ri] People running in, people getting jumped. Perfect. Too sweet.","[*scr] Nobody won clean and everybody’s mad. That’s a great Monday.","[*tc] The belt changed hands and nobody saw it coming! Pick up the phone, everybody!"],
 loveM:["[ri] ^{X} RUNNING IN DURING {M}. LOST MY MIND","[m] {M} went off the rails and I loved every second.","[cheat,w] {W} cheated to win! The heel won! Let it burn!",
  "[up,w] {W} stole it out of nowhere! Didn’t see it coming! Too sweet!","[p] {A} said stuff on the microphone you can’t say on TV. I think. I hope.",
  "[dq] {M} ended in a DQ and everybody’s mad. Good. Do it again."],
 meh:["Fine show, but way too predictable.","Nobody ran in. Nobody turned. Just okay."],
 mehM:["[m,!ri] {M} was fine, but it needed somebody to run in.","[m] {M} went exactly how I figured. Where’s the swerve?"],
 hate:["^BORING. NOTHING HAPPENED","Everything went exactly how I thought it would. Where’s the swerve?"],
 hateM:["[m] {M} was so by-the-numbers it hurt.","[two,cl] {A} and {B} just wrestled and somebody won. That’s it? That’s the show?"],
 ign:["No run-ins, no brawls, no swerves. Dead show.","Nobody even fought in the parking lot. What are we doing here?"],
 sw:["Switched to {OT}. Stuff actually went wrong over there."],
 swM:["{OT} had {OM}. That was the mess I wanted."],
 swin:["Left {OT}. Too clean over there."],
 swinI:["Nothing happened on {OT}. Nothing. Switched."],
 swinM:["Left {OT} for {M}. Chaos over here. Good."]}},
SAY:{big:["Boss, the hotline is ringing off the hook. We had to put people on hold.","Every line is lit. I had to borrow phones from accounting.",
  "Best night on the hotline we’ve ever had. The phone company called to ask what’s going on.","The callers love us tonight. I’ve got a whole legal pad of nice things."],
 good:["Good night on the hotline, boss. Mostly happy callers, a couple of complaints.","Calls are solid. Better than last week.","The phones are busy and nobody’s yelling at me. That’s a win."],
 mixed:["Mixed calls tonight. We held on, barely.","Some love, some complaints. Normal week on the hotline.","Half the callers are happy, half want to talk to my manager. I don’t have a manager."],
 bad:["Rough night on the hotline, boss.","We lost people tonight, and they called in to tell me why.","Every caller tonight wanted a refund on the call."],
 awful:["Boss, it’s bad. Worst calls we’ve ever had.","I’ve got two phones going and they’re both mad at us.","Somebody called just to breathe angrily. Twice."],
 rbig:["{TH}’s hotline is jammed tonight. My cousin works their phones.","Credit where it’s due: {TH}’s callers are happy tonight.","{TH} had a big night. Their hotline has a waiting list."],
 rmixed:["{TH}’s calls are lukewarm. Half their crowds want more.","Middling night for {TH}. There’s an opening there.","{TH}’s fans are calling in, but nobody’s excited."],
 rbad:["{TH}’s hotline is a disaster tonight.","{TH}’s callers are miserable, and miserable fans change the channel.","My cousin says {TH}’s phones haven’t stopped. Not in a good way."]},
ADD:{ppv:["Pay-per-view nights, the phones never stop.","Big show, big phone bill.","Everybody calls after a pay-per-view."],
 lost:["And some of them watched {OT} instead. They called to tell me.","A chunk of them flipped to {OT}, and they wanted me to know."],
 won:["We also picked up some of {OT}’s fans tonight. They’re already calling.","A few of {OT}’s fans came over. They called to say so."]},
LEAD:{tech:["The tape traders keep calling about this:","From the workrate crowd:","The newsletter guys’ main complaint:"],
 blood:["The Bloodhounds, minus the swearing:","From the blood crowd:","The Bloodhounds want one thing:"],
 flip:["The Flippy fans keep saying the same thing:","From the high-flyer crowd:","Flippy fans’ main ask:"],
 chaos:["The chaos crowd keeps calling about this:","From the run-in crowd:","Chaos fiends’ main ask:"],
 cas:["The casuals keep calling about this:","From the casual crowd:","Casuals’ main ask:"]},
OFF:["Your call, boss.","","","",""]};
window.XR90=XR90;
const AS90=()=>typeof asOn==='function'&&!!asOn();window.AS90=AS90;
/* the html class drives the card background and the board/face images; set on every render so loading, starting and
   leaving a game all keep it right */
function as90Sync(){try{document.documentElement.classList.toggle('as90',!!(typeof S!=='undefined'&&S&&AS90()))}catch(e){}}
window.as90Sync=as90Sync;
hookStep('render','era90.js: the 80s/90s skin for All Stars',{after(){as90Sync()}});
(function(){const c=document.createElement('style');c.textContent=`
html.as90{--cardbg:url(card-bg-80s.jpg)}
html.as90 .nexav{background-image:url(netexecs90.webp)!important}html.as90 .nexav.m-party{background-image:url(netexecs90-party.webp)!important}
html.as90 .nexav.m-happy{background-image:url(netexecs90-happy.webp)!important}html.as90 .nexav.m-down{background-image:url(netexecs90-down.webp)!important}
html.as90 .nexboard{aspect-ratio:1200/675!important;background-image:url(netboard90.webp)!important}html.as90 .nexboard.m-party{background-image:url(netboard90-party.webp)!important}
html.as90 .nexboard.m-happy{background-image:url(netboard90-happy.webp)!important}html.as90 .nexboard.m-down{background-image:url(netboard90-down.webp)!important}
html.as90 .xrav{background:#111 url(fax-hotlineo.webp) 50% 22%/220% auto no-repeat}
html.tcards.as90 .xr-ph .tkc .tcp{inset:0}html.tcards.as90 .xr-ph .tkc .tcp img{object-fit:cover;object-position:50% 30%}`;document.head.appendChild(c)})();

/* All Stars' calendar: the same ten PPV weeks, named for shows from across wrestling history. Every mechanic stays on
   its week (the Royal Rumble earns a WrestleMania shot, Money in the Bank's ladder, the finale's dream matches), so
   only the names change. PPVS reads the right name for the game on screen, so promises, the calendar, hype and the
   reveal stages (ppvtheme.js) all follow without being told. */
const AS_PPVS={4:'Royal Rumble',8:'SuperBrawl',12:'WrestleMania',16:'Slammiversary',20:'Money in the Bank',24:'All In',28:'Heat Wave',32:'Bash at the Beach',36:'Halloween Havoc',40:'Starrcade'};
(function(){const base=Object.assign({},PPVS);
 Object.keys(base).forEach(k=>Object.defineProperty(PPVS,k,{enumerable:true,configurable:true,get(){return typeof S!=='undefined'&&S&&S.as&&AS_PPVS[k]?AS_PPVS[k]:base[k]}}));
 window.PPVS_BASE=base;window.AS_PPVS=AS_PPVS})();
