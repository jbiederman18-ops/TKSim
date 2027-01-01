/* v505 (posts rewritten v517): X Redditino's timeline. After the crowd table in the reveal (and on Full results), your Head of PR reads the room:
   a one-line update, then posts from the crowds that loved or hated the show, each in that crowd's voice, and a "Next week"
   note that carries the crowd tip in his words. Tap the other booker's fan total and he reads their timeline instead.
   A show's posts are picked once and kept on its result (r.xr), so a replay shows the same timeline. Recently used posts
   (S.xrSeen) are skipped so the same line doesn't come back week after week.

   Writing posts: tokens are {A} and {B} (the first two names in the segment), {M} (the segment, e.g. "A vs B"),
   {ST} (its stars, e.g. 4¼), {OT} (the other booker) and {SH} (tonight's show); v586 adds {W} / {L} (winner / loser),
   {X} (who ran in), {I} (who got hurt), {F} (the crowd's own wrestler in it; casuals: the biggest star), {T} (the title), {SP} (the stipulation), {guys} (guys / women / people, by who
   wrestled tonight) and pronouns that follow a name: {he:A} {him:B} {his:W} {He:A}, with {s:A} {is:A} {was:A} {has:A} for
   the verb ("they were", "she was"). A post can open with [tags] it needs to be true (xrTags). A post only runs when its
   tags hold and its tokens can be filled. Casual posts are lowercased whole. A post starting with ^ (after its tags) is
   shouted in caps. */
const XR_HANDLES={
 cas:['@MainEventOnly','@MondayNightMike','@just_here_4_ppvs','@sportsguy_dan','@ufc_and_wwe','@WatchedAsAKid','@TheBigMatchGuy','@tiktok_clips_only','@RKOfan_2011','@BigNamesOrBust'],
 tech:['@StarRatingStan','@ChainWrestlingEnjoyer','@JuniorsAt3am','@SellTheLeg','@CagematchReviewer','@psychology_matters','@WONsubscriber','@limbwork','@PuroToTheGrave'],
 blood:['@GusherGang','@ultraviolent_til_death','@LightTubesFTW','@hardway_or_nothing','@BloodAndGutsFan','@FuckThePGEra','@crimsonmask_','@deathmatchonly'],
 flip:['@DiveTrain','@absolute_cinema_','@SpotfestSZN','@630enjoyer','@clipitall','@noselling_idc','@luchafan4life','@AirborneOnly'],
 chaos:['@CrashTV1999','@RussoWasRight','@runin_enjoyer','@SwerveMeBro','@ParkingLotBrawl','@nodq_nightly','@BackstageBrawlFan','@HardcoreTitle24_7'],
 beef:['@HossFightHQ','@BigLadsOnly','@MeatMadnessMark','@chops_n_lariats','@heavyweight_szn','@ProteinAndPowerbombs','@bigman_wrestling','@SuperheavyEnjoyer']};
/* v586: every post rewritten so it only says what actually happened. Each line opens with [tags] for what it claims (see
   xrTags: a winner, a run-in, blood, a new champion, the stars...) and names follow their own pronouns ({he:A}, {his:W}…),
   so nobody's called "he" when she's a woman or a team. A line with no tags fits any night, so every bank keeps a few.
   Voices: casuals are clueless bandwagon fans (lowercased, "who won", the famous ones, the group chat); technical fans are
   smug and condescending (star ratings, selling, psychology, Cagematch, "respectfully"); Bloodhounds are dumb, all-caps,
   profane and bloodthirsty, never cute; Flippy fans are hype clip-chasers ("absolute cinema", "cope", rewind it); Chaos fiends
   want crash TV (run-ins, swerves, screwy finishes, Russo, 1999); Meatheads (v642) are gym-brained big-man marks who only
   care how big everyone is and how hard they hit (hoss fights, chops, lariats, "big man", protein). Casuals who tuned out say why: hateS (no stars), hateQ (a
   weaker show than usual), hateF (no feud), hateT (no title match), hateX (no big match type). New lines go on the end of a
   bank so the recent-post memory (S.xrSeen, by bank position) stays right. */
const XR_POSTS={
cas:{
 love:["that was sick. no idea what was going on but it was sick",
  "LETS GOOOOO. who won",
  "haven’t watched since i was 12 and they still got it. is the rock on this one",
  "ok i’m back. is this the wwe one or the other one",
  "only turned it on for the main event. stayed for the whole thing. understood maybe half",
  "had this on at the bar. nobody knew anybody’s name but we were all yelling",
  "wait wrestling is good right now?? since when",
  "saw a clip on tiktok so i watched the whole thing. still don’t know the name of the one from the clip",
  "we are so back. wherever we were",
  "whole group chat is talking about this. i’m just repeating what they said",
  "didn’t look at my phone once. ok twice",
  "first time watching live in like 5 years. they changed the logo or something",
  "[*tc] didn’t know a belt was on the line until somebody was holding it up. loved it",
  "[*cage] they locked them in a CAGE. best show in years. maybe ever. i don’t watch much",
  "[*lad] someone fell off a ladder and i screamed at my tv",
  "[*tbl] someone went through a table and my roommate came out to see what happened",
  "[*ri] someone ran in out of NOWHERE. i yelled so loud the neighbors knocked",
  "[*ppv] split the ppv with the group chat. not one complaint",
  "[*hi] someone on reddit said one of those matches was 4 stars. i agree. whatever that means",
  "[*promo] even the talking parts were good. that never happens"],
 loveM:["[m,w] {W} WON. i knew it. i didn’t know it but i knew it",
  "[duo,w] {W} beat {L} and i’m telling everyone i called it",
  "[own] {F} is {him:F}. whoever that is",
  "[two,m] {A} vs {B} was a movie. i’d watch the movie",
  "[own] ok {F} is a star. buying the shirt",
  "[two] didn’t know who {B} was before tonight. still kinda don’t but {he:B} {was:B} great",
  "[me] {M} was the main event and i stood up for the ending. who stands up for tv",
  "[m] {A} got the biggest pop of the night. pop means cheer right",
  "[m] already rewatched {M} twice. still not sure what happened at the end",
  "[m,hi] people are saying {ST} stars for {M}. out of what, 10?",
  "[m,lo] reddit gave {M} {ST} stars?? i loved it. stars are for nerds",
  "[tc] {W} is the new champ?? LETS GO. which belt was it",
  "[tc] new champion. {W}. didn’t know there was a belt but i’m happy",
  "[ret] {W} kept the belt. good. {he:W} {has:W} the look",
  "[p] {A} talked for like 10 minutes and i was locked in. that’s a star",
  "[ric,w] {X} ran in and cost {L} the match. that’s so messed up. i loved it",
  "[inj] hope {I} is ok. that looked like it actually hurt",
  "[m] my roommate who hates wrestling watched {M} with me. still hates it. watched the whole thing",
  "[m,cage] {M} in a CAGE. that’s what i tune in for",
  "[own] {F} has aura. i don’t know what aura is but {he:F} has it",
  "[up,w] {W} won?? nobody thought {W} would win. i didn’t even know who {W} was"],
 stars:["big names all night. the ones from the commercials",
  "every match had someone i’d actually heard of. that’s all i need",
  "finally they put the famous ones on. why don’t they always do that",
  "[!*ppv] stacked card. felt like a ppv. or whatever they call it now",
  "[*ppv] stacked ppv. every name was somebody",
  "put the {guys} i know on tv and i’ll watch. not hard",
  "every name on the card was somebody. i googled two of them but still",
  "the stars showed up. the ones from the video game",
  "my dad recognized half the card. that’s the bar and they cleared it"],
 titles:["a title match. big gold belt. that’s the whole point right",
  "the belts actually mattered tonight. i think there’s like 9 of them now",
  "when the gold’s on the line i’m locked in. which belt was it again",
  "championship match? say less",
  "i only care who has the belt. tonight i cared a lot",
  "[*tc] NEW CHAMPION. don’t know who had it before but happy for whoever this is",
  "[*tc] my friend picked the new champ before the bell. i owe her ten bucks",
  "[!*tc] nobody lost their belt but it felt like they could. that’s what i want"],
 story:["didn’t follow any of this but those two REALLY hate each other",
  "had to look up why they’re mad at each other. still not sure. invested anyway",
  "went back and watched how this started. ok i get it now",
  "[*promo] i was halfway to changing the channel and then they started arguing",
  "i’m here for the drama and they gave me drama",
  "[two] {A} and {B} hate each other for real. what are they even fighting about",
  "[two,m] {A} vs {B} is personal now. you can tell. i can tell and i barely watch",
  "[duo,w,cl] {W} finally beat {L}. i’ve been waiting for this since… last week. when i started watching",
  "[ric] they built that up and then {X} ran in?? i need to know what happens next",
  "[two,scr] {M} didn’t even have a real ending. they’re gonna have to do it again. good"],
 spec:["the big special match was the whole reason i tuned in",
  "[*cage] CAGE MATCH. i don’t need to know anything else",
  "[*lad] any time it’s a ladder match i’m watching. who climbs it",
  "[*tbl] they put someone through a table. that’s what i pay for cable for",
  "[*stip] the gimmick match was the selling point. gimmick means the special rules one right",
  "[*stip] that match had extra rules and i loved it",
  "[*multi] like a hundred people in one match. no idea who was winning. loved it",
  "[*bld] street fights and cages got me into wrestling. tonight felt like that"],
 meh:["it was fine. had it on while doing other stuff",
  "decent show i guess. won’t remember it tomorrow",
  "half watched it. the half i watched was ok",
  "skipped to the main event. who was in it again",
  "mid",
  "not bad not great. who was the one in the blue",
  "had it on in the background. couldn’t tell you what happened",
  "it was a show. that’s all i got",
  "felt like filler. when’s the big one",
  "dozed off in the middle. was there a middle"],
 hate:["turned it off after 20 minutes",
  "this was so boring bro",
  "who is this show even for. not me",
  "nobody i know watched this and now i see why",
  "fell asleep. not even joking",
  "changed it to the game",
  "yeah i’m not watching next week. or whenever it’s on",
  "this product is dead lol. i think. i don’t really watch"],
 hateS:["who are any of these people",
  "not one name i’ve heard of. are the famous ones hurt",
  "random {guys} wrestling random {guys}. pass",
  "put the big names on. the ones from the movies",
  "don’t know half these people and i’m not gonna learn",
  "where were the stars? turned it on for nothing",
  "felt like the b team. is this the minor leagues",
  "no names, no reason to watch"],
 hateQ:["the famous ones were there and it still sucked. how",
  "way worse than last week. i think i watched last week",
  "usually this show is good. not tonight",
  "they had the big names and wasted them",
  "how do you have the famous ones and put on that",
  "big downgrade. from what i remember"],
 hateF:["nobody’s mad at anybody. why are they even fighting",
  "no beef. no reason to watch",
  "just random matches. who’s supposed to be the bad guy",
  "who’s mad at who? nobody? ok then"],
 hateT:["no belts tonight? then what was the point",
  "nothing on the line. not even one belt",
  "no title matches. felt like practice",
  "if nobody’s winning a belt why am i watching"],
 hateX:["no cage, no ladders, no tables. just regular wrestling. boring",
  "needed a cage or something. this was so plain",
  "every match was the same kind of match. snooze",
  "not one big match. i wanted a cage"],
 sw:["switched to {OT}. wasn’t much better",
  "flipped over to {OT} at the first commercial and forgot to come back",
  "ended up watching {OT} instead. same thing right"],
 swS:["{OT} had the ones i know so i went there",
  "went to {OT}. at least i’ve heard of those {guys}",
  "{OT} had the famous ones tonight. easy choice",
  "switched to {OT} for the names. sorry"],
 swT:["{OT} had a belt match so i was over there",
  "went where the belts were. {OT} tonight",
  "{OT} had a title on the line. that’s where i was",
  "[*tc] {OT} crowned a new champ. obviously i was watching that"],
 swF:["[two] {OT} had {OM} and those two HATE each other",
  "[two] watching {OT} for {OM}. that beef looks real. is it real",
  "{OT} has the better drama rn",
  "{OT} had a feud going. this show had nobody mad at anybody"],
 swX:["{OT} had a big special match. obviously i watched that",
  "[*cage] {OT} had a cage. obviously i watched that",
  "[*lad] {OT} had a ladder match. switched for the ladder",
  "{OT} had a match with extra rules. that’s where i went"],
 swQ:["{OT} was just better tonight",
  "{OT} cooked tonight. sorry",
  "had both on. {OT} won. i think"],
 swin:["came over from {OT}. this was better",
  "{OT} lost me. this one’s alright",
  "flipped over from {OT} and stayed. is this the same company"],
 swinS:["{OT} had nobody i’ve heard of so i switched to this",
  "left {OT}. no famous ones over there",
  "{OT} was a bunch of randoms. came here"],
 swinQ:["{OT} was so bad i changed the channel. this was way better",
  "{OT} was a snoozefest. switched and didn’t go back"],
 swinF:["nobody was mad at anybody on {OT}. this had beef",
  "{OT} had no drama. came here for drama"],
 swinT:["{OT} didn’t have a single belt match. came here",
  "no belts on {OT} tonight so i switched"],
 swinX:["{OT} was all regular matches. came here for the special one",
  "nothing special on {OT}. this had a special match"]},
tech:{
 love:["Show of the year contender. Most of you won’t appreciate it, and that’s fine.",
  "Best in-ring TV in a long time. Respectfully, if you were bored, the problem is you.",
  "Pacing on that card was perfect. A lesson in restraint most bookers will never learn.",
  "Cagematch is going to be very kind to this show. Deservedly.",
  "If you didn’t like that show, you don’t like wrestling. You like fireworks.",
  "Rewatched it already. Holds up even better once you know what to look for. Most people don’t.",
  "Rare show where I didn’t have to explain to anyone why it was good. Almost rare enough to worry me.",
  "Wrote 2,000 words on this card for my Substack. You’re welcome.",
  "Every match had a beginning, a middle and an end. You’d be amazed how rare that is.",
  "[*cl] Clean finishes all night, matches given time. Finally, a show booked for people who understand wrestling.",
  "[*cl,!*ri] No overbooking, no run-ins, no nonsense. Just wrestling, the way it’s meant to be done.",
  "[*hi] Let the workers work and this is what you get. Not that the star chasers would notice.",
  "[*sub] A submission match on a TV card. Somebody in that office reads my posts.",
  "[*ppv] A pay-per-view that actually earned the price. Adjusting my year-end list accordingly."],
 loveM:["[m,ab] {M}. {ST} from me. If you only watched the finish, go back and watch the first ten minutes.",
  "[duo] {A} vs {B} was a clinic. Learn what selling is.",
  "[m,hi] {M} is going on my MOTY list. If it’s not on yours, I’d question the list.",
  "[duo,!*ppv] {A} and {B} have absurd chemistry. Give them 30 minutes at a pay-per-view and even the casuals might notice.",
  "[m,hi] {ST} for {M}, and frankly that’s conservative.",
  "[duo,w] The way {W} picked {L} apart. Textbook. Not that most of this fanbase reads.",
  "[m,hi] Meltzer’s going to go high on {M}, and for once he’ll be right.",
  "[own,m] {F} is the best pure wrestler on the roster and proved it tonight to anyone paying attention.",
  "[duo,w] {L} made {W} look like a million bucks. Selling is an art, not that you’d know.",
  "[duo,cl,w] {W} beat {L} clean. No shortcuts, no interference. That’s how you build a star.",
  "[duo,sub,w] {W} made {L} tap in a submission match. Wrestling presented as a sport. Imagine that.",
  "[five] {M}. {ST}. I don’t give those out. I gave one out tonight.",
  "[tc,cl] {W} won the {T} title clean. A title change that means something. Remember those?",
  "[ret,cl] {W} retained clean and looked like a real champion doing it. Credibility is a choice.",
  "[me] {M} got the main event time it deserved and used every minute. That’s all I’ve ever asked.",
  "[duo] {A} vs {B} is the kind of match I used to stay up for at 3am. You wouldn’t understand.",
  "[m] Every transition in {M} made sense. Watch it again and actually pay attention this time.",
  "[tag] {M} had real tag psychology. Cut off the ring, build to the hot tag. It’s not complicated, yet here we are."],
 meh:["One good match and a lot of filler for the casuals.",
  "The in-ring was fine. Fine isn’t what I watch for.",
  "Too many short matches. Give two real workers 20 minutes. I’ll wait.",
  "Serviceable. Nothing I’d recommend to anyone with taste.",
  "Decent show for the masses. I expect more.",
  "[!*hi] *** show. Watchable, if you’re not particular. I am.",
  "[*promo] There was a good match in there somewhere, buried under promos for people who can’t sit through a headlock.",
  "[*ri] Fine show, spoiled by the usual run-in nonsense."],
 mehM:["[m] {M} was building to something good and then went home early. Of course.",
  "[m,!hi] {M} was {ST} for me. Good, not great. Another 10 minutes and it might have been worth discussing.",
  "[duo,!five] {A} vs {B} was solid. They’re capable of far better and they know it.",
  "[m] {M} had way too much finisher spam at the end. Pandering.",
  "[m] {M} was fine until the kickouts got silly. Restraint is a skill.",
  "[cheat,duo,w] {W} put {his:W} feet on the ropes to beat {L}. It was decent until then. Lazy.",
  "[dq] {M} ended in a DQ. A perfectly decent match with no ending. Why do we do this.",
  "[co] A count-out finish to {M}. In this decade.",
  "[ric] {M} was heading somewhere until {X} ran in. Stop.",
  "[multi] {M} was too crowded to tell a story. More than two sides is a spotfest by definition.",
  "[p] {M} went on too long. Some of us came for wrestling.",
  "[m,hi] {M} was excellent, I’ll grant. It just wasn’t for me. Too much flash, not enough wrestling."],
 hate:["Worst in-ring show in months. I watched all of it so you didn’t have to.",
  "Nothing on that card was worth the time. Bad wrestling, booked for people who don’t watch wrestling.",
  "Sloppy, rushed and overbooked. Embarrassing, frankly.",
  "Every match looked laid out in the back five minutes before bell time. And people defend this.",
  "[*lo] Not one match over three stars. I checked. Twice."],
 hateM:["[m,hi] {M} getting {ST} is a joke. Some of you will rate anything.",
  "[duo,!hi] {A} vs {B} had zero psychology. Just moves until somebody stayed down. The marks will love it.",
  "[m,lo] {M} was a botchfest. I’m genuinely embarrassed for everyone involved.",
  "[duo,!hi] {A} and {B} have no chemistry. Anyone with eyes can see it.",
  "[m,multi] {M} was a spotfest with no selling. Enjoy it if you must. I won’t.",
  "[m] {M} at {ST}? Whoever is handing out those stars hasn’t watched wrestling.",
  "[duo,!hi] {A} vs {B} looked great on paper. On TV it was amateur hour.",
  "[m,lo] {ST} for {M}, and that’s charitable.",
  "[p] Another promo where a match should have been. {M}. Riveting."],
 ign:["Nothing for actual wrestling fans tonight. Again. The rest of you enjoy your pyro.",
  "Not one real technical match on the card. Back to my New Japan backlog, where wrestling still exists.",
  "Brawls, dives and promos. Where’s the wrestling? Asking for the only people who care.",
  "Three hours and not one match I’d recommend to anyone with standards.",
  "Book two real workers against each other. It’s not complicated. Well, apparently it is.",
  "No chain wrestling, no mat work, no reason for anyone discerning to watch.",
  "Booked for casuals, top to bottom. Hope they enjoyed it.",
  "Didn’t see a single hold all night that wasn’t a rest hold. Remarkable, in the worst way."],
 runin:["[*ric] Run-in finish. Of course. Can’t trust the audience to care about a clean result.",
  "[*ric] Great match ruined by interference. Every single time. It’s insulting.",
  "[*ric] Next time those two wrestle I’m watching the entrance. That’s where the finish comes from apparently.",
  "[*ric] The run-in killed that match. Let someone win like an adult.",
  "[*ric] Interference finish on a match that didn’t need it. Booked by someone who’s never watched a good match.",
  "A run-in decided a match tonight. Of course it did."],
 screw:["[*cheat] Feet on the ropes finish. Cheap, and beneath everyone involved.",
  "[*cheat] Low blow behind the ref’s back to end a perfectly good match. Spare me.",
  "[*dq] DQ finish. Tell me you don’t trust your workers without telling me.",
  "[*dq] A disqualification. In this year. I can’t believe I have to type that.",
  "[*co] A count-out. Nobody has ever wanted a count-out. Nobody.",
  "Screwy finish on a match that earned a real one. Typical.",
  "That match earned a clean finish and got cheap heat instead. Disappointing, if predictable."],
 sw:["{OT} had the better wrestling tonight. Obviously I watched that.",
  "Switched to {OT}. At least someone over there respects the craft.",
  "Ended up on {OT}. Better in-ring. Not close, not that most people could tell.",
  "[*cl] {OT} let matches end clean. Revolutionary concept. Watched that."],
 swM:["{OT} had {OM}. Anyone with taste was watching that.",
  "[m,hi] {OM} on {OT} was the best match on TV tonight. {ST}. That’s not a debate.",
  "Went to {OT} for {OM}. The obvious choice for anyone who knows wrestling."],
 swin:["Came over from {OT}. Their in-ring tonight was an embarrassment.",
  "Left {OT} halfway through. I have standards."],
 swinI:["{OT} had zero real wrestling tonight. I came here out of necessity, not hope.",
  "Nothing technical on {OT} at all. Switched before I lost any more brain cells."],
 swinM:["Left {OT} for {M}. The correct decision, naturally.",
  "{OT} was beneath me tonight. Came over for {M} and it delivered."]},
blood:{
 love:["^FINALLY SOME REAL FUCKING VIOLENCE ON TV",
  "^THEY BEAT THE SHIT OUT OF EACH OTHER. THATS FUCKING WRESTLING",
  "^FUCK THE PG ERA. FUCK IT. THIS RULED",
  "^HARDEST HITTING SHOW ON TV. I HEARD EVERY FUCKING CHOP FROM MY COUCH",
  "^NOBODY WAS SAFE TONIGHT. GOOD. FUCK SAFE",
  "[*bld] ^HOLY FUCKING SHIT SOMEBODY GOT SPLIT WIDE OPEN",
  "[*bld] ^GUSHER. FUCKING GUSHER. RUN IT BACK",
  "[*bld] ^BLOOD ALL OVER THE FUCKING MAT. BEST SHOW OF THE YEAR",
  "[*bld] ^THE RING LOOKED LIKE A FUCKING SLAUGHTERHOUSE. MORE",
  "[*bld] ^THEY BLED. WE CHEERED. THATS FUCKING WRESTLING",
  "[*bld] ^BLOOD ON THE CAMERA LENS. FUCKING BEAUTIFUL",
  "[*bld] ^NOBODY WALKED OUT OF THERE CLEAN. FUCKING PERFECT",
  "[*wpn] ^CHAIRS. TABLES. TRASH CANS. FUCK YES",
  "[*cage] ^LOCK THEM IN A CAGE AND LET THEM BLEED. EVERY FUCKING WEEK",
  "[*tbl] ^SOMEBODY WENT THROUGH A TABLE AND I STOOD UP AND SCREAMED",
  "[*inj] ^SOMEBODY GOT CARRIED OUT. THATS HOW YOU KNOW IT WAS REAL"],
 loveM:["[two] ^{A} AND {B} BEAT THE SHIT OUT OF EACH OTHER. FUCKING PERFECT",
  "[m,hi] ^{ST} FOR {M}?? FUCK STARS. INFINITY STARS",
  "[duo,w] ^{W} TRIED TO MURDER {L}. LOVED EVERY FUCKING SECOND",
  "[duo] ^{A} HIT {B} SO HARD I FELT IT. DO IT AGAIN",
  "[bld,duo,w] ^{W} BUSTED {L} WIDE THE FUCK OPEN. HOLY SHIT",
  "[bld] ^{M} WAS A FUCKING BLOODBATH. KILL EACH OTHER AGAIN",
  "[bld,duo] ^{A} WAS WEARING A FUCKING CRIMSON MASK AND KEPT SWINGING. LEGEND SHIT",
  "[bld,duo] ^{B} BLED BUCKETS. FUCKING WARRIOR",
  "[bld] ^{M} TURNED THE MAT RED. PAINT IT AGAIN",
  "[wpn] ^{M}. CHAIRS. TABLES. EVERYTHING. FUCKING MATCH OF THE YEAR",
  "[cage] ^{M} IN THE CAGE. NO ESCAPE. FUCK YES",
  "[inj] ^{I} GOT CARRIED OUT. FUCK YEAH. THATS COMMITMENT",
  "[tc,bld] ^{W} TOOK THAT BELT IN BLOOD. THATS HOW YOU WIN A FUCKING TITLE",
  "[m,!bld] ^NO BLOOD IN {M} BUT THEY BEAT EACH OTHER STUPID. ILL FUCKING TAKE IT"],
 meh:["^NEEDED WAY MORE BLOOD. WAY FUCKING MORE",
  "^ALMOST GOOD. SPLIT SOMEBODY OPEN NEXT TIME",
  "^TOO MUCH WRESTLING NOT ENOUGH FUCKING FIGHTING",
  "^OK SHOW. NOT ENOUGH VIOLENCE. NEVER ENOUGH",
  "[*bld] ^ONE LITTLE FUCKING TRICKLE. THATS IT??",
  "[*bld] ^WANTED A BLOODBATH AND GOT A FUCKING PAPER CUT",
  "[*wpn] ^SOME CHAIR SHOTS BUT NOBODY GOT BUSTED OPEN. WEAK SHIT"],
 mehM:["[m] ^{M}. {ST}. NOT ENOUGH VIOLENCE. NEVER ENOUGH",
  "[bld] ^{M} SHOULD HAVE BEEN A BLOODBATH. GOT A FUCKING TRICKLE",
  "[bld,duo] ^{A} BARELY BLED. CUT DEEPER",
  "[m,!wpn] ^{M} WAS OK. SOMEBODY SHOULDA GONE THROUGH A FUCKING TABLE",
  "[duo,!wpn] ^{A} VS {B} NEEDED WEAPONS. WHERE THE FUCK WERE THE WEAPONS",
  "[duo,bld] ^{A} HAD {B} BLEEDING AND THEN THEY JUST WRESTLED?? KEEP FUCKING HITTING {him:B}",
  "[m,!stip] ^{M} WAS A REGULAR ASS MATCH. HIT EACH OTHER WITH SOMETHING",
  "[m,hi] ^{M} WAS A GOOD MATCH. I DONT WANT GOOD. I WANT FUCKING BLOOD"],
 hate:["^SOFT ASS FUCKING SHOW",
  "^THIS WAS A FUCKING KIDS SHOW. FUCK THIS",
  "^SO FUCKING SOFT. IM DONE",
  "[!*bld] ^NOBODY BLED. NOBODY. WHAT THE FUCK"],
 hateM:["[duo] ^{A} VS {B} WAS SOFT AS SHIT. FUCKING PATHETIC",
  "[m,!bld] ^{M} AND NOBODY BLED. FUCKING EMBARRASSING",
  "[m,stip] ^{M} WAS SUPPOSED TO BE VIOLENT. IT WASNT. FUCK THAT",
  "[duo] ^{A} HIT {B} LIKE {he:A} {was:A} SCARED TO HURT SOMEBODY. HURT SOMEBODY YOU COWARD",
  "[m,!wpn] ^{M}. NO WEAPONS. NO FUCKING POINT",
  "[two,heat] ^THEY BUILT {A} VS {B} FOR WEEKS AND IT WAS SOFT. BULLSHIT",
  "[two,!bld] ^{A} AND {B} WRESTLED LIKE THEY WERE AFRAID TO BLEED. BLEED MOTHERFUCKERS",
  "[bld,!hi] ^{M} HAD BLOOD AND STILL FUCKING SUCKED. HOW"],
 ign:["^WHERES THE VIOLENCE. WHERES THE FUCKING VIOLENCE",
  "^EVERY MATCH WAS A WRESTLING MATCH. I DONT WANT WRESTLING MATCHES. I WANT BLOOD",
  "^BOOK A FUCKING DEATHMATCH YOU COWARDS",
  "[!*bld] ^NO BLOOD ALL NIGHT. FUCK OFF",
  "[!*wpn] ^NOT ONE FUCKING WEAPON ON THE WHOLE SHOW",
  "[!*stip] ^NO STREET FIGHT NO CAGE NO NOTHING. WHY THE FUCK DID I WATCH",
  "[!*tbl] ^PUT SOMEBODY THROUGH A FUCKING TABLE. ANYBODY",
  "[!*bld] ^CLEAN FACES ALL NIGHT. DISGUSTING. CUT SOMEBODY",
  "[!*wpn] ^THE CHAIRS STAYED FOLDED ALL NIGHT. FUCKING BULLSHIT"],
 sw:["^{OT} HAD THE VIOLENCE TONIGHT. SO FUCK IT I WENT THERE",
  "[*wpn] ^WENT TO {OT}. AT LEAST THEY HIT EACH OTHER WITH SHIT",
  "[*bld] ^SWITCHED TO {OT}. SOMEBODY BLED OVER THERE"],
 swM:["[m] ^{OM} ON {OT} WAS A FUCKING FIGHT. WENT THERE",
  "[bld] ^{OT} HAD {OM}. BLOOD EVERYWHERE. WENT THERE",
  "[wpn] ^WATCHED {OM} ON {OT}. CHAIRS FLYING. THATS ALL I FUCKING NEED"],
 swin:["^LEFT {OT}. TOO FUCKING SOFT OVER THERE",
  "^{OT} WAS SOFT AS SHIT. CAME HERE FOR THE VIOLENCE"],
 swinI:["^{OT} HAD ZERO VIOLENCE. ZERO. FUCK THEM. IM HERE NOW",
  "^NOT ONE WEAPON ON {OT}. FUCK THAT. SWITCHED"],
 swinM:["^CAME FROM {OT} FOR {M}. FUCKING WORTH IT",
  "[bld] ^LEFT {OT} FOR {M}. SAW BLOOD. FUCK YEAH"]},
flip:{
 love:["^THE DIVES TONIGHT WERE INSANE",
  "absolute cinema. every match had something i’ve never seen before",
  "people can cry about selling all they want, that show was ELECTRIC",
  "^HOLY SHIT HOLY SHIT HOLY SHIT",
  "the highspots tonight had me standing on my couch",
  "spotfest? yeah. and it ruled. cope",
  "every time someone went up top the whole building stood up",
  "that show was one long highlight reel. clips are already everywhere",
  "^CLIP EVERY MATCH. ALL OF IT",
  "if you didn’t like that you hate fun. simple as",
  "my clips folder is full and it’s been an hour",
  "nobody stayed on the ground and that’s how it should be",
  "[*lad] ladder match on free tv. someone in that office gets it",
  "[*multi] the scramble was nonstop. didn’t blink. couldn’t",
  "[*ppv] sent three people the dive. one of them finally asked how to watch"],
 loveM:["[m] {M} was the most athletic thing i’ve seen on tv all year",
  "[m] {M} had everyone on their feet the whole last 5 minutes",
  "[m] {M} at {ST} is disrespectful. that’s higher",
  "[own,m] {F} hit a dive to the floor i’m still thinking about",
  "[own,m] ^{F} IS NOT HUMAN",
  "[two] {A} vs {B} was a spotfest and i loved every second",
  "[own,m] the springboard {F} hit tonight??? rewind it",
  "[two] {A} and {B} were flying all over the place. clip it all",
  "[two] {A} vs {B} had more highspots than most ppvs",
  "[own,m] {F} is the most exciting wrestler on the roster and it’s not close",
  "[lad,w] {W} grabbed it off the top of the ladder and the building came apart",
  "[multi] {M} was 15 minutes of nobody touching the ground. perfect",
  "[tag] {M} was tag wrestling at 200 mph. dives on dives on dives",
  "[w,cl,!tag] {W} won with a move i can’t even name. that’s the dream",
  "[tc] {W} is champ and {his:W} title win is already the most liked clip on my timeline"],
 meh:["one dive all night. one",
  "decent show but way too grounded. let people fly",
  "some cool moments but nothing that had me jumping",
  "fine i guess. nothing clip worthy",
  "too many headlocks, not enough highspots",
  "show was ok. barely anyone left their feet",
  "[!*lad,!*multi] kinda slow tonight. needed a ladder match or a scramble"],
 mehM:["[m] {M} had like one good dive and that’s it",
  "[m] {M} needed a big spot to finish. didn’t get one",
  "[two] {A} vs {B} was building to something then just ended",
  "[own,m] {F} can fly and they kept {him:F} on the mat. why",
  "[own,m] {M} was fine. {F} didn’t get to do {his:F} stuff",
  "[two,!hi] {A} vs {B} was too slow. let them go",
  "[scr] {M} was building to something huge and then ended on THAT?? come on",
  "[m,hi] {M} was a great match. for people who like headlocks"],
 hate:["boring. nobody flew. nobody did anything",
  "one rest hold after another. turned it off",
  "zero excitement. this show felt like homework",
  "worst show for actual athletes in a long time"],
 hateM:["[m,!hi] {M} was so slow. so slow",
  "[m,!hi] {M} had the energy of a nap",
  "[m,!hi] {M} was 15 minutes of chinlocks. no",
  "[two] {A} vs {B} and nobody left the ground. what a waste",
  "[own,m] {F} is one of the best flyers on the roster and got stuck in a headlock match",
  "[two,lo] {A} vs {B} botched the one big spot they tried. rough"],
 ign:["zero dives. zero",
  "nobody went to the top rope all night. not once",
  "where are the high flyers?? did they get fired",
  "every match was two {guys} trading forearms. snooze",
  "not a single clip worth posting from this whole show",
  "the cruiserweights must have had the night off",
  "book a multi-person scramble. please. i’m begging",
  "nothing exciting happened in the ring all night",
  "grounded, slow and boring. not my show",
  "[!*lad,!*multi] no ladder match, no scramble, no multi-person. nothing for us"],
 sw:["switched to {OT}. at least people were flying over there",
  "{OT} had the better spots tonight. watched that",
  "flipped to {OT} halfway through. way more exciting",
  "[*lad] {OT} had a ladder match. not a hard decision"],
 swM:["{OT} had {OM}. obviously i was watching that",
  "[m] watched {OM} on {OT} instead. the dives were nuts",
  "[m] {OM} on {OT} was the most fun match on tv tonight"],
 swin:["came from {OT}. nobody flew over there",
  "left {OT}. way too slow"],
 swinI:["{OT} was all mat wrestling. switched over",
  "nobody left the ground on {OT}. came here"],
 swinM:["left {OT} for {M}. right call",
  "{OT} was dead so i put on {M}. so good"]},
chaos:{
 love:["^THAT WAS PURE CHAOS AND I LOVED IT",
  "felt like 1999 Raw. no notes",
  "nobody knew what was coming next. THAT’S wrestling",
  "the whole show went off the rails and it was perfect",
  "^ANYTHING CAN HAPPEN AND IT DID",
  "my timeline is losing its mind. good",
  "the purists hate this show. that’s how you know it’s good",
  "Russo would be proud of tonight and i mean that as a compliment",
  "most fun i’ve had watching wrestling in years",
  "attitude era energy all night",
  "[*ri] run-ins, brawls, total breakdown. this is crash tv baby",
  "[*ri,*scr] run-in, dusty finish, chaos. we’re so back",
  "[*scr] screwy finish and i’m not even mad. i’m thrilled",
  "[*tc] a belt changed hands and nobody saw it coming. this is the stuff",
  "[*promo] somebody said something on the mic they definitely weren’t supposed to. i hope",
  "[*wpn] no dq, weapons everywhere, refs gave up. perfect television"],
 loveM:["[m] {M} was a car crash in the best way",
  "[m] {ST} stars for {M}? who cares. it was CHAOS",
  "[ri] ^{X} RUNNING IN DURING {M}. LOST MY MIND",
  "[ric,w] nobody saw {X} costing {L} the match coming. great tv",
  "[two,m] {A} vs {B} turned into a full brawl. perfect",
  "[two] ^{A} VS {B} WAS ANARCHY",
  "[own] {F} is the most unpredictable person on the roster and it showed",
  "[p] {A} went off script on the mic. or it looked like it. don’t care which. loved it",
  "[p] {M} had me yelling at my tv. say it AGAIN",
  "[dq] {M} ended in a DQ. nobody won and everybody’s mad. perfect",
  "[co] {M} spilled to the floor and nobody made it back. count-out. chef’s kiss",
  "[cheat,w] {W} cheated to win. the heel won. good. let it burn",
  "[up,w] {W} stole it out of nowhere. swerve of the night",
  "[tc] {W} is the new champion and the internet is melting down. perfect",
  "[wpn] {M} had chairs flying and nobody got disqualified. everything’s legal and i love it"],
 meh:["fine show but way too predictable",
  "needed a run-in. a swerve. something",
  "everything went exactly how i thought it would. boring",
  "too clean. too safe. too normal",
  "decent show but nothing went off the rails",
  "[!*ri] solid but nobody got jumped. what are we doing",
  "[*ri] one run-in isn’t enough. go bigger"],
 mehM:["[m] {M} ended exactly how everyone expected",
  "[m,!ri] {M} was fine but it needed someone to run in",
  "[two,cl] {A} vs {B} was too clean. mess it up",
  "[two,!wpn] {A} and {B} should’ve brawled into the crowd. they didn’t",
  "[two] {A} vs {B} needed a swerve at the end",
  "[p] {M} was ok. nobody threw a punch though. what was the point",
  "[m,hi] {M} was a great match. a great boring match. nothing went wrong"],
 hate:["^BORING. NOTHING HAPPENED",
  "most predictable show i’ve ever watched",
  "this show was so safe it was painful",
  "[*cl] every match ended clean. who asked for this"],
 hateM:["[m] {M} was so by-the-numbers it hurt",
  "[m] {M} was predictable from bell to bell",
  "[m] {M} had zero surprises. zero",
  "[two,cl] {A} vs {B} ended clean. lame",
  "[two] {A} and {B} just wrestled. that’s it. boring",
  "[m,!ri] nobody interfered in {M}. why even book it"],
 ign:["not one segment went off the rails",
  "booked like a sports show. i don’t want a sports show",
  "every match ended exactly how it was supposed to. where’s the chaos",
  "too clean. give me a swerve. give me anything",
  "[!*ri] no run-ins, no brawls, no swerves. dead show",
  "[*cl] clean finishes all night. kill me",
  "[!*ri] nobody got jumped all night. weird",
  "[!*wpn] no hardcore, no no-DQ, nothing. what are we doing"],
 sw:["{OT} had the chaos tonight. went there",
  "flipped to {OT}. way more unhinged",
  "[*ri] switched to {OT}. stuff actually went wrong over there"],
 swM:["{OT} had {OM}. that was the mess i wanted",
  "watched {OM} on {OT}. pure chaos",
  "[ri] {OM} on {OT} had {X} running in. had to watch"],
 swin:["left {OT}. too clean over there",
  "{OT} was so predictable. came here"],
 swinI:["nothing happened on {OT}. nothing. switched",
  "{OT} was all clean finishes. came here for chaos"],
 swinM:["left {OT} for {M}. chaos over here. good",
  "came over from {OT} for {M}. worth it"]},
beef:{
 love:["^HOSS FIGHT SZN. BIG BOYS HITTING EACH OTHER. NOTHING BETTER",
  "two big lads throwing bombs is the best thing in wrestling and i will not be taking questions",
  "heavyweight wrestling is so back",
  "every chop tonight sounded like a car door slamming. perfect show",
  "watched this with my lifting group. we all stood up for the lariats",
  "big men doing big man things. that’s the whole review",
  "the ring was shaking all night. somebody check the ropes",
  "this is what i pay for. meat",
  "[*mm] ^MEAT MADNESS. EVERY BIG LAD ON THE ROSTER IN ONE RING. HISTORIC",
  "[*meat] they put all the big boys in one match and the ring survived. barely. 10/10",
  "[*sq] squash match tonight. big man eats a jobber in two minutes. cinema",
  "[*sq] love a good squash. no selling, no comeback, just violence from a large man"],
 loveM:["[own,m] {F} is the biggest human on this roster and they let {him:F} be big. finally",
  "[own,m] {F} threw somebody like a duffel bag tonight. i need to lift more",
  "[two] {A} vs {B}. two refrigerators fighting. ^HOSS FIGHT",
  "[two,m] {A} and {B} chopped each other’s chests raw. you could hear it in the parking lot",
  "[own,m] {F} was enormous tonight and they let {him:F} throw people. as it should be",
  "[meat] ^{M}. ALL MEAT. NO FILLER",
  "[meat] {M} was the heaviest match in company history and i felt every bump through my tv",
  "[sq,w] {W} ran through {L} like a truck. that’s how you book a squash",
  "[sq,w] {W} squashed {L}. two minutes. didn’t even break a sweat. beautiful",
  "[mm,tc,w] {W} won the belt in a Meat Madness. biggest man holding the gold. the natural order",
  "[own,m,hi] {M} was {ST} and {F} was the reason. big man carried"],
 look:["only got a couple minutes of the big lads tonight but i’ll take it",
  "[own] {F} was on tv. that’s enough to keep me watching. barely",
  "saw a big man on my screen. i’m staying. for now",
  "the big boys showed up but nobody let them hit anyone. next week please"],
 meh:["not enough big men tonight. way too many little guys",
  "fine show. could’ve used another 300 pounds",
  "one hoss fight is not enough. i need three",
  "show was ok. nobody got lariated inside out though",
  "[!*sq] no squash all night. let the big guys eat"],
 mehM:["[own,m] they made {F} sell for a cruiserweight. why",
  "[two] {A} vs {B} was fine but nobody got thrown",
  "[own,m] {F} got outwrestled start to finish. stop booking big men like this",
  "[m] {M} needed way more beef"],
 hate:["^NOT ONE BIG MAN GOT TO HIT ANYBODY",
  "show was all flips and headlocks. where’s the meat",
  "watched the whole thing and nobody over 250. what are we doing"],
 hateM:["[own,m] they booked {F} like a midcard nobody tonight. {he:F} {is:F} 300 pounds of potential",
  "[own,m] they had {F} on the card and wasted {him:F}. criminal",
  "[two] {A} vs {B} and nobody even threw a chop. soft"],
 ign:["no big men on tv tonight. not one",
  "zero hoss fights. zero",
  "where did all the big boys go. did they get cut",
  "entire show was guys who weigh as much as my leg",
  "^NO MEAT ON THE CARD. UNWATCHABLE"],
 sw:["{OT} had the big boys tonight. went there",
  "switched to {OT}. bigger guys over there",
  "[*meat] {OT} put all their big lads in one match. obviously i watched that"],
 swM:["{OT} had {OM}. two big men. easy choice",
  "watched {OM} on {OT}. you could hear the chops through the screen",
  "[meat] {OT} ran {OM}. all meat. had to be there"],
 swin:["left {OT}. nobody over 220 pounds over there",
  "{OT} was all little guys. came here for the meat"],
 swinI:["{OT} had zero big men. zero. switched",
  "nobody big on {OT} tonight. came here"],
 swinM:["left {OT} for {M}. heavy. good",
  "came from {OT} for {M}. worth every pound"]},};
const XR_SAY={
 big:["Boss, we’re trending. Top five in the country.","Mentions are through the roof. Clips are doing big numbers everywhere.",
  "Best night online we’ve had. Sentiment’s almost all positive.","Every clip we posted is past a million views. People want more of this.",
  "The timeline’s ours tonight. Even the people who usually dunk on us are posting clips."],
 good:["Good night online, boss. Mostly positive, a few complaints.","Replies are solid. Engagement’s up on last week.",
  "Clips are moving and nobody’s dunking on us. That’s a win.","Good night. A couple of crowds want more, but the overall read is positive."],
 mixed:["Mixed timeline tonight. We held the room, barely.","Some love, some complaints. Normal week.",
  "Split reaction. Half the replies are hyped, half are quote-tweet essays.","Decent buzz. A couple of crowds are restless. Here’s what they’re saying."],
 bad:["Rough night in the replies, boss.","We lost people tonight, and they’re telling everyone why.",
  "We’re getting ratioed on our own posts.","Sentiment’s negative across the board. Here’s the damage."],
 awful:["Boss, it’s bad. Worst reaction we’ve had.","The timeline’s turned on us. We’re the punchline tonight.",
  "There’s already a meme about tonight. It’s everywhere."],
 rbig:["{TH} had a big night online. Their clips are everywhere.","Credit where it’s due: {TH}’s timeline is happy tonight.",
  "{TH} is trending. Their crowd is all in.","{TH}’s replies are all positive. We need to answer that."],
 rmixed:["{TH}’s mentions are lukewarm. Half their crowds want more.","{TH}’s timeline is a mixed bag. Some of their hardcore fans are restless, and restless fans wander.",
  "Middling night for {TH}. There’s an opening there.","{TH}’s fans are posting, but nobody’s excited. That’s a soft spot."],
 rbad:["{TH} is getting cooked online.","{TH}’s replies are brutal tonight.",
  "{TH}’s fans are miserable, and miserable fans go looking for a new show.","{TH}’s timeline is a mess. Their own fans are dunking on them."]};
const XR_ADD={ppv:["Pay-per-view numbers are always louder.","Big show, big timeline.","Everything’s louder on a pay-per-view."],
 lost:["And some of them watched {OT} instead. They’re posting about it.","A chunk of them flipped to {OT}, and they’re saying so."],
 won:["We also picked up some of {OT}’s fans tonight. They’re already posting.","A few of {OT}’s fans came over. They’re posting about it."]};
/* his "Next week" note: a lead-in in his voice, then the crowd’s tip (r.nx). The tip is advice to the GM ("Give them…",
   "Their match needs…"), so a lead names the crowd it’s about rather than quoting them */
const XR_LEAD={tech:["About the Technical Purists:","For the workrate crowd:","My note on the Purists:"],
 blood:["About the Bloodhounds:","For the blood crowd:","My note on the Bloodhounds:"],
 flip:["About the Flippy fans:","For the high-flyer crowd:","My note on the Flippy fans:"],
 chaos:["About the Chaos Fiends:","For the run-in crowd:","My note on the Chaos Fiends:"],
 beef:["About the Meatheads:","For the big-man crowd:","My note on the Meatheads:"],
 cas:["About the casuals:","For the casual crowd:","My note on the casuals:"]};
const XR_OFF=["Your call, boss.","","","",""];
const XR_SEEN_MAX=160;
/* v560: All Stars games swap X Redditino for Fax Hotlineo and the timeline for calls to the 1-900 hotline (era90.js sets
   window.XR90). Everything below reads its lines through xrSk(), so the two never mix: the hotline keeps its own seen list. */
const xrAS=()=>!!(window.XR90&&typeof asOn==='function'&&asOn());
function xrSk(){return xrAS()?window.XR90:{P:XR_POSTS,H:XR_HANDLES,SAY:XR_SAY,ADD:XR_ADD,LEAD:XR_LEAD,OFF:XR_OFF,seen:'xrSeen'}}
window.xrSk=xrSk;window.xrAS=xrAS;
function xrRand(l){return l[Math.floor(Math.random()*l.length)]}
function xrStars(s){const f=Math.floor(s+1e-9),r=s-f;return f+(r>=.74?'¾':r>=.49?'½':r>=.24?'¼':'')}
/* v586: pronouns per name: m he/him/his, f she/her/her, t (a team, or unknown) they/them/their, with the verb that goes with it */
const XR_PRO={m:{he:'he',him:'him',his:'his',s:'s',is:'is',was:'was',has:'has'},f:{he:'she',him:'her',his:'her',s:'s',is:'is',was:'was',has:'has'},
 t:{he:'they',him:'them',his:'their',s:'',is:'are',was:'were',has:'have'}};
/* fill a template; null when a token can't be filled. {he:A} {him:B} {his:W} {He:A} {s:A} {is:A} {was:A} {has:A} follow that name */
function xrFill(t,c){let ok=true;const out=t.replace(/\{(?:(he|him|his|He|His|s|is|was|has):)?(A|B|M|ST|OT|OM|SH|TH|W|L|X|I|F|T|SP|guys|Guys)\}/g,(m,pr,k)=>{
  if(pr){const g=c.g&&c.g[k];if(!g||c[k]==null){ok=false;return ''}const w=(XR_PRO[g]||XR_PRO.t)[pr.toLowerCase()];return pr[0]==='H'?w[0].toUpperCase()+w.slice(1):w}
  const v=c[k];if(v==null||v===''){ok=false;return ''}return k==='Guys'?v[0].toUpperCase()+v.slice(1):v});return ok?out:null}
/* v586: a post can open with [tags]: every tag must be true of what happened, ! negates one, and * reads the whole night instead
   of the crowd's own segment. Segment tags: m (a match) p (a promo) own (one of this crowd's own wrestlers is in it, named {F}) two (exactly two names) duo (one-on-one) tag (a team in it) multi
   w (a winner) cl (clean finish, no run-in) scr (heel shenanigans, DQ or count-out) cheat dq co up (upset) ri (run-in) ric (run-in
   cost the match) inj (someone got hurt) title tc (new champion) ret (champion retained) stip (any stipulation) bld (a bloody
   stipulation) wpn (a weapons stipulation) cage lad tbl sub me (main event) hi (4★+) lo (under 3★) five (4¾★+) ab / bel (over /
   under what this crowd expects) heat (a real feud). Night tags (*): ppv bld wpn cage lad tbl stip multi tagm ri ric scr cl title
   tc inj heat promo hi lo fem allf allm sq meat beef. v642 segment tags: sq (a squash) meat (three or more wrestlers, all Beefy). v1228, both kinds: mm (booked as a Meat Madness;
   a line that uses the name needs it). */
function xrTags(t,f){const m=/^\[([^\]]*)\]\s*/.exec(t);if(!m)return t;
 return m[1].split(/[\s,]+/).filter(Boolean).every(k=>{const n=k[0]==='!';const key=n?k.slice(1):k;return n?!f[key]:!!f[key]})?t.slice(m[0].length):null}
const XR_STIPN=k=>typeof STIPS!=='undefined'&&STIPS[k]?STIPS[k].n.replace(/^"|"$/g,''):'';
/* the tokens and facts for one crowd's segment (b = its brief, r.ms[g]) on a night whose facts are xs */
function xrCtx(b,mt,xs,ex){const c={M:mt||null,g:{}},f={};xs=xs||{};for(const k in xs)f['*'+k]=xs[k];
 if(b){const sn=b.sn||[],sg=b.sg||[];c.A=sn[0]||null;c.B=sn[1]||null;c.g.A=sg[0]||'t';c.g.B=sg[1]||'t';if(b.st)c.ST=xrStars(b.st);
  const on=(k,v)=>{if(v)f[k]=1};const pr=b.k==='promo';on('p',pr);on('m',!pr);on('two',sn.length===2);if(b.f){c.F=b.f[0];c.g.F=b.f[1];f.own=1}
  if(!pr){on('duo',sn.length===2&&sg.length===2&&!sg.includes('t'));on('tag',sg.includes('t'));on('multi',sn.length>2||(typeof FB_MULTI!=='undefined'&&FB_MULTI[b.type]));
   const fin=b.fin||'';on('cl',fin==='clean'&&!b.ric);on('scr',['cheat','dq','co'].includes(fin));on(fin==='upset'?'up':fin,fin&&fin!=='clean');on('ri',b.ri);on('ric',b.ric);
   if(b.w!=null&&sn[b.w]){f.w=1;c.W=sn[b.w];c.g.W=sg[b.w]||'t';if(sn.length===2){c.L=sn[1-b.w];c.g.L=sg[1-b.w]||'t'}}
   on('title',b.title);on('tc',b.tc);on('ret',b.title&&!b.tc&&f.w&&!f.scr);if(b.tn)c.T=b.tn;
   const st=b.stip||'std';on('stip',st!=='std');on('bld',FB_BLD.includes(st));on('wpn',FB_WPN.includes(st));on('cage',st==='cage'||st==='bng');on('lad',st==='ladder');on('tbl',st==='tables');on('sub',st==='sub');on('sq',b.type==='squash');on('meat',b.meat);on('mm',b.mm);
   if(st!=='std')c.SP=XR_STIPN(st)||null;
   if(b.inj&&b.inj.length){f.inj=1;c.I=b.inj[0][0];c.g.I=b.inj[0][1]}if(b.rx){c.X=b.rx[0];c.g.X=b.rx[1]}on('heat',(b.h||0)>=FEUD_PAY)}
  on('me',b.me);on('hi',b.st>=4+MB_SHIFT);on('lo',b.st<3+MB_SHIFT);on('five',b.st>=4.75);if(b.x!=null){on('ab',b.st>=b.x);on('bel',b.st<b.x)}}
 /* "guys" only when it is all men: women on an all-women card, people otherwise */
 c.guys=xs.allm?'guys':xs.allf?'women':'people';
 Object.assign(c,ex||{});return {c,f}}
/* one post from a crowd's bank (or the first bank that can fill it), skipping recent ones */
function xrPick(g,banks,cf,used){const K=xrSk(),sk=K.seen;S[sk]=S[sk]||[];const seen=S[sk];const c=cf.c,f=cf.f;
 for(const bk of banks){const l=(K.P[g]&&K.P[g][bk])||[];const fill=l.map((t,i)=>{const u=xrTags(t,f);return {id:g+'.'+bk+'.'+i,x:u==null?null:xrFill(u,c)}}).filter(p=>p.x&&!used.has(p.id));if(!fill.length)continue;
  const fresh=fill.filter(p=>!seen.includes(p.id));const p=fresh.length?xrRand(fresh):fill.sort((a,b)=>seen.indexOf(a.id)-seen.indexOf(b.id))[0];
  used.add(p.id);seen.push(p.id);if(seen.length>XR_SEEN_MAX)seen.splice(0,seen.length-XR_SEEN_MAX);
  let x=p.x;if(x[0]==='^')x=x.slice(1).toUpperCase();if(g==='cas'&&!K.keepCase)x=x.toLowerCase();return x}
 return null}
function xrNm(k){return k&&typeof nameOf==='function'?nameOf(k):''}
function xrNum(n){n=Math.max(1,Math.round(n));return n<1000?String(n):(n/1000).toFixed(n<10000?1:0).replace(/\.0$/,'')+'K'}
/* the timeline for one booker's night. own: you (Next week note, your-show voice) or someone else's tab */
function xrBuild(o,br,own){const r=o.fb[br];const ot=(()=>{const k=Object.keys(o.fb||{}).find(k=>k!==br);return k?(typeof nameOf==='function'?nameOf(k):''):''})();
 const sh=o.title||'';const used=new Set(),hs=new Set();const posts=[];
 const d=g=>Math.round((r.after[g]||0)-(r.before[g]||0));
 const ctx=g=>xrCtx(r.ms&&r.ms[g],r.mt&&r.mt[g],r.xs,{OT:ot||null,SH:sh||null});
 const H=xrSk().H;const handle=g=>{const l=H[g].filter(h=>!hs.has(h));const h=xrRand(l.length?l:H[g]);hs.add(h);return h};
 const add=(g,banks,w)=>{const x=xrPick(g,banks,ctx(g),used);if(x)posts.push({g,h:handle(g),x,w})};
 FB_G.forEach(g=>{const v=fbVd(r,g)[0],D=d(g),c=ctx(g).c,M=!!c.A;const w=Math.abs(D)+1;
  if(g==='cas'){if(v==='Hooked'||v==='Big draw'){const y=(r.wy&&r.wy.cas)||'';const k=/feud|stor/i.test(y)?'story':/star power|favorite stars|their kind of stars/i.test(y)?'stars':/title/i.test(y)?'titles':/match types/i.test(y)?'spec':'love';add(g,M?[k,'loveM','love']:[k,'love'],w)}
   else if(v==='Watching')add(g,['meh'],w*.6);else if(v==='Tuned out'){const y=(r.wy&&r.wy.cas)||'';const n=(y.match(/needed (.*)/)||[])[1]||'';
    const k=/up to your usual/.test(y)?'hateQ':/star power/.test(y)?'hateS':/^bigger stars/.test(n)?'hateS':/^a hot feud/.test(n)?'hateF':/^a title/.test(n)?'hateT':/^a big match type/.test(n)?'hateX':'hate';add(g,k==='hate'?['hate']:[k,'hate'],w)}return}
  const nx=(r.nx&&r.nx[g])||'';
  if(v==='Loved it')add(g,M?['loveM','love']:['love'],w);
  else if(v==='Wanted more')add(g,M?['mehM','meh']:['meh'],w*.8);
  else if(v==='Watching')add(g,['look','meh'],w*.6);
  else if(v==='Let down')add(g,g==='tech'&&/run-in/.test(nx)?['runin','hateM','hate']:g==='tech'&&/clean finish/.test(nx)?['screw','hateM','hate']:M?['hateM','hate']:['hate'],w*1.1);
  else if(v==='Ignored')add(g,['ign'],w)});
 /* the loudest crowd gets a second post on a big night */
 const top=FB_G.slice().sort((a,b)=>Math.abs(d(b))-Math.abs(d(a)))[0];if(top&&Math.abs(d(top))>=5000){const v=fbVd(r,top)[1];const c=ctx(top).c,M=!!c.A;add(top,v==='good'?(top==='cas'?['love','stars']:M?['loveM','love']:['love']):top==='cas'?['hate']:fbVd(r,top)[0]==='Ignored'?['ign']:M?['hateM','hate','meh']:['hate','meh'],Math.abs(d(top))*.7)}
 /* fans who switched shows. v517: each post names the show they actually went to or came from, and says only what that
    show's own result for that crowd shows: the segment that fed them, why casuals took to it, or that it had nothing for them */
 const sw=r.sw||{};let lost=0,won=0;const others=Object.keys(o.fb||{}).filter(k=>k!==br);
 const otFor=(g,d)=>others.filter(k=>((o.fb[k].sw||{})[g]||0)*d>0).sort((a,b)=>((o.fb[b].sw||{})[g]-(o.fb[a].sw||{})[g])*d)[0]||others[0];
 const casK=y=>/feud/i.test(y)?'F':/star power|favorite stars|kind of stars/i.test(y)?'S':/title/i.test(y)?'T':/match type/i.test(y)?'X':/better show|strong show|up to your usual/i.test(y)?'Q':'';
 const casOut=y=>{const n=(y.match(/needed (.*)/)||[])[1]||'';return /up to your usual/.test(y)?'Q':/star power/.test(y)||/^bigger stars/.test(n)?'S':/^a hot feud/.test(n)?'F':/^a title/.test(n)?'T':/^a big match type/.test(n)?'X':''};
 FB_G.forEach(g=>{const n=sw[g]||0;if(Math.abs(n)<1000||!others.length)return;const k=otFor(g,n<0?1:-1),r2=o.fb[k]||{};
  /* v586: fans who left talk about what the other show actually aired ({A}, {W}… and the tags read that show's segment and night);
     fans who came over talk about yours */
  const OMn=r2.ms&&r2.ms[g]&&r2.mt&&r2.mt[g]||null;const cf=n<0?xrCtx(r2.ms&&r2.ms[g],OMn,r2.xs,{OT:xrNm(k)||null,OM:OMn,SH:sh||null}):xrCtx(r.ms&&r.ms[g],r.mt&&r.mt[g],r.xs,{OT:xrNm(k)||null,OM:OMn,SH:sh||null});
  const c=n<0?Object.assign({},cf.c,{M:null}):cf.c;const vd2=r2.vd&&r2.vd[g],y2=(r2.wy&&r2.wy[g])||'';
  let banks;
  if(n<0){if(g==='cas'){const x=FB_VD[vd2]==='good'?casK(y2):'';banks=x?['sw'+x,'sw']:['sw']}else banks=c.OM?['swM','sw']:['sw']}
  else{if(g==='cas'){const x=FB_VD[vd2]==='bad'?casOut(y2):'';banks=x?['swin'+x,'swin']:['swin']}else banks=vd2==='Ignored'?['swinI']:c.M?['swinM','swin']:['swin']}
  const x=xrPick(g,banks,{c,f:cf.f},used);if(x){posts.push({g,h:handle(g),x,w:Math.abs(n)*(n<0?1.5:1.2)});n<0?lost++:won++}});
 const otL=others.slice().sort((a,b)=>FB_G.reduce((s,g)=>s+((o.fb[b].sw||{})[g]||0)-((o.fb[a].sw||{})[g]||0),0))[0];
 const otW=others.slice().sort((a,b)=>FB_G.reduce((s,g)=>s+((o.fb[a].sw||{})[g]||0)-((o.fb[b].sw||{})[g]||0),0))[0];
 posts.sort((a,b)=>b.w-a.w);/* the first three you see come from different crowds when they can */
 const first=[];posts.forEach(p=>{if(first.length<3&&!first.some(q=>q.g===p.g))first.push(p)});const list=first.concat(posts.filter(p=>!first.includes(p))).slice(0,7);
 /* likes and reposts follow how many fans moved */
 let t=1;const call=xrAS();list.forEach(p=>{const lk=Math.max(40,p.w*(.2+Math.random()*.4));p.m=[xrNum(lk),xrNum(lk*(.08+Math.random()*.16))];p.t=t+'m';t+=1+Math.floor(Math.random()*3);
  /* the hotline: which line rang and how long they stayed on (bigger crowd moves, longer calls) */
  if(call){p.c=1;const sec=Math.round(Math.min(560,25+Math.sqrt(p.w)*2.2+Math.random()*50));p.m=[Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')];p.t='Line '+(1+Math.floor(Math.random()*6))}
  delete p.w});
 const tot=FB_G.reduce((a,g)=>a+d(g),0);const c0={OT:ot||'the other show',TH:typeof nameOf==='function'?nameOf(br):'Their show'};
 const tier=own?(tot>=15000?'big':tot>=4000?'good':tot>=-2000?'mixed':tot>=-10000?'bad':'awful'):(tot>=8000?'rbig':tot>=0?'rmixed':'rbad');
 const K=xrSk();let say=xrFill(xrRand(K.SAY[tier]),c0);
 if(own&&ot&&lost&&Math.random()<.7)say+=' '+xrFill(xrRand(K.ADD.lost),Object.assign({},c0,{OT:xrNm(otL)}));else if(own&&ot&&won&&Math.random()<.7)say+=' '+xrFill(xrRand(K.ADD.won),Object.assign({},c0,{OT:xrNm(otW)}));else if(o.ppv&&Math.random()<.5)say+=' '+xrRand(K.ADD.ppv);
 /* the Next week note: the crowd that lost you the most fans, never one that was happy (as the old Next time tip) */
 let note=null;if(own&&r.nx){const g=FB_G.filter(g=>d(g)<=-100&&r.nx[g]&&FB_VD[r.vd&&r.vd[g]]!=='good').sort((a,b)=>d(a)-d(b))[0];
  if(g)note={g,t:(xrRand(K.LEAD[g])+' '+r.nx[g]+' '+xrRand(K.OFF)).trim()}}
 return {say,posts:list,note,tier,as:K.seen!=='xrSeen'?1:0}}
/* the timeline, built the first time it's shown and kept on the result */
/* v622: in an online league the timeline is kept on this phone (keyed by league, week, show and side), not on the shared
   result: every phone opening the results picked its own posts and saved them to the league at the same moment, and those
   saves collided ("Someone else got there first") and refreshed everyone's screen. A timeline an older save already
   carries is still used. */
const XR_LOC={};
function xrLocKey(o,br,own){try{if(typeof ON!=='function'||!ON()||typeof LMP==='undefined'||!LMP)return null;const b=typeof canonKey==='function'?canonKey(br):br;
 /* the show's own crowd numbers identify the result (a result carries no week of its own) */
 const r=o.fb[br],t=JSON.stringify([r.before,r.after]);let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;
 return `tksim_xr_${LMP.code}_${b}_${own?1:0}_${(h>>>0).toString(36)}`}catch(e){return null}}
/* only the most recent timelines are kept on the phone */
function xrLocPut(lk,v){try{localStorage.setItem(lk,JSON.stringify(v));let ix=[];try{ix=JSON.parse(localStorage.getItem('tksim_xr_idx')||'[]')}catch(e){}
 ix=ix.filter(x=>x!==lk).concat(lk);while(ix.length>24)localStorage.removeItem(ix.shift());localStorage.setItem('tksim_xr_idx',JSON.stringify(ix))}catch(e){}}
function xrFeed(o,br,own){const r=o&&o.fb&&o.fb[br];if(!r||!r.before||!r.after)return null;const k=own?'xr':'xro';
 if(r[k])return r[k];
 const lk=xrLocKey(o,br,own);
 if(lk){if(XR_LOC[lk])return XR_LOC[lk];try{const v=JSON.parse(localStorage.getItem(lk)||'null');if(v)return XR_LOC[lk]=v}catch(e){}
  try{const v=XR_LOC[lk]=xrBuild(o,br,own);xrLocPut(lk,v);xrSeenKeep();if(typeof saveLocal==='function')saveLocal();return v}catch(e){console.warn('xr feed',e);return null}}
 try{r[k]=xrBuild(o,br,own);if(typeof save==='function')save()}catch(e){console.warn('xr feed',e);return null}return r[k]}
/* In a league the timeline is built on each phone without a league save (every phone writing during the reveal collided), so the
   recently used posts only reach the league with this GM's next save — and a league update from another GM in between replaced
   them with the older copy. This phone keeps its own copy and folds it back in whenever a league update loads. */
function xrSeenLk(){return typeof LMP!=='undefined'&&LMP&&LMP.code?'tksim_xrseen_'+LMP.code+'_'+LMP.me:null}
function xrSeenKeep(){const k=xrSeenLk();if(!k||!S)return;try{localStorage.setItem(k,JSON.stringify({xrSeen:S.xrSeen||[],faxSeen:S.faxSeen||[]}))}catch(e){}}
function xrSeenFold(){const k=xrSeenLk();if(!k||!S||typeof ON!=='function'||!ON())return;let loc=null;try{loc=JSON.parse(localStorage.getItem(k)||'null')}catch(e){}if(!loc)return;
 ['xrSeen','faxSeen'].forEach(f=>{const l=Array.isArray(loc[f])?loc[f]:[];if(!l.length)return;const g=Array.isArray(S[f])?S[f]:[];
  const m=g.filter(x=>!l.includes(x)).concat(l);S[f]=m.slice(-XR_SEEN_MAX)})}
hookStep('mpLoad','xrfeed.js',{after(){try{xrSeenFold()}catch(e){console.warn('xr seen',e)}}});
function xrPostHtml(p,i){if(p.c)return xrCallHtml(p,i);return `<div class="xrq" style="--fgc:${FG_C[p.g]}"><div class="xrqh">${fgIc(p.g)}<span class="xrqn">${esc(p.h)}</span><span class="xrqg">${esc(FG_N[p.g])}</span><em>${p.t||''}</em></div><div class="xrqt">${esc(p.x)}</div>${p.m?`<div class="xrqm"><span>♥ <b>${p.m[0]}</b></span><span>↻ <b>${p.m[1]}</b></span></div>`:''}</div>`}
/* how X Redditino looks reading tonight's timeline: always from your side, so a rival's big night is bad news */
const XR_MOOD={big:'hype',good:'win',mixed:'meh',bad:'mad',awful:'panic',rbig:'mad',rmixed:'meh',rbad:'win'};
/* at: the fade-in attribute from the reveal (empty when shown instantly). own: your show (with the Next week note) */
function xrFeedHtml(o,br,own,at,who){const F=xrFeed(o,br,own);if(!F)return '';const vis=F.posts.slice(0,3),rest=F.posts.slice(3);
 const fx=!!F.as,mood=XR_MOOD[F.tier];
 return `<div class="xrf${fx?' xrfax':''}"${at||''}><div class="xrfh"><span class="xrav${mood?' xrm':''}" aria-hidden="true">${mood?`<img src="${staffPic((fx?'fax-':'xr-')+mood+'.webp')}" alt="">`:''}</span><div><b>${fx?'Fax Hotlineo':'X Redditino'}</b><small>Head of PR · ${fx?(own?'on the 1-900 hotline':'listening in on '+esc(who||'their')+'’s hotline'):own?'reading the timeline':'reading '+esc(who||'their')+'’s timeline'}</small></div></div>
 <div class="xrsay">“${esc(F.say)}”</div>${F.posts.length?`<div class="xrps">${vis.map(xrPostHtml).join('')}${rest.length?`<details class="xrmore"><summary>${rest.length} more ${fx?'call':'post'}${rest.length>1?'s':''}</summary>${rest.map(xrPostHtml).join('')}</details>`:''}</div>`:''}
 ${F.note?`<div class="xrnote"><b>Next week · ${fgLbl(F.note.g)}</b><span>${esc(F.note.t)}</span></div>`:''}</div>`}
/* v560: a call to the 1-900 hotline (All Stars): who called, from where, which line, and how long the call ran */
function xrCallHtml(p){return `<div class="xrq xrcall" style="--fgc:${FG_C[p.g]}"><div class="xrqh">${fgIc(p.g)}<span class="xrqn">${esc(p.h)}</span><span class="xrqg">${esc(FG_N[p.g])}</span><em>${esc(p.t||'')}</em></div><div class="xrqt">“${esc(p.x)}”</div>${p.m?`<div class="xrqm"><span>☎ <b>${esc(p.m[0])}</b> on the line</span><span>$1.99 a minute</span></div>`:''}</div>`}
Object.assign(window,{xrFeed,xrFeedHtml,XR_POSTS});
(function(){const c=document.createElement('style');c.textContent=`
.xrf{margin:10px 0 2px;background:#111114;box-shadow:inset 0 0 0 1px var(--line);position:relative;text-align:left}
.xrf::before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,var(--gold),var(--red) 60%,transparent)}
.xrfh{display:flex;align-items:center;gap:10px;padding:12px 12px 7px}
.xrav{flex:none;width:40px;height:54px;border-radius:3px;background:url(x-redditino.webp) 53% 1%/290% auto no-repeat,#111 var(--cardbg) center/cover;box-shadow:inset 0 0 0 1px #3a3b42,0 3px 8px rgba(0,0,0,.55)}
.xrav.xrm{width:92px;height:92px;background:#111 var(--cardbg) center/cover;overflow:hidden;position:relative}
.xrav.xrm img{position:absolute;left:0;right:0;bottom:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%}
.srcrowd.in .xrav.xrm img{animation:xrPop .35s .15s ease-out both}
@keyframes xrPop{from{transform:translateY(10px);opacity:0}to{transform:none;opacity:1}}
.xrfh div{display:flex;flex-direction:column;min-width:0}
.xrfh b{font:900 italic 17px/1.05 'BC',sans-serif;text-transform:uppercase;letter-spacing:.02em;color:var(--text)}
.xrfh small{font:700 10.5px/1.3 'BC',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xrsay{margin:0 12px 10px;font-style:italic;font-size:15px;line-height:1.4;color:var(--text)}
.xrps{border-top:1px solid var(--line)}
.xrq{position:relative;padding:9px 12px 8px 15px;border-bottom:1px solid var(--line)}
.xrq::before{content:"";position:absolute;left:0;top:9px;bottom:9px;width:3px;background:var(--fgc)}
.xrqh{display:flex;align-items:center;gap:6px;min-width:0;font-size:13px}
.xrqh .fgi{width:14px;height:14px;flex:none;color:var(--fgc);stroke:var(--fgc)}
.xrqh .fgi.fgpx{stroke:none}
.xrqn{font-weight:700;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.xrqg{font:700 10px/1 'BC',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--fgc);white-space:nowrap}
.xrqh em{margin-left:auto;font-style:normal;color:var(--mut);font-size:12px;white-space:nowrap}
.xrqt{font-size:15px;line-height:1.38;margin-top:3px;color:#ece8df;overflow-wrap:anywhere}
.xrqm{display:flex;gap:14px;margin-top:4px;font-size:12px;color:var(--mut)}.xrqm b{font-weight:600;color:#cfcac0}
details.xrmore>summary{list-style:none;cursor:pointer;padding:9px 12px;color:var(--gold2);font:800 italic 13px 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase}
details.xrmore>summary::-webkit-details-marker{display:none}details.xrmore>summary::after{content:' ▾'}details.xrmore[open]>summary::after{content:' ▴'}
details.xrmore[open]>summary{border-bottom:1px solid var(--line)}
.xrnote{display:flex;flex-direction:column;gap:3px;padding:10px 12px 12px;background:#17171b}
.xrnote b{font:900 italic 12px/1.4 'BC',sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--gold2)}.xrnote b .fgi{width:13px;height:13px}
.xrnote span{font-size:14px;line-height:1.4;color:var(--text)}
.srcrowd.in .xrf{opacity:0;animation:srcrIn .3s ease-out forwards}.srcrowd.now .xrf{animation:none!important;opacity:1!important}
.card .xrf{margin:0}
.xrfax .xrav.xrm img{object-fit:cover;object-position:50% 30%}
.xrfax::before{background:linear-gradient(90deg,#ff2bb4,#00c8d8 60%,transparent)}
.xrcall .xrqt{font-style:italic}`;document.head.appendChild(c)})();
