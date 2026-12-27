/* ===================== BATTLE FOR MEATOPIA: THE ROSTER =====================
   The third roster mode (S.sbs; "SBS" in the code, for Sturgeon Bay Slam, where the first of the cast came from): the characters, drawn in this game's pixel looks (looks.js). This file is
   the data and the small helpers other files ask; Create a wrestler (the main menu's) and the hooks are in sbsmode.js.
   One line per character: name|M or F|fan style|align|ring|mic|pop|starting trait|tagline (kept, but not shown for now)|look (keys and values from OPTS, looks.js).
   Stats are on the base game's curve: every stat keeps its order from Sturgeon Bay Slam and takes the values of the 2026
   roster's best, so ratings, prices and the draft cap work as they do there.
   ONE DIVISION: anyone can wrestle anyone for any title. In an SBS game everyone in S.w has g:'M' (the division every title
   is in) and a woman also has sx:'F', so each check that compares divisions just works. Read sexOf(w) for the person (pronouns,
   the drawing, the Men/Women filter) and w.g only for the division. sbsFix (sbsmode.js) keeps it so for everyone who joins later. */
const SBS_RAW=`
Greek Polanski|M|tech|f|90|70|94|story|Ancient Greek, as far as he knows|b:athletic s:tan h:curly hc:black f:beard g:toga c1:white c2:gold q:laurel x:frown eb:slant o:fist w:yes l:gold es:big ns:wedge j:square
The Man of 2 Holds|M|tech|h|97|55|78|subs|Two holds. Infinite confidence.|b:stocky s:tan k:lucha md:plain c1:red c2:gold g:singlet o:peace w:yes l:red es:narrow
Rudy, from Football|M|chaos|f|80|78|74|under|Just wants to get in the match|b:lean s:fair h:spiky hc:brown g:jersey c1:green c2:gold fp:under pc:black x:smile eb:worry es:big ns:red o:fists l:green
One Man|M|beef|f|87|55|66|iron|A whole stable in one corner|b:big s:fair h:bald f:stubble g:singlet c1:navy c2:white x:frown eb:slant ns:red j:heavy es:sleepy o:point w:yes l:blue
Terrible Towel|M|blood|h|76|82|70|dirty|Dry as a towel fresh off the rack|b:athletic s:deep h:flat hc:black f:stache g:tank c1:black c2:gold n:towel x:frown eb:slant es:narrow j:long o:fists w:yes l:gold
Rudy Giuliani|M|chaos|h|70|80|82|dirty|A technicality with a briefcase|b:lean s:fair h:thin hc:silver v:glasses g:suit c1:navy c2:red n:tie x:scowl eb:cock dt:folds j:long ns:big o:briefcase l:navy
Pissboy, P.H.D|M|tech|h|86|75|70|mouth|Doctor. Please use the title.|b:skinny s:brown h:prof hc:white f:walrus v:goggles g:apron c1:white c2:gold x:laugh eb:thick ns:red es:sleepy o:thumb w:yes l:lime
Mike “The Miz” Mizanin|M|chaos|h|90|90|93|show|Prime-time spotlight seeker|b:athletic s:fair h:spiky hc:brown v:shades g:vest c1:black c2:gold x:grin j:lantern eb:slant o:hips l:gold
Frost “Cold” Freeze|M|blood|f|91|70|88|hard|Freeze-ray enthusiast|b:athletic s:porcelain h:crop hc:white f:beard g:jacket c1:blue c2:white x:stern es:sleepy eb:cock e:ice o:raygun l:teal
Mandy Mouse|F|beef|f|88|80|80|mouse|Mouse-eared pocket powerhouse|b:strong s:brown h:bob hc:black g:singlet c1:pink c2:black m:heart q:mouse qc:black fp:mouse x:cheeky o:peace w:yes l:pink es:sleepy eb:slant j:jowly
Sweeps McKenzie|M|chaos|f|76|72|64|work|Blue-collar broom enthusiast|b:stocky s:fair h:short hc:black f:walrus g:overalls c1:blue c2:white q:cap qc:green x:stern eb:bushy es:sleepy j:lantern o:broom l:green ns:red
Turtle, From Entourage|M|chaos|h|74|70|72|heatm|Backstage VIP by association|b:round s:fair h:short hc:black f:heavy g:tee c1:green c2:black q:backcap qc:green n:gold x:smirk es:sleepy eb:worry j:round ns:big o:crossed l:gold
“Street Smart” John Smith|M|tech|h|88|78|90|ringg|Street safety, unsolicited|b:athletic s:fair h:crop hc:brown g:hoodie c1:black c2:red x:smirk es:side eb:cock ns:wedge j:square o:stop l:red
Katy “Space Taking” Perry|F|flip|f|82|94|86|dare|Grounded astronaut seeking a return flight|b:fit s:porcelain h:bob hc:black q:astro qc:white g:space c1:white c2:blue x:wink mk:shadow mc:blue lc:red es:cat eb:arch ns:button o:daisy l:blue
Cuba Gooding III|M|flip|f|86|85|80|crowd|Proud son, persistent name-dropper|b:stocky s:brown h:curly hc:black f:goatee g:robe c1:purple c2:gold x:laugh eb:cock ns:broad o:cash l:gold
Carl “Parallel” Parker|M|tech|h|92|60|72|suplex|Always taking the parallel route|b:athletic s:tan h:part hc:black f:stache g:singlet c1:blue c2:white pt:stripes x:smirk es:side eb:cock ns:wedge o:point w:yes l:blue
Maddox Hatter|M|chaos|h|85|88|74|heatm|Unhinged tea-party ringmaster|b:skinny s:porcelain h:waves hc:purple sk:blond hs:green q:plaidhat qc:maroon g:tux c1:maroon c2:grey n:bow x:cheeky es:sleepy eb:cock o:mug l:purple
Term Life Insurance Plan|M|tech|h|80|72|65|iron|Insurance salesman of doom|b:stocky s:brown h:part hc:black v:glasses g:suit c1:green c2:gold n:tie x:smile j:round ns:broad o:cash l:green
“Nasty Fucker” Charming Friendly|M|blood|h|88|84|83|dirty|Immaculate manners, awful intentions|b:athletic s:fair h:quiff hc:brown g:tux c1:pink c2:white n:bow x:grin es:sleepy eb:arch j:lantern ns:red o:thumb l:pink
Jaxxon “Twitter Fingers” Xander|M|flip|h|80|85|72|hilite|Terminally online provocateur|b:lean s:brown h:spiky hc:black f:soul g:hoodie c1:purple c2:teal x:smirk es:side eb:cock ns:broad o:phone l:purple
The Grinch Who Stole My Heart|M|chaos|f|83|88|80|crowd|Reformed holiday menace, heart three sizes too big|b:athletic s:fair h:ruff hc:green f:stubble g:jacket c1:green c2:red q:santa qc:red x:cheeky m:heart o:peace l:red es:sleepy eb:thick ns:wedge fp:hearts pc:red
Chad Kroeger|M|blood|h|82|86|90|bigm|Arena-rock wrestling frontman|b:athletic s:fair h:waves hc:blond f:goatee fc:brown g:cutoff c1:black c2:grey x:shout o:guitar l:gold es:sleepy eb:worry ns:wedge j:long
Freddie Flounder|M|flip|f|84|70|60|under|One-way flounder|b:stocky s:brown h:short hc:black g:tank c1:blue c2:teal pt:scales q:cap qc:teal n:fins x:smile es:sleepy o:thumb l:teal eb:thick ns:red j:jowly
Lemon Tart|F|flip|h|84|78|68|mouse|Sweet looks. Sour intentions.|b:fit s:fair h:undercut hc:blond g:jacket c1:gold c2:white q:lemon qc:gold x:smirk es:side eb:slant lc:coral ns:wedge dt:rosy o:hips l:lime
“Party Animal” Jesus H. Christ|M|chaos|f|86|95|86|crowd|Patron saint of the afterparty|b:athletic s:tan h:wave hc:brown f:beard g:toga c1:white c2:red q:halo qc:gold v:gold x:laugh o:cup l:gold ns:wedge eb:normal
“Funky Tunes and Attitude” David Guetta|M|flip|f|82|92|89|show|Dance-floor ring conductor|b:lean s:fair h:waves hc:silver f:beard v:shades q:phones qc:purple g:jacket c1:black c2:purple x:laugh ns:wedge o:ear l:purple
Smark Wahlberg|M|tech|h|90|70|74|ringg|Old-school workrate purist|b:athletic s:fair h:short hc:brown q:backcap qc:navy g:tee c1:navy c2:grey x:frown es:side eb:slant ns:red j:square o:book l:blue
The Local Tourist|M|chaos|f|80|75|58|under|Sightseer in his own hometown|b:lean s:tan h:short hc:black f:stache q:bucket qc:white v:binos g:shirt c1:orange c2:white pt:floral x:grin ns:red o:wave l:orange
“Fetching” Ted Turnsby|M|flip|h|87|80|74|heatm|Self-appointed most fetching man alive|b:athletic s:tan h:part hc:brown g:tux c1:white c2:black n:bow x:grin es:big eb:cock j:lantern ns:wedge o:rose l:gold
The Human Houseboat|M|beef|f|89|66|75|power|Looking for a permanent berth|b:round s:brown h:short hc:silver f:bushy q:peaked qc:white g:singlet c1:navy c2:white m:anchor x:wink eb:bushy ns:broad j:heavy o:flex1 w:yes l:blue
Holly “Pizza Pocket” Posey|F|beef|f|86|82|70|crowd|A whole meal in one pocket|b:round s:fair h:hightail hc:ginger g:tank c1:red c2:gold x:laugh dt:freckles es:big eb:slant j:round o:pocket w:yes l:red
“Politically Neutral” Ron Toledo|M|tech|h|84|65|64|work|Aggressively impartial ring bureaucrat|b:athletic s:fair h:part hc:silver f:walrus g:suit c1:grey c2:black n:tie x:stern es:sleepy eb:worry ns:red j:jowly o:book l:white
Cleats|M|flip|f|83|70|55|tag|Two halves, one set of laces|b:athletic s:deep h:twists hc:black f:goatee g:jersey c1:white c2:green fp:under pc:black x:grin es:sleepy eb:thick ns:broad o:hips w:yes l:green
Terry Pudding|M|beef|f|82|88|66|power|Custard-loving demolition expert|b:round s:fair h:curly hc:blond g:singlet c1:gold c2:brown q:pudding qc:gold x:laugh es:big eb:worry dt:rosy j:round ns:button o:fist w:yes l:gold
Liam Neesen|M|blood|f|84|78|84|hard|Fallen action star, spoiling for a fight|b:athletic s:fair h:part hc:silver g:shirt c1:black c2:grey x:frown es:narrow eb:slant dt:lines j:long ns:big o:phone l:red
The Tooth|M|beef|f|83|72|68|power|Molar powerhouse|b:giant s:tan h:mullet hc:brown f:beard g:overalls c1:white c2:teal q:tooth qc:white x:grin es:normal eb:slant ns:red j:square o:flex1 w:yes l:teal
A Dog That The Rules Don't Say Is Banned|M|chaos|f|74|98|80|crowd|One dog. Zero prohibitions.|b:athletic s:tan h:curly hc:brown f:boxed g:vest c1:brown c2:gold m:paw q:dogears qc:brown fp:dog x:cheeky o:book l:orange es:big eb:cock
“Perfect” Maria Bliederman|F|tech|f|93|88|92|show|Perfect in every way|b:fit s:fair h:wave hc:black g:robe c1:purple c2:gold q:crown qc:gold x:sweet lc:coral dt:rosy o:hips l:gold es:big eb:thin ns:button j:round
Ryan “Spanish-Soul” Clase|M|flip|f|88|82|83|hilite|Tall, long-haired and full of soul|ht:tall b:lean s:tan h:wave hc:brown f:stubble j:lantern g:shirt c1:red c2:black x:smirk o:rose l:red es:side eb:cock ns:wedge
Long Distance Lover Slarah|F|flip|f|88|70|82|dare|Half of the Thrüds, already halfway home|b:fit s:fair h:tail hc:brown g:top c1:green c2:white x:smile o:flex1 w:yes l:green es:big ns:button dt:rosy
Long Distance Lover Clonnor|M|beef|f|86|65|82|power|The other half, and most of the lumber|b:giant s:fair h:wave hc:brown f:bushy g:shirt c1:red c2:black pt:check x:stern o:crossed l:red es:squint eb:bushy ns:big
MLADZ|F|chaos|f|84|75|74|story|Throws pots. Throws people.|b:fit s:fair h:potter hc:brown g:apron c1:teal c2:white pt:clay x:smirk o:down l:orange es:side eb:thin dt:freckles ns:button
Fridge Cold|M|beef|h|84|60|74|work|Best kept at 37 degrees|b:big s:porcelain h:buzz hc:white g:fridge c1:white c2:grey x:stern es:heavy eb:none e:ice j:square ns:broad o:down l:teal
Kevin Windows|M|tech|f|88|62|70|work|Clear, streak-free technique|b:lean s:fair h:part hc:blond v:glasses g:tee c1:teal c2:white x:smile j:narrow ns:long o:squeegee w:yes l:teal
He-Carpet|M|beef|h|84|70|72|power|Wall to wall, coast to coast|b:big s:tan h:feathered hc:brown f:horse g:furcoat c1:orange c2:brown x:smirk eb:bushy es:sleepy ns:big j:jowly n:gold o:hips l:orange
She-Carpet|F|blood|h|88|72|74|hard|Shag carpet. Bare knuckles.|b:amazon s:tan h:feathered hc:brown g:toga c1:orange c2:brown pt:rug x:snarl mk:smoky mc:orange lc:red es:cat eb:slant ns:hook j:angular o:fists l:orange
Tax Evadin' Tim|M|chaos|h|78|78|70|dirty|Has never once been to this address|b:skinny s:fair h:short hc:black f:pencil q:fedora qc:brown g:trench c1:brown c2:black x:smirk es:side eb:cock ns:hook j:point o:cash l:lime
Macy “Met Gala” Stevens|F|flip|h|84|86|84|hilite|The theme was wrestling. She understood it.|b:slim s:deep h:crownbraid hc:black g:feather c1:pink c2:gold pt:sequins x:pout mk:shadow mc:pink lc:gold es:cat eb:arch dt:spot n:silver j:heart o:hips l:pink
“The Tennessee Titan” Rat Goldberg|M|beef|f|84|60|84|monster|Who's next? For the cheese?|b:giant s:fair h:bald f:goatee fc:black g:bare c1:navy c2:red q:mouse qc:grey fp:mouse pc:black x:snarl eb:slant es:deep j:heavy ns:red o:flex w:yes l:red hc:black
“Straighter than a Pencil” Duke Hamilton|M|tech|h|90|62|72|ringg|Never erased. Rarely sharpened.|b:skinny s:fair h:part hc:blond g:suit c1:navy c2:red n:tie v:glasses x:stern es:narrow eb:thin j:long ns:long o:down l:gold
“Shops at Brookstone” Harmon Heathersby|M|tech|h|86|65|68|iron|Brought a massage chair to a street fight|b:athletic s:fair h:part hc:brown v:up g:track c1:grey c2:navy x:smirk es:sleepy eb:arch j:lantern ns:wedge o:chair l:teal
Honestly Larry|M|chaos|h|76|90|78|mouth|Would he lie to you?|b:athletic s:tan h:quiff hc:brown f:stache g:suit c1:orange c2:gold pt:check n:tie x:grin es:wide eb:arch j:round ns:big dt:folds o:pray l:orange
Puts the Cart Before the Horse Peter|M|chaos|f|80|72|62|under|Already celebrating next week's win|b:lean s:fair h:mullet hc:ginger q:cowboy qc:brown g:overalls c1:brown c2:red n:gold x:tongue es:wide eb:arch dt:freckles ns:big j:long o:trophy l:orange
The Solicitor|M|tech|h|88|68|80|subs|Ignored the sign on your door|b:lean s:olive h:peak hc:black g:waist c1:black c2:red n:tie x:scowl es:deep eb:thin j:point ns:hook o:book l:red
Orthodontist Terry|M|blood|h|86|70|74|hard|This won't hurt him a bit|b:athletic s:fair h:part hc:blond v:goggles g:apron c1:white c2:teal pt:none x:crazy eb:cock es:wide j:lantern ns:wedge o:fists w:yes l:teal
“Paid Advertisement” Coke Dorito|M|flip|h|87|72|80|dare|This wrestler contains product placement|b:athletic s:tan h:mohawk hc:red g:jumpsuit c1:red c2:orange pt:checker q:none v:shades x:grin j:lantern n:silver o:thumb l:orange
Loud Lenny|M|beef|f|80|88|76|mouth|HE'S RIGHT HERE. HE CAN HEAR YOU.|b:stocky s:deep h:hightop hc:black f:boxed g:cutoff c1:orange c2:black x:shout es:big eb:slant ns:broad j:heavy o:megaphone l:orange
RICK|M|beef|f|84|55|68|power|RICK|b:big s:fair h:flat hc:brown f:none m:rick g:tee c1:white c2:black x:stern es:normal eb:mono j:square ns:broad o:down l:white
Plaster-Coated Perry|M|beef|f|82|68|66|iron|Medically cleared by nobody|b:big s:fair h:short hc:brown g:mummy c1:white c2:grey q:headband qc:white dt:plaster x:smile es:droop eb:worry j:round ns:broad o:thumb w:yes l:white
Liberty “Freedom-Lovin'” Bell|F|blood|f|87|80|84|bleed|One crack. Still rings.|b:amazon s:fair h:wave hc:blond g:hero c1:red c2:blue m:star fp:star pc:blue q:crown qc:gold z:yes x:shout lc:red eb:slant o:fist w:yes l:blue
Gerry Gerbil|M|flip|f|90|60|74|mouse|Trains exclusively on the wheel|b:lean s:fair h:crop hc:brown q:mouse qc:brown fp:mouse pc:brown g:tank c1:orange c2:white x:smile es:big eb:thick j:round ns:button o:fists w:yes l:orange
My Main Man Mark|M|beef|f|82|82|82|crowd|Everybody's main man|b:big s:brown h:short hc:black f:boxed q:backcap qc:red g:varsity c1:red c2:white x:grin es:big ns:broad j:round n:gold o:thumb l:red
Shame Brained Elrick|M|chaos|f|82|65|64|under|Remembers everything he's ever said|b:lean s:porcelain h:part hc:black g:hoodie c1:grey c2:black x:sad es:droop eb:worry dt:rosy j:narrow ns:long o:chin l:grey
Dick “Sam” Shly|M|tech|f|91|50|66|subs|Would rather not say|b:lean s:fair h:part hc:black q:flatcap qc:grey n:scarf g:turtle c1:navy c2:maroon x:pout es:side eb:worry dt:rosy j:narrow ns:button v:glasses o:turned l:navy
The Creator|M|chaos|h|83|92|91|story|Drew every last one of them|b:lean s:grey h:longcurl hc:white f:wizard g:robe c1:navy c2:gold pt:galaxy q:beret qc:black x:smirk es:deep eb:bushy ns:hook j:long e:ice o:bigpencil l:purple
Skeet Williams|M|flip|f|85|74|71|dare|Yells “pull” before every dive|b:lean s:tan h:curtains hc:brown f:stubble q:cap qc:orange v:shades g:vest c1:orange c2:brown pt:camo x:cheeky j:lantern ns:wedge o:point l:orange
“Respectful” Jugg Hunter|M|beef|f|83|79|67|power|Always asks the jug first|b:big s:fair h:mullet hc:ginger f:beard q:bucket qc:green g:shirt c1:green c2:brown pt:check x:smile es:big eb:worry dt:rosy ns:big j:round o:jug l:gold
Barnaby Jenkins|M|tech|f|82|58|57|iron|A perfectly normal man. Please stop asking.|b:skinny s:fair h:thin hc:brown v:glasses g:turtle c1:brown c2:grey x:smile es:wide eb:thin j:narrow ns:long o:wave l:white
IT'S DEEEEEEEEAN|M|chaos|f|78|95|79|mouth|The entrance runs longer than the match|b:athletic s:tan h:quiff hc:blond g:tux c1:gold c2:black pt:sequins n:bow x:shout es:big eb:arch j:lantern o:mic l:gold
Zaddy Zackarias|M|tech|h|86|89|85|show|Aged like wine. Priced like it too.|b:athletic s:olive h:quiff hc:silver f:boxed g:shirt c1:black c2:gold n:gold x:wink es:sleepy eb:cock j:lantern ns:wedge o:rose l:red
Three Minis in a Trenchcoat, But It's Actually One Guy Doing Amazing Acting|M|chaos|h|77|93|76|story|Nobody under there but him|b:athletic s:fair h:short hc:black f:handlebar q:fedora qc:brown g:minis c1:brown c2:black x:smirk es:side eb:cock ns:big j:round o:down l:gold
Squint Squiddems|M|tech|h|89|64|70|subs|Ten holds. All of them at once.|b:athletic s:purple h:bald f:tentacles fc:purple q:squid qc:purple g:singlet c1:navy c2:pink es:squint eb:none ns:slits x:stern o:crossed l:pink
The Crab|M|beef|f|85|52|77|subs|Wins sideways|b:stocky s:red h:bald q:eyestalks qc:red g:shell c1:red c2:orange x:frown es:narrow eb:none ns:slits j:heavy o:claws l:orange
“Lives in a Cereal Box” Cheery O|M|flip|f|81|76|63|crowd|Part of a complete wrestling show|b:lean s:brown h:curly hc:black g:cereal c1:gold c2:navy x:grin es:big eb:arch dt:rosy ns:button j:round o:thumb l:gold
Stillwaters Rundeep|M|tech|h|92|54|75|subs|Nobody has ever found the bottom|b:athletic s:blue h:wet hc:green q:earfins qc:teal g:jumpsuit c1:navy c2:teal pt:scales x:stern es:glow e:ice eb:thin ns:slits j:long o:turned l:teal
Jack “Smack” Hackett|M|blood|h|84|77|73|hard|Open hand. Closed case.|b:stocky s:fair h:flat hc:blond f:horse g:cutoff c1:red c2:black x:snarl es:squint eb:slant ns:broken j:square dt:shiner o:wave w:yes l:red
Hammond Eggers|M|beef|f|79|75|61|work|The finest ham-and-egger in the business|b:round s:fair h:short hc:brown f:stache q:chef g:apron c1:white c2:red x:laugh es:big dt:rosy ns:red j:jowly o:pan l:gold
The Futurist|M|tech|h|87|80|74|story|Has already watched this match|b:skinny s:olive h:peak hc:silver v:vision g:turtle c1:black c2:teal x:smirk eb:arch j:narrow ns:wedge n:silver o:crossed l:teal
All Heart Hart Hartley|M|flip|f|80|86|78|under|One heart. Uses all of it.|b:athletic s:brown h:twists hc:black f:soul g:jacket c1:pink c2:red pt:hearts q:headband qc:red fp:hearts pc:red x:laugh eb:worry ns:broad o:pray l:pink
“Legally Distinct” Mickeld Mouse|M|chaos|h|75|84|86|dirty|Please direct all questions to his lawyer|b:lean s:fair h:peak hc:black q:mouse qc:black fp:toon pc:black g:toon c1:red c2:black x:cheeky es:big eb:arch j:round o:hips l:gold
Cat from Cats (2019)|M|flip|h|83|87|66|hilite|The digital fur is still loading|b:lean s:orange h:ruff hc:ginger q:ears qc:orange fp:catface pc:white g:fursuit c1:orange c2:white x:smirk es:reptile e:green eb:thin j:narrow o:hips l:orange
Deckin Halls|M|beef|f|83|73|69|power|Fa la la la lights out|b:big s:fair h:short hc:brown f:bushy q:antlers qc:brown g:knit c1:red c2:green x:laugh es:big ns:red dt:rosy j:round o:fists l:red
The Long Way Down to a Cold Dark Place|M|blood|h|93|67|83|monster|You are already falling|b:giant s:void h:bald q:hood qc:black g:robe c1:black c2:purple pt:galaxy x:shock es:glow e:ice eb:none ns:slits o:down l:purple
Daragh McClodagh|M|blood|f|86|81|72|hard|Two fists and eleven cousins|b:stocky s:fair h:short hc:brown g:tee c1:green c2:blue x:smile o:down l:green
Heather on Earth|F|flip|f|88|77|80|crowd|A place on the top rope|b:fit s:fair h:longcurl hc:blond q:flowers qc:purple g:singlet c1:purple c2:white n:angel x:smile es:big eb:thin ns:button dt:rosy lc:pink o:wave l:purple
Liz(ard)|F|tech|h|87|66|71|subs|It's short for something|b:slim s:green h:bald q:crest qc:green fp:scaly pc:lime g:singlet c1:gold c2:green pt:snake x:fork es:reptile e:gold eb:none ns:slits j:point o:hips w:yes l:lime
Stephanie|F|blood|f|85|71|76|bleed|She has rabies. Her name is still Stephanie.|b:fit s:fair h:waves hc:blond g:top c1:teal c2:white m:heart x:foam es:wide eb:cock ns:button mk:tears o:flex1 w:yes l:teal
Helllga|F|beef|h|88|74|81|monster|Thrown out of three circles so far|b:amazon s:red h:braids hc:blond q:viking qc:grey n:batwings g:plate c1:black c2:red m:flame x:fangs es:reptile e:gold eb:slant ns:hook j:angular lc:black o:fist l:red
Jenn Knifer|F|blood|h|86|69|72|bleed|The sharpest one in any room|b:slim s:olive h:bangs hc:black sk:red g:biker c1:black c2:red x:smirk es:cat eb:slant ns:wedge mk:smoky mc:red lc:red j:heart o:knife l:red
A woman who is a furry, a maid, and a nun all at once.|F|chaos|f|91|92|95|show|She contains multitudes, and she vacuums them|b:fit s:porcelain h:bob hc:ginger q:habitears qc:black fp:catface pc:white g:maid c1:black c2:white m:cross x:smile es:big e:green eb:thin mk:liner lc:pink o:duster l:pink
Blorb Gorbins|F|chaos|f|76|62|64|crowd|Learned to wrestle from intercepted broadcasts|b:round s:green h:bald q:antennae qc:green g:jumpsuit c1:grey c2:purple x:smile es:three e:red eb:none ns:slits j:round o:peace l:lime
Maisy May, Private Eye|F|tech|f|89|83|73|story|She knows who did it, and with which chair|b:fit s:fair h:bob hc:brown q:fedora qc:brown g:trench c1:brown c2:white n:tie x:smirk es:side eb:cock ns:button lc:red j:heart o:glass l:gold
Red Queen|F|chaos|h|84|91|87|heatm|Off with their singlets!|b:strong s:porcelain h:wave hc:red q:crown qc:gold g:gown c1:red c2:white n:heartback x:smirk es:cat eb:arch mk:shadow mc:red lc:red j:heart o:point l:red
Porkpie|F|beef|f|82|63|65|power|Named after the hat|b:round s:pink h:pigtails hc:blond q:porkpie qc:black g:overalls c1:blue c2:red x:smile es:big eb:thin ns:snout dt:rosy j:round o:thumb l:pink
Very Greasy Jessica|F|flip|h|85|68|62|mouse|Nobody has ever kept hold of her|b:fit s:olive h:wet hc:black g:tank c1:grey c2:brown pt:splat x:cheeky es:sleepy eb:thick dt:grease ns:wedge lc:brown o:flex1 l:gold
“Eco Terrorist” Daisy Earthchild|F|blood|f|81|78|68|dare|Chained herself to the top rope|b:slim s:tan h:dreads hc:brown q:flowers qc:white g:battle c1:green c2:brown x:shout es:big eb:slant dt:freckles ns:button fp:under pc:green o:sign l:lime
The Zang|M|flip|f|87|89|81|hilite|What comes after the zing|b:lean s:olive h:liberty hc:purple g:jumpsuit c1:purple c2:gold pt:bolts v:gold x:grin eb:arch j:lantern ns:wedge o:rock l:gold
Chint Clamley|M|tech|f|87|56|69|iron|Has never once opened up to anybody|b:athletic s:fair h:bald f:horse fc:silver g:rash c1:navy c2:grey q:clam qc:grey x:stern es:squint eb:bushy j:square ns:broken dt:lines o:crossed l:teal hc:silver
Trukk Nutzz|M|beef|h|81|78|76|power|Swinging since the on-ramp|b:stocky s:fair h:mullet hc:brown f:handlebar g:cutoff c1:black c2:orange q:cap qc:red v:shades n:nuts x:cheeky j:heavy ns:red t:left o:hips w:yes l:orange
The Hogslapper|M|blood|f|85|71|74|hard|The hogs know what they did|b:round s:tan h:short hc:ginger f:chops g:overalls c1:blue c2:gold q:straw qc:gold dt:wheat x:stern es:squint eb:bushy j:square ns:broken o:wave w:yes l:gold
Goth Faze|F|chaos|h|83|82|79|story|It's been eleven years, Mom|b:slim s:porcelain h:side hc:black sk:purple g:corset c1:black c2:purple n:silver mk:smoky mc:purple lc:black x:pout es:sleepy eb:thin ns:button dt:nosering j:heart o:chin l:purple
A Sensual Nacho Experience|M|chaos|f|77|93|82|crowd|Best enjoyed slowly, and with a napkin|b:athletic s:olive h:curly hc:black f:pencil g:robe c1:orange c2:red q:nacho qc:orange n:gold x:wink es:sleepy eb:cock j:lantern ns:broad o:rose l:orange
Big Tobacco|M|beef|h|80|84|88|dirty|Maintains there is no evidence he did it|b:giant s:fair h:slick hc:silver f:none g:suit c1:brown c2:gold pt:pin n:tie q:fedora qc:brown dt:cigar x:smirk es:sleepy eb:bushy j:jowly ns:big o:wave l:orange
“Jenga” Joe Brunton|M|beef|f|83|64|71|iron|Do NOT touch the bottom row|b:big s:tan h:flat hc:brown f:boxed g:blocks c1:gold c2:white x:shock es:big eb:worry j:square ns:broad o:down l:gold
Skeevy Stevie|M|chaos|h|74|79|60|dirty|Knows a guy. Is the guy.|b:skinny s:olive h:thin hc:black f:pencil g:track c1:brown c2:gold n:gold v:glasses dt:grease x:cheeky es:side eb:arch j:point ns:hook o:point l:lime
Pretzel Twist|F|tech|f|91|63|72|subs|You'll both be stuck like this for a while|b:strong s:tan h:topknot hc:brown g:top c1:white c2:red n:pretzel x:smile es:cat eb:arch j:round ns:button dt:rosy lc:coral o:flex w:yes l:gold
The Burgerman|M|beef|f|84|75|80|crowd|Two all-beef fists|b:round s:tan h:bald f:goatee fc:brown g:apron c1:red c2:white q:burger qc:lime x:grin es:big eb:thick j:round ns:red dt:rosy o:fists w:yes l:gold
Shrimp n Eggs|M|flip|f|82|69|67|under|Breakfast. Or bait. Depends who's asking.|b:skinny s:pink h:bald q:shrimp qc:orange g:shell c1:orange c2:pink x:cheeky es:big eb:none ns:slits o:shrimpeggs l:orange
Brick Hardly|M|beef|f|86|53|75|power|Load-bearing|b:giant s:fair h:buzz hc:brown f:heavy g:singlet c1:red c2:grey pt:brick q:hardhat qc:gold x:stern es:heavy eb:thick j:square ns:broken o:flex w:yes l:red
Lil Gary|M|chaos|f|79|87|77|mouse|“Who said that?” “Down here.”|ht:short b:lean s:fair h:crop hc:brown f:stache g:suit c1:navy c2:red n:bow x:shout es:big eb:slant j:round ns:big o:fists l:blue
The Enzyme|F|tech|h|90|61|68|subs|Breaks everybody down eventually|b:fit s:green h:slick hc:green q:molecule qc:lime v:goggles g:jumpsuit c1:white c2:lime pt:cells x:smirk eb:thin j:point ns:wedge lc:none o:hips l:lime
“Red Light” Reggie Reynolds|M|flip|h|85|76|73|dare|Has never seen one he couldn't run|b:athletic s:brown h:short hc:black f:circle g:biker c1:red c2:white q:backcap qc:red v:shades x:laugh eb:cock j:lantern ns:broad o:wheel l:red
Sprain D'Ankle|M|tech|f|81|70|63|under|Day to day since the day he debuted|b:athletic s:brown h:short hc:black f:boxed g:tank c1:teal c2:white q:headband qc:white dt:plaster x:sad es:droop eb:worry ns:broad o:crutch l:teal
Moby “Dick” Richards|M|beef|h|85|62|83|monster|One man has been after him for years|b:giant s:porcelain h:bald f:long fc:white g:knit c1:navy c2:white q:whale qc:white x:frown es:narrow eb:bushy j:heavy ns:broken z:yes dt:lines o:crossed l:blue hc:white
Zip Rightly|M|flip|f|89|67|78|hilite|Already back in the locker room|b:lean s:deep h:cornrows hc:black g:track c1:lime c2:black v:shades x:smirk j:narrow ns:broad n:silver o:peace l:lime
Akira Kurosawa's The Seven Samurai|M|blood|f|94|83|93|story|207 minutes, and he uses every one|b:athletic s:grey h:topknot hc:black f:vandyke g:armor c1:black c2:white n:posse x:stern es:narrow eb:thick j:square ns:normal o:katana l:white
Breadnbutter|M|beef|f|85|74|77|work|Does the simple things, on both sides|b:stocky s:fair h:buzz hc:brown f:none g:oneshoulder c1:blue c2:white q:toast qc:brown x:smile es:big eb:thick j:round ns:button dt:rosy o:thumb w:yes l:gold
Q.S. Harvey Presents Daniel|M|chaos|h|75|96|84|mouth|Daniel does the talking. Harvey takes the bumps.|b:lean s:fair h:slick hc:black f:handlebar g:tux c1:red c2:black n:bow q:tophat qc:black x:smirk es:side eb:arch j:long ns:long dt:folds o:puppet l:red
“Fresh Out the Dryer” PJ Pants|M|flip|f|84|72|70|crowd|Still warm|b:lean s:tan h:curly hc:brown g:shirt c1:blue c2:white pt:stripes q:nightcap qc:blue x:smile es:sleepy eb:worry j:round ns:button dt:rosy o:mug l:blue
Lactose Tolerant|F|beef|f|86|73|69|power|Can. Does. Will again.|b:amazon s:fair h:braids hc:brown g:overalls c1:white c2:black pt:cow q:straw qc:gold n:none fp:milk x:smile es:big eb:thin ns:button dt:freckles j:round o:milk l:white
A Burlap Sack in the Shape of a Man|M|blood|h|83|51|72|hard|Nobody has asked what's in it|b:giant s:burlap h:bald g:burlap c1:brown c2:grey x:stitched es:buttons eb:none ns:slits j:jowly o:down l:orange
Roman Tassy|M|flip|h|86|90|85|show|Enemies to lovers to steel chairs|b:athletic s:fair h:wave hc:black sk:silver g:cape c1:purple c2:gold q:elf qc:gold n:silver x:smirk es:cat e:gold eb:slant j:lantern ns:wedge o:rose l:purple
Eczema|F|blood|h|82|66|65|heatm|Flares up when you least expect it|b:fit s:fair h:undercut hc:ginger g:rash c1:red c2:white pt:splat dt:patches x:snarl es:wide eb:slant ns:wedge j:angular lc:coral o:fists w:yes l:red
FantASStic Dan|M|chaos|f|78|88|74|crowd|Half hero. Half donkey. All Dan.|b:athletic s:fair h:short hc:brown g:hero c1:blue c2:red m:star q:donkey qc:grey x:grin es:big eb:arch j:lantern ns:big o:fist l:blue
Matt Matt|M|tech|f|88|57|62|iron|People walk all over him. On purpose.|b:athletic s:tan h:mullet hc:brown f:stache g:doormat c1:brown c2:gold x:smile es:sleepy eb:mono j:square ns:big o:thumb l:orange
Jeremy Tallglass|M|tech|f|89|77|79|ringg|A cool drink of something|ht:tall b:skinny s:brown h:short hc:black f:soul g:turtle c1:white c2:teal n:silver x:smirk es:sleepy eb:cock j:long ns:long o:tallglass l:teal
Eat Pray Hate Kill|F|blood|h|90|80|78|bleed|Halfway through her journey|b:slim s:tan h:potter hc:blond g:halter c1:white c2:red m:none pt:splat n:none x:crazy es:wide eb:arch ns:button j:heart t:right o:pray w:yes l:red
“Half-Cancelled” Jake Walker|M|chaos|h|79|85|80|heatm|Has apologized for exactly half of it|b:athletic s:fair h:mullet hc:blond f:stubble g:tank c1:white c2:black n:gold q:backcap qc:black x:frown es:side eb:worry dt:rosy j:lantern ns:wedge o:phone t:left l:pink
The Nastyman|M|blood|h|82|68|71|dirty|You'll smell the entrance first|b:round s:olive h:skullet hc:brown f:bushy g:cutoff c1:green c2:brown n:flies dt:grease x:tongue es:wide eb:mono j:jowly ns:red t:right o:down w:yes l:lime
Two Dicks|M|tech|h|87|79|75|tag|Private eyes. Both named Richard.|b:skinny s:fair h:short hc:brown f:stache g:trench c1:brown c2:navy n:twin q:fedora qc:brown x:stern es:side eb:thick j:square ns:big o:glass l:gold
Sandra|F|tech|h|95|74|89|suplex|Sandra|b:big s:fair h:lob hc:brown g:turtle c1:teal c2:gold n:gold v:glasses x:stern es:narrow eb:thin j:round ns:button lc:berry o:mug l:teal
A Single Sock|M|flip|f|80|60|73|under|The other one is still out there|b:skinny s:wool h:bald q:sock qc:white g:turtle c1:white c2:red pt:stripes x:tongue es:buttons eb:none ns:button j:round o:turned l:red
Wax Presidents|M|chaos|h|76|86|82|bigm|Four score and he's starting to run|b:athletic s:wax h:part hc:black f:lincoln g:waist c1:black c2:grey n:bow q:tophat qc:black x:frown es:deep eb:thick j:long ns:long o:peace l:gold
The Village Pope|M|chaos|f|81|92|87|show|Young man, there's a place you can go. It's Mass.|b:athletic s:tan h:short hc:black f:handlebar g:biker c1:black c2:gold n:crucifix q:mitre qc:white v:shades x:smile j:lantern ns:wedge o:crozier l:gold
Patrick McRib|M|beef|f|85|78|88|crowd|Back for a limited time only|b:round s:fair h:short hc:ginger f:lincoln g:suit c1:green c2:gold n:bow q:bowler qc:green fp:sauce x:grin es:big eb:thick dt:freckles ns:red j:round o:ribs l:orange
The Tiddly Wink Man|M|flip|f|84|73|62|dare|One flick and you're in the pot|b:skinny s:fair h:curly hc:silver f:pencil g:shirt c1:white c2:red pt:winks q:winkpot qc:blue x:wink es:big eb:arch dt:rosy ns:button j:round o:bigwink l:blue
Climt Beastwood|M|blood|h|92|79|89|hard|Do you feel lucky, prey?|b:athletic s:tan h:ruff hc:brown f:bushy fp:dog g:poncho c1:gold c2:black pt:gilded q:cowboy qc:brown dt:cigar x:snarl es:reptile e:gold eb:slant ns:broken j:square o:down l:gold
Toots Rudolph|M|flip|f|83|86|76|hilite|Toots his own horn. Lights his own way.|b:athletic s:brown h:bald f:soul fc:black g:suit c1:brown c2:red n:bow q:antlers qc:brown v:shades ns:beacon x:pout eb:thick j:round o:trumpet l:red
Bashful John|M|tech|f|87|52|64|under|Can't go while you're watching|b:lean s:porcelain h:part hc:brown f:none g:barrel c1:brown c2:white x:sad es:side eb:worry dt:rosy j:round ns:button o:down l:orange
Eileen Suplex|F|tech|f|93|75|81|suplex|She leans. You land.|b:amazon s:fair h:longcurl hc:brown g:overalls c1:blue c2:white q:bandana qc:red x:smirk es:side eb:cock ns:button dt:freckles lc:coral o:crossed w:yes l:blue
Turkish Delight|F|tech|h|88|85|83|subs|One bite and you'd sell out your siblings|b:fit s:pink h:longcurl hc:white q:tiara qc:gold g:gown c1:pink c2:white x:smirk es:cat eb:arch mk:shadow mc:purple lc:berry ns:button j:heart dt:spot o:rose l:pink
“Bed Wettin'” Barry Bonds|M|beef|h|85|63|87|power|Matures in thirty years. Hits you today.|b:big s:brown h:slick hc:silver f:stache g:waist c1:navy c2:gold pt:pin n:tie v:glasses x:smirk es:heavy eb:slant ns:broad j:heavy o:cash l:gold
Moon Barker|F|blood|f|84|76|69|hard|Goes off every twenty-nine and a half days|b:strong s:fair h:feathered hc:silver q:dogears qc:grey fp:dog g:tank c1:navy c2:gold m:moon x:shout es:big e:gold eb:slant ns:button j:round o:fists w:yes l:blue
Gentleman Quarterly|M|tech|h|89|82|81|show|Four issues a year. All of them with you.|b:athletic s:brown h:short hc:black f:boxed g:tux c1:teal c2:black n:bow x:smirk es:sleepy eb:arch j:lantern ns:wedge o:crossed l:gold
Pandering Peter|M|chaos|h|77|90|72|mouth|Loves this town the most, whichever one it is|b:round s:fair h:part hc:ginger g:tee c1:white c2:red m:heart q:cap qc:blue x:grin es:wide eb:arch dt:rosy ns:big j:round o:mic l:red
Sorry, it's Josh|M|flip|f|83|64|61|under|He'll only be a minute|b:lean s:fair h:short hc:black f:boxed g:hoodie c1:teal c2:white x:sad es:big eb:worry dt:freckles ns:button j:narrow o:wave l:teal
Mack “Calls in the Evening” Perry|M|flip|h|85|84|74|hilite|You up?|b:athletic s:olive h:slick hc:black f:soul g:robe c1:maroon c2:black n:gold x:wink es:sleepy eb:cock j:square ns:wedge o:phone l:purple
HeHateMe|M|blood|h|87|73|78|heatm|He does. They all do.|b:athletic s:deep h:cornrows hc:black f:boxed g:jersey c1:red c2:black fp:under pc:black q:headband qc:black x:scowl es:narrow eb:slant ns:broad j:square o:point w:yes l:red
`;
/* what a wrestler goes by where there's only room for one name: their last word, or, for a name that doesn't end in one, the name here */
const SHORT_N={'The Tiddly Wink Man':'The Wink Man','The Village Pope':'The Village Pope','A Sensual Nacho Experience':'The Nacho Experience','Big Tobacco':'Big Tobacco','Turkish Delight':'Turkish Delight','Gentleman Quarterly':'Gentleman Quarterly','Shrimp n Eggs':'Shrimp n Eggs','Pretzel Twist':'Pretzel Twist',"Akira Kurosawa's The Seven Samurai":'The Seven Samurai','Lactose Tolerant':'Lactose Tolerant','A Burlap Sack in the Shape of a Man':'The Burlap Sack','Eat Pray Hate Kill':'Eat Pray Hate Kill','Two Dicks':'Two Dicks','A Single Sock':'The Sock','Wax Presidents':'Wax Presidents',
 "Three Minis in a Trenchcoat, But It's Actually One Guy Doing Amazing Acting":'Three Minis','A woman who is a furry, a maid, and a nun all at once.':'The Furry Maid Nun','Cat from Cats (2019)':'Cat','The Long Way Down to a Cold Dark Place':'The Long Way Down','Heather on Earth':'Heather','Maisy May, Private Eye':'Maisy May','“Lives in a Cereal Box” Cheery O':'Cheery O','Red Queen':'Red Queen','The Crab':'The Crab',
 "A Dog That The Rules Don't Say Is Banned":'The Dog','The Grinch Who Stole My Heart':'The Grinch','The Man of 2 Holds':'2 Holds','Rudy, from Football':'Rudy','Turtle, From Entourage':'Turtle','Pissboy, P.H.D':'Pissboy','Term Life Insurance Plan':'Term Life','Cuba Gooding III':'Gooding'};
function lastOf(n){n=String(n||'');return Object.prototype.hasOwnProperty.call(SHORT_N,n)?SHORT_N[n]:n.split(' ').slice(-1)[0]}
/* names that don't split well by themselves on a card, as [small line, big line] (fzSplit, cards.js). The small line can take
   two rows (about 28 letters, fzTwo); keep the big one to about 16 */
const CARD_N={"Three Minis in a Trenchcoat, But It's Actually One Guy Doing Amazing Acting":['Three Minis in a','Trenchcoat'],'A woman who is a furry, a maid, and a nun all at once.':['A furry, a maid,','and a nun'],
 "Akira Kurosawa's The Seven Samurai":['Akira Kurosawa’s The','Seven Samurai'],'Q.S. Harvey Presents Daniel':['Q.S. Harvey Presents','Daniel'],"A Dog That The Rules Don't Say Is Banned":["A Dog That The Rules Don't Say",'Is Banned'],
 'The Grinch Who Stole My Heart':['The Grinch Who','Stole My Heart'],'The Long Way Down to a Cold Dark Place':['The Long Way Down to a Cold','Dark Place'],'A Burlap Sack in the Shape of a Man':['A Burlap Sack in the Shape','of a Man'],
 'Puts the Cart Before the Horse Peter':['Puts the Cart Before the Horse','Peter'],'Term Life Insurance Plan':['Term Life','Insurance Plan'],'The Man of 2 Holds':['The Man of','2 Holds'],'Rudy, from Football':['Rudy,','from Football'],
 'Turtle, From Entourage':['Turtle,','From Entourage'],'Maisy May, Private Eye':['Maisy May,','Private Eye'],'Cat from Cats (2019)':['Cat from','Cats (2019)'],'A Sensual Nacho Experience':['A Sensual','Nacho Experience'],
 'Eat Pray Hate Kill':['Eat Pray','Hate Kill'],'The Village Pope':['The','Village Pope'],'The Tiddly Wink Man':['The Tiddly','Wink Man'],'Pissboy, P.H.D':['','Pissboy, P.H.D'],'Cuba Gooding the Third':['Cuba','Gooding the Third']};
/* names that don't work as "first names small, last word big" on the reveal's banners (mcName, matchcard.js), set line by line instead:
   | starts a new line, * marks a big one, _words_ inside a big line stay small, and a line with + only shows in a desktop's main event */
const POSTER_N={'A woman who is a furry, a maid, and a nun all at once.':'A woman who is|*_a_ furry,|*_a_ maid,|*_and a_ nun|all at once.',
 "Three Minis in a Trenchcoat, But It's Actually One Guy Doing Amazing Acting":"*Three Minis|in a Trenchcoat|+But It's Actually One Guy Doing Amazing Acting",
 "A Dog That The Rules Don't Say Is Banned":"*A Dog|That The Rules Don't Say Is Banned",'The Long Way Down to a Cold Dark Place':'*The Long Way Down|to a Cold Dark Place','A Burlap Sack in the Shape of a Man':'*A Burlap Sack|in the Shape of a Man',
 "Akira Kurosawa's The Seven Samurai":"Akira Kurosawa's|*The Seven Samurai",'Cat from Cats (2019)':'*Cat|from Cats (2019)','The Grinch Who Stole My Heart':'*The Grinch|Who Stole My Heart','Term Life Insurance Plan':'*Term Life|Insurance Plan','Rudy, from Football':'*Rudy,|from Football','Turtle, From Entourage':'*Turtle,|From Entourage','Maisy May, Private Eye':'*Maisy May,|Private Eye'};
function posterName(n){if(!Object.prototype.hasOwnProperty.call(POSTER_N,n))return '';
 return `<span class="mcpn">${POSTER_N[n].split('|').map(l=>l[0]==='*'?`<span class="pb">${esc(l.slice(1)).replace(/_(.+?)_/g,'<i>$1</i>')}</span>`:l[0]==='+'?`<span class="ps px">${esc(l.slice(1))}</span>`:`<span class="ps">${esc(l)}</span>`).join(' ')}</span>`}
/* the staff's pictures: photos everywhere, drawn like the cast in Meatopia (px-*.webp, tools/staff-pics.py) */
const staffPic=u=>sbsOn()?'px-'+u:u;
const sbsOn=st=>!!((st||(typeof S!=='undefined'?S:null))||{}).sbs;
/* one division: every belt and match is open to anyone. Meatopia, and every game started since v1078 (S.open). Everyone's w.g is then 'M' (divFix)
   and a woman has w.sx='F'. Older saves keep their men's and women's divisions */
const oneDiv=st=>{const x=st||(typeof S!=='undefined'?S:null)||{};return !!(x.sbs||x.open)};
const sexOf=w=>w&&(w.sx||w.g)||'M';
/* a division in words: "Men's", "Women's", or "Open" where there is only one */
const divWord=g=>oneDiv()?'Open':g==='M'?"Men's":"Women's";
/* the same in front of a wrestler's style: nothing where there's one division */
const divTag=w=>oneDiv()?'':divWord(w.g)+' · ';
const SBS_ST={beef:'pw',tech:'te',blood:'br',flip:'fl',chaos:'sh'};
/* one character from a line, as a wrestler */
function sbsMake(l){const [n,sx,fgc,al,ring,mic,pop,tr,line,look]=l.split('|');
 const w=mkW([n,'M',SBS_ST[fgc],al,ring,mic,pop].join('|'));w.id='sbs-'+w.id;w.fgc=fgc;w.trS=tr;w.bio=line;if(sx==='F')w.sx='F';
 w.look={[al]:Object.fromEntries(look.split(' ').map(x=>x.split(':')))};return w}
let SBS_L=null;
const sbsCast=()=>(SBS_L=SBS_L||SBS_RAW.trim().split('\n'));
/* the titles: one world, one midcard and one tag title on each show (v1012, S.sbs 3), all open to anyone. They're the 2026
   game's belts by id, under these names; the rest leave the game. sl is the slot a belt fills (titleSlot, index.html): all
   five city belts share the midcard one, and titleSplit deals each show one of them (BLOOD, 'cont', is always in: it's the
   Continental Classic's prize). Saves from before v1012 keep their six titles a show, with sl 'F' on the second set. */
const SBS_TITLE_N={world:'Meatopia World',wwe:'Undisputed Beef',whc:'Prime Cut',
 intl:'Catchascatchcandia',cont:'BLOOD',tnt:'Flipatopolis',tbs:'Isle of Madness',wus:'Meatopia City',
 /* both shows have one, so they share the name on purpose */
 tag:'TWO BIG FOLKS',wwetag:'TWO BIG FOLKS'};
function sbsTitles(st){Object.values(st.titles||{}).forEach(t=>{const n=SBS_TITLE_N[t.id];if(!n){delete st.titles[t.id];return}t.n=n;t.g=t.sl='M'})}
/* Meatopia uses the main game's PPV names (PPV_NAMES, yearcal.js). A save from before v1011 (S.sbs is 1) keeps the
   names it started with, by the same keys */
const SBS_PPV_OLD={rumble:'Royal Rumble on the Bay',revolution:'Breakup on the Bay',mania:'SturgeonMania',don:'Fish Boil Brawl',mitb:'Money in the Bait Shop',
 allin:'Sturgeon Bay Slam',slam:'Cherry Slam',allout:'Supper Club Showdown',gear:'Ice Shanty Throwdown',worlds:'Lake Effect'};
const SBS_TEAMS=[['Long Distance Lovers','team',['Long Distance Lover Slarah','Long Distance Lover Clonnor']],['Wall to Wall','team',['He-Carpet','She-Carpet']]];
/* the other modes' belts, dealt as one division: the men's and unbranded ones (TBS too, but All Stars calls it the Knockouts title).
   3-4 GM leagues have the league belts to draw from as well, so everyone gets a world, a midcard and a tag title */
function openTitles(st){Object.values(st.titles||{}).forEach(t=>{if(t.g==='F'&&(t.id!=='tbs'||st.as))delete st.titles[t.id];else t.g='M'})}
Object.assign(window,{SBS_RAW,sbsOn,oneDiv,openTitles,sexOf,divWord,divTag,SBS_ST,sbsMake,sbsCast,SBS_TITLE_N,sbsTitles,SBS_PPV_OLD,SBS_TEAMS});
/* the stage an older Meatopia save's PPV uses: the 2026 PPV with the same key (ppvtheme.js, matchcard.js) */
window.sbsPpvKey=t=>{if(!sbsOn())return null;const n=String(t||'').toLowerCase();return Object.keys(SBS_PPV_OLD).find(k=>n.startsWith(SBS_PPV_OLD[k].toLowerCase()))||null};
