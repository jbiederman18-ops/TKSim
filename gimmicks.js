/* Tony Khan Simulator — deeply silly gimmick prospects.
   Now and then the scouting board turns up one of these. Each has a bio and its own promo
   opener and lines (p), which only come up when that wrestler is involved. Everything else (training, feuds, titles)
   works like any other prospect. Entries marked old:1 are retired: they no longer turn up for scouting or pitches, but
   wrestlers who already have them keep their lines. pal links two gimmicks that click as partners. Fields: k key · n name · g M/F · st style · al face/heel · tier · bio · ring/mic/pop
   stat nudges · p {t, ch}. */
'use strict';
const GIMMICKS=[
{k:'mime',n:'Silence the Mime',g:'M',st:'sh',al:'h',tier:'bluechip',mic:-15,pop:6,bio:"Has not spoken a word since 2011. Communicates exclusively through an invisible box.",
 p:{t:"{A} walks to the ring, picks up the microphone, and stares at it. For a long time.",ch:[
  {key:1,t:"Perform an entire promo in total silence",s:'pop',d:.15,p:4},
  {t:"Mime crying about how misunderstood they are",s:'pop',d:.05,p:3}]}},
{k:'actor',old:1,n:'Famous Actor Chad Brightwell',g:'M',st:'sh',al:'h',tier:'prospect',mic:8,bio:"Insists he's a household-name Hollywood star. Nobody has seen any of his movies. Neither has IMDb.",
 p:{t:"{A} walks out in sunglasses and a bathrobe, signing autographs nobody asked for.",ch:[
  {key:1,t:"Recite the plot of his 'upcoming blockbuster'",s:'mic',d:.1,p:3},
  {t:"Thank the Academy",s:'mic',d:.05,p:2}]}},
{k:'teacher',old:1,n:'Substitute Teacher Ms. Pembrook',g:'F',st:'te',al:'h',tier:'prospect',mic:6,bio:"Takes attendance before every match. Will not start until everyone in the arena is seated and quiet.",
 p:{t:"{A} walks to the ring with a clipboard and begins taking attendance.",ch:[
  {key:1,t:"Mark the entire front row absent",s:'mic',d:.05,p:3},
  {t:"Announce that there will be a test on Friday",s:'mic',d:.1,p:2}]}},
{k:'trophy',old:1,n:'The Human Participation Trophy',g:'M',st:'br',al:'f',tier:'prospect',pop:8,bio:"Has never won a match. Gets a trophy after every single one anyway. The fans adore him for it.",
 p:{t:"{A} comes out clutching a shelf full of trophies to thunderous applause.",ch:[
  {key:1,t:"Thank every opponent who ever beat them",s:'pop',d:.05,p:4},
  {t:"Promise that someday they'll win one for real",s:'mic',d:.1,p:3}]}},
{k:'posh',old:1,n:'Sir Reginald Crumpet III',g:'M',st:'te',al:'h',tier:'bluechip',mic:6,bio:"Arrives by horse-drawn carriage. Wrestles with his pinky extended. Believes the ring is 'rather common'.",
 p:{t:"A trumpet fanfare plays. {A} is carried to the ring on a velvet chair.",ch:[
  {key:1,t:"Refer to the crowd as 'the peasantry'",s:'mic',d:.05,p:3},
  {t:"Challenge anyone to a duel, pistols optional",s:'mic',d:.1,p:2}]}},
{k:'hr',old:1,n:'Brenda from HR',g:'F',st:'pw',al:'h',tier:'prospect',ring:4,bio:"Files a formal complaint against every opponent. Has a disturbing number of forms.",
 p:{t:"{A} walks out with a stack of forms and a lanyard.",ch:[
  {key:1,t:"Read the locker room's complaints aloud",s:'mic',d:.1,p:3},
  {t:"Announce a mandatory team-building exercise",s:'mic',d:.05,p:2}]}},
{k:'doll',old:1,n:'The Haunted Victorian Doll',g:'F',st:'fl',al:'h',tier:'bluechip',pop:6,bio:"Found in an attic in 1893. Never blinks. The lights flicker whenever she wins.",
 p:{t:"A music box plays. {A} is wheeled to the ring in a glass case.",ch:[
  {key:1,t:"Say nothing and let the music box play",s:'pop',d:.1,p:4},
  {t:"Whisper a name from the locker room",s:'mic',d:.1,p:3}]}},
{k:'pirate',old:1,n:'Captain Seagull',g:'M',st:'br',al:'f',tier:'prospect',pop:5,bio:"A fearsome pirate who is afraid of water, boats and, to a lesser degree, seagulls.",
 p:{t:"{A} swaggers out in full pirate gear and immediately gets seasick on the ramp.",ch:[
  {key:1,t:"Promise to lead the fans to buried treasure",s:'mic',d:.1,p:3},
  {t:"Lead the crowd in a sea shanty",s:'pop',d:.05,p:3}]}},
{k:'vamp',old:1,n:'Discount Dracula',g:'M',st:'sh',al:'h',tier:'prospect',bio:"An ancient creature of the night who is scared of the dark, allergic to garlic and deeply in debt.",
 p:{t:"The lights go out. {A} asks, quite urgently, for them to be turned back on.",ch:[
  {key:1,t:"Declare that the night belongs to him",s:'mic',d:.1,p:3},
  {t:"Hypnotise a fan in the front row",s:'luck',d:.1,p:3}]}},
{k:'grandma',old:1,n:'Grandma Knuckles',g:'F',st:'br',al:'f',tier:'prospect',ring:-2,pop:10,bio:"Seventy-two years old. Undefeated at bingo. Has hit more people with a purse than anyone alive.",
 p:{t:"{A} slowly makes her way down the ramp with a walker, which she then throws at the ring.",ch:[
  {key:1,t:"Tell the locker room they're all too soft",s:'mic',d:.1,p:4},
  {t:"Pinch the ring announcer's cheek",s:'pop',d:0,p:3}]}},
{k:'influencer',old:1,n:"Like & Subscribe Kayleigh",g:'F',st:'sh',al:'h',tier:'prospect',mic:5,bio:"Films every match on a ring light attached to her head. Four million followers. Nine of them are real.",
 p:{t:"{A} livestreams her entrance, narrating to her followers.",ch:[
  {key:1,t:"Remind everyone to like and subscribe",s:'mic',d:.05,p:3},
  {t:"Announce a new merch drop",s:'pop',d:.1,p:2}]}},
{k:'cop',old:1,n:'Mall Cop Marv',g:'M',st:'pw',al:'f',tier:'prospect',bio:"Takes mall security extremely seriously. Rides a Segway to the ring. Has never made an arrest.",
 p:{t:"{A} rides a Segway down the ramp at a stately four miles an hour.",ch:[
  {key:1,t:"Remind the fans that running is not allowed",s:'mic',d:.05,p:3},
  {t:"Check everyone's bags for outside snacks",s:'pop',d:.1,p:2}]}},
{k:'nap',old:1,n:'Mister Nap',g:'M',st:'te',al:'f',tier:'bluechip',mic:-5,bio:"The most talented technical wrestler of his generation. Falls asleep in rest holds. Sometimes in his own.",
 p:{t:"{A} walks out in pajamas holding a pillow.",ch:[
  {key:1,t:"Try to cut a promo before dozing off",s:'mic',d:.15,p:3},
  {t:"Tuck in the front row",s:'pop',d:.05,p:3}]}},
{k:'weather',old:1,n:'Stormy Pete, Channel 7 Weather',g:'M',st:'sh',al:'f',tier:'prospect',mic:8,bio:"Delivers a full forecast before every match. Has never once been right.",
 p:{t:"{A} walks out holding a clicker and gestures at an imaginary weather map.",ch:[
  {key:1,t:"Deliver the five-day forecast",s:'mic',d:.1,p:3},
  {t:"Issue a severe storm warning for his opponents",s:'mic',d:.1,p:3}]}},
{k:'box',old:1,n:'The Box',g:'M',st:'pw',al:'h',tier:'bluechip',ring:4,mic:-15,bio:"A cardboard box that walks to the ring. Nobody knows who is inside. The contract was signed with a crayon.",
 p:{t:"A large cardboard box is placed in the ring. It has a mic taped to the side.",ch:[
  {key:1,t:"Stay completely silent",s:'pop',d:.1,p:4},
  {t:"A small hand emerges and waves",s:'luck',d:.05,p:3}]}},
{k:'chef',old:1,n:'Chef Remy Flambé',g:'M',st:'sh',al:'h',tier:'prospect',bio:"Classically trained. Cooks a three-course meal at ringside during his matches. Nobody is allowed to eat it.",
 p:{t:"{A} wheels a kitchen station down the ramp and lights a pan on fire.",ch:[
  {key:1,t:"Call the fans' taste in food 'pedestrian'",s:'mic',d:.05,p:3},
  {t:"Eat the entire meal in front of the crowd",s:'luck',d:0,p:2}]}},
{k:'spell',old:1,n:'Two-Time Spelling Bee Champion Priya Anand',g:'F',st:'te',al:'f',tier:'bluechip',mic:4,bio:"Spells the name of every move before she does it. The referee is required to confirm the spelling.",
 p:{t:"{A} walks out holding a dictionary and a trophy from 2009.",ch:[
  {key:1,t:"Spell out the name of her next opponent — slowly",s:'mic',d:.1,p:3},
  {t:"Correct the crowd's signs",s:'pop',d:.05,p:2}]}},
{k:'chiro',old:1,n:'The Unlicensed Chiropractor',g:'M',st:'te',al:'h',tier:'prospect',bio:"Cracks backs. Nobody asked. His diploma is written on a napkin.",
 p:{t:"{A} walks out with a portable massage table and a stack of business cards.",ch:[
  {key:1,t:"Offer the front row a free adjustment",s:'mic',d:.1,p:3},
  {t:"Announce that he's now accepting insurance",s:'mic',d:.05,p:2}]}},
{k:'pigeon',old:1,n:'Lord Pigeon',g:'M',st:'fl',al:'h',tier:'prospect',pop:5,bio:"Claims to command every pigeon in the city. Has one pigeon. Its name is Gerald.",
 p:{t:"{A} walks out with a pigeon on his shoulder and demands silence for Gerald.",ch:[
  {key:1,t:"Explain the pigeon hierarchy",s:'mic',d:.1,p:3},
  {t:"Threaten the city's statues",s:'mic',d:.05,p:2}]}},
{k:'karaoke',old:1,n:'Karaoke Katie',g:'F',st:'sh',al:'f',tier:'prospect',mic:6,pop:6,bio:"Sings her own entrance music, live, badly, every single time. The crowd sings along anyway.",
 p:{t:"{A} comes out singing her own theme, badly, and the crowd sings louder than her.",ch:[
  {key:1,t:"Hand the mic to a fan for a duet",s:'pop',d:.05,p:4},
  {t:"Dedicate a song to her next opponent",s:'mic',d:.1,p:3}]}},
{k:'timeshare',n:'Timeshare Terry',g:'M',st:'br',al:'h',tier:'prospect',mic:6,bio:"Won't wrestle anyone until they've sat through a ninety-minute presentation. There is a free buffet.",
 p:{t:"{A} sets up a small folding table in the ring with a bowl of mints.",ch:[
  {key:1,t:"Pitch the crowd a 'limited-time opportunity'",s:'mic',d:.1,p:3},
  {t:"Offer the locker room a free weekend getaway",s:'mic',d:.05,p:2}]}},
{k:'jeff',old:1,n:'Jeff',g:'M',st:'te',al:'f',tier:'gen',mic:-12,pop:-4,bio:"Just Jeff. No gimmick. No catchphrase. No entrance music. Might be the most gifted wrestler in the world.",
 p:{t:"{A} walks to the ring in plain black trunks. There's no music.",ch:[
  {key:1,t:"Say 'Hi. I'm Jeff.'",s:'mic',d:.1,p:3},
  {end:1,t:"Do one perfect push-up and leave",s:'pop',d:.05,p:2}]}},
/* ---- v98: Josh's gimmick list ---- */
{k:'dblmeat',n:'"Double Meat" Popeye Mulligan',g:'M',st:'pw',al:'f',tier:'prospect',pop:4,bio:"Orders everything double meat. Sandwiches, burritos, salads. Nobody has ever told him no.",
 p:{t:"{A} walks out holding a sandwich so tall he needs both hands.",ch:[
  {key:1,t:"Demand double meat on everything — the card, the show, the title",s:'mic',d:.1,p:3},
  {t:"Hand out sliders to the front row",s:'pop',d:.05,p:2}]}},
{k:'seger1',n:'"Against the Wind" Dan Bath',g:'M',st:'br',al:'f',tier:'prospect',pal:'seger2',bio:"Charges to the ring every week, somehow always into a headwind — even indoors. Best friends with \"Hollywood Nights\" Bob Arlington.",
 p:{t:"{A} walks out slowly, hair blowing back from a box fan someone set at the top of the ramp.",ch:[
  {key:1,t:"Talk about every mile he ran to get here",s:'mic',d:.1,p:3},
  {t:"Call out for Bob Arlington",s:'pop',d:.05,p:2}]}},
{k:'seger2',n:'"Hollywood Nights" Bob Arlington',g:'M',st:'sh',al:'f',tier:'prospect',mic:4,pal:'seger1',bio:"Spent one weekend in Hollywood in 1987. Has not stopped talking about it. Best friends with \"Against the Wind\" Dan Bath.",
 p:{t:"{A} rolls into the arena in a convertible with the top down.",ch:[
  {key:1,t:"Tell the story of that one Hollywood night",s:'mic',d:.1,p:3},
  {t:"Sign headshots of himself for the front row",s:'pop',d:.05,p:2}]}},
{k:'predator',n:'The Sexual Predator',g:'M',st:'sh',al:'h',tier:'prospect',pop:3,bio:"Loved the movie Predator so much he started wrestling dressed as the creature. Then one day he caught his reflection and realized he's kind of sexy. Changed his name accordingly.",
 p:{t:"{A} walks out in the full creature mask, then slowly peels it off and shakes out his hair.",ch:[
  {key:1,t:"Explain his journey from movie superfan to heartthrob",s:'mic',d:.1,p:3},
  {end:1,t:"Flex, blow a kiss to the hard camera, and leave",s:'pop',d:.05,p:2}]}},
{k:'minotaur',n:'Pat Minotaur',g:'M',st:'pw',al:'h',tier:'prospect',ring:2,bio:"Half man, half bull, all Pat. Lives in a labyrinth (a two-bedroom in Delaware with a very confusing floor plan).",
 p:{t:"{A} snorts into the microphone for a full thirty seconds.",ch:[
  {key:1,t:"Challenge any hero brave enough to enter the labyrinth",s:'mic',d:.1,p:3},
  {t:"Get the crowd waving red towels",s:'pop',d:.05,p:2}]}},
{k:'priest',n:'"The Catholic Priest" Saul Lebowitz',g:'M',st:'te',al:'f',tier:'prospect',bio:"Insists he is a Catholic priest. Has never once explained the name. The locker room stopped asking years ago.",
 p:{t:"{A} walks to the ring swinging incense. The smoke alarm considers its options.",ch:[
  {key:1,t:"Deliver a sermon on the sin of cheating",s:'mic',d:.1,p:3},
  {t:"Take one question about the name",s:'luck',d:.1,p:2}]}},
{k:'deppcuz',n:"Johnny Depp's Cousin",g:'M',st:'sh',al:'h',tier:'prospect',mic:3,bio:"Says he's Johnny Depp's cousin. Can't name a single other family member. Brings it up constantly.",
 p:{t:"{A} holds up a blurry photo of the back of someone's head.",ch:[
  {key:1,t:"Insist that's definitely his cousin",s:'mic',d:.1,p:3},
  {t:"Name-drop every movie he can think of",s:'mic',d:.05,p:2}]}},
{k:'bakula',n:'Scott Bakula',g:'M',st:'te',al:'f',tier:'prospect',bio:"Not that Scott Bakula. No relation. Gets asked about it every single day and has made his peace with it.",
 p:{t:"{A} starts every promo the same way: \"Not that one.\"",ch:[
  {key:1,t:"Explain, once and for all, that he is not the actor",s:'mic',d:.1,p:3},
  {t:"Give in and sign the autograph",s:'pop',d:.05,p:2}]}},
{k:'butternuts',n:'Francis Butternuts',g:'M',st:'fl',al:'f',tier:'prospect',bio:"Grew up on the family squash farm. Proud of the name. Will fight anyone who laughs at it.",
 p:{t:"{A} holds up a framed family crest featuring a single butternut squash.",ch:[
  {key:1,t:"Give a heartfelt speech about family pride",s:'mic',d:.1,p:3},
  {t:"Hand out squash to the front row",s:'pop',d:.05,p:2}]}},
{k:'asapgreg',n:'ASAP Greg',g:'M',st:'fl',al:'h',tier:'prospect',bio:"Everything is urgent. Every email is high priority. Every match should have ended five minutes ago.",
 p:{t:"{A} jogs to the ring, already mid-sentence.",ch:[
  {key:1,t:"Deliver the whole promo in eleven seconds",s:'mic',d:.1,p:3},
  {end:'ok g',t:"Mark the segment URGENT and leave",s:'pop',d:.05,p:2}]}},
{k:'beefsteak',n:'Beefsteak Tony',g:'M',st:'br',al:'f',tier:'prospect',pop:3,bio:"A big man with a big appetite and a bigger family. Every cousin is in the front row, and every cousin is named Tony.",
 p:{t:"{A} comes out with a steak on a fork and a napkin tucked into his singlet.",ch:[
  {key:1,t:"Introduce every Tony in the front row",s:'mic',d:.1,p:3},
  {t:"Challenge the whole locker room to an eating contest",s:'mic',d:.05,p:2}]}},
{k:'wingspan',n:'"Wingspan" Hawk Barnaby',g:'M',st:'fl',al:'f',tier:'bluechip',ring:2,bio:"Arm span of a small aircraft. Will tell you the exact measurement in centimeters, then inches, then hawks.",
 p:{t:"{A} stretches his arms across the entire ring for his entrance pose.",ch:[
  {key:1,t:"Announce his exact wingspan to a hushed crowd",s:'mic',d:.1,p:3},
  {t:"High-five the entire front row in one sweep",s:'pop',d:.05,p:2}]}},
{k:'bubbler',n:'Dave "The Bubbbler" Sandoval',g:'M',st:'pw',al:'f',tier:'prospect',bio:"Wisconsin's own. Refuses to call it a water fountain. Will fight you about it. (Yes, three b's. Don't ask.)",
 p:{t:"{A} wheels a drinking fountain to the ring on a dolly.",ch:[
  {key:1,t:"Explain, at length, why it's called a bubbler",s:'mic',d:.1,p:3},
  {t:"Offer the front row a drink",s:'pop',d:.05,p:2}]}},
{k:'finewine',n:'"Fine Wine" Whitney Cheese',g:'F',st:'te',al:'f',tier:'bluechip',mic:4,bio:"Only gets better with age. Pairs well with any opponent. Brings a charcuterie board to every match.",
 p:{t:"{A} arrives with a cheese board and her own sommelier.",ch:[
  {key:1,t:"Describe her next opponent like a disappointing wine",s:'mic',d:.1,p:3},
  {t:"Share the cheese board with the front row",s:'pop',d:.05,p:2}]}},
{k:'apollo',n:'"Apollo 11" Michael Collins',g:'M',st:'te',al:'f',tier:'prospect',bio:"Named for the astronaut who flew Apollo 11 and stayed with the ship while the other two walked on the Moon. Same energy: always reliable, never in the photo.",
 p:{t:"{A} walks out in a vintage flight suit to a ten-second countdown.",ch:[
  {key:1,t:"Give a stirring speech about the unsung heroes",s:'mic',d:.1,p:3},
  {t:"Salute the crowd and let them do the rest",s:'pop',d:.05,p:2}]}},
{k:'tiger',n:'Tony "The Gay" Tiger',g:'M',st:'sh',al:'f',tier:'bluechip',pop:6,mic:4,bio:"Out, proud and GRRREAT. Has the best entrance in the company and an unbeatable breakfast routine.",
 p:{t:"{A} arrives to a rainbow-lit entrance, carrying a bowl of cereal.",ch:[
  {key:1,t:"Tell the crowd to start every day like a champion",s:'mic',d:.1,p:3},
  {t:"Toss mini cereal boxes into the crowd",s:'pop',d:.05,p:2}]}},
{k:'turbo',n:'Todd N Turbo',g:'M',st:'fl',al:'f',tier:'prospect',pop:4,bio:"Comes out to \"Thunderstruck\" by AC/DC every single week, no matter what it costs. It costs a lot.",
 p:{t:"That opening guitar riff hits, and {A} sprints to the ring.",ch:[
  {key:1,t:"Get the whole building chanting along",s:'pop',d:.1,p:3},
  {t:"Explain what the 'N' stands for",s:'mic',d:.05,p:2}]}},
{k:'hughandshake',n:"Dustin \"I Don't Know if I'm Supposed to Hug or Shake Hands with This Girl I Met Once Before\" Howard",g:'M',st:'te',al:'f',tier:'prospect',bio:"Socially paralyzed. Longest nickname in wrestling. The ring announcer needs a water break halfway through it.",
 p:{t:"The ring announcer starts {A}'s full nickname. Two minutes later, he's still going.",ch:[
  {key:1,t:"Thank the announcer, wave, then also try to shake his hand",s:'pop',d:.1,p:3},
  {t:"Tell the story of the girl he met once before",s:'mic',d:.05,p:2}]}},
{k:'binoculars',n:'"Looks Good from Here" Brian Binoculars',g:'M',st:'sh',al:'h',tier:'prospect',bio:"Watches every match through binoculars. From inside the ring. Including his own.",
 p:{t:"{A} surveys the crowd through binoculars for a very long time.",ch:[
  {key:1,t:"Rate the crowd from a distance",s:'mic',d:.1,p:3},
  {t:"Spot someone in the upper deck and wave",s:'pop',d:.05,p:2}]}},
{k:'kraken',n:'Mick "The Kraken" McKraken',g:'M',st:'pw',al:'h',tier:'bluechip',ring:2,bio:"Rises from the deep every Wednesday night. Says he has eight limbs (the other four are 'emotional'). Smells faintly of low tide.",
 p:{t:"Fog floods the ramp. {A} emerges from it, dripping.",ch:[
  {key:1,t:"Threaten to drag the whole roster to the depths",s:'mic',d:.1,p:3},
  {t:"Squirt the front row with 'ink' (it's water)",s:'pop',d:.05,p:2}]}},
{k:'samurai',n:'"No Gimmicks Needed" Steve the Samurai',g:'M',st:'te',al:'h',tier:'gen',mic:-4,bio:"Full armor. Foam katana. Battle flag. A gong. Insists he has no gimmick and is just a regular guy named Steve.",
 p:{t:"A gong sounds as {A} walks out in full samurai armor.",ch:[
  {key:1,t:"Insist he has no gimmick",s:'mic',d:.1,p:3},
  {t:"Meditate in the center of the ring",s:'pop',d:.05,p:2}]}},
{k:'cuba3',n:'Cuba Gooding the Third',g:'M',st:'sh',al:'f',tier:'prospect',pop:3,bio:"Insists the name is a proud family tradition. Will not say where 'the Second' is. Extremely confident about all of it.",
 p:{t:"{A} comes out in a tuxedo, clutching a trophy he will not explain.",ch:[
  {key:1,t:"Give an acceptance speech for an award nobody gave him",s:'mic',d:.1,p:3},
  {t:"Ask the crowd to show him some love",s:'pop',d:.05,p:2}]}},
{k:'cooldad',n:'"Cool Dad" Don Crenshaw',g:'M',st:'br',al:'f',tier:'prospect',pop:3,bio:"Grills in the parking lot before every show. Calls everyone 'champ'. Wears his sunglasses on the back of his head.",
 p:{t:"{A} walks out in cargo shorts, holding grill tongs.",ch:[
  {key:1,t:"Tell the crowd a dad joke",s:'mic',d:.1,p:3},
  {t:"Toss hot dogs off the grill to the crowd",s:'pop',d:.05,p:2}]}},
{k:'volkoff',n:'Nickleback Volkoff',g:'M',st:'pw',al:'h',tier:'prospect',mic:3,bio:"Before every match he demands the crowd stand in silence while he sings an entire Nickelback song. They have never once done it.",
 p:{t:"{A} demands the crowd rise 'for the anthem.'",ch:[
  {key:1,t:"Sing the whole song",s:'mic',d:.1,p:3},
  {t:"Insult the town's taste in music",s:'mic',d:.05,p:2}]}},
{k:'boomer',n:'Boomer Scarborough',g:'M',st:'br',al:'h',tier:'prospect',bio:"Believes any problem can be solved with a firm handshake and a printed résumé. Owns a landline. Is 26.",
 p:{t:"{A} reads his promo off a printed sheet in a plastic sleeve.",ch:[
  {key:1,t:"Complain about the price of everything",s:'mic',d:.1,p:3},
  {t:"Hand out business cards",s:'pop',d:.05,p:2}]}},
{k:'keides',n:'Anthony Keides',g:'M',st:'fl',al:'f',tier:'prospect',ring:2,bio:"Wrestles shirtless, bouncing, upside down whenever possible. Spells his name differently and wants you to know it.",
 p:{t:"{A} bounces to the ring in a beanie and absolutely nothing else above the waist.",ch:[
  {key:1,t:"Spell his last name for the crowd",s:'mic',d:.1,p:3},
  {t:"Do a headstand on the turnbuckle",s:'pop',d:.05,p:2}]}},
{k:'mahogony',n:'"Hardwood" Rich Mahogony',g:'M',st:'sh',al:'h',tier:'bluechip',mic:5,bio:"Very important. Owns many leather-bound books. Everything he touches smells of rich hardwood.",
 p:{t:"{A} enters to smooth jazz, wearing a velvet smoking jacket.",ch:[
  {key:1,t:"Read a passage from one of his leather-bound books",s:'mic',d:.1,p:3},
  {t:"Tell the crowd they could never afford his furniture",s:'mic',d:.05,p:2}]}},
{k:'scoot',n:'Scoot Tatum',g:'M',st:'fl',al:'f',tier:'prospect',bio:"Arrives everywhere on a kick scooter. Everywhere. Including the top rope.",
 p:{t:"{A} scoots up the ramp, kicks off and glides all the way to the ring.",ch:[
  {key:1,t:"Challenge the locker room to a scooter race",s:'mic',d:.1,p:3},
  {t:"Give his scooter to a kid in the crowd",s:'pop',d:.05,p:2}]}}];
/* v154: known names from outside AEW/ROH/WWE — men from the 2026 PWI 500 (rank in the last field), women from the
   independent and joshi scenes (the 2026 Women's 250 isn't out yet). name|g|style|align|ring|mic|pop|pot(ignored)|board|from|org|pwi */
const KNOWN_RAW=`Leon Slater|M|fl|f|84|62|50|94|indie||TNA|29
Nic Nemeth|M|te|f|84|82|62|86|indie||TNA|40
Frankie Kazarian|M|te|h|80|80|50|82|indie||TNA|44
Mance Warner|M|br|f|74|80|46|80|indie||Indies|52
Mustafa Ali|M|fl|f|84|84|58|86|indie||Indies|55
EFFY|M|br|f|74|80|44|80|indie||GCW|72
Bear Bronson|M|pw|f|74|66|40|80|indie||Indies|87
Moose|M|pw|h|82|72|56|84|indie||TNA|94
Krule|M|pw|h|74|50|36|84|indie||GCW|96
1 Called Manders|M|br|f|76|70|40|84|indie||GCW|105
Matt Riddle|M|te|f|84|74|60|86|indie||MLW|106
Joey Janela|M|br|f|74|80|50|78|indie||GCW|109
Joshua Bishop|M|pw|f|72|58|34|84|indie||Indies|122
Kerry Morton|M|sh|h|72|70|38|84|indie||Indies|169
Trevor Lee|M|fl|h|80|62|40|84|indie||TNA|205
Eddie Edwards|M|te|f|80|66|48|82|indie||TNA|222
Gringo Loco|M|fl|f|76|50|30|80|indie||Indies|248
Alex Kane|M|pw|h|74|72|38|82|indie||MLW|287
Rich Swann|M|fl|f|76|66|44|78|indie||Indies|333
Daga|M|br|h|76|50|34|78|indie||Indies|400
Masha Slamovich|F|br|h|82|62|46|88|indie||TNA|
Steph De Lander|F|br|h|72|72|36|82|indie||Indies|
Jody Threat|F|br|f|72|62|34|82|indie||Indies|
Man Like DeReiss|M|fl|f|80|66|40|90|intl|uk|UK|60
Michael Oku|M|fl|f|82|62|40|92|intl|uk|RevPro|56
Luke Jacobs|M|pw|h|78|58|34|88|intl|uk|RevPro|117
Robbie X|M|fl|f|78|56|32|86|intl|uk|UK|210
Ricky Knight Jr.|M|br|h|74|66|32|84|intl|uk|UK|273
Kidd Bandit|F|fl|f|72|60|28|84|intl|uk|UK|
Session Moth Martina|F|sh|f|66|78|34|76|intl|uk|UK|
Yota Tsuji|M|pw|f|90|74|66|95|intl|jp|NJPW|7
Zack Sabre Jr.|M|te|h|92|74|68|94|intl|jp|NJPW|26
Yoshiki Inamura|M|pw|f|84|62|48|92|intl|jp|NOAH|31
KENTA|M|br|h|80|72|56|80|intl|jp|Japan|67
El Desperado|M|te|h|86|70|50|88|intl|jp|NJPW|73
Shota Umino|M|br|f|82|72|52|92|intl|jp|NJPW|89
Oleg Boltin|M|pw|f|80|50|40|90|intl|jp|NJPW|91
Yuya Uemura|M|te|f|80|60|42|90|intl|jp|Japan|97
Shingo Takagi|M|br|h|88|74|56|88|intl|jp|NJPW|103
Kenoh|M|br|h|84|72|46|86|intl|jp|Japan|156
Kaito Kiyomiya|M|te|f|86|66|50|90|intl|jp|NOAH|166
Saya Kamitani|F|fl|h|86|64|50|94|intl|jp|Japan|
Sareee|F|br|f|84|58|40|90|intl|jp|Japan|
Momo Watanabe|F|pw|h|80|60|40|86|intl|jp|Japan|
Starlight Kid|F|fl|h|80|62|40|90|intl|jp|Stardom|
AZM|F|fl|f|80|56|38|90|intl|jp|Stardom|
Miyu Yamashita|F|br|f|82|60|40|86|intl|jp|Japan|
Templario|M|pw|h|84|52|40|88|intl|mx|CMLL|68
Laredo Kid|M|fl|f|84|52|42|86|intl|mx|Mexico|77
Averno|M|te|h|78|62|40|78|intl|mx|CMLL|112
Atlantis Jr.|M|fl|f|84|56|46|90|intl|mx|CMLL|134
Titán|M|fl|f|84|50|42|88|intl|mx|CMLL|137
Volador Jr.|M|fl|h|84|56|48|86|intl|mx|CMLL|149
Galeno del Mal|M|br|h|76|50|34|80|intl|mx|CMLL|219
Bárbaro Cavernario|M|br|h|80|52|40|86|intl|mx|CMLL|290
Lady Flammer|F|fl|h|76|52|30|86|intl|mx|CMLL|
Zeuxis|F|br|h|74|56|30|80|intl|mx|CMLL|
Dalys|F|pw|h|72|52|30|80|intl|mx|CMLL|`;
