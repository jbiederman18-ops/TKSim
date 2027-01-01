/* v397: fanbase groups (see the project doc claude/tksim-fanbase-spec.md).
   Every wrestler belongs to one fan group (a few versatile stars two), shown on their card. v397 is data and display only:
   nothing reads the groups for ratings, fans or money yet (that's v398+).
   Groups: cas Casuals · tech Technical · blood Bloodhounds · flip Flippy · chaos Chaos fiends.
   Real wrestlers are set from their real-life style (Josh approved the list Nov 21, 2026). 'und' = undiscovered: the bottom tier
   of AEW/ROH/WWE starts with no group and will find one through who they work with (v398). Big indie and international stars
   keep their real identities. Anyone not listed (gimmick prospects, created characters) uses the style rule FG_STYLE.
   Keyed by wrestler id (slug of the original name), so a rebrand keeps the group. */
/* v642: a wrestler's style is how they work (FG_S); the crowd that style serves is its demographic (FG_N). Casuals are the
   biggest audience but no wrestler's style serves them: they follow star power, spectacle and stories. */
const FG_N={cas:'Casuals',tech:'Technical Purists',blood:'Bloodhounds',flip:'Flippy Shit Aficionados',chaos:'Chaos Fiends',beef:'Meatheads',und:'Undiscovered',ace:'Every crowd'};
const FG_S={tech:'Technical',blood:'Violent',flip:'Flippy',chaos:'Chaotic',beef:'Beefy',und:'Undiscovered',ace:'Ace'};
const FG_STYLE={fl:'flip',te:'tech',br:'blood',sh:'chaos',pw:'beef'};
const FG_RAW=`Will Ospreay|flip,tech
Kenny Omega|tech,flip
Jon Moxley|blood
Claudio Castagnoli|tech
Wheeler Yuta|tech
Marina Shafir|tech
MJF|chaos
Hangman Adam Page|blood
Swerve Strickland|flip
Kofi Kingston|flip
Austin Creed|chaos
Darby Allin|flip,blood
Steven Borden|blood
Kyle Fletcher|tech
Ilja Dragunov|blood
Kevin Knight|flip
Konosuke Takeshita|tech
Kazuchika Okada|tech
Andrade El Ídolo|flip
Daniel Garcia|tech
Mark Davis|beef
Jack Perry|flip
Ricochet|flip
Christian Cage|chaos
Adam Copeland|blood
Cash Wheeler|tech
Dax Harwood|tech
Matt Jackson|flip
Nick Jackson|flip
Brody King|beef
Bandido|flip
Gabe Kidd|blood
Chris Jericho|chaos
Orange Cassidy|chaos
Kyle O'Reilly|tech
Roderick Strong|tech
Adam Cole|chaos
Mark Briscoe|blood
Tommaso Ciampa|blood
Samoa Joe|beef
Hook|blood
Myron Reed|flip
Wardlow|beef
Josh Alexander|tech
Hechicero|tech
Komander|flip
Mascara Dorada|flip
Lance Archer|beef
Katsuyori Shibata|tech
Jay White|chaos
Eddie Kingston|blood
Lio Rush|flip
Mike Bailey|flip
Francesco Akira|flip
Bobby Lashley|beef
Shelton Benjamin|tech
Místico|flip
Tomohiro Ishii|blood
Brian Cage|beef
Ace Austin|flip
Juice Robinson|blood
Austin Gunn|chaos
Colten Gunn|chaos
David Finlay|blood
Clark Connors|blood
Bishop Kaun|beef
Toa Liona|beef
Dezmond Xavier|flip
Kota Ibushi|flip
Hologram|flip
Mercedes Moné|tech
Thekla|chaos
Willow Nightingale|beef
Jamie Hayter|blood
Alex Windsor|tech
Megan Bayne|beef
Lena Kross|beef
Persephone|tech
Maya World|chaos
Harley Cameron|chaos
Toni Storm|chaos
Kris Statlander|beef
Hikaru Shida|tech
Julia Hart|chaos
Skye Blue|flip
Athena|blood
Anna Jay|tech
Mina Shirakawa|tech
Riho|flip
Queen Aminata|blood
Thunder Rosa|blood
Serena Deeb|tech
Penelope Ford|flip
Britt Baker|chaos
Dani Luna|tech
Hyan|tech
Deonna Purrazzo|tech
Yuka Sakazaki|flip
Sammy Guevara|flip
Dustin Rhodes|blood
MVP|chaos
Rush|blood
Dralístico|flip
Nick Wayne|flip
Action Andretti|flip
Alex Shelley|tech
Chris Sabin|flip
Buddy Matthews|blood
The Beast Mortos|flip
Blake Christian|flip
Lee Moriarty|tech
Billy Gunn|chaos
Rocky Romero|tech
Trent Beretta|tech
John Silver|blood
Preston Vance|blood
Lee Johnson|flip
Jake Doyle|beef
El Clon|tech
Luchasaurus|beef
Johnny TV|chaos
Mansoor|tech
Mason Madden|beef
AR Fox|flip
Anthony Ogogo|und
Angelo Parker|chaos
Michael Nakazawa|chaos
Peter Avalon|und
Shane Taylor|beef
Tommy Billington|flip
Truth Magnum|chaos
Turbo Floyd|chaos
Zachary Wentz|flip
Ruby Soho|blood
Kamille|und
Red Velvet|flip
Cassie Lee|chaos
Jessie McKay|chaos
Charlette Renegade|und
Robyn Renegade|und
Leila Grey|und
Mara Sadè|chaos
Tatevik|und
Bryan Keith|blood
Zayda Steel|chaos
Billie Starkz|flip
Jay Lethal|tech
Tony Nese|flip
Angelico|und
Evil Uno|chaos
Alex Reynolds|tech
Matt Sydal|flip
Dante Martin|flip
Darius Martin|flip
Griff Garrison|und
Cole Karter|und
Zack Gibson|tech
James Drake|blood
Aaron Solo|und
Alec Price|flip
Anthony Henry|und
Ariya Daivari|und
Carlie Bravo|und
Jordan Oliver|flip
Josh Woods|tech
Marshall Von Erich|und
Ross Von Erich|blood
Matt Menard|chaos
Mike Bennett|und
Nick Comoroto|und
Ortiz|blood
Satnam Singh|beef
Scorpio Sky|tech
Serpentico|und
Shawn Dean|und
Diamanté|blood
Rachel Ellering|und
Dalton Castle|und
QT Marshall|und
Adam Priest|und
Big Boom! A.J.|und
Jacked Jameson|und
JD Drake|und
Myles Hawkins|und
Isiah Kassidy|und
Marq Quen|und
Lacey Lane|und
VertVixen|und
Viva Van|und
Christyan XO|und
Trish Adora|und
Isla Dawn|und
Roman Reigns|beef
Jey Uso|flip
Jimmy Uso|flip
Jacob Fatu|beef
Solo Sikoa|chaos
Seth Rollins|tech
Bron Breakker|beef
Bronson Reed|beef
Austin Theory|chaos
Logan Paul|chaos
LA Knight|chaos
Oba Femi|beef
Penta|flip
Je'Von Evans|flip
Dominik Mysterio|chaos
JD McDonagh|tech
Rey Mysterio|flip
Dragon Lee|flip
Cruz Del Toro|flip
Joaquin Wilde|und
Chad Gable|tech
El Grande Americano|chaos
Joe Hendry|chaos
Ethan Page|chaos
Rusev|beef
Otis|beef
Akira Tozawa|flip
Big Cass|beef
Jacob Kasper|tech
Drew Kasper|tech
Royce Keys|beef
Cruz Montana|blood
Bronco Nima|und
Lucien Price|und
Montez Ford|flip
Angelo Dawkins|tech
Cody Rhodes|tech
CM Punk|tech,chaos
Sami Zayn|tech
Randy Orton|tech
Gunther|tech
Drew McIntyre|beef
Kevin Owens|chaos
Damian Priest|blood
Finn Bálor|tech
The Miz|chaos
R-Truth|chaos
Shinsuke Nakamura|tech
Kyoki|blood
Johnny Gargano|tech
Carmelo Hayes|flip
Trick Williams|flip
Ricky Saints|chaos
Rey Fenix|flip
Axiom|flip
Nathan Frazer|flip
Baron Corbin|beef
Tama Tonga|blood
Talla Tonga|beef
Erik|beef
Ivar|beef
Kit Wilson|chaos
Elton Prince|chaos
Matt Cardona|blood
Danhausen|chaos
Becky Lynch|blood
Liv Morgan|chaos
Stephanie Vaquer|flip
IYO SKY|flip
Asuka|tech
Bayley|tech
Lyra Valkyria|tech
Raquel Rodriguez|beef
Roxanne Perez|tech
Sol Ruca|flip
Lola Vice|blood
Ivy Nile|tech
Jaida Parker|blood
Maxxine Dupri|chaos
Naomi|flip
Charlotte Flair|tech
Tiffany Stratton|flip
Jade Cargill|beef
Bianca Belair|tech
Rhea Ripley|blood
Nia Jax|beef
Alexa Bliss|chaos
Chelsea Green|chaos
Giulia|blood
Jordynne Grace|beef
Nikki Bella|beef
Brie Bella|tech
Paige|tech
Blake Monroe|chaos
Lash Legend|beef
Michin|blood
B-Fab|chaos
Candice LeRae|tech
Tatum Paxley|chaos
Fallon Henley|blood
Jacy Jayne|chaos
Lainey Reid|blood
Kiana James|chaos
Piper Niven|beef
Anthony Bowens|chaos
Grayson Waller|chaos
Zilla Fatu|beef
Noam Dar|tech
Romeo Moreno|tech
Shiloh Hill|chaos
Kelani Jordan|flip
Kendal Grey|tech
Wren Sinclair|tech
Izzi Dame|beef
Leon Slater|flip
Nic Nemeth|tech
Frankie Kazarian|tech
Mance Warner|blood
Mustafa Ali|flip
EFFY|blood
Bear Bronson|beef
Moose|beef
Krule|beef
1 Called Manders|blood
Matt Riddle|tech
Joey Janela|blood
Joshua Bishop|blood
Kerry Morton|chaos
Trevor Lee|flip
Eddie Edwards|tech
Gringo Loco|flip
Alex Kane|tech
Rich Swann|flip
Daga|blood
Masha Slamovich|blood
Steph De Lander|blood
Jody Threat|blood
Man Like DeReiss|flip
Michael Oku|flip
Luke Jacobs|blood
Robbie X|flip
Ricky Knight Jr.|blood
Kidd Bandit|flip
Session Moth Martina|chaos
Yota Tsuji|tech
Zack Sabre Jr.|tech
Yoshiki Inamura|tech
KENTA|chaos
El Desperado|tech
Shota Umino|blood
Oleg Boltin|tech
Yuya Uemura|tech
Shingo Takagi|blood
Kenoh|blood
Kaito Kiyomiya|tech
Saya Kamitani|flip
Sareee|blood
Momo Watanabe|blood
Starlight Kid|flip
AZM|flip
Miyu Yamashita|blood
Templario|flip
Laredo Kid|flip
Averno|tech
Atlantis Jr.|flip
Titán|flip
Volador Jr.|flip
Galeno del Mal|blood
Bárbaro Cavernario|blood
Lady Flammer|flip
Zeuxis|blood
Dalys|beef`;
let FG=null;
function fgMap(){if(FG)return FG;FG={};FG_RAW.trim().split('\n').forEach(l=>{const [n,g]=l.split('|');FG[slug(n.trim())]=g.split(',')});return FG}
/* groups for a wrestler: ['blood'], ['flip','tech'] or ['und'] */
/* v642: nobody wrestles for the Casuals any more — an old save's or a created wrestler's 'cas' reads as their build's style (Beefy if none) */
function fgFix(gs,w){return gs.some(g=>g==='cas')?[...new Set(gs.map(g=>g==='cas'?(FG_STYLE[w.st]||'beef'):g))]:gs}
function fgOf(w){if(!w)return [];const x=typeof S!=='undefined'&&S&&S.fgx&&S.fgx[w.id];if(x&&x.g)return fgFix([x.g],w);if(w.fgc)return fgFix([w.fgc],w);const g=(S&&S.as&&typeof asFg==='function'&&asFg(w.id))||fgMap()[w.rid||w.id];if(g)return fgFix(g,w);return [FG_STYLE[w.st]||'beef']}
/* the style whose home city and colours a wrestler wears in Meatopia: the one they have now, so a reinvention (S.fgx) moves them. Never read w.fgc for this, it's the style they started with */
function fgHome(w){const g=w&&fgOf(w)[0];return FB_G.includes(g)?g:w&&w.fgc}
/* the show's one Ace (ace.js): only while they're on that show. They keep their own style (fgOf); fgMarks puts the spade before it */
function aceOf(b){const id=typeof S!=='undefined'&&S&&S.ace&&S.ace[b],w=id&&S.w[id];return w&&w.own===b?w:null}
function isAce(w){return !!(w&&w.own&&typeof S!=='undefined'&&S&&S.ace&&S.ace[w.own]===w.id)}
const fgMarks=w=>(isAce(w)?['ace']:[]).concat(fgOf(w));window.fgMarks=fgMarks;
function fgUnd(w){return fgOf(w)[0]==='und'}
/* the words on a card or profile: "Bloodhounds", "Flippy · Technical", "Undiscovered" */
function fgWord(w){return fgOf(w).map(g=>FG_S[g]).join(' · ')}
const FG_C={cas:'#efe9dc',tech:'#7fa7d6',blood:'#e5463b',flip:'#3fc8b4',chaos:'#b77ee8',beef:'#e99a5f',und:'#9a958c',ace:'#f5cf68'};
/* Meatopia: each style in its home city's colour, light enough to read on black (html.mtp is this mode's class, set in sbsmode.js) */
const FG_CM={tech:'#5ea8f0',blood:'#f04a58',flip:'#3fc474',chaos:'#ac78f4',beef:'#eca23c'};
for(const k in FG_CM){const c=FG_C[k];Object.defineProperty(FG_C,k,{enumerable:true,get:()=>typeof sbsOn==='function'&&sbsOn()?FG_CM[k]:c})}
/* v406: every crowd has a symbol (Josh's picks, Nov 22 2026): a drop of blood, a gear, a feather, a bomb, a crowd; undiscovered is a "?".
   Cards show the symbol alone; everywhere else the symbol sits in front of the crowd's name. Tabler outline icons (MIT), drawn in currentColor. */
const FG_IC={blood:'<path d="M7.502 19.423c2.602 2.105 6.395 2.105 8.996 0c2.602 -2.105 3.262 -5.708 1.566 -8.546l-4.89 -7.26c-.42 -.625 -1.287 -.803 -1.936 -.397a1.376 1.376 0 0 0 -.41 .397l-4.893 7.26c-1.695 2.838 -1.035 6.441 1.567 8.546"/>',
 tech:'<path d="M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065"/><path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/>',
 flip:'<path d="M4 20l10 -10m0 -5v5h5m-9 -1v5h5m-9 -1v5h5m-5 -5l4 -4l4 -4"/><path d="M19 10c.638 -.636 1 -1.515 1 -2.486a3.515 3.515 0 0 0 -3.517 -3.514c-.97 0 -1.847 .367 -2.483 1m-3 13l4 -4l4 -4"/>',
 chaos:'<path d="M15.349 5.349l3.301 3.301a1.2 1.2 0 0 1 0 1.698l-.972 .972a7.5 7.5 0 1 1 -5 -5l.972 -.972a1.2 1.2 0 0 1 1.698 0l.001 .001"/><path d="M17 7l1.293 -1.293a2.414 2.414 0 0 0 .707 -1.707a1 1 0 0 1 1 -1h1"/><path d="M7 13a3 3 0 0 1 3 -3"/>',
 cas:'<path d="M10 13a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"/><path d="M8 21v-1a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v1"/><path d="M15 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"/><path d="M17 10h2a2 2 0 0 1 2 2v1"/><path d="M5 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"/><path d="M3 13v-1a2 2 0 0 1 2 -2h2"/>',
 ace:'<path d="M12 3l4.919 4.500c.61 .587 1.177 1.177 1.703 1.771a5.527 5.527 0 0 1 .264 6.979c-1.180 1.560 -3.338 1.920 -4.886 .750v1c0 1.300 .333 2.300 1 3h-6c.667 -.700 1 -1.700 1 -3v-1c-1.540 1.160 -3.696 .800 -4.876 -.750a5.527 5.527 0 0 1 .260 -6.980a43.300 43.300 0 0 1 1.700 -1.770l4.916 -4.500z"/>',
 und:'<path d="M8 8a3.5 3 0 0 1 3.5 -3h1a3.5 3 0 0 1 3.5 3a3 3 0 0 1 -2 3a3 4 0 0 0 -2 4"/><path d="M12 19l0 .01"/>',
 /* v643: Beefy / Meatheads — a steak slab with its bone (Lucide "beef", ISC) */
 beef:'<circle cx="12.5" cy="8.5" r="2.5"/><path d="M12.5 2a6.5 6.5 0 0 0 -6.22 4.6c-1.1 3.13 -.78 3.9 -3.18 6.08a3 3 0 0 0 1.9 5.32c4 0 8.4 -1.8 11.4 -4.3a6.5 6.5 0 0 0 -3.9 -11.7z"/><path d="M18.5 6l2.19 4.5a6.48 6.48 0 0 1 .31 2a6.49 6.49 0 0 1 -2.6 5.2c-3 2.5 -7.4 4.3 -11.4 4.3a3 3 0 0 1 -2.68 -1.66l-1.92 -3.84"/>'};
/* Meatopia's own marks (v1038), one drawing for every size: 16x16 pixels, '#' the mark's colour, 'o' the same at half strength
   (the shade at the lower right, or a line inside). Their size is always a whole number of screen pixels per pixel (.fgpx, sbsmode.js) */
const FG_PX={
 tech:`......####......
 ..##..####..##..
 .####.####.####.
 .##############.
 ..############..
 ...####oo####...
 #####o....#####o
 ####o......####o
 ####o......####o
 #####......####o
 ...###....####..
 ..############o.
 .#############o.
 .###o.####.o##o.
 ..#o..###o..oo..
 ......oooo......`,
 blood:`.......##.......
 .......##.......
 ......####......
 ......####......
 .....######.....
 .....######.....
 ....########....
 ...##########...
 ...##########...
 ..############..
 ..##o########o..
 ..##o########o..
 ..###o######oo..
 ...###oo####o...
 ....#######o....
 ......oooo......`,
 flip:`............###.
 ..........#####.
 ........#####o#o
 .......#####o##o
 .....#.####o###o
 ....##.###o###o.
 ...######o###o..
 ...#####o##.....
 ...####o######..
 ...###o####oo...
 ...##o##........
 ...#o#####......
 ...#..ooo.......
 ..#.............
 .##.............
 .#..............`,
 chaos:`.......##...#...
 ......#..#.###..
 ......#...#####.
 ....ooooo..###..
 ....ooooo...#...
 ....#####.......
 ...#######......
 ..##o######.....
 .##o########....
 .#oo########....
 .#o########o....
 .##########o....
 .#########oo....
 ..#######oo.....
 ...#####oo......
 ....oooo........`,
 beef:`........#####...
 ......########..
 .....##o######o.
 ....##o########o
 ....#o#########o
 ...############o
 ...############o
 ...###########oo
 ...##########oo.
 ....########oo..
 ....######ooo...
 .#.##.oooo......
 ####o...........
 #####...........
 .o###...........
 ..##o...........`,
 ace:`.......##.......
 ......####......
 .....######.....
 ....########....
 ...##########...
 ..############..
 .####o#########.
 .###o#########oo
 .###o#########oo
 .#############oo
 ..#####.#####oo.
 ...###.##.##oo..
 .......##o......
 ......####o.....
 .....######o....
 ......ooooo.....`,
 und:`....#######.....
 ...#########....
 ..####ooo####...
 ..###o...o###o..
 ..###o....###o..
 ...ooo....###o..
 .........####o..
 .......#####oo..
 ......####ooo...
 ......###oo.....
 ......###o......
 .......ooo......
 ......###.......
 ......###o......
 ......###o......
 .......ooo......`,
 cas:`................
 ......####......
 .oo..######..oo.
 oooo.######.oooo
 oooo.######.oooo
 oooo.######.oooo
 .oo...####...oo.
 ................
 .oo..######..oo.
 ooo.########.ooo
 oo.##########.oo
 oo.##########.oo
 oo.##########.oo
 oo.##########.oo
 oo.##########.oo
 ................`};
const fgPx={};for(const k in FG_PX){const d={'#':'',o:''};FG_PX[k].split('\n').forEach((r,y)=>{for(const m of r.trim().matchAll(/#+|o+/g))d[m[0][0]]+=`M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`});
 fgPx[k]=`<svg class="fgi fgpx" viewBox="0 0 16 16" aria-hidden="true"><path d="${d['#']}"/><path opacity=".5" d="${d.o}"/></svg>`}
function fgIc(g){if(fgPx[g]&&typeof sbsOn==='function'&&sbsOn())return fgPx[g];return FG_IC[g]?`<svg class="fgi" viewBox="0 0 24 24" aria-hidden="true">${FG_IC[g]}</svg>`:''}
/* symbol + name, in the crowd's color: the standard label for a crowd anywhere outside a card */
function fgLbl(g,t){return `<i class="fg-${g}">${fgIc(g)}${t==null?FG_N[g]:t}</i>`}
/* the key: all five crowds in a row */
function fgKey(){return FB_G.map(g=>`<span class="fgw fgk">${fgLbl(g)}</span>`).join(' ')}
/* v398: on cards each group is a solid slanted chip (colored text on photos was hard to read); a second group gets its own chip */
function fgTag(w,cls){const g=fgOf(w),mk=fgMarks(w);const card=cls==='tcfg';const ln=g[0]==='und'&&!card&&typeof fgLean==='function'?fgLean(w.id):null;
 /* on the way to being the Ace, or giving it up: the spade's pieces over their style (acefx.js) */const am=card&&typeof aceCardHtml==='function'?aceCardHtml(w):null;if(card)return `<span class="fgw tcfg">${am||''}${(am?isAce(w)?g:g.slice(1):mk).map(k=>`<i class="fg-${k}" title="${FG_S[k]}">${fgIc(k)}</i>`).join('')}</span>`;
 return `<span class="fgw ${cls||''}">${mk.map(k=>fgLbl(k,FG_S[k])).join('<b>·</b>')}${ln?`<b>·</b>${fgLbl(ln,'leaning '+FG_S[ln])}`:''}</span>`}
window.fgOf=fgOf;window.fgHome=fgHome;window.FG_S=FG_S;window.fgIc=fgIc;window.fgLbl=fgLbl;window.fgKey=fgKey;window.fgUnd=fgUnd;window.fgWord=fgWord;window.fgTag=fgTag;
/* ===================== v399: THE FAN ENGINE =====================
   Your audience is five groups (S.fb[b]); S.fans[b] stays their sum, so everything that reads the total still works.
   Fan changes made anywhere else in the game (promises, sell-outs, debuts, goals…) land on S.fans and fbSync files them:
   gains go to casuals (story and business reach casuals), losses come out of every group in proportion.
   Each show, every group reacts to the segments aimed at it (fbCalc): exposure from its wrestlers, the stipulation, run-ins
   and the match type; a group needs about one real match of its own to hold steady, extra matches for the same group count
   less, and each group's expectations rise toward what it has been getting. Gains come out of the big shared pool (so a small
   group can grow fast); losses come out of your own group. Numbers are tuned with tools/balance-sweep.py (see its docstring). */
const FB_G=['cas','tech','blood','flip','chaos','beef'];const FB_HC=['tech','blood','flip','chaos','beef'];
const FB_POOL=10e6,FB_SHARE={cas:.55,tech:.07,blood:.1,flip:.1,chaos:.1,beef:.08};
/* v642: each crowd's personality. bar: where their 3½★ bar sits (v861: Technical Purists at 3½★ like the rest, Meatheads the
   easiest); k: how hard a show swings them, gains and losses alike (Flippy fans are fickle); hold: how fast they drift off
   without a match of their own (Technical Purists are the most loyal). */
const FB_PERS={tech:{bar:0,k:1,hold:.7},blood:{bar:0,k:1,hold:1},flip:{bar:0,k:1.15,hold:1.3},chaos:{bar:0,k:1,hold:1},beef:{bar:-.25,k:.9,hold:1}};
const fbP=g=>FB_PERS[g]||{bar:0,k:1,hold:1};
/* Meatheads are happy just looking at a Beefy wrestler: any Beefy wrestler on the show keeps them from drifting */
function fbLook(segs){return (segs||[]).some(sg=>(sg.ids||[]).some(id=>S.w[id]&&fgOf(S.w[id]).includes('beef')))}
/* an all-Beefy match: three or more wrestlers, every one of them Beefy. v1228: it's called a Meat Madness only when booked as one (isMeat, sg.mm) */
const FB_MEAT=1.75,FB_MEAT_N=3;
let FB_FLY1=.65,FB_CHAOS1=.5;/* one flyer / one Chaotic wrestler in a match: most of a full serving */
function fbMeat(sg){return !!sg&&sg.k==='match'&&(sg.ids||[]).length>=FB_MEAT_N&&sg.ids.every(id=>S.w[id]&&fgOf(S.w[id]).includes('beef'))}
function fbHoldLoss(g,E,hist,segs){if(E>=1)return 0;if(g==='beef'&&fbLook(segs))return 0;return -(1-E)*((hist[0]!=null&&hist[0]<1)?FB_STARVE:FB_HOLD)*fbP(g).hold}
const FB_X0=typeof MB_BAR==='number'?MB_BAR:3.5,FB_XK=.3,FB_XKC=.2;let FB_XHOLD=true;/* v626: every crowd's bar holds at FB_X0 (3½★): solid Basics keep them, story grows them */          /* starting expectation and how fast it moves (casuals slower) */
let FB_PER=2.5;const FB_ME=1.3,/* v626: FB_PER was 5 — with the bar held at 3½★ (no rising expectations), half the pull per star keeps growth where it was */FB_W=[1,.55,.3,.2],FB_CAP=1.25; /* % per star of exposure, main event, diminishing returns, cap per match */
const FB_HOLD=2.5,FB_STARVE=4.5;             /* % lost per show without a real match of their own (more when it keeps happening) */
const FB_GKC=.018,FB_GKH=.065;                  /* share of the pool a +1% show pulls in (gains come from the pool): casuals, hardcore */
const FB_FED=.25;                            /* a group that gets its own match at about what it expects still grows a little */
const FB_DRIFT=1.2;                          /* casuals tune out by this % each show unless something hooks them */
const FB_CONV=.004;                          /* casuals who convert on a 4★+ match that beats a group's expectations */
const FB_RI_TECH=3,FB_SCREW_TECH=1;const FB_SCREW=['cheat','dq','co'];          /* Technical fans hate match-costing run-ins and screwy finishes */
const FB_CHAOS_BEAT=.25,FB_CHAOS_EXTRA=.5;
/* Match-costing interference stings Technical fans in proportion to their share of the match. Nothing after the bell does: the result stands. */
function fbRiTech(sg){return sg.ric?FB_RI_TECH*Math.min(1,fbTechIn(sg)):0}
/* how much of a match is theirs, leaving out an Ace's taste for everyone */
function fbTechIn(sg){const v=(fbExpo(sg).tech||0)-fbAce(sg);return v>.01?v:0}
function fbScrewTech(sg){return !sg.ric&&FB_SCREW.includes(sg.fin)&&fbTechIn(sg)?FB_SCREW_TECH:0}
function fbStipRepeat(sg,last){return !!(sg.stip&&sg.stip!=='std'&&last.includes(sg.stip))}
function fbCrowdBurn(exposure,hist){
 const run=1+(hist[0]>=1.6?1+(hist[1]>=1.6?1:0):0);
 return exposure>=1.6?(run>=3?.6:run>=2?.8:1):1;
}
/* which group each stipulation and match type speaks to */
const FB_STIP={sub:'tech',twoof3:'tech',iron:'tech',street:'blood',iquit:'blood',lms:'blood',texas:'blood',barbed:'blood',cage:'blood',dog:'blood',bng:'blood',lights:'blood',
 ladder:'flip',tornado:'flip',tables:'flip',nodq:'chaos',falls:'chaos',anarchy:'chaos',stampede:'chaos',coffin:'cas'};
const FB_MULTI={triple:1,four:1,gauntlet:1,rumble:1,mitb:1};
/* v410: a stipulation gives its crowd a steady pull (FB_STIP0) with or without a feud — v405 made it depend on feud heat
   (FB_STIP1, now 0). What stops you running one everywhere is its toll (STIP_TOLL in index.html: stamina, injury risk, price).
   The same stipulation two shows running pulls its crowd at FB_REP: they've just seen one. */
const FB_STIP0=.35,FB_STIP1=0,FB_STIPH=45;
/* v494: the bloodiest matches pull Bloodhounds harder than other stipulations. Blood & Guts is a full match for them on its own. */
const FB_PULL={bng:1,barbed:.6,lights:.6,texas:.6};
const FB_REP=.5;
/* v405: casuals follow a story — the card's hottest feuds (heat over FB_STORY0) hook them, the top one most (x1.5 on a PPV) */
let FB_STORY0=10,FB_STORYH=35,FB_STORYW=[1,.6,.4],FB_STORYCAP=.9,FB_CAVK=1.25;/* v626: were 1.4 and 2.5 — stories now lift the stars themselves, and the bar holds at 3½★ */  /* v438: stories hook casuals more (cap was 1, weights [1,.5,.3]); show quality over what they expect a little less (was 3) */  /* v416: was 1.5 — a feud-heavy GM was pulling casuals far past the rival */
/* the hottest feud across the sides of a match */
function fbHeat(m){let x=0;if(!m||!m.sides||typeof heatOf!=='function')return 0;for(let i=0;i<m.sides.length;i++)for(let j=i+1;j<m.sides.length;j++)for(const a of m.sides[i])for(const b of m.sides[j])x=Math.max(x,heatOf(a,b));return x}
const fbN=g=>FG_N[g];
/* the crowd a wrestler's found hidden specialty reaches in this stipulation (null if none, not found yet, or a casuals gimmick) */
function fbSpecGroup(w,stip){if(!w||!stip||stip==='std'||typeof favOf!=='function'||!favKnown(w)||favOf(w)!==stip)return null;const g=FB_STIP[stip];return g&&g!=='cas'?g:null}
function fbHas(b){return !!(S.fb&&S.fb[b])}
/* first time a brand is seen (new game after the draft, or an old save): split its fans — mostly casuals, the rest random per
   game, nudged a little toward the groups its roster draws */
function fbInit(b){S.fb=S.fb||{};S.fbx=S.fbx||{};S.fbh=S.fbh||{};const tot=Math.max(0,S.fans[b]||0);const r=seeded((S.seed||0)+'|fb|'+(typeof canonKey==='function'?canonKey(b):b))/* v610: by seat, not by how this phone names it — every phone in a league deals a show the same starting crowd */;
 const cas=.66+r()*.1;const ros=Object.values(S.w).filter(w=>w.own===b);const cnt={};FB_HC.forEach(g=>cnt[g]=0);let n=0;
 ros.forEach(w=>{const gs=fgOf(w);gs.forEach((g,i)=>{if(cnt[g]!=null){cnt[g]+=gs.length>1?(i?.4:.6):1;n++}})});
 const wt={};let ws=0;FB_HC.forEach(g=>{const share=n?cnt[g]/Math.max(1,ros.length):.2;wt[g]=FB_SHARE[g]*(.7+r()*.6)*(1+.5*(share-.2));ws+=wt[g]});
 const f={cas:Math.round(tot*cas)};FB_HC.forEach(g=>f[g]=Math.round(tot*(1-cas)*wt[g]/ws));f.cas+=tot-FB_G.reduce((a,g)=>a+f[g],0);
 S.fb[b]=f;S.fbx[b]={};FB_G.forEach(g=>S.fbx[b][g]=FB_X0);S.fbh[b]={}}
function fbSum(b){const f=S.fb[b];return FB_G.reduce((a,g)=>a+(f[g]||0),0)}
function fbSync(b){if(!S||!S.fans||S.fans[b]==null)return null;if(!fbHas(b))fbInit(b);const f=S.fb[b];
 /* v642: a save from before the Meatheads: some of its casuals turn out to be Meatheads */
 if(f.beef==null){const m=Math.round((f.cas||0)*.06);f.beef=m;f.cas=(f.cas||0)-m;if(S.fbx&&S.fbx[b])S.fbx[b].beef=FB_X0}
 const sum=fbSum(b),T=S.fans[b];const d=Math.round(T-sum);
 if(d>0)f.cas+=d;else if(d<0&&sum>0){const k=T/sum;FB_G.forEach(g=>f[g]=Math.round(f[g]*k));f.cas+=Math.round(T-fbSum(b))}
 return f}
function fbSyncAll(){if(S&&S.fans)Object.keys(S.fans).forEach(fbSync)}
/* one aired (or projected) segment, as the fans see it */
/* a match as a verdict names it: no winner or finish ("A vs B"), special matches by their own name */
function fbMatchName(m){try{return typeof isSp==='function'&&isSp(m)?'The '+spName(m).replace(/^the /i,''):m.sides.map(sideName).join(' vs ')}catch(e){return ''}}
/* v586: what actually happened in a match, for X Redditino's timeline (the fans post about the real result): who won, how,
   whether someone ran in or got hurt, whether a belt changed hands, and each side's pronouns (he / she / they for a team) */
function fbSdG(side){if(!side||side.length!==1)return 't';const w=S.w[side[0]];return w&&sexOf(w)==='F'?'f':'m'}
function fbSegFacts(m){try{const o={sg:m.sides.map(fbSdG),fin:typeof finOf==='function'?finOf(m):'clean'};
 if(m.winner!=null&&m.sides[m.winner]&&!m.nc)o.w=m.winner;
 const inj=m.sides.flat().filter(id=>S.w[id]&&S.w[id].inj>0);if(inj.length)o.inj=inj.map(id=>[S.w[id].name,sexOf(S.w[id])==='F'?'f':'m']);
 const t=m.title&&S.titles&&S.titles[m.title];if(t){o.tn=t.n;if(o.w!=null&&typeof AW==='function'&&t.won===AW()&&t.holders.length&&m.sides[o.w].every(id=>t.holders.includes(id)))o.tc=1}
 const ri=typeof riOn==='function'&&riOn(m);if(ri&&S.w[ri.x])o.rx=[S.w[ri.x].name,sexOf(S.w[ri.x])==='F'?'f':'m',m.ri.k];
 return o}catch(e){return {}}}
function fbSeg(m,st,me,run=riOn(m),plan=chaosPlan(m,run),ppv,storyHeat=fbHeat(m)){
 const ids=m.sides.flat(), physical=chaosPhysical(plan);
 const sg={
  k:'match',ids,n:ids.length,stip:stipKey(m),type:m.type,ri:!!run||physical,ric:run?.k==='cost',
  fin:typeof finOf==='function'?finOf(m):'clean',sd:m.sides.map(x=>x.slice()),st,me:!!me,title:!!m.title,
  tpf:m.title&&S.titles&&S.titles[m.title]&&typeof presF==='function'?presF(S.titles[m.title]):1,
  txt:typeof matchText==='function'?matchText(m):'',nm:fbMatchName(m),
  sn:(()=>{try{return m.sides.map(sideName)}catch(e){return []}})(),h:storyHeat,...(typeof isMeat==='function'&&isMeat(m)?{mm:1}:{}),...fbSegFacts(m)
 };
 if(physical){
  const beats=plan.beats.length+Number(!!plan.end);
  sg.chaosExtra=Math.min(FB_CHAOS_EXTRA,beats*FB_CHAOS_BEAT)*seenMul(m,'ri',ppv??curShow().ppv,fbHeat(m));
 }
 return sg;
}
function fbPromo(p,st){return {k:'promo',ids:[p.a,p.b].filter(id=>id&&S.w[id]),st,txt:(S.w[p.a]?S.w[p.a].name:'')+(p.b&&S.w[p.b]?' & '+S.w[p.b].name:'')}}
/* how much a match speaks to each group: each wrestler gives their share to their group (two groups .6/.4; undiscovered and
   casual draws reach only casuals), the stipulation adds its group, a run-in or a screwy finish feeds Chaos fiends, and a
   match where everyone shares one group is purer (x1.4). Capped per match. */
/* an Ace gives every style crowd a small share of the match, after each crowd's own taste (one on one: ACE_FEED/2 each). v978: handed a free Ace
   and not booking around it, a GM's season on Normal gained -12K fans at .4, +10K at .8 and +44K at 1.2 (of ~385K) */
let ACE_FEED=.8;
function fbAce(sg){if(!sg||sg.k!=='match'||!S.ace)return 0;const n=(sg.ids||[]).filter(id=>isAce(S.w[id])).length;return n?ACE_FEED*n/sg.ids.length:0}
function fbExpo(sg){const e={};const add=(g,v)=>{if(g&&g!=='cas'&&g!=='und')e[g]=(e[g]||0)+v};
 if(sg.k==='promo'){sg.ids.forEach(id=>{const w=S.w[id];if(w&&fgOf(w).includes('chaos'))add('chaos',.6)});return e}/* v642: a Chaotic wrestler's wild promo (was .4) */
 const ws=sg.ids.map(id=>S.w[id]).filter(Boolean);const n=ws.length||1;const tags=[];
 ws.forEach(w=>{const gs=fgOf(w);const t=gs.slice();gs.forEach((g,i)=>add(g,(gs.length>1?(i?.4:.6):1)/n));
  /* v403: a found hidden specialty opens a second crowd — in their specialty match a wrestler also reaches the crowd that
     stipulation speaks to (a flyer who's a natural in a cage brings in Bloodhounds), and counts as theirs for a pure match */
  const sp=fbSpecGroup(w,sg.stip);if(sp&&!gs.includes(sp)){add(sp,1/n);t.push(sp)}tags.push(t)});
 add(FB_STIP[sg.stip],((FB_PULL[sg.stip]||FB_STIP0)+FB_STIP1*Math.min(1,(sg.h||0)/FB_STIPH))*(sg.rep?FB_REP:1));if(sg.ri||FB_SCREW.includes(sg.fin))add('chaos',.5);/* v637: a screwy finish feeds Chaos fiends like a run-in (one taste, not both) */
 const hc=tags.map(gs=>gs.filter(g=>FB_HC.includes(g)));if(hc.length>1&&hc.every(x=>x.length)){FB_HC.forEach(g=>{if(hc.every(x=>x.includes(g))&&e[g])e[g]*=g==='blood'?1.6:1.4})}/* v642: Violent vs Violent is what Bloodhounds crave most */
 /* v642: each crowd's own taste */
 const has=g=>tags.filter(t=>t.includes(g)).length,sd=sg.sd||[];
 /* Technical Purists: only a technician on every side truly satisfies them (tech vs tech, or a tag match with one on each team) */
 if(e.tech&&sd.length>1&&!sd.every(s=>s.some(id=>S.w[id]&&fgOf(S.w[id]).includes('tech'))))e.tech=Math.min(e.tech,.5);
 /* Flippy fans: one flyer is enough; several flyers in a multi-person match is a spotfest */
 const fl=has('flip');if(fl){e.flip=Math.max(e.flip||0,FB_FLY1);if(fl>=2&&(FB_MULTI[sg.type]||sd.length>2))e.flip*=1.3}
 /* Chaos Fiends: whatever their unpredictable favorites get up to in the ring is nearly a full serving */
 if(has('chaos'))e.chaos=Math.max(e.chaos||0,FB_CHAOS1);
 if(sg.chaosExtra)add('chaos',sg.chaosExtra);
 /* Meatheads: a squash is their kind of match; an all-Beefy match is their dream */
 if(sg.type==='squash')add('beef',.5);
 const meat=fbMeat(sg);if(meat)e.beef=FB_MEAT;
 const ac=fbAce(sg);if(ac)FB_HC.forEach(g=>add(g,ac));
 for(const g in e)e[g]=Math.min(g==='flip'?1.4:g==='beef'&&meat?FB_MEAT:FB_CAP,e[g]);return e}
function fbExpect(g,b){return FB_XHOLD?FB_X0+(g==='cas'?0:fbP(g).bar):(S.fbx?.[b]?.[g]||FB_X0)}
/* Book's Expected crowd draw. The card as booked is settled by fbCalc itself, the same call the show makes, once for each of
   FB_LUCK's fixed nights, so the status is the verdict the reveal is most likely to give and `close` says which way luck could tip it ('up' or 'down', else false).
   Finishes, run-ins, follow-ups and cash-ins air as booked, promos have no luck, and a promo's heat counts for the matches after it.
   Only match luck, creative control, match surprises and open challenges are left to the night. */
const FB_NIGHTS=40,FB_CLOSE=.7;
const FB_LUCK=(()=>{const r=seeded('book-crowds');return Array.from({length:FB_NIGHTS},()=>Array.from({length:20},()=>Array.from({length:4},()=>r())))})();
/* the segments that would air, with st(night) giving the stars on one of those nights (null: an ordinary night) */
function fbBookSegs(card,show){
 /* a promo's heat carries into the matches after it, on a copy put back when we're done */
 const heat=S.heat;S.heat={...heat};
 try{return fbBookRun(card,show)}finally{S.heat=heat}
}
function fbBookRun(card,show){
 const segs=[],open=[],rows=[];
 card.forEach((slot,i)=>{
  const d=slot?.d;
  if(!d)return;
  if(slot.k==='promo'&&S.w[d.a]&&!S.w[d.a].inj&&(!d.b||S.w[d.b]&&!S.w[d.b].inj)&&PT[d.type])rows.push({i,promo:d});
  else if(slot.k==='match'&&ocPending(d)){
   const issuer=ocIssuer(d);
   if(issuer&&!issuer.inj)rows.push({i,open:issuer});
  }else if(slot.k==='match'){
   let m={...d};
   spHeal(m);
   if(!validMatch(m)||m.sides.flat().some(id=>S.w[id].inj))return;
   if(m.title&&!eligibleTitles(m).includes(m.title))m.title='';
   if(m.sides===d.sides&&m.title===d.title)m=d;
   rows.push({i,m});
  }
 });
 const ms=rows.filter(r=>!r.promo),last=ms[ms.length-1];
 const chant=S.chant?.p?.w===AW()&&!S.chant.p.hit?S.chant.p.id:null;
 const debuted=new Set();let chanted=false;
 for(const row of rows){
  const {i,m,promo}=row;
  if(row.open){open.push({i,issuer:row.open});continue}
  const pos=ms.length>=3&&row===last?'me':ms.length>=3&&row===ms[0]?'open':'mid';
  const sg=m?fbSeg(m,0,row===last,riOn(m),undefined,show.ppv):fbPromo(promo,0);
  /* what the night is already sure to add: a debut, the crowd's chant, a running arc */
  let bonus=0;
  for(const w of m?debutWsOf(m):sg.ids.map(id=>S.w[id]))if(w?.deb&&!debuted.has(w.id)){debuted.add(w.id);bonus+=debutStars(w,show.ppv)}
  bonus=Math.min(1,bonus);
  if(chant&&!chanted&&sg.ids.includes(chant)){chanted=true;bonus+=CHANT_ST}
  const arc=typeof arcPeek==='function'?arcPeek(m||promo,pos,sg):0;
  let rating=null,st,rate,belt=null;
  if(m){
   if(m.title)belt=fbBookBelt(m,show.ppv);
   const cash=fbBookCash(m,belt);
   if(cash){bonus+=cash.st;if(cash.belt)belt=cash.belt}
   /* rate() re-rates a changed version of the match later, with the heat it has here */
   const heatNow=S.heat;
   rate=x=>{const was=S.heat;S.heat=heatNow;
    try{return rateMatch(x,{preview:true,ppv:show.ppv,allin:show.ppv&&SUPER(S.week),special:!!show.special,pos})}finally{S.heat=was}};
   rating=rate(m);
   const sq=isSq(m);
   const refuses=!m._hrFinal&&ccLosers(m,'p').length>0;
   st=(r,plus=0,rt=rating)=>{
    const spark=sq?0:Math.max(0,rt.sw-3-rt.risk);
    const roll=j=>r?r[j]*2-1:0;
    const raw=rt.raw+plus+(sq?roll(0)*.25*STAR_PER:roll(0)*3+roll(1)*rt.risk
     +spark*(SPARK_HI+SPARK_LO)/(SPARK_HI-SPARK_LO)+spark*roll(2)/Math.sqrt(rt.unknown||1));
    const u=uStars(raw)-(refuses&&r&&r[3]<.5?.25:0);
    return clamp((arc?uAdd(u,arc):u)+bonus,.25,5);
   };
  }else{
   /* a promo has no luck in it, and the heat it stirs up counts for a match between them later tonight */
   const res=promo.res||promoPeek(promo),base=clamp(res.stars+bonus+arc,.5,5);
   st=()=>base;
   if(promo.b)S.heat={...S.heat,[key(promo.a,promo.b)]:signHeat(promo,res)};
  }
  segs.push({i,n:segs.length,m,promo,sg,rating,st,rate,belt});
 }
 return {segs,open};
}
/* the belt's pull once its match has aired: applyMatch moves its prestige by the stars and the result before the fans judge it */
function fbBookBelt(m,ppv){
 const t=S.titles[m.title],win=m.sides[m.winner]||[],held=t.holders.length>0;
 const keeps=held&&t.holders.every(id=>win.includes(id)),crowns=!m.nc&&!keeps&&finCrowns(m);
 const first=crowns&&t.inaug&&ppv&&firstHeat(m)>=FIRST_HEAT,potato=crowns&&!t.inaug&&held&&t.won!=null&&AW()-t.won<3;
 return {crowns,pf:st=>{
  const after={prestige:t.prestige};
  if(!m.nc){
   prestUp(after,(st-3)*2);
   if(keeps&&st>=3+MB_SHIFT)prestUp(after,1);
   if(first)after.prestige+=FIRST_PRES;else if(potato)after.prestige-=8;
   after.prestige=clamp(after.prestige,10,100);
  }
  return presF(after)}};
}
/* a Money in the Bank cash-in booked on a match (cashAfter): its lift, and the new champion when it's set to work. As on the
   night, only the match's own belt changing hands counts with Casuals */
function fbBookCash(m,belt){
 const c=m.cash,A=c&&S.w[c.a],t=c&&S.titles[c.t],all=m.sides.flat();
 if(!A||!t||!mitbOf(c.a)||A.inj)return null;
 if(c.bell)return m.title===c.t&&all.includes(c.a)?{st:.25}:null;
 const on=m.title===c.t,champ=on&&belt.crowns?m.sides[m.winner]:t.holders;
 if(champ.length!==1||champ[0]===c.a||!all.includes(champ[0])||S.w[champ[0]].own!==A.own)return null;
 return c.w?{st:.5,belt:on&&{crowns:true,pf:belt.pf}}:{st:.25};
}
const FB_BOOK_LV={'Loved it':2,'Big draw':2,'Wanted more':1,'On board':1,'Let down':0,'Ignored':0,'Tuned out':0};
/* which way luck is likelier to move a close one: 'up' or 'down' (down on a tie) */
const fbBookLean=(t,vd)=>Object.entries(t).reduce((a,[x,n])=>a+n*Math.sign(FB_BOOK_LV[x]-FB_BOOK_LV[vd]),0)>0?'up':'down';
/* Watching or Hooked, the casuals are staying: Book calls both On board */
const fbBookVd=(g,vd)=>g==='cas'&&(vd==='Watching'||vd==='Hooked')?'On board':vd;
/* a style crowd with nothing on the card for them */
const FB_BOOK_WANT={
 tech:'Book two technicians one-on-one',
 blood:'Book a Violent wrestler or a bloody stipulation',
 flip:'Book a high-flyer',
 chaos:'Book a Chaotic wrestler, a run-in or a screwy finish',
 beef:'Book a Beefy wrestler'};
const FB_BOOK_STYLE={tech:'technical wrestling',blood:'violence',flip:'high-flying',chaos:'chaos',beef:'Beefy wrestling'};
const FB_BOOK_FIN={cheat:'cheating finish',dq:'DQ finish',co:'count-out finish'};
const FB_OWED=2;
/* v1219: how many shows running a crowd has been missed, while tonight's card still misses them too (0 under FB_OWED). A style crowd
   is missed without a full serving, the same line fbHoldLoss starves them under, however good the matches were. Casuals have
   no servings, so theirs counts the shows that lost some of them, and only when tonight is set to as well. */
function fbBookOwed(g,d,vd,segs){
 if(g==='cas'){const n=-fbTrend(g).n;return vd==='Tuned out'&&n>=FB_OWED?n:0}
 if(d.E>=1||g==='beef'&&fbLook(segs))return 0;/* any Beefy wrestler on the show holds the Meatheads, as in fbHoldLoss */
 const hist=S.fbh.p[g]||[],served=hist.findIndex(x=>x>=1),n=served<0?hist.length:served;
 return n>=FB_OWED?n:0;
}
const FB_BOOK_ONE={tech:['technician','technicians'],blood:['Violent wrestler','Violent wrestlers'],flip:['high-flyer','high-flyers'],chaos:['Chaotic wrestler','Chaotic wrestlers'],beef:['Beefy wrestler','Beefy wrestlers']};
/* what in a segment speaks to a style crowd: named draws, and the wrestlers of theirs no named draw covers */
function fbBookDraws(g,{m,promo,sg}){
 if(promo)return {named:['Chaotic promo'],own:[]};
 const is=id=>fgOf(S.w[id]).includes(g),all=m.sides.every(side=>side.some(is)),named=[];
 let own=sg.ids.filter(is);
 const pure=g==='beef'&&fbMeat(sg)?(sg.mm?'Meat Madness':'All-Beefy match'):own.length&&all&&{tech:'Technicians on each side',blood:'Violent vs Violent'}[g];
 if(pure){named.push(pure);own=[]}
 if(FB_STIP[sg.stip]===g||sg.ids.some(id=>fbSpecGroup(S.w[id],sg.stip)===g))named.push(STIPS[sg.stip].n);
 if(g==='beef'&&sg.type==='squash')named.push('Squash');
 if(g==='chaos'){
  if(sg.ri)named.push('Run-in');
  else if(FB_SCREW.includes(sg.fin))named.push(FINS[sg.fin].n);
 }
 if(!named.length&&!own.length&&fbAce(sg))named.push('The Ace');
 return {named,own};
}
/* "3 high-flyers across 2 matches", then each named draw, ×2 when it's on the card twice */
function fbBookDrawn(g,list){
 const tally={};list.forEach(({named})=>named.forEach(x=>tally[x]=(tally[x]||0)+1));
 const isPure=x=>['Technicians on each side','Violent vs Violent','Meat Madness','All-Beefy match'].includes(x);
 const named=Object.entries(tally).sort((a,b)=>isPure(b[0])-isPure(a[0])).map(([x,n])=>n>1?`${x} ×${n}`:x);
 const n=new Set(list.flatMap(x=>x.own)).size,ms=list.filter(x=>x.own.length).length;
 if(!n)return named;
 const pure=Object.keys(tally).some(isPure);
 const own=`${n} ${pure?'more ':''}${FB_BOOK_ONE[g][n>1?1:0]}${ms>1?` across ${ms} matches`:n>1?' in one match':''}`;
 return pure?[named[0],own,...named.slice(1)]:[own,...named];
}
function fbBookCoverage(card,show){
 const {segs,open}=fbBookSegs(card,show);
 const opts={allin:show.ppv&&SUPER(S.week),newch:0};
 const tally=Object.fromEntries(FB_G.map(g=>[g,{}])),loses=Object.fromEntries(FB_G.map(g=>[g,0])),said=Object.fromEntries(FB_G.map(g=>[g,{}]));
 const sgs=segs.map(x=>x.sg);
 for(const night of [null,...FB_LUCK]){
  opts.newch=0;
  segs.forEach((x,n)=>{
   x.sg.st=x.st(night&&night[n%night.length]);
   if(x.belt){x.sg.tpf=x.belt.pf(x.sg.st);if(x.belt.crowns)opts.newch=Math.max(opts.newch,x.sg.tpf)}
  });
  const r=fbCalc('p',sgs,show,opts);
  for(const g of FB_G){
   const vd=fbBookVd(g,r.vd[g]);
   if(night){tally[g][vd]=(tally[g][vd]||0)+1;if(r.pct[g]<0)loses[g]++}
   said[g][vd]||={...r.dt[g],short:sgs.filter(sg=>sg.st<fbExpect(g,'p'))};
  }
 }
 const unfinished=card.some(sl=>sl&&!sl.opt&&!sl.d&&(sl.k==='match'||sl.k==='promo'));
 const at=sg=>segs.find(x=>x.sg===sg),slot=sg=>at(sg).i;
 const out={};
 for(const g of FB_G){
  const [vd,n]=Object.entries(tally[g]).sort((a,b)=>b[1]-a[1])[0];
  const notes=[],note=(tone,text,slots=[])=>notes.push({tone,text,slots});
  const promoOnly=vd==='Watching';
  const crowd=out[g]={vd,level:promoOnly?0:FB_BOOK_LV[vd],close:segs.length>0&&n/FB_NIGHTS<FB_CLOSE&&fbBookLean(tally[g],vd),notes,unfinished,promoAppearance:promoOnly};
  /* a taste that still loses fans on most nights: warn once the card is full */
  if(vd==='Wanted more'&&!unfinished&&loses[g]>FB_NIGHTS/2){crowd.loses=true;crowd.level=0}
  const d=said[g][vd];
  if(g==='cas')fbBookCas(crowd,d,segs,show,note);
  else fbBookStyle(g,crowd,d,at,slot,note,i=>mLab(card,i),card,show);
  if(promoOnly)note('muted','A Beefy promo keeps them watching',segs.filter(x=>x.promo&&fbLook([x.sg])).map(x=>x.i));
  crowd.owed=fbBookOwed(g,d,vd,sgs);
  if(crowd.owed){const run=['two','three'][crowd.owed-2]||crowd.owed;notes.unshift({tone:'bad',text:g==='cas'?`Lost some of them the last ${run} shows`:`Underserved the last ${run} shows`,slots:[]})}
  const oc=open.filter(o=>g==='cas'||fgOf(o.issuer).includes(g)).map(o=>o.i);
  if(oc.length)note('muted','Open challenge not counted: opponent decided live',oc);
 }
 return out;
}
/* one line of what draws them, then the main thing holding them back, in the order fbVerdict judges it */
function fbBookStyle(g,crowd,d,at,slot,note,lab,card,show){
 const pc=d.pc.map(([sg])=>sg);
 const list=pc.map(sg=>fbBookDraws(g,at(sg))),drawn=fbBookDrawn(g,list);
 if(drawn.length)note('good',drawn.slice(0,3).join(', '),pc.map(slot));
 crowd.taste=d.E<1;
 if(d.pen<0){
  const hit=d.hit.map(at),n={};
  hit.forEach(({sg})=>[sg.ric&&'run-in',fbScrewTech(sg)&&FB_BOOK_FIN[sg.fin]].forEach(x=>{if(x)n[x]=(n[x]||0)+1}));
  const causes=Object.entries(n).map(([x,k])=>`the ${x}${k>1?x.endsWith('finish')?'es':'s':''}`),end=causes.pop();
  note('bad','They’ll hate '+(causes.length?causes.join(', ')+' and ':'')+end,hit.map(x=>x.i));
 }
 if(crowd.vd==='Ignored')note('muted',FB_BOOK_WANT[g]);
 else if(crowd.vd==='Wanted more'&&d.E<1){if(!(d.pen<0))fbBookMore(g,pc.map(at),note,lab)}
 else if(crowd.close&&!(d.pen<0)&&crowd.vd==='Loved it')
  note('muted','A better match would make sure of it',pc.filter(sg=>sg.k==='match').map(slot));
 else if(crowd.vd==='Wanted more'||crowd.vd==='Let down'&&d.pc.reduce((a,x)=>a+x[1],0)<=0){
  const low=pc.filter(sg=>d.short.includes(sg)).map(at).sort((a,b)=>a.i-b.i);
  if(low.length)fbBookShort(g,low,note,pc.filter(sg=>sg.k==='match').length,lab,d.E>=1,card,show);
 }
 /* repetition trims what a good night gains and never moves the verdict, so it reads as context, and only when there's a gain to trim */
 if(d.burn<1&&d.pc.reduce((a,x)=>a+x[1],0)>0)note('muted',`${d.burn>.7?'Second show':d.run>3?'Yet another show':'Third show'} in a row packed with ${FB_BOOK_STYLE[g]}: ${Math.round((1-d.burn)*100)}% fewer new fans`);
 const rep=pc.filter(sg=>sg.rep&&FB_STIP[sg.stip]===g);
 if(rep.length)note('bad',`${STIPS[rep[0].stip].n} two shows running draws less`,rep.map(slot));
}
const fbBookName=l=>l.main?'the main event':l.lab;
/* only a taste so far: one booking (never the only one, so it says Try) that fbExpo says gives them a full serving. Spreading their wrestlers over the card rarely does */
function fbBookMore(g,theirs,note,lab){
 const is=id=>fgOf(S.w[id]).includes(g),[one,many]=FB_BOOK_ONE[g],ms=theirs.filter(x=>x.m);
 const spot=g==='chaos'&&ms.find(({sg})=>sg.ids.some(is)&&!sg.ri&&!FB_SCREW.includes(sg.fin)&&sg.type!=='squash'&&fbExpo({...sg,ri:true}).chaos>=1);
 if(spot){
  const who=fbBookName(lab(spot.i)),screwy=FB_SCREW.some(k=>!finWhy(spot.m,k));
  return note('muted',`${who[0].toUpperCase()+who.slice(1)} needs a run-in${screwy?' or screwy finish':''}`,[spot.i]);
 }
 if(g==='flip'){
  const es=[FB_FLY1,...theirs.map(x=>fbExpo(x.sg).flip)].sort((a,b)=>b-a);
  if(es.reduce((a,e,i)=>a+e*(FB_W[i]||0),0)>=1)return note('muted','Try one more match with a high-flyer');
  return note('muted','Try a high-flyer in two matches, or two one-on-one');/* FB_FLY1 twice is a full serving on its own */
 }
 if(ms.some(({sg})=>sg.type==='singles'&&sg.ids.every(is)))return note('muted',`Try another ${one} vs ${one} match`);
 note('muted',`Try two ${many} one-on-one${g==='beef'?' or Meat Madness':''}`);
}
/* One change the player can make tonight that gets every match that falls short to what the crowd expects on most nights,
   still serving that crowd as much: a stipulation they can book and afford, else a swap for someone free (a hotter rival, or a
   stronger worker). '' when nothing would do it. Each change is rated as the show would rate it. */
function fbBookFix(g,ms,card,show){
 const need=fbExpect(g,'p');
 const lands=(x,plus,rt)=>FB_LUCK.filter(night=>x.st(night[x.n%night.length],plus,rt)>=need).length>=FB_NIGHTS*.6;/* a bare majority can still read as short */
 const serves=(x,m)=>(fbExpo(fbSeg(m,0,x.sg.me,riOn(m),undefined,show.ppv))[g]||0)>=Math.min(1,fbExpo(x.sg)[g]||0)-.001;
 if(ms.every(x=>stipKey(x.m)==='std')){
  const left=bgLeft('p',card);
  const ks=Object.keys(STIPS).filter(k=>k!=='std'&&stipPrice(k,'p')*ms.length<=left&&ms.every(x=>{
   if(!stipOk(k,x.m.type,show.ppv,x.m)||bngLock(STIPS[k],x.m))return false;
   const m={...x.m,stip:k};
   return serves(x,m)&&lands(x,0,x.rate(m));
  })).sort((a,b)=>(FB_STIP[b]===g)-(FB_STIP[a]===g)||stipPrice(a,'p')-stipPrice(b,'p'));
  if(ks.length)return ks.slice(0,2).map(k=>STIPS[k].n).join(' or ')+' would help';
 }
 const busy=new Set(card.flatMap(({d}={})=>d?[d.a,d.b,d.ri?.x,...(d.sides||[]).flat()]:[]).filter(Boolean));
 const free=ownList('p').filter(w=>!w.inj&&!busy.has(w.id));
 /* who could come in: heat when the swap works because of the feud, work when it works on the work alone */
 const swaps=x=>{
  const out={heat:new Set(),work:new Set()},ids=x.m.sides.flat();
  if(ids.length>4||x.m.tour||isSp(x.m))return out;
  /* a changed line-up rates without tonight's wear so far, so carry that over */
  const wear=x.rating.raw-x.rate({...x.m,sides:x.m.sides.map(s=>s.slice())}).raw;
  for(const gone of ids)for(const w of free){
   const m={...x.m,sides:x.m.sides.map(s=>s.map(id=>id===gone?w.id:id))};
   if(m.title&&!eligibleTitles(m).includes(m.title)||!serves(x,m))continue;
   const rt=x.rate(m);
   if(!lands(x,wear,rt))continue;
   const heat=r=>r.bd.parts.find(p=>p[0]==='Feud heat')?.[1]||0;
   const to=lands(x,wear-Math.max(0,heat(rt)-heat(x.rating)),rt)?out.work:out.heat;
   if(to.has(w.id)||to.size>=ms.length)continue;
   /* on the card itself: whoever goes may take a chant, an arc's bonus or a clean finish with them */
   const sg=fbBookSegs(card.map((c,i)=>i===x.i?{...c,d:{...c.d,sides:m.sides}}:c),show).segs.find(y=>y.i===x.i);
   if(sg?.m&&lands(sg,0,sg.rating))to.add(w.id);
  }
  return out;
 };
 /* each match needs its own wrestler: one free star can't fix two */
 const each=(sets,used=[])=>!sets.length||[...sets[0]].some(id=>!used.includes(id)&&each(sets.slice(1),[...used,id]));
 const can=ms.map(swaps);
 return each(can.map(c=>c.heat))?`${ms.length>1?'Hotter feuds':'A hotter feud'} would help`:each(can.map(c=>new Set([...c.work,...c.heat])))?'Stronger workers would help':'';
}
function fbBookShort(g,low,note,theirs,lab,full,card,show){
 const tired=low.filter(({rating})=>rating?.bd.parts.some(([name,value])=>name==='Tired legs'&&value<=-2));
 const ms=(tired.length?tired:low).filter(x=>!x.promo),n=ms.length;
 const names=ms.map(x=>lab(x.i)).map(fbBookName);
 const who=n===1?names[0]:n===2?(theirs===2?'both matches':names.join(' and ')):'their matches';
 if(tired.length)return note('muted',`Tired wrestlers may hold ${who} back`,low.map(x=>x.i));
 if(!n)return note('muted','Needs a better talker or more heat',low.map(x=>x.i));
 if(low.every(x=>x.sg.type==='squash'))return note('muted','A squash alone won’t impress them',low.map(x=>x.i));
 /* say they've got enough of their style, so the fix never reads as something the crowd itself wants */
 const say=`${full?`Plenty of ${FB_BOOK_STYLE[g]}, but `:''}${who} may fall short of ${fracTxt(fbExpect(g,'p'))}★`,fix=fbBookFix(g,ms,card,show);
 note('muted',`${say[0].toUpperCase()+say.slice(1)}${fix?`. ${fix}`:''}`,low.map(x=>x.i));
}
/* On board: what's drawing them. Big draw: what lifts the card past a normal night. Tuned out: the best fix. */
function fbBookCas(crowd,d,segs,show,note){
 if(!segs.length)return note('muted','Book stars, a title match or a hot feud');
 const ms=segs.filter(x=>x.m),l=[];
 const big=crowd.vd==='Big draw',lift=big?fbCasLift(d,show):[];
 const add=(k,text,from)=>{if(big?lift.includes(k):d[k]>=.3)l.push([big?-lift.indexOf(k):d[k],text,from.map(x=>x.i)])};
 add('stars','Star power',segs.filter(x=>x.sg.ids.some(id=>S.w[id].pop>=FB_STAR)));
 const titles=ms.filter(x=>x.sg.title),types=ms.filter(x=>x.sg.stip!=='std'||FB_MULTI[x.sg.type]);
 add('tl',titles.length>1?'Title matches':'Title match',titles);
 add('story','Hot feud',ms.filter(x=>x.sg.h>FB_STORY0).sort((a,b)=>b.sg.h-a.sg.h).slice(0,FB_STORYW.length));
 add('spec',types.length>1?'Big match types':'Big match type',types);
 add('prod','Big production',[]);
 if(big)add('q','Strong matches',[]);
 l.sort((a,b)=>b[0]-a[0]).splice(3);
 if(l.length)note('good',l.map(x=>x[1]).join(', '),l.flatMap(x=>x[2]));
 /* fbCalc stops counting at FB_SPECCAP */
 if(types.length*FB_SPEC>FB_SPECCAP+.01)note('muted','Only two big match types count with Casuals',types.map(x=>x.i));
 if(crowd.level)return;
 const miss=[[d.stars<1.6,'bigger stars'],[d.story<.3,'a hot feud'],[!d.tl,'a title match'],[!d.spec,'a big match type']].filter(x=>x[0]).map(x=>x[1]).slice(0,2);
 /* the same order fbCasVerdict blames them in */
 if(d.q<=-.4&&-d.q>=-d.stars)note('muted','Needs better matches: stronger workers or hotter feuds');
 else note('muted',miss.length?'Needs '+miss.join(' or '):'Needs a stronger show');
}

/* Match-level style tags describe which crowds a matchup can reach. */
function fbMatchExpo(m){try{if(!m||!Array.isArray(m.sides)||!m.sides.flat().filter(Boolean).length)return null;return fbExpo(fbSeg(m,3,false))}catch(e){return null}}
/* v642: casuals come for the stars (80+ popularity) and the titles */
const FB_STAR=80;
function fbCasOf(m){try{return m.sides.flat().some(id=>S.w[id]&&S.w[id].pop>=FB_STAR)||!!m.title}catch(e){return false}}
function fbMatchGroups(m){const e=fbMatchExpo(m);if(!e)return [];const l=FB_HC.filter(g=>(e[g]||0)>=.5).sort((x,y)=>e[y]-e[x]);if(fbCasOf(m))l.unshift('cas');return l}
/* v908: star power is one smooth curve, with no ranks or top-N cut. Every wrestler on the card draws casuals by their own
   popularity: (pop - FB_SP0)^2, nothing at FB_SP0 or below, so draw climbs steeply toward the top (a 90 draws 2.25x an 80).
   The card's total D pulls with diminishing returns, FB_SPA*(1-e^(-D/FB_SPB)), so each extra star adds a little less and a
   stacked card levels off instead of running away; FB_SPN is the ordinary card's pull, so a card short on stars falls below
   it (a negative). Fitted so a typical TV card (88/82/78/74 at the top) rates what the old top-four average gave. Booking a
   name only ever adds draw, so the casuals light never dims as the card fills up. */
const FB_SP0=60,FB_SPA=32,FB_SPB=2750,FB_SPN=5.5;
function fbStarDraw(p){return p>FB_SP0?(p-FB_SP0)*(p-FB_SP0):0}
/* star points (in the units FB_TPK prices) from the popularity of everyone on the card */
function fbStarPts(pops){const D=pops.reduce((a,p)=>a+fbStarDraw(p),0);return FB_SPA*(1-Math.exp(-D/FB_SPB))-FB_SPN}
let FB_TPK=.16;/* v642: was .12 — with no Casual wrestlers, star power is what draws casuals *//* casuals' pull per star point (fbStarPts) */
/* v642: spectacle pulls casuals directly (was .4 a match, up to .8, beside Casual wrestlers' own draw) */
let FB_SPEC=.6,FB_SPECCAP=1.2;
/* v457: a promo's crowds, for the tag under it — Chaos fiends when one's on the mic */
function fbPromoGroups(p){try{if(!p||!p.a||!S.w[p.a])return [];const e=fbExpo(fbPromo(p,3));return FB_HC.filter(g=>(e[g]||0)>0)}catch(e){return []}}
function fbPromoGroupsHtml(p){const l=fbPromoGroups(p);return l.length?`<span class="crseg">${l.map(g=>`<i class="fg-${g}" title="${FG_N[g]}">${fgIc(g)}</i>`).join('')}</span>`:''}
function fbGroupsHtml(m){const l=fbMatchGroups(m),ac=!!(m&&m.sides&&m.sides.flat().some(id=>isAce(S.w[id])));return l.length||ac?`<span class="crseg">${ac?`<i class="fg-ace" title="The Ace: a taste for every crowd">${fgIc('ace')}</i>`:''}${l.map(g=>`<i class="fg-${g}" title="${FG_N[g]}">${fgIc(g)}</i>`).join('')}</span>`:''}
Object.assign(window,{fbGroupsHtml,fbMatchGroups,fbPromoGroupsHtml});
/* v500: a crowd's verdict says what happened to them, with one reason that names the cause and one thing to try next time.
   Explanations only: none of this changes how fans are scored. */
/* Casuals' Big draw: a pull well past keeping them. Before a PPV's or special's multiplier, about the best one in five normal cards
   clears FB_BIG (measured over 372 bot shows). FB_CNORM is an ordinary full card's pull, so the reasons name what beat it. */
const FB_BIG={tv:5.3,ppv:6.6},FB_CNORM={tv:{stars:3.6,story:0,tl:0,spec:0,prod:0,q:.35},ppv:{stars:4.05,story:.15,tl:.5,spec:.3,prod:0,q:.5}};
const FB_CLIFT={stars:'star power',story:'hot feuds',tl:'title matches',spec:'big match types',prod:'big production',q:'strong matches'};
/* the one or two hooks that lifted the night most */
function fbCasLift(d,show){const N=FB_CNORM[show&&show.ppv?'ppv':'tv'];const l=Object.keys(N).map(k=>[k,d[k]-N[k]]).sort((a,b)=>b[1]-a[1]);
 return l.filter((x,i)=>!i||x[1]>=.25).slice(0,2).map(x=>x[0])}
const FB_VD={'Loved it':'good','Big draw':'good','Hooked':'good','Wanted more':'warn','Watching':'warn','Let down':'bad','Ignored':'bad','Tuned out':'bad'};
const FB_NONE={tech:'No technician vs technician tonight',blood:'No Violent clash or bloody stipulation',flip:'Nobody flying tonight',chaos:'No run-ins, screwy finishes, brawls or wild promos',beef:'No Beefy wrestlers on the show'};
const FB_NEXT={tech:'technician vs technician, or a tag match with a technician on each team, with a clean finish',blood:'Violent vs Violent, or a stipulation that guarantees blood',flip:'any match with a flyer in it, and a multi-person match full of them is even better',chaos:'a run-in, a screwy finish, a brawl, a wild promo or a Chaotic wrestler in the ring',beef:'a Beefy wrestler in a match, better yet a squash, a Meat Madness or any match with three or more Beefy wrestlers and nobody else'};
/* a promo says it's one */
function fbSegName(sg){const t=midName(sg.txt);return sg.k==='promo'?(t?t+'’s promo':'Their promo'):midName(sg.nm)||t||'Their match'}
function fbVerdict(g,o){const l=o.pc.map(([sg,c])=>({sg,c}));const want=`They want ${FB_NEXT[g]}.`;
 const what=o.ric?'the run-in':'the screwy finish';
 const fix=o.ric?'Keep run-ins from costing anyone the match.':'Give their kind of match a clean finish.';
 if(!l.length&&o.look)return {vd:'Watching',why:'A Beefy wrestler on the show was enough to keep them',nx:want,mt:''};
 if(!l.length){if(o.pen<0)return {vd:'Let down',why:`Hated ${what}, with nothing else for them`,nx:fix,mt:''};
  const h=o.hist[0];return {vd:'Ignored',why:FB_NONE[g]+(h===0?'. Second show running':h!=null&&h<1?'. No full serving two shows running':''),nx:want,mt:''}}
 const sum=l.reduce((a,x)=>a+x.c,0);const name=x=>fbSegName(x.sg);
 const top=l.slice().sort((a,b)=>b.c-a.c)[0],low=l.slice().sort((a,b)=>a.c-b.c)[0];
 /* how far their segments landed from what they expect, weighted like the score itself (sw = exposure x (stars - expectation + FB_FED)) */
 let wt=0,gap=0;l.forEach((x,i)=>{const w=FB_W[i]*(x.sg.me?FB_ME:1);const e=fbExpo(x.sg)[g]||0;wt+=e*w;gap+=e*w*(x.sg.st-o.X)});gap=wt?gap/wt:0;
 const short=sum<=0;
 if(o.pen<0&&(short||-o.pen>=sum))return {vd:'Let down',why:short?`${name(low)} fell short, and they hated ${what}`:`Liked ${name(top)}, but hated ${what}`,nx:fix,mt:name(top)};
 const but=o.pen<0?`, but hated ${what}`:'';
 if(short)return {vd:'Let down',why:`${name(low)} wasn’t good enough for them${but}`,nx:'Their match needs to be better. Pick the pairing that will earn the most stars.',mt:name(low)};
 if(o.E<1)return {vd:'Wanted more',why:o.pen<0?`Only a taste, and they hated ${what}`:`${name(top)} only gave them a taste`,nx:o.pen<0?fix:`Give them a fuller serving, like ${FB_NEXT[g]}.`,mt:name(top)};
 if(gap<0)return {vd:'Wanted more',why:`${name(top)} came close, but they expect better${but}`,nx:o.pen<0?fix:'Their match needs to be a little better.',mt:name(top)};
 return {vd:'Loved it',why:`${name(top)} delivered${o.burn<1?', though it’s getting familiar':''}${but}`,nx:o.pen<0?fix:o.burn<1?'Mix up what you give them.':'',mt:name(top)}}
function fbCasVerdict(o){const ms=o.segs.filter(s=>s.k==='match');const hot=ms.slice().sort((a,b)=>(b.h||0)-(a.h||0))[0];
 if(!o.segs.length)return {vd:'Tuned out',why:'Nothing on TV for them',nx:'Put a show on for them.',mt:''};
 const uu=o.up+o.story,star=o.sp*FB_TPK;const mt=hot?fbSegName(hot):'';
 if(uu>=o.big){const t=fbCasLift({stars:star,story:o.story,tl:o.tl,spec:o.spec,prod:o.prod||0,q:o.q},o.show).map(k=>FB_CLIFT[k]).join(' and ');
  return {vd:'Big draw',why:`${t[0].toUpperCase()+t.slice(1)} packed them in`,nx:'',mt}}
 if(uu>=FB_DRIFT){const hooked=uu>=FB_DRIFT+1;
  const best=[['story',o.story],['stars',star],['titles',o.tl],['spec',o.spec],['prod',o.prod||0],['q',o.q]].sort((a,b)=>b[1]-a[1])[0][0];
  const W={story:[`The feud in ${mt} pulled them in`,'the feuds'],stars:['The star power pulled them in','the star power'],draws:['Their kind of stars drew them in','their favorite stars'],titles:['The title action pulled them in','the title action'],spec:['The big match types pulled them in','the big match types'],q:['A better show than they’ve come to expect','the strong show'],prod:['The production pulled them in','the production']}[best];
  return hooked?{vd:'Hooked',why:W[0],nx:'',mt}:{vd:'Watching',why:`Just enough to keep them, mostly for ${W[1]}`,nx:'Give them one more reason to stay: stars, titles, a big stipulation or a hot feud.',mt}}
 const sd=Math.max(0,-star),qd=Math.max(0,-o.q);
 if(qd>=.4&&qd>=sd)return {vd:'Tuned out',why:o.sp>=0?'The stars were there, but the show wasn’t up to your usual':'The show wasn’t up to your usual and lacked star power',nx:'Win them back with a stronger show, especially the main event.',mt};
 if(sd>=.4)return {vd:'Tuned out',why:'Not enough star power at the top of the card',nx:'Put bigger stars on the card.',mt};
 const miss=[];if(o.sp<10)miss.push('bigger stars');if(o.story<.3)miss.push('a hot feud');if(!o.tl)miss.push('a title match');if(!o.spec)miss.push('a big match type');
 const m=miss.slice(0,2);if(!m.length)return {vd:'Tuned out',why:'The card didn’t give them quite enough',nx:'Win them back with a stronger show, especially the main event.',mt};
 return {vd:'Tuned out',why:`Not enough to hold them. The card needed ${m.join(' or ')}`,nx:`They want ${m.join(' or ')}.`,mt}}
/* the verdict for a crowd; results aired before v500 fall back to their old words */
function fbVd(r,g){if(r.vd&&r.vd[g])return [r.vd[g],FB_VD[r.vd[g]]||''];const w=fbWord(g,r.pct[g]||0)||['','',''];return [w[1],w[2]]}
/* reasons only for the night's three biggest moves */
function fbTopMoves(r){return FB_G.map(g=>[g,Math.abs(Math.round(r.after[g]-r.before[g]))]).filter(x=>x[1]>=100).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0])}
/* v505: the segment a crowd's verdict is about, small enough to keep on the result (X Redditino's timeline names its wrestlers) */
function fbSegBrief(segs,nm,x,g){if(!nm)return null;const sg=segs.find(s=>fbSegName(s)===nm);if(!sg)return null;
 const pr=sg.k==='promo';const sn=pr?sg.ids.map(id=>S.w[id]&&S.w[id].name).filter(Boolean):(sg.sn||[]);
 const o={k:sg.k,sn:sn.slice(0,4),st:sg.st,me:!!sg.me,title:!!sg.title,stip:sg.stip||''};
 /* v586: the facts the fans' posts are checked against (fbSegFacts), the crowd's bar, and the pronouns of each name */
 o.sg=pr?sg.ids.map(id=>S.w[id]&&sexOf(S.w[id])==='F'?'f':'m').slice(0,4):(sg.sg||[]).slice(0,4);
 if(!pr){o.type=sg.type;o.n=sg.n;o.fin=sg.fin||'clean';if(sg.ri)o.ri=1;if(sg.ric)o.ric=1;if(sg.w!=null)o.w=sg.w;if(sg.tc)o.tc=1;if(fbMeat(sg))o.meat=1;if(sg.mm)o.mm=1;if(sg.tn)o.tn=sg.tn;if(sg.inj)o.inj=sg.inj;if(sg.rx)o.rx=sg.rx;if(sg.h)o.h=Math.round(sg.h)}
 /* the crowd's own wrestler in it (casuals: the biggest star), for posts about that one person */
 try{const ws=sg.ids.map(id=>S.w[id]).filter(Boolean);const f=g&&g!=='cas'?ws.find(w=>fgOf(w).includes(g)):ws.slice().sort((a,b)=>b.pop-a.pop)[0];if(f)o.f=[f.name,sexOf(f)==='F'?'f':'m']}catch(e){}
 if(x!=null)o.x=Math.round(x*100)/100;return o}
/* v586: the night as a whole, for posts about the show rather than one match */
const FB_BLD=['street','lights','texas','barbed','bng','dog','iquit','lms','cage'],FB_WPN=['street','nodq','falls','tables','lights','lms','texas','barbed','bng','anarchy','stampede','dog'];
function fbShowFacts(segs,show){const ms=segs.filter(s=>s.k==='match');const f={};const on=(k,v)=>{if(v)f[k]=1};
 on('ppv',show&&show.ppv);on('bld',ms.some(s=>FB_BLD.includes(s.stip)));on('wpn',ms.some(s=>FB_WPN.includes(s.stip)));
 on('cage',ms.some(s=>s.stip==='cage'||s.stip==='bng'));on('lad',ms.some(s=>s.stip==='ladder'||s.type==='mitb'));on('tbl',ms.some(s=>s.stip==='tables'));on('sub',ms.some(s=>s.stip==='sub'));
 on('stip',ms.some(s=>s.stip&&s.stip!=='std'));on('multi',ms.some(s=>FB_MULTI[s.type]||s.stip==='tornado'));on('tagm',ms.some(s=>(s.sg||[]).includes('t')));
 on('ri',ms.some(s=>s.ri));on('ric',ms.some(s=>s.ric));on('scr',ms.some(s=>['cheat','dq','co'].includes(s.fin)));['cheat','dq','co','upset'].forEach(k=>on(k==='upset'?'up':k,ms.some(s=>s.fin===k)));on('cl',ms.length&&ms.every(s=>s.fin==='clean'&&!s.ric));
 on('title',ms.some(s=>s.title));on('tc',ms.some(s=>s.tc));on('inj',ms.some(s=>s.inj));on('heat',ms.some(s=>(s.h||0)>=FB_STORY0+15));
 on('promo',segs.some(s=>s.k==='promo'));on('sq',ms.some(s=>s.type==='squash'));on('meat',ms.some(fbMeat));on('mm',ms.some(s=>s.mm));on('beef',fbLook(segs));on('hi',ms.some(s=>s.st>=4+MB_SHIFT));on('lo',ms.length&&ms.every(s=>s.st<3+MB_SHIFT));
 const gs=ms.flatMap(s=>s.ids.map(id=>S.w[id]&&sexOf(S.w[id])==='F'?'f':'m'));on('fem',gs.includes('f'));on('allf',gs.length&&gs.every(g=>g==='f'));on('allm',gs.length&&gs.every(g=>g==='m'));
 return f}
/* the show's effect on each group (in %), with the reason. dry = a preview (nothing changes) */
function fbCalc(b,segs,show,o){o=o||{};const f=fbSync(b);const H=S.fbh[b];const res={pct:{},why:{},wy:{},vd:{},nx:{},mt:{},ms:{},E:{},avg:{},conv:{},best:{},dt:{}};/* dt: what each verdict was judged on, for the Book preview */
 /* v462: what each segment did for each crowd (in %), so the quarter-hour reveal can draw the night segment by segment */
 res.sc=segs.map(()=>({}));
 const sc=(sg,g,v)=>{const i=segs.indexOf(sg);if(i>=0&&isFinite(v))res.sc[i][g]=(res.sc[i][g]||0)+v};
 const X={};FB_G.forEach(g=>X[g]=fbExpect(g,b));/* v642: each crowd's own bar */
 const ppvK=show&&show.ppv?(o.allin?2:1.5):show&&show.special?1.5:1;
 const per={};FB_HC.forEach(g=>per[g]=[]);
 const last=(S.fbls&&S.fbls[b])||[];segs.forEach(sg=>{if(sg.k==='match')sg.rep=fbStipRepeat(sg,last)});
 segs.forEach(sg=>{const e=fbExpo(sg);for(const g in e)per[g].push({e:e[g],sg})});
 FB_HC.forEach(g=>{const l=per[g].sort((a,b)=>b.e-a.e);let E=0,sw=0,ss=0,sx=0;
  const pc=[];l.forEach((x,i)=>{const w=FB_W[Math.min(i,FB_W.length-1)];if(i>=FB_W.length)return;const ee=x.e*w;E+=ee;const c=ee*(x.sg.st-X[g]+FB_FED)*FB_PER*(x.sg.me?FB_ME:1);sw+=c;pc.push([x.sg,c]);ss+=x.sg.st*x.e;sx+=x.e});
  const hist=H[g]||[];const burn=fbCrowdBurn(E,hist);
  const kk=fbP(g).k;const pk=(sw>0?burn*ppvK:1)*kk;pc.forEach(([sg,c])=>{sc(sg,g,c*pk)});
  sw*=(sw>0?burn*ppvK:1)*kk;const hold=fbHoldLoss(g,E,hist,segs);
  let pen=0,ric=false;const hit=[];
  if(g==='tech')segs.forEach(s=>{
   if(s.k!=='match')return;
   const ri=fbRiTech(s), screw=fbScrewTech(s);
   if(ri)ric=true;
   if(ri||screw){hit.push(s);pen-=ri+screw;sc(s,g,-ri-screw)}
  });
  res.pct[g]=sw+hold+pen;res.E[g]=E;res.dt[g]={pc,E,burn,run:hist.slice(0,3).every(x=>x>=1.6)&&hist.length>2?4:0,pen,hit};res.avg[g]=sx?ss/sx:null;res.best[g]=l[0]?l[0].sg:null;
  const v=fbVerdict(g,{pc,E,burn,pen,X:X[g],hist,ric,look:g==='beef'&&fbLook(segs)});
  res.vd[g]=v.vd;res.wy[g]=res.why[g]=v.why;res.nx[g]=v.nx;res.mt[g]=v.mt;res.ms[g]=fbSegBrief(segs,v.mt,X[g],g);
  /* the best matches turn casuals into fans of that group */
  let cv=0;l.forEach(x=>{if(x.sg.st>=4+MB_SHIFT&&x.sg.st>X[g])cv+=f.cas*FB_CONV*x.e*(x.sg.st-3.75-MB_SHIFT)/(1.25-MB_SHIFT)});/* v626: the conversion bar moved up with the star scale (MB_SHIFT) */res.conv[g]=Math.round(cv)});
 /* casuals: tune out unless star power, titles, spectacle and a good show hook them */
 const ids=[...new Set(segs.flatMap(s=>s.ids))];const pops=ids.map(id=>S.w[id]?S.w[id].pop:0),sp=fbStarPts(pops);
 const draws=0;
 /* title matches hook casuals: up to two count, scaled by the average prestige of all of tonight's title matches (an average,
    not the two biggest, so a card with many title matches isn't judged by its best belts); a new champion too, by that belt's prestige */
 const tpfOf=s=>s.tpf==null?1:s.tpf,tSegs=segs.filter(s=>s.title),tAll=tSegs.reduce((a,s)=>a+tpfOf(s),0),tK=tSegs.length?Math.min(2,tSegs.length)/tSegs.length:0,ncF=o.newch?(o.newch===true?1:+o.newch):0;
 const tl=.6*tAll*tK+.6*ncF;const spec=Math.min(FB_SPECCAP,segs.filter(s=>s.k==='match'&&(s.stip!=='std'||FB_MULTI[s.type])).length*FB_SPEC);
 let cs=0,cw=0;segs.forEach((s,i)=>{const w=s.me?1.6:1;cs+=s.st*w;cw+=w});const cav=cw?cs/cw:0;
 const hs=segs.filter(s=>s.k==='match').map(s=>s.h||0).sort((x,y)=>y-x);let story=0;hs.slice(0,FB_STORYW.length).forEach((h,i)=>story+=Math.max(0,h-FB_STORY0)/FB_STORYH*FB_STORYW[i]);
 story=Math.min(FB_STORYCAP,story)*(show&&show.ppv?1.5:1);res.story=story;
 const pdc=segs.length&&typeof prodCas==='function'?prodCas(b,show):0;res.prod=pdc;
 let up=sp*FB_TPK+draws+tl+spec+pdc+(cav-X.cas)*FB_CAVK;if(!segs.length)up=0;if(up>0)up*=ppvK;
 /* v462: the same casual hooks, segment by segment (the tune-out drift and a new champion's bump belong to the whole night) */
 if(segs.length){const k=up>0?ppvK:1,cs2=(sg,v,w)=>sc(sg,'cas',v,w);
  {const dr=ids.map(id=>fbStarDraw(S.w[id]?S.w[id].pop:0)),D=dr.reduce((a,x)=>a+x,0),v=sp*FB_TPK*k;/* each wrestler's share of the star pull goes to their segment; with no draw at all, the shortfall is spread over the card */
  if(D>0)ids.forEach((id,i)=>{const sg=dr[i]&&segs.find(s=>s.ids.includes(id));if(sg)cs2(sg,v*dr[i]/D)});else segs.forEach(sg=>cs2(sg,v/segs.length))}
  segs.forEach(s=>{if(s.title)cs2(s,.6*tpfOf(s)*tK*k)});
  const spN=segs.filter(s=>s.k==='match'&&(s.stip!=='std'||FB_MULTI[s.type])).length;segs.forEach(s=>{if(s.k==='match'&&(s.stip!=='std'||FB_MULTI[s.type]))cs2(s,FB_SPEC*Math.min(1,FB_SPECCAP/(spN*FB_SPEC))*k)});
  segs.forEach(s=>{cs2(s,(s.st-X.cas)*(s.me?1.6:1)/cw*FB_CAVK*k)});
  if(pdc)segs.forEach(s=>cs2(s,pdc/segs.length*k));/* the production is in every entrance */
  const hm=segs.filter(s=>s.k==='match').sort((x,y)=>(y.h||0)-(x.h||0)).slice(0,FB_STORYW.length);let sr=0;const sv=hm.map((s,i)=>{const v=Math.max(0,(s.h||0)-FB_STORY0)/FB_STORYH*FB_STORYW[i];sr+=v;return v});
  const sk=sr>0?Math.min(FB_STORYCAP,sr)/sr*(show&&show.ppv?1.5:1):0;hm.forEach((s,i)=>{if(sv[i])cs2(s,sv[i]*sk)})}
 /* v578: the stars each segment has to reach to satisfy the crowd it mainly serves (a crowd it gives a real share to, else casuals) */
 res.bar=segs.map(sg=>{let g='cas',m=.5;const e=fbExpo(sg);FB_HC.forEach(h=>{if((e[h]||0)>=m){m=e[h];g=h}});return {g,b:X[g]}});
 res.nc=o.newch&&segs.length?.6*ncF*(up>0?ppvK:1):0;
 res.pct.cas=-FB_DRIFT+up+(segs.length?story:0);res.avg.cas=cw?cav:null;res.E.cas=1;
 res.dt.cas={stars:sp*FB_TPK,story,tl,spec,prod:pdc,q:(cav-X.cas)*FB_CAVK};
 const cv=fbCasVerdict({segs,up,story,sp,draws,tl,spec,prod:pdc,q:(cav-X.cas)*FB_CAVK,show,big:FB_BIG[show&&show.ppv?'ppv':'tv']*ppvK});
 res.vd.cas=cv.vd;res.wy.cas=res.why.cas=cv.why;res.nx.cas=cv.nx;res.mt.cas=cv.mt;res.ms.cas=fbSegBrief(segs,cv.mt,X.cas,'cas');res.xs=fbShowFacts(segs,show);
 return res}
/* apply a show's result: returns what each group did, for the results screen */
function fbApply(b,segs,show,o){const r=fbCalc(b,segs,show,o);const f=S.fb[b],X=S.fbx[b],H=S.fbh[b];const before=Object.assign({},f);
 const grow=1;/* gains come from the pool and casuals tune out in proportion, so growth levels off by itself (no fanGrowF) */let conv=0;const out={before,after:{},pct:r.pct,why:r.why,wy:r.wy,vd:r.vd,nx:r.nx,mt:r.mt,ms:r.ms,conv:0,flat:0,sc:r.sc,E:r.E,nc:r.nc,arcStory:r.arcStory,bar:r.bar,xs:r.xs};
 FB_G.forEach(g=>{const p=r.pct[g];let d=p>0?FB_POOL*FB_SHARE[g]*p/100*(g==='cas'?FB_GKC:FB_GKH)*grow:f[g]*p/100;f[g]=Math.max(0,f[g]+Math.round(d))});
 out.cv={};FB_HC.forEach(g=>{const c=Math.min(r.conv[g],f.cas*.05);if(c>0){out.cv[g]=Math.round(c);f[g]+=Math.round(c);f.cas-=Math.round(c);conv+=Math.round(c)}});
 /* everything else that moves fans on the night (head-to-head, main event war, debuts, chants, 5★ overflow) reaches casuals */
 const flat=Math.round(o.flat||0);if(flat){if(flat>0)f.cas+=Math.round(flat*(flat>0?grow:1));else f.cas=Math.max(0,f.cas+flat)}
 FB_HC.forEach(g=>{H[g]=[r.E[g]].concat(H[g]||[]).slice(0,3);if(!FB_XHOLD&&r.avg[g]!=null)X[g]+=FB_XK*(r.avg[g]-X[g])});if(!FB_XHOLD&&r.avg.cas!=null)X.cas+=FB_XKC*(r.avg.cas-X.cas);
 if(FB_XHOLD)FB_G.forEach(g=>X[g]=FB_X0);
 FB_G.forEach(g=>X[g]=clamp(X[g],2.5,4.6));
 S.fbls=S.fbls||{};S.fbls[b]=segs.filter(sg=>sg.k==='match'&&sg.stip&&sg.stip!=='std').map(sg=>sg.stip);
 let T=fbSum(b);if(T<50000){f.cas+=50000-T;T=50000}S.fans[b]=T;FB_G.forEach(g=>out.after[g]=f[g]);out.conv=conv;try{fbMoodAdd(b,{pct:r.pct,before})}catch(e){}return out}

/* ---- v400: fans switch shows. After a night with two or more shows, each group drifts toward the show that served it best.
   Casuals switch on any clear gap. Hardcore fans only walk out on a show that let them down tonight (their group went backwards)
   and only toward a show that fed them; Technical fans are the stickiest. Fans keep their group — a Bloodhound stays a Bloodhound,
   they just watch the other show. Capped per night. This replaced the flat head-to-head (+4K) and main event war (+3K) bonuses. ---- */
const FB_SW={cas:.035,tech:.025,blood:.05,flip:.06,chaos:.06,beef:.04},FB_SWGAP={cas:1,hc:1.5},FB_SWFULL={cas:8,hc:8};/* v642: casuals switch to a hotter show soonest (were .02 at a 1.5 gap) */
function fbDefect(order,out){if(order.length<2||!out.fb)return;const mv={};order.forEach(b=>mv[b]={});
 /* v587: with three or four shows, each show only loses fans to the shows that beat it, each pair's switch sized by that gap and
    split across the other shows (so a show loses about as much in a 4-GM night as head-to-head, and the night's best show
    doesn't take from everyone at once). Two shows work exactly as before. */
 FB_G.forEach(g=>{const r=order.filter(b=>out.fb[b]&&out.fb[b].pct&&out.fb[b].pct[g]!=null);if(r.length<2)return;
  const hc=g!=='cas',k=r.length-1,base={};r.forEach(b=>base[b]=S.fb[b][g]);
  const ws=r.slice().sort((a,b)=>out.fb[b].pct[g]-out.fb[a].pct[g]);
  r.forEach(L=>{const pl=out.fb[L].pct[g];ws.forEach(W=>{if(W===L)return;const pw=out.fb[W].pct[g],gap=pw-pl;
   if(gap<(hc?FB_SWGAP.hc:FB_SWGAP.cas))return;if(hc&&(pl>=0||pw<=0))return;
   const n=Math.round(base[L]*FB_SW[g]*Math.min(gap,hc?FB_SWFULL.hc:FB_SWFULL.cas)/(hc?FB_SWFULL.hc:FB_SWFULL.cas)/k);if(n<100)return;
   S.fb[L][g]-=n;S.fb[W][g]+=n;mv[L][g]=(mv[L][g]||0)-n;mv[W][g]=(mv[W][g]||0)+n})})});
 order.forEach(b=>{let T=fbSum(b);if(T<50000){S.fb[b].cas+=50000-T;T=50000}const d=T-S.fans[b];S.fans[b]=T;out.fans[b]=(out.fans[b]||0)+d;const r=out.fb[b];r.sw=mv[b];FB_G.forEach(g=>r.after[g]=S.fb[b][g])});
 const me=order.includes('p')?'p':null;if(!me)return;const won=FB_G.filter(g=>(mv.p[g]||0)>=500),lost=FB_G.filter(g=>(mv.p[g]||0)<=-500);
 const who=g=>{const o=order.filter(b=>b!=='p'&&(mv[b][g]||0)*(mv.p[g]||0)<0);return o.length?o.map(nameOf).join(' and '):'the other shows'};
 if(won.length)out.notes.push(`🔀 Switched over to you tonight: ${won.map(g=>`${fmtFans(mv.p[g])} ${fbN(g)} from ${who(g)}`).join(', ')}.`);
 if(lost.length)out.notes.push(`🔀 Switched away tonight: ${lost.map(g=>`${fmtFans(-mv.p[g])} ${fbN(g)} to ${who(g)}`).join(', ')}.`)}
/* fans from (or lost by) a story beat go to the crowds of the wrestlers in it — a kept Moxley promise grows the Bloodhounds */
/* v504: every story fan counts toward the night. While a show is airing, fbStory notes what each story move did to each
   crowd (by league seat, so it lands on the right booker however the view is swapped); airPair adds it to that night. */
let FBL=null;
function fbStoryStart(){FBL=[]}
function fbStoryTake(){if(!FBL)return [];const l=FBL.map(x=>({b:typeof localKey==='function'?localKey(x.k):x.k,g:x.g}));FBL=[];return l}
function fbStoryStop(){FBL=null}
function fbStory(fn){if(!FBL||!S||!S.fans)return fn();const ks=Object.keys(S.fans);const snap=()=>ks.map(k=>{const f=fbSync(k);return f?Object.assign({},f):null});
 const a=snap();fn();const z=snap();ks.forEach((k,i)=>{if(!a[i]||!z[i])return;const g={};let any=false;FB_G.forEach(x=>{g[x]=z[i][x]-a[i][x];if(g[x])any=true});if(any)FBL.push({k:typeof canonKey==='function'?canonKey(k):k,g})})}
Object.assign(window,{fbStory,fbStoryStart,fbStoryTake,fbStoryStop});
function fbHit(b,ws,n){return fbStory(()=>fbHitRaw(b,ws,n))}
function fbHitRaw(b,ws,n){if(!S.fans||S.fans[b]==null)return;fbSync(b);const f=S.fb[b];const gs=[];
 ws.filter(Boolean).forEach(w=>{const g=fgOf(w).filter(x=>FB_HC.includes(x));(g.length?g:['cas']).forEach(x=>gs.push(x))});if(!gs.length)gs.push('cas');
 const per=n/gs.length;gs.forEach(g=>{f[g]=Math.max(0,f[g]+Math.round(per))});let T=fbSum(b);if(T<50000){f.cas+=50000-T;T=50000}S.fans[b]=T}
Object.assign(window,{fbDefect,fbHit});

/* ---- v401: money follows the groups. Each kind of money sees its own audience, scaled so that at the typical starting split
   (FB_C0 casuals) every one of them equals your total — so a casual-heavy company earns more from TV and ads, and a hardcore-heavy
   one more from tickets, merch and PPV buys. Buzz (tickets, filling the building) is the fans' mood: how well your crowds were
   served lately (S.fbm, a running average of tonight's fan-weighted reaction). ---- */
const FB_C0=.71,FB_AUD={tv:.4,live:2,ppv:1.33};  /* tv: hardcore count .4 of a casual; live: hardcore count 2x a casual; ppv: 1.33x */
/* v642: what each crowd spends on tickets and merch (live) and PPV buys, against a casual's 1 — Technical Purists spend the most */
const FB_AUDG={live:{tech:2.8,blood:2,flip:1.8,chaos:1.9,beef:1.8},ppv:{tech:1.5,blood:1.35,flip:1.25,chaos:1.3,beef:1.3}};
const FB_MOOD_K=.4,FB_BUZZ0=2.9,FB_BUZZK=.22;
function fbAud(b,k){if(!S||!S.fans||S.fans[b]==null)return 0;if(!fbHas(b))return S.fans[b];fbSync(b);const f=S.fb[b];const G=FB_AUDG[k],w0=FB_AUD[k]||1;
 const wg=g=>G?G[g]:w0;const hc=FB_HC.reduce((a,g)=>a+wg(g)*f[g],0);const sh=FB_HC.reduce((a,g)=>a+FB_SHARE[g],0);const w=FB_HC.reduce((a,g)=>a+wg(g)*FB_SHARE[g],0)/sh;
 return Math.round((f.cas+hc)/(FB_C0+w*(1-FB_C0)))}
function fbMood(b){return S&&S.fbm&&S.fbm[b]!=null?S.fbm[b]:null}
function fbBuzz(b){const m=fbMood(b);return m==null?null:clamp(FB_BUZZ0+m*FB_BUZZK,1.5,5)}
function fbMerchF(b){if(!fbHas(b)||!S.fans[b])return 1;return clamp(Math.sqrt(fbAud(b,'live')/S.fans[b]),.8,1.25)}
function fbMoodAdd(b,r){if(!r||!r.pct)return;const f=S.fb[b];const T=fbSum(b)||1;let m=0;FB_G.forEach(g=>m+=(r.before[g]||f[g])*clamp(r.pct[g],-8,8));m/=T;
 S.fbm=S.fbm||{};S.fbm[b]=S.fbm[b]==null?m:S.fbm[b]+FB_MOOD_K*(m-S.fbm[b])}
Object.assign(window,{fbAud,fbBuzz,fbMerchF,fbMood});

/* ---- v402: the offline rival books a little for its own audience (Josh: "a little, not perfect play"). After its usual
   card, it may swap one standard match's stipulation for one its hungriest crowd loves — the crowd that's biggest and got the
   least last week, skipping any the card already feeds — if the wrestlers in that match suit it and it can afford it.
   How often it bothers grows with difficulty (FB_AI_TUNE). Suggest the rest (autoBook for you) never does this. ---- */
const FB_AI_TUNE={easy:[1,1],normal:[1,3],hard:[1,4]};  /* [chance per crowd, how many crowds a show] */
function fbAiTune(b,card,show){if(!card||!S.fb||!S.fb[b])return card;const T=FB_AI_TUNE[S.diff||'normal']||FB_AI_TUNE.normal;
 const ms=card.filter(sl=>sl&&sl.k==='match'&&sl.d&&sl.d.sides&&!sl.d.tour);const H=S.fbh[b]||{};const score=g=>S.fb[b][g]*(H[g]&&H[g][0]!=null&&H[g][0]<1?1.5:1);
 for(let n=0;n<T[1];n++){if(Math.random()>T[0])continue;
  const fed={};ms.forEach(sl=>{const e=fbExpo(fbSeg(sl.d,3.5,false));for(const g in e)fed[g]=(fed[g]||0)+e[g]});
  const g=FB_HC.filter(g=>(fed[g]||0)<1).sort((x,y)=>score(y)-score(x))[0];if(!g)break;
  const opts=Object.keys(FB_STIP).filter(k=>FB_STIP[k]===g);const cash=typeof bgLeft==='function'?bgLeft(b,card,{noProd:true}):S.money[b]||0;let best=null;
  ms.forEach(sl=>{const m=sl.d;if(m.stip&&m.stip!=='std')return;const ws=m.sides.flat().map(id=>S.w[id]).filter(Boolean);if(!ws.length)return;
   /* v410: the rival doesn't repeat last show's stipulations (they'd only pull half) */const last=(S.fbls&&S.fbls[b])||[];
   opts.forEach(k=>{if(!stipOk(k,m.type,!!show.ppv)||STIPS[k].once||stipPrice(k,b)*(aiq(b).cash||4)>cash||stipPrice(k,b)>cash||last.includes(k))return;const bon=ws.reduce((a,w)=>a+stipBon(w,k,false),0)/ws.length;if(bon<-.25)return;
    const v=bon+ws.filter(w=>fgOf(w).includes(g)).length/ws.length+Math.random()*.3;if(!best||v>best.v)best={v,m,k}})});
  if(!best)break;best.m.stip=best.k}
 return card}
if(typeof autoBook==='function'){hookStep('autoBook','fanbase.js',{after(ctx,c,brand,show,extUsed,opt){try{if(brand==='ai'&&!(typeof ON==='function'&&ON())&&show)fbAiTune(brand,c,show)}catch(e){console.warn('ai tune',e)}return c}})}

/* ---- v404: the Crowd read is gone from the Book screen (watching it became the game). Instead the crowds' night closes the
   reveal, and the booking sheet tags what each crowd craves (fbTag on stipulation, finish and run-in tiles). ---- */
const FB_WORD=[[3,'Eating well tonight','good'],[1,'Happy','good'],[-.5,'Lukewarm',''],[-2,'Only a taste — drifting','warn'],[-99,'Starving — they’re leaving','bad']];
const FB_CWORD=[[1.5,'Hooked','good'],[.3,'Tuned in','good'],[-1,'Restless',''],[-99,'Changing the channel','bad']];
function fbWord(g,p){const t=g==='cas'?FB_CWORD:FB_WORD;return t.find(x=>p>=x[0])}
const FB_THIRST={tech:'Technical Purists savor this',blood:'Bloodhounds thirst for this',flip:'Flippy fans live for this',chaos:'Chaos Fiends eat this up',beef:'Meatheads love this',cas:'Casuals love the spectacle'};
function fbTag(g,t,bad){return g&&FG_C[g]?`<span class="txc${bad?' no':''}" style="--fgc:${FG_C[g]}">${fgIc(g)}${t}</span>`:''}
/* the crowd a stipulation reaches: ▲ and its icon on the tile, spelled out once it's picked */
function fbStipTag(k,on){const g=FB_STIP[k];return !g?'':on?fbTag(g,FB_THIRST[g]):`<span class="momc fgv mhot" role="img" aria-label="${FB_THIRST[g]}">▲ ${fgIc(g)}</span>`}
const fbTechWarn=()=>fbTag('tech','Technical Purists hate it',1);
/* a screwy finish only costs you with Technical fans when the match is one of theirs */
function fbFinTag(k,d){if(!FB_SCREW.includes(k))return '';let t=true;try{if(d&&!fbExpo(fbSeg(d,0,false)).tech)t=false}catch(e){}
 const v=(g,n,up)=>`<span class="momc fgv ${up?'mhot':'mcold'}" role="img" aria-label="${FG_N[g]} ${up?'love':'hate'} it">${up?'▲':'▼'} ${fgIc(g)}${n}</span>`;
 return v('chaos','Chaos',1)+(t?v('tech','Technical',0):'')}
/* v604: the Technical warning only shows when it would sting: a match-costing run-in in a match that has Technical exposure (fbRiTech > 0) */
function fbRiWarn(k,d){try{return k==='cost'&&fbTechIn(fbSeg(d,0,false))?fbTechWarn():''}catch(e){return ''}}
/* the end of the reveal: one line per crowd — how they took it and how many came or went */
/* v462: the quarter-hour reveal — tonight's fans, segment by segment. Each crowd's real change on the night (before → after,
   switchers included) is shared out: every segment gets what it did for that crowd (fbCalc's sc), the night-wide pieces
   (casuals tuning out, a crowd left without a match, fans switching shows) are spread evenly, and the shares always add up
   to the crowd's real total. Returns [{t: fans, g: {crowd: fans}, ic: [[crowd, ±1]…]}] in the card's segment order. */
const FB_IC_MIN=150,FB_IC_REL=.3;  /* a plate shows a crowd once that segment moved it by 150+ fans and by 30%+ of the night's biggest single move */
const FB_WHO={cas:'Casuals',tech:'Technical Purists',blood:'Bloodhounds',flip:'Flippy fans',chaos:'Chaos Fiends',beef:'Meatheads'};
function fbSplit(r,n){if(!r||!r.before||!r.after||!n)return null;const sc=r.sc&&r.sc.length===n?r.sc:null;const night={};
 const out=Array.from({length:n},()=>({t:0,g:{},ic:[]}));const sig=Array.from({length:n},()=>({}));
 const bell=[],add=(t,v)=>{if(v)bell.push([t,v])},cvt=r.cv||{},sw=r.sw||{};const cvAll=FB_HC.reduce((a,g)=>a+(cvt[g]||0),0);
 const bonus=r.bonus||[];const bonusT=bonus.reduce((a,x)=>a+x[1],0);let other=0;const hungry=[];
 FB_G.forEach(g=>{const D=Math.round((r.after[g]||0)-(r.before[g]||0));const cv=p=>p>0?FB_POOL*FB_SHARE[g]*p/100*(g==='cas'?FB_GKC:FB_GKH):(r.before[g]||0)*p/100;
  /* v465: a segment keeps only what it did itself; the night-wide rest is its own beat */
  let u=Array(n).fill(0),base=0;
  if(sc){const raw=sc.map((x,i)=>{sig[i][g]=cv(x[g]||0);return sig[i][g]});const sum=sc.reduce((a,x)=>a+(x[g]||0),0);
   /* v503: gains and losses convert at different rates, so segments pulling both ways don't add up on their own — the
      difference is shared across the segments, leaving only real night-wide causes for the bell */
   const mag=raw.reduce((a,v)=>a+Math.abs(v),0),gap=cv(sum)-raw.reduce((a,v)=>a+v,0);u=raw.map(v=>Math.round(mag?v+gap*Math.abs(v)/mag:v));base=cv(sum)}
  else{const res=D/n;let acc=0;u=u.map((x,i)=>{const v=i===n-1?D-acc:Math.round(res);acc+=v;return v})}
  u.forEach((v,i)=>{out[i].g[g]=v;out[i].t+=v});night[g]=D-u.reduce((a,x)=>a+x,0);
  if(!sc)return;
  /* what moved the crowd beyond its segments: the casual drop-off (and a new champion), or going short of a full serving */
  const p=r.pct&&r.pct[g]||0,own=Math.round(cv(p)-base);let used=own+(g==='cas'?bonusT-cvAll:(cvt[g]||0))+(sw[g]||0);
  if(g==='cas'){const champ=r.nc?Math.round(cv(p)-cv(p-r.nc)):0;const nc=r.nc||0,arc=r.arcStory?Math.round(cv(p-nc)-cv(p-nc-r.arcStory)):0;add('New champion buzz',champ);add('Casuals following the arcs',arc);add('Casual weekly drop-off',own-champ-arc)}
  else if(own)hungry.push([g,own,r.E&&r.E[g]>.001]);
  other+=night[g]-used});
 hungry.forEach(([g,v,taste])=>add(taste?`${FB_WHO[g]} only got a taste`:`Nothing on the card for ${FB_WHO[g]}`,v));
 bonus.forEach(([t,v])=>add(t,v));
 /* fans who switched shows, by direction, naming the crowds ({them} is filled in with the other booker at the reveal) */
 [1,-1].forEach(d=>{const l=FB_G.filter(g=>(sw[g]||0)*d>0).sort((a,b)=>(sw[b]-sw[a])*d);if(!l.length)return;
  add(`${fbList(l.map(g=>FB_WHO[g]))} ${d>0?'came over from':'left for'} {them}`,l.reduce((a,g)=>a+sw[g],0))});
 /* rounding and the floor on total fans: folded into the biggest line unless it's big enough to name */
 const tot=FB_G.reduce((a,g)=>a+night[g],0);const left=tot-bell.reduce((a,x)=>a+x[1],0);
 if(Math.abs(left)>=100||!bell.length)add('Other fan changes',left);else if(left){bell.slice().sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0][1]+=left}
 bell.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));
 const top=Math.max(0,...sig.flatMap(x=>Object.values(x).map(Math.abs))),cut=Math.max(FB_IC_MIN,top*FB_IC_REL);
 out.forEach((o,i)=>{o.ic=FB_G.map(g=>[g,sig[i][g]||0]).filter(x=>Math.abs(x[1])>=cut).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3).map(x=>[x[0],x[1]>0?1:-1])});
 /* conversions move fans between your own crowds, so they sit beside the receipt rather than in it */
 return {segs:out,night:tot,bell,conv:FB_HC.filter(g=>(cvt[g]||0)>=100).map(g=>[g,cvt[g]])}}
const fbList=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l[l.length-1];
function fbNight(r){return r&&r.before&&r.after?FB_G.reduce((a,g)=>a+Math.round((r.after[g]||0)-(r.before[g]||0)),0):null}
window.fbSplit=fbSplit;window.fbNight=fbNight;
/* one line on why a crowd moved */
function fbWhyLine(r,g){return r&&r.wy&&r.wy[g]?`<i class="srwy">${esc(r.wy[g])}</i>`:''}
function fbRevealHtml(o,instant){const r=o&&o.fb&&o.fb.p;if(!r||!r.before||!r.after||!r.pct)return '';const top=fbTopMoves(r);
 const rows=FB_G.map((g,n)=>{const v=fbVd(r,g);const d=Math.round(r.after[g]-r.before[g]);
  return `<div class="srcr"${instant?'':` style="animation-delay:${n*110}ms"`}><span class="fgw">${fgLbl(g)}</span><b class="${v[1]}">${v[0]}</b>${Math.abs(d)<100?'<em class="muted">steady</em>':`<em class="${d>0?'good':'bad'}">${d>0?'▲':'▼'}${fbK(Math.abs(d))}</em>`}${top.includes(g)?fbWhyLine(r,g):''}</div>`}).join('');
 return `<div class="srcrowd${instant?'':' in'}"><div class="srch">How they took your show</div>${rows}</div>`}
/* the crowd reveal, after both main events and before the winner: one booker's night at a time. The two fan totals above
   the chart switch between them (srWho in index.html). It opens on 'p': the names come up, then each row's verdict and fans. */
const FB_REV={row:90,cell:200,p0:550};
const FB_REV_MS=FB_REV.p0+(FB_G.length+1)*FB_REV.cell+250;
/* br: whose night. who: that booker's name, or empty for your own. A Next time tip only shows on your own. step: under All fans,
   tonight's fans as the segments' step and the after-the-bell step (the reveal's crowd table, quarters.js) */
function fbCrowdOne(o,br,instant,who,step){const r=o&&o.fb&&o.fb[br];if(!r||!r.before||!r.after||!r.pct)return '';
 const dl=g=>Math.round(r.after[g]-r.before[g]);const n=FB_G.length;
 const at=t=>instant?'':` style="animation-delay:${t}ms"`;
 /* the reasons are worded for the booker reading about their own show */
 const why=g=>{const t=r.wy&&r.wy[g];return t&&who?t.replace('than your usual','than their usual').replace('up to your usual','up to their usual'):t};
 const top=fbTopMoves(r);
 /* v578: the printed fans are in tenths of a K, rounded together so the rows add up to All fans */
 const dd=FB_G.map(dl),tot=dd.reduce((a,x)=>a+x,0),tn=typeof qhTenthsTo==='function'?qhTenthsTo(dd,Math.round(tot/100)):dd.map(x=>Math.round(x/100));
 const k1=t=>(Math.abs(t)/10).toFixed(1)+'K',fk=f=>(Math.abs(f)/1000).toFixed(1)+'K';
 /* v587: name the show(s) those fans actually went to or came from (with three or four shows it isn't always one rival) */
 const nmOf=k=>k==='p'&&br!=='p'?'you':(typeof srNm==='function'&&srNm(k))||(typeof nameOf==='function'?nameOf(k):'')||'the other show';
 const them=(g,d)=>{const ks=Object.keys(o.fb||{}).filter(k=>k!==br&&((o.fb[k].sw||{})[g]||0)*d<0);return ks.length?fbList(ks.map(nmOf)):'the other show'};
 const cvf=(g,p)=>p>0?FB_POOL*FB_SHARE[g]*p/100*(g==='cas'?FB_GKC:FB_GKH):(r.before[g]||0)*p/100;
 const cvAll=FB_HC.reduce((a,g)=>a+((r.cv&&r.cv[g])||0),0);
 /* v578: when a crowd's word and its arrow point opposite ways, say what pulled the arrow the other way */
 const clash=(g,v,d)=>{const good=v[1]==='good',bad=v[1]==='bad';if(!((good&&d<=-100)||(bad&&d>=100)))return '';
  const own=cvf(g,r.pct[g]||0),sw=(r.sw&&r.sw[g])||0,cv=g==='cas'?-cvAll:((r.cv&&r.cv[g])||0),rest=d-own-sw-cv;const ps=[];
  if(good){if(sw<=-100)ps.push(`${fk(sw)} left for ${them(g,sw)}`);if(cv<=-100)ps.push(`${fk(cv)} converted to other crowds`);if(rest<=-100)ps.push(`${fk(rest)} lost to night-wide changes`);
   return ps.length?`The show earned ${fk(own)}, but ${fbList(ps)}.`:''}
  if(sw>=100)ps.push(`${fk(sw)} came over from ${them(g,sw)}`);if(cv>=100)ps.push(`${fk(cv)} converted in`);if(rest>=100)ps.push(`${fk(rest)} from night-wide bonuses`);
  return ps.length?`The show lost ${fk(own)}, but ${fbList(ps)}.`:''};
 const rows=FB_G.map((g,k)=>{const v=fbVd(r,g),d=dd[k],t=tn[k],pop=at(FB_REV.p0+k*FB_REV.cell),w=top.includes(g)?why(g):'';const cl=clash(g,v,d);const note=[w,cl].filter(Boolean);return `<div class="srcr2"${at(k*FB_REV.row)}><span class="fgw">${fgLbl(g)}<b class="srv2 ${v[1]}"${pop}>${v[0]}</b></span><em class="srv2 ${!t?'muted':t>0?'good':'bad'}"${pop}>${!t?'steady':(t>0?'▲':'▼')+k1(t)}</em>${note.length?`<span class="srv2 srwyr"${pop}>${note.map(x=>`<i class="srwy">${esc(x)}</i>`).join('')}</span>`:''}</div>`}).join('');
 const tt=tn.reduce((a,x)=>a+x,0);
 return `<div class="srcrowd srone${instant?'':' in'}" data-br="${br}"><div class="srcr2 hd"><span class="srch">How they took ${who?esc(who)+'’s':'your'} show</span></div>${rows}<div class="srcr2 tot"${at(n*FB_REV.row)}><span>All fans</span><b class="srv2 ${tt>=0?'good':'bad'}"${at(FB_REV.p0+n*FB_REV.cell)}>${tt>=0?'+':'−'}${k1(tt)}</b></div>${step&&typeof qhBellStep==='function'?qhBellStep(o,br,at(FB_REV.p0+n*FB_REV.cell)):''}${typeof xrFeedHtml==='function'?xrFeedHtml(o,br,!who,at(FB_REV_MS-250),who):who?'':fbNextHtml(r,at(FB_REV_MS-250))}</div>`}
window.fbCrowdOne=fbCrowdOne;window.FB_REV_MS=FB_REV_MS;
/* ---- after the show: The fans, then X Redditino (Head of PR) ---- */
const FB_HANDLE={cas:['@MainEventOnly','@MondayNightMike','@BigNamesOrBust'],tech:['@StarRatingStan','@SellTheLeg','@CagematchReviewer'],
 blood:['@GusherGang','@hardway_or_nothing','@deathmatchonly'],flip:['@DiveTrain','@SpotfestSZN','@clipitall'],chaos:['@CrashTV1999','@RussoWasRight','@runin_enjoyer'],beef:['@HossFightHQ','@BigLadsOnly','@MeatMadnessMark']};
const FB_WANT={cas:'bigger stars and title matches',tech:'technician vs technician — or a tag match with one on each team — clean finish, no run-ins',blood:'a street fight, a cage, something with blood in it',flip:'high-flyers, a ladder match or a multi-person spotfest',chaos:'run-ins, screwy finishes, a brawl, a wild promo, a Chaotic wrestler in the ring',beef:'a Beefy wrestler in a match, a squash or a Meat Madness'};
function fbPick(a,k){let h=0;const s=String(k)+'|'+AW();for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return a[Math.abs(h)%a.length]}
const fbK=n=>Math.abs(n)<10000?(Math.abs(n)<100?'0':(n/1000).toFixed(1).replace(/\.0$/,'')+'K'):fmtFans(n);
/* v718: crowd trends. Each crowd's net change per show (the same number The fans card shows), newest first, so a crowd
   that keeps slipping says so where you book: a ▼ on its Crowds served symbol, a Keep in mind row, a line in This week. */
const FB_TR_N=6,FB_TR_MIN=100,FB_TR_RUN=2,FB_TR_UP=3;
function fbTrRec(out){if(!out||!out.fb)return;S.fbt=S.fbt||{};for(const b in out.fb){const r=out.fb[b];if(!r||!r.before||!r.after)continue;const t=S.fbt[b]=S.fbt[b]||{};
 FB_G.forEach(g=>{if(r.after[g]==null||r.before[g]==null)return;t[g]=[Math.round(r.after[g]-r.before[g])].concat(t[g]||[]).slice(0,FB_TR_N)})}}
/* n: shows in a row the same way (negative = down), sum: fans over that run, h: the last few shows */
function fbTrend(g,b){b=b||'p';const h=(S.fbt&&S.fbt[b]&&S.fbt[b][g])||[];const dir=d=>d<=-FB_TR_MIN?-1:d>=FB_TR_MIN?1:0;const s0=h.length?dir(h[0]):0;let n=0,sum=0;
 if(s0)for(const d of h){if(dir(d)!==s0)break;n++;sum+=d}return {n:n*s0,sum,h}}
function fbSliding(b){return FB_G.map(g=>Object.assign({g},fbTrend(g,b))).filter(x=>x.n<=-FB_TR_RUN).sort((a,c)=>a.n-c.n||a.sum-c.sum)}
function fbGrowing(b){return FB_G.map(g=>Object.assign({g},fbTrend(g,b))).filter(x=>x.n>=FB_TR_UP).sort((a,c)=>c.n-a.n||c.sum-a.sum)}
const fbWant=g=>g==='cas'?'big stars, titles, spectacle and hot feuds':FB_NEXT[g]||'a match of their own';
const fbSgn=d=>(d>=0?'+':'−')+fbK(Math.abs(d));
hookStep('airPair','fanbase: crowd trends',{after(ctx,out){try{fbTrRec(out)}catch(e){console.warn('crowd trends',e)}}});
Object.assign(window,{fbTrend,fbSliding,fbGrowing,fbWant,fbSgn});
/* ---- undiscovered wrestlers find their crowd through who they work with ---- */
const FB_LINE=45,FB_BREAK=50,FB_FIND=4,FB_LEAD=1.5;
function fgLean(id){const x=S.fgx&&S.fgx[id];if(!x||!x.l)return null;const e=Object.entries(x.l).sort((a,b)=>b[1]-a[1]);return e.length&&e[0][1]>0?e[0][0]:null}
function fgLock(w,g,why,notes){S.fgx=S.fgx||{};const x=S.fgx[w.id]=S.fgx[w.id]||{l:{},n:0};x.g=g;x.at=AW();
 if(w.own==='p'||(typeof ON==='function'&&ON()&&w.own)){const n=`🔎 ${w.name} has found their crowd: ${fbN(g)}${why?' — '+why:''}.`;news(n);if(notes)notes.push(n)}}
function fgAfterShow(segs,notes){S.fgx=S.fgx||{};segs.filter(s=>s.k==='match').forEach(s=>{const ws=s.ids.map(id=>S.w[id]).filter(Boolean);
 ws.forEach(w=>{if(!fgUnd(w))return;const x=S.fgx[w.id]=S.fgx[w.id]||{l:{},n:0};const others=ws.filter(o=>o!==w&&!fgUnd(o));
  others.forEach(o=>{const gs=fgOf(o).filter(g=>FB_HC.includes(g));gs.forEach((g,i)=>x.l[g]=(x.l[g]||0)+(gs.length>1?(i?.4:.6):1)/Math.max(1,others.length))});
  const sg=FB_STIP[s.stip];if(sg&&sg!=='cas')x.l[sg]=(x.l[sg]||0)+.5;if(s.ri)x.l.chaos=(x.l.chaos||0)+.5;x.n++;
  const e=Object.entries(x.l).sort((a,b)=>b[1]-a[1]);if(x.n>=FB_FIND&&e[0]&&e[0][1]>=2&&e[0][1]>=(e[1]?e[1][1]:0)*FB_LEAD)fgLock(w,e[0][0],'',notes)})})}
/* a popularity breakout locks the current lean; warn first, while there's still time to steer them */
function fgWeek(notes){Object.values(S.w).forEach(w=>{if(!fgUnd(w))return;S.fgx=S.fgx||{};const x=S.fgx[w.id]=S.fgx[w.id]||{l:{},n:0};const ln=fgLean(w.id);
 if(w.pop>=FB_BREAK){fgLock(w,ln||FG_STYLE[w.st]||'blood','their breakout locked it in',notes);return}
 if(w.pop>=FB_LINE&&!x.warn&&w.own==='p'){x.warn=AW();const n=`📈 ${w.name} is about to break out${ln?` — still leaning ${fbN(ln)}`:' and hasn’t leaned any way yet'}. Book them with the crowd you want them to land with before it locks in.`;news(n);if(notes)notes.push(n)}})}
/* reinvention: a wrestler who's been left off TV for weeks or is miserable asks to try a different crowd */
const FB_REIN_WK=6,FB_REIN_MOR=35,FB_REIN_OUT=4;
function fgReinWant(w){if(!w||w.own!=='p'||w.inj||fgUnd(w)||isAce(w))return false;const x=S.fgx&&S.fgx[w.id];if(x&&x.ask&&AW()-x.ask<(x.did?40:20))return false;if(w.rein||w.inj||w.con<=FB_REIN_OUT+1)return false;try{if(isChamp(w.id)||(typeof arcIn==='function'&&arcIn(w.id))||inFeud(w.id))return false}catch(e){}if(x&&x.g&&x.at&&AW()-x.at<10)return false;
 return (S.week-(w.last||0))>=FB_REIN_WK&&S.week>FB_REIN_WK||w.mor<FB_REIN_MOR}
function fgReinvent(id,g){const w=S.w[id];if(!w)return;S.fgx=S.fgx||{};const x=S.fgx[id]=S.fgx[id]||{l:{},n:0};x.ask=AW();
 if(g&&g!=='no'){x.pend=g;x.did=1;w.inj=Math.max(w.inj||0,FB_REIN_OUT);w.susp=true;w.rein=1;morW(w,8,'You let them reinvent themselves');news(`🎭 ${w.name} is away for ${FB_REIN_OUT} weeks, relearning how to work for the ${fbN(g)}.`)}else{morW(w,-4,'Told to stay the course');news(`🎭 You told ${w.name} to stay the course.`)}
 try{save()}catch(e){}try{if(typeof closeModal==='function')closeModal()}catch(e){}try{render()}catch(e){}}
/* back from retraining: the new crowd takes effect now */
function fgReinBack(w){const x=S.fgx&&S.fgx[w.id];const g=x&&x.pend;delete w.rein;w.fat=0;if(x&&g){x.g=g;x.at=AW();delete x.pend;return `🎭 ${w.name} is back, rebuilt for the ${fbN(g)}.`}return `✅ ${w.name} is back.`}
/* one reinvention request a week: once someone has asked this week, the rest wait */
function fgReinBrief(){if(!S||S.phase!=='season')return [];const wk=AW();if(Object.values(S.fgx||{}).some(x=>x&&x.ask===wk))return [];const ask=Object.values(S.w).filter(fgReinWant).sort((a,b)=>a.mor-b.mor).slice(0,1);
 return ask.map(w=>{const cur=fgOf(w)[0];const opts=FB_HC.filter(g=>g!==cur);
  return {i:'🎭',t:`${w.name} wants a reinvention`,u:false,rows:[`<div class="brow">${esc(w.name)} <span class="fgw">${fgLbl(cur)}</span><br><span class="muted tiny">${w.mor<FB_REIN_MOR?'Miserable':'Off TV for weeks'}. Pick a new crowd and they're gone ${FB_REIN_OUT} weeks relearning how to work, or tell them to stay the course.</span><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${opts.map(g=>`<button class="mini" onclick="fgReinvent('${w.id}','${g}')">${fbN(g)}</button>`).join('')}<button class="mini ghost" onclick="fgReinvent('${w.id}','no')">Stay the course</button></div></div>`]}})}
if(typeof briefItems==='function'){hookStep('briefItems','fanbase.js',{around(b0,...args){const s=b0.apply(this,args);try{return fgReinBrief().concat(s)}catch(e){console.warn('rein',e);return s}}})}
hookStep('endWeek','fan groups: weekly',{before(ctx,notes){try{fgWeek(notes)}catch(e){console.warn('fg week',e)}}});
(function(){const c=document.createElement('style');c.textContent=`
.srcr2 .srwyr,.srcr .srwy{grid-column:1/-1}.srcr2 .srwyr .srwy,.srcr .srwy{font-size:13px;line-height:1.3;color:#c9c4bc;margin-top:2px}
.srcrowd .srcr2{align-items:center;row-gap:0;padding:4px 0}.srcrowd .srcr2 .fgw{flex-direction:row;flex-wrap:wrap;align-items:baseline;gap:0 8px}.srcrowd.srone{margin-top:2px;padding-top:6px}.srcrowd .srcr2 .fgw b{margin:0;font-size:16px}.srcrowd .srcr2 .fgw b.good,.srcrowd .srcr b.good{color:var(--good)}.srcrowd .srcr2 .fgw b.bad,.srcrowd .srcr b.bad{color:var(--bad)}
.srcrowd .srcr2.hd{align-items:end;padding:0 0 2px}.srcrowd .srcr2.tot{padding:6px 0 1px}.srcr2.hd .srch{grid-column:1/-1;text-align:left;color:var(--gold);margin:0;white-space:normal;font-size:11px;letter-spacing:.1em}
`;document.head.appendChild(c)})();
Object.assign(window,{fbSync,fbSyncAll,fbSeg,fbPromo,fbCalc,fbApply,fbRevealHtml,fbTag,fbStipTag,fbFinTag,fbRiWarn,fgAfterShow,fgReinvent,fgReinBack,fgLean,FB_STIP});

(function(){const s=document.createElement('style');s.textContent=`
.fgw{font:800 italic 1em/1 'BC',sans-serif;letter-spacing:.05em;text-transform:uppercase;white-space:nowrap}.fgw b{margin:0 .3em;color:#8a8580;font-weight:700}
.fgi{display:inline-block;width:1.2em;height:1.2em;margin-right:.25em;vertical-align:-.24em;fill:none;stroke:currentColor;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round;flex:none}
.fg-cas{color:#efe9dc}.fg-tech{color:#7fa7d6}.fg-blood{color:#e5463b}.fg-flip{color:#3fc8b4}.fg-chaos{color:#b77ee8}.fg-beef{color:#e99a5f}.fg-und{color:#9a958c}.fg-ace{color:#f5cf68}
${Object.entries(FG_CM).map(([k,c])=>`html.mtp .fg-${k}{color:${c}}`).join('')}
.tkc .tcfg{display:flex;flex-wrap:wrap;gap:2px 3px;margin-bottom:calc(var(--w)*.035);font-size:calc(var(--w)*.088);text-shadow:none}.tkc .tcfg b{display:none}
.tkc .tcfg i{display:flex;align-items:center;justify-content:center;width:calc(var(--w)*.2);height:calc(var(--w)*.2);min-width:13px;min-height:13px;background:#000;box-shadow:inset 0 0 0 1px #4a4128}.tkc .tcfg .fgi{width:72%;height:72%;margin:0;stroke-width:2.5}
.xred{border-left:3px solid var(--gold)}.xred .xrh{display:flex;gap:8px;align-items:baseline}.xred .xrh b{font:900 italic 17px/1 'BC',sans-serif;text-transform:uppercase}.xred .xrh span{color:var(--gold);font:700 12px 'BC',sans-serif;letter-spacing:.08em;text-transform:uppercase}
.xred .xro{margin:8px 0 6px;font-size:15px}.xred .xrp{margin-top:8px;padding:8px 10px;background:#0f0f12;font-size:14px}.xred .xrp .fgw{font-size:11px}.xred .xrp b{font-size:13px;color:#ddd}
.xred .xra{margin-top:8px;color:var(--gold);font-size:13.5px}
.txc{display:block;margin-top:5px;padding-left:5px;border-left:3px solid var(--fgc);color:var(--fgc);font:800 italic 10.5px/1.15 'BC',sans-serif;letter-spacing:.04em;text-transform:uppercase}
.txc .fgi{width:1.25em;height:1.25em;margin-right:.3em;vertical-align:-.28em}.txc.no .fgi{color:var(--fgc)}.fgk{margin-right:.4em}.flfg .chip.fgc{display:inline-flex;align-items:center;gap:4px;min-width:40px;justify-content:center}.flfg .chip.fgc .fgi{margin:0;width:17px;height:17px}.flfg .chip.fgc.on span{color:#140f02}
.txc.no{color:#9a958c}.txc.no::before{content:"✕ ";color:#e0574f}.txc+.txc{margin-top:3px}.tx.on .txc{color:#3a2e0a}
.srcrowd{margin:8px auto 4px;width:100%;max-width:420px;padding:8px 12px 6px;background:#0f0f12;border-top:2px solid var(--gold);text-align:left}
.srch{font:800 italic 11px/1 'BC',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--gold);margin-bottom:4px}
.srcr{display:grid;grid-template-columns:7.4em 1fr auto;gap:8px;align-items:baseline;padding:4px 0;border-top:1px solid rgba(255,255,255,.06)}
.srcr:first-of-type{border-top:0}.srcr .fgw{font-size:12.5px}.srcr b{font:800 italic 14px/1.1 'BC',sans-serif;text-transform:uppercase}.srcr b.warn{color:var(--gold)}
.srcr em{font:700 13px 'BC',sans-serif;font-style:normal;white-space:nowrap}
.tell.fmeet{color:var(--gold2);background:rgba(216,180,73,.12);box-shadow:inset 0 0 0 1px rgba(216,180,73,.45)}
.crseg{display:inline-flex;gap:3px;vertical-align:middle;margin-right:4px}.crseg i{display:inline-grid;place-items:center}.crseg .fgi{width:15px;height:15px}
.srcr2{display:grid;grid-template-columns:1fr 5.2em;gap:8px;align-items:baseline;padding:5px 0;border-top:1px solid rgba(255,255,255,.06)}.srcr2 .fgw{font-size:12.5px;display:flex;flex-direction:column;gap:1px}.srcr2 .fgw b{font:800 italic 12px/1.1 'BC',sans-serif;text-transform:uppercase}.srcr2 .fgw b.warn{color:var(--gold)}
.srcr2 em{font:700 13px 'BC',sans-serif;font-style:normal;white-space:nowrap;text-align:right}.srcr2.hd{border-top:0;padding-bottom:2px}.srcr2.hd span{font:800 italic 11px/1.1 'BC',sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--gold2);text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.srcr2.tot{border-top:1px solid rgba(255,255,255,.2)}.srcr2.tot span{font:800 italic 13px 'BC',sans-serif;text-transform:uppercase}.srcr2.tot b{text-align:right;font:800 15px 'BC',sans-serif}
.srcrowd.in .srcr2{opacity:0;animation:srcrIn .35s ease-out forwards}.srcrowd.in .srcr2.hd{opacity:1;animation:none}
.srcrowd.in .srcr{opacity:0;animation:srcrIn .3s ease-out forwards}
.srcrowd.in .srcr2 .srv2{opacity:0;animation:srcrPop .32s cubic-bezier(.2,1.4,.4,1) forwards}@keyframes srcrPop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
.srcrowd.now .srcr2,.srcrowd.now .srv2{animation:none!important;opacity:1!important;transform:none!important}
.srcr2 em.srv2,.srcr2 b.srv2{display:block}.srcr2 span.srv2{display:block}.srwy{display:block;margin-top:2px;font:500 12px/1.3 system-ui,sans-serif;font-style:normal;letter-spacing:0;text-transform:none;color:#a29d96;white-space:normal}@keyframes srcrIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.tlrow .tkc .tcfg,.twcd .tkc .tcfg{display:none}
`;document.head.appendChild(s)})();
