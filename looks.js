/* ===================== PIXEL LOOKS =====================
   The pixel-art looks of created wrestlers and prospects. A look is a short list of choices, never a picture: w.look = {f:{…}, h:{…}},
   the face look and the heel look (a side without its own wears the other one). A turn never changes what they wear: alTurn keeps
   the side they're dressed for in w.lk and they ask about a new look at the office door (LOOK AFTER A TURN, below). It saves and syncs like the rest of the
   wrestler. Every value is a key of the tables below; anything else reads as the first choice (a look can come from another
   GM's device, so nothing in it is ever written into the page).
   Drawing: figure() builds SVG layers from the choices (back, body, head, a raised arm on top; 480x640, light from the upper
   left), lookDraw samples them down to a 80x107 grid (bending the body or the head for a pose), face() stamps the eyes, brows,
   nose, mouth and eyewear pixel by pixel and light() lights it to sit beside the photos. The picture is made once per look and
   kept in memory (PIC) as a blob URL; an <img data-lk> that asked before it was ready is filled in when it is.
   portrait() and hasPhoto() (index.html) ask lookHas/lookImg when a wrestler has no photo: a photo always wins.
   The editor: lookTabs/lookBody inside Create a wrestler (renderCreate, index.html) and a makeover (rebrand.js),
   openLook(id) from the profile.
   Prospects (Indies, ROH, overseas) have a look without anything saved: ownLook, below. */
'use strict';
(function(){
const INK='#0d0b11',CX=240,MARK='#ff00fe';/* MARK: halfway between the skin and its shadow */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),dark=(c,t)=>hex(mix(rgb(c),[13,11,17],t));
const f1=n=>Math.round(n*10)/10;
/* the dice: Math.random, except while a prospect's look is drawn from their name */
let RND=Math.random;const any=a=>a[Math.floor(RND()*a.length)],odds=n=>RND()<n;
/* ---------- the choices ---------- */
/* skin: base, shadow, light, deep shadow */
const SKINS={porcelain:['#f3c9a9','#c98a6c','#ffe6cf','#8a4b3a'],fair:['#e8b48a','#b5764f','#ffd3ac','#7a432c'],tan:['#d99a68','#a4633f','#f6c391','#6d3821'],olive:['#c49a5e','#8c6436','#e6c488','#57391a'],brown:['#94592f','#613418','#c4854f','#3a1c0c'],deep:['#6d4027','#432414','#a4683f','#26120a'],green:['#5f9a4e','#35662f','#93cc74','#1c3b1c'],blue:['#4f93b0','#2b5a78','#86cbdc','#163347'],grey:['#8d91a0','#585b6c','#bcc0cc','#30323e'],red:['#cf3f2e','#86201c','#f67a58','#4a1013'],pink:['#ee9aa6','#b9606f','#ffc6cb','#75333f'],orange:['#dd8a3e','#9a5320','#fbbb74','#5a2d10'],purple:['#9268bd','#5c3a86','#bf97e2','#331d50'],void:['#34315a','#1f1c3a','#5a5690','#121022'],burlap:['#b8935a','#7d5d33','#dcbc84','#4a351b'],wool:['#dcdad2','#a09d9a','#ffffff','#5c5a62'],wax:['#ecd9a0','#b5985a','#fff6d2','#6e5628']};
const PEOPLE=['porcelain','fair','tan','olive','brown','deep'];/* the skins the dice pick from */
const COL={red:'#d8322a',orange:'#ee7a24',gold:'#f2b632',lime:'#9bd42c',green:'#23924a',teal:'#18b7c9',blue:'#1c55d8',navy:'#22346e',purple:'#6a35d8',pink:'#ff4fa0',white:'#eceaf0',grey:'#8a8d9c',black:'#2b2b34',brown:'#7a4a2a'};
/* hair: base, light, shadow */
const HAIR={black:['#2d2733','#5f5470','#17131c'],brown:['#6a4026','#a06a40','#3c2214'],blond:['#ffd34d','#fff3b8','#c98a1c'],ginger:['#c9501c','#ff9a4a','#7d2a0c'],silver:['#aeb4c4','#f4f6ff','#6a7088'],white:['#e9ecf4','#ffffff','#8d95b0'],red:['#d8322a','#ff8a6a','#7d120e'],pink:['#ff4fa0','#ffb0d4','#a81f62'],purple:['#7c3fd0','#b98cf2','#43207a'],blue:['#2a6ae8','#86b4ff','#153a8c'],green:['#38b04c','#9df08c','#17602a']};
const EYES={brown:'#5a3416',hazel:'#8a6a2a',green:'#3f8a4a',blue:'#3f86c9',ice:'#7fb8c9',grey:'#6d7684',red:'#d02a2a',gold:'#f2c230'};
const BUILD={lean:{sw:178,cw:122,ww:92,nw:47,aw:64},athletic:{sw:200,cw:138,ww:98,nw:57,aw:76},big:{sw:226,cw:168,ww:158,nw:66,aw:92},woman:{sw:140,cw:92,ww:68,nw:33,aw:46},strongwoman:{sw:158,cw:102,ww:76,nw:37,aw:54},bigwoman:{sw:176,cw:128,ww:118,nw:42,aw:64}};
const M=w=>sexOf(w)!=='F';/* sexOf (sbs.js): w.g, or w.sx where everyone shares one division */
const names=o=>Object.fromEntries(Object.keys(o).map(k=>[k,k[0].toUpperCase()+k.slice(1)]));
/* the hairstyles, in the groups the editor shows them in */
const HAIRS=[['Short',{short:'Short',buzz:'Buzz cut',crop:'Cropped fringe',part:'Side part',slick:'Slicked back',peak:"Widow's peak",quiff:'Quiff',spiky:'Spiky',curly:'Curls',flat:'Flat top',thin:'Comb-over',prof:'Bald on top',tuft:'Swept-up tuft',bald:'Bald'}],
['Long',{wave:'Long',curtains:'Curtains',bangs:'Long with a fringe',side:'Over one shoulder',half:'Half up',wet:'Wet look',longcurl:'Long curls',big:'Eighties',shag:'Shag',wild:'Wild',waves:'Long waves',feathered:'Feathered',ruff:'Fur and whisker tufts',bob:'Bob',lob:'Parted bob',mullet:'Mullet',skullet:'Skullet',undercut:'Swept over'}],
['Tied and braided',{tail:'Ponytail',hightail:'High ponytail',topknot:'Topknot',buns:'Space buns',potter:'Messy bun',pigtails:'Pigtails',braids:'Braids',sidebraid:'Side braid',crownbraid:'Crown braid',cornrows:'Cornrows',boxbraids:'Box braids',viking:'Viking braids',dreads:'Dreadlocks',twists:'Twists'}],
['Big and loud',{afro:'Afro',puffpair:'Afro puffs',hightop:'High-top fade',mohawk:'Mohawk',liberty:'Liberty spikes'}]];
/* facial hair, the same way */
const BEARDS=[['Clean and short',{none:'None',stubble:'Stubble',heavy:'Heavy stubble',soul:'Soul patch',strap:'Chin strap',boxed:'Short beard'}],
['Moustaches',{stache:'Moustache',pencil:'Pencil',handlebar:'Handlebar',walrus:'Walrus',horse:'Horseshoe',fu:'Fu Manchu',chops:'Mutton chops',friendly:'Chops and moustache'}],
['Creatures',{tentacles:'Tentacles'}],
 ['Goatees',{goatee:'Goatee',circle:'Circle beard',vandyke:'Van Dyke',goatbraid:'Braided goatee'}],
['Beards',{beard:'Beard',lincoln:'No moustache',curlbeard:'Curly beard',bushy:'Bushy beard',long:'Long beard',forked:'Forked beard',braidbeard:'Braided beard',wizard:'Wizard beard'}]];
/* the styles a streak doesn't show in */
const LOWER={hightail:'tail',afro:'afrohat',puffpair:'puffhat'};/* how a tall hairstyle sits under a brim */
const NOSTREAK=['prof','tuft','ruff','potter','wild','buzz','curly','flat','thin','bald','longcurl','topknot','buns','braids','sidebraid','crownbraid','cornrows','viking','twists','afro','puffpair','hightop'];
const POSES=[['Standing',{down:'Arms down',crossed:'Arms crossed',turned:'Turned',chin:'Chin down',lean:'Leaning',hips:'Hands on hips',fists:'Fists up',flex1:'One-arm flex',flex:'Double biceps',pray:'Hands together'}],
['Hand signs',{point:'Number one',fist:'Raised fist',rock:'Horns up',peace:'Peace',wave:'Open hand',thumb:'Thumbs up',ear:'Hand to the ear',salute:'Salute'}],
['Holding something',{mic:'On the mic',bat:'Baseball bat',kendo:'Kendo stick',chair:'Steel chair',cash:'Cash',rose:'Rose',broom:'Broom',guitar:'Guitar',cup:'Party cup',book:'Rulebook',knife:'Knife',glass:'Magnifying glass',pan:'Ham and eggs',jug:'Moonshine jug',sign:'Protest sign',duster:'Feather duster',katana:'Katana',crutch:'Crutch',puppet:'Puppet on a stick',milk:'Bottle of milk',tallglass:'Tall glass of water',phone:'Phone',mug:'Coffee mug',shrimpeggs:'Shrimp and eggs',ribs:'Rib sandwich',pocket:'Pizza pocket',bigwink:'Giant tiddlywink',trumpet:'Trumpet',megaphone:'Megaphone',crozier:"Bishop's crook",squeegee:'Squeegee',bigpencil:'Giant pencil',stop:'Stop sign',wheel:'Steering wheel',daisy:'Daisy',raygun:'Freeze ray',briefcase:'Briefcase',trophy:'Trophy'}],
 ['Creatures',{claws:'Claws up'}]];
const HATS=[['Caps and bands',{none:'None',headband:'Headband',bandana:'Bandana',cap:'Cap',backcap:'Backwards cap',visor:'Visor',beanie:'Beanie',bobble:'Bobble hat',bucket:'Bucket hat',beret:'Beret',flatcap:'Flat cap'}],
['Hats',{cowboy:'Cowboy hat',fedora:'Fedora',bowler:'Bowler',tophat:'Top hat',plaidhat:'Tartan top hat',candlehat:'Candle top hat',sombrero:'Sombrero',peaked:'Peaked cap',pirate:'Pirate hat',wizard:'Wizard hat',santa:'Santa hat',chef:"Chef's hat",party:'Party hat',jester:'Jester hat',hood:'Hood',porkpie:'Porkpie hat',habit:"Nun's veil",mitre:"Pope's mitre",straw:'Straw hat',nightcap:'Nightcap'}],
['Crowns and helmets',{crown:'Crown',tiara:'Tiara',flowers:'Flower crown',halo:'Halo',viking:'Viking helmet',spartan:'Spartan helmet',kabuto:'Samurai helmet',hardhat:'Hard hat',astro:'Space helmet'}],
['Ears and more',{horns:'Horns',ears:'Cat ears',bunny:'Bunny ears',bow:'Bow',mouse:'Mouse ears',dogears:'Floppy ears',laurel:'Laurel wreath',phones:'Headphones'}],
['Food and oddities',{burger:'Burger bun',nacho:'Loaded nacho',toast:'Slice of bread',sock:'Sock',pudding:'Caramel pudding',lemon:'Slice of lemon',winkpot:'Pot of tiddlywinks',tooth:'Tooth',eraser:'Pencil eraser',traffic:'Traffic light',molecule:'Molecule'}],
 ['Creatures',{antennae:'Antennae',eyestalks:'Eyestalks',antlers:'Festive antlers',crest:'Lizard crest',earfins:'Ear fins',squid:'Squid mantle',habitears:'Veil with cat ears',clam:'Clam shell',shrimp:'Shrimp head',whale:'Whale',elf:'Elf ears and circlet',donkey:'Donkey ears'}]];
const GEAR=[['Ring gear',{singlet:'Singlet',oneshoulder:'One-strap singlet',top:'Crop top',halter:'Halter top',tank:'Tank top',bare:'Bare chest',straps:'Medallion',rash:'Rash guard',net:'Fishnet top',harness:'Harness',braces:'Braces',corset:'Corset'}],
['Shirts',{tee:'T-shirt',cutoff:'Ripped tee',shirt:'Open collar',jersey:'Jersey',ref:'Referee shirt',hoodie:'Hoodie',turtle:'Turtleneck',knit:'Festive jumper'}],
['Jackets and coats',{jacket:'Jacket',studs:'Studded jacket',biker:'Biker jacket',varsity:'Varsity jacket',track:'Track top',puffer:'Puffer jacket',vest:'Vest',battle:'Battle vest',trench:'Trench coat',furcoat:'Fur coat',poncho:'Poncho'}],
['Dressed up',{suit:'Suit',tux:"Showman's suit",waist:'Waistcoat',robe:'Robe',feather:'Feathered robe',cape:'Cape',general:'Dress uniform',gown:'Ball gown'}],
['Costumes',{gi:'Martial arts gi',jumpsuit:'Jumpsuit',space:'Spacesuit',toon:'Cartoon shorts',overalls:'Dungarees',apron:'Apron',strait:'Straitjacket',hero:'Superhero',vampire:'Vampire',mummy:'Mummy',skeleton:'Skeleton',toga:'Toga',fur:'Fur pelt',armor:'Samurai armour',plate:'Knight armour',maid:'Maid',cereal:'Cereal box',minis:'Crowded trench coat',blocks:'Wooden block tower',burlap:'Burlap sack',doormat:'Matt mat',barrel:'Barrel',fridge:'Fridge'}],
 ['Creatures',{fursuit:'Fur all over',shell:'Crab shell'}]];
/* face shapes: half the jaw's width, half the chin's, where the chin ends, half the width at the cheeks */
const JAWS={normal:[62,29,288,75],square:[74,50,288,75],round:[73,40,284,82],long:[58,26,300,74],narrow:[52,15,292,72],heavy:[86,60,294,84],jowly:[88,58,286,84],lantern:[66,50,306,76],point:[54,12,300,78]},JAWSF={normal:[53,17,280,69],angular:[63,32,281,70],round:[65,29,274,76],long:[50,18,293,67],heart:[45,10,282,74],heavy:[72,38,284,77],jowly:[72,34,276,82],lantern:[58,34,294,72],point:[46,8,290,72]};
const LIPS={nude:'#b5705c',coral:'#e8604a',red:'#cc1f2c',pink:'#f0569a',berry:'#8e1f4a',brown:'#6b3226',purple:'#7a3ac0',blue:'#2f6fd8',black:'#241f2b',gold:'#d9a531'};
/* parts that make a creature of someone: chosen by hand, never by the dice (a prospect's face is drawn from the list without them). Matched by key alone, so a key here can't be one another row uses */
const BEAST=['tentacles','reptile','glow','three','snout','slits','grease','fangs','fork','foam','catface','scaly','antennae','eyestalks','antlers','crest','earfins','squid','habit','habitears','fursuit','shell','maid','cereal','minis','angel','batwings','claws','vision',
 'burger','nacho','toast','sock','traffic','molecule','clam','shrimp','whale','elf','donkey','mitre','pudding','lemon','winkpot','tooth','eraser','beacon','winks','rick','blocks','burlap','doormat','nuts','pretzel','posse','flies','twin','cells','cigar','wheat','patches','melt','buttons','stitched','milk','ruff','plaidhat','candlehat','astro','space','toon','gown','rug','heartback','mess','wheel','daisy','maroon'];
/* what stands behind the shoulders */
const BACKS=['fins','angel','batwings','heartback','posse','flies','twin','mess'];/* twin is drawn at the very end, from the finished figure (lookDraw) */
/* hairstyles the user didn't like (v999): still drawn for a saved wrestler who has one, never offered or rolled */
const RETIRED=['wild','shag','big'];
const GROUPS={h:HAIRS,f:BEARDS,o:POSES,q:HATS,g:GEAR};/* choices the editor shows under headings */
const flat=G=>Object.assign({},...G.map(g=>g[1]));
const outs=(first,no)=>{const all=flat(GEAR);return Object.fromEntries([first,...Object.keys(all).filter(k=>k!==first&&!no.includes(k))].map(k=>[k,k==='singlet'&&first==='top'?'Leotard':all[k]]))},OUTM=outs('singlet',['top','halter','corset']),OUTF=outs('top',['bare']);/* the first is what a look with nothing chosen gets */
/* [key, tab, label, choices (or a function of the wrestler and look), swatch colour of a choice, shown when] */
Object.defineProperty(COL,'maroon',{value:'#7d1a2e'});const COLX=Object.assign(names(COL),{maroon:'Maroon'});/* clothes only, and off COL's own list: the dice roll on that, and a longer one would reshuffle every prospect */
/* a build's body (models.js, TYPES), and the nearest of the six the older drawing knows (BUILD) */
const BODYT={M:{athletic:['athletic','athletic'],lean:['lean','lean'],skinny:['skinny','lean'],stocky:['stocky','big'],big:['big','big'],round:['round','big'],giant:['giant','big']},F:{fit:['woman','woman'],slim:['slimwoman','woman'],strong:['strongwoman','strongwoman'],amazon:['amazon','strongwoman'],big:['bigwoman','bigwoman'],round:['roundwoman','bigwoman']}};
const OPTS=[
['b','body','Build',w=>M(w)?{athletic:'Athletic',lean:'Lean',skinny:'Skinny',stocky:'Stocky',big:'Big',round:'Round',giant:'Giant'}:{fit:'Fit',slim:'Slim',strong:'Strong',amazon:'Powerhouse',big:'Big',round:'Round'}],
['ht','body','Height',{normal:'Regular',short:'Short',tall:'Tall'}],
['s','body','Skin',names(SKINS),k=>SKINS[k][0]],
['o','pose','Pose',flat(POSES)],
['l','body','Rim light',names(COL),k=>COL[k]],
['x','face','Expression',{stern:'Stern',smile:'Smile',grin:'Big grin',laugh:'Laughing',smirk:'Smirk',wink:'Wink',pout:'Pout',tongue:'Tongue out',shock:'Shocked',crazy:'Unhinged',sad:'Gutted',scowl:'Scowl',snarl:'Snarl',shout:'Shouting',frown:'Deep frown',cheeky:'Lopsided grin',fangs:'Fangs',fork:'Forked tongue',foam:'Foaming',stitched:'Stitched',sweet:'Sweet smile'},null,(w,k)=>k.k!=='lucha'],
['j','face','Face shape',w=>M(w)?{normal:'Regular',square:'Square',round:'Round',long:'Long',narrow:'Narrow',heavy:'Heavy jaw',jowly:'Jowly',lantern:'Lantern jaw',point:'Pointed chin'}:{normal:'Regular',angular:'Square',round:'Round',long:'Long',heart:'Heart',heavy:'Heavy jaw',jowly:'Full cheeks',lantern:'Strong chin',point:'Pointed chin'},null,(w,k)=>k.k!=='lucha'],
['es','face','Eyes',{normal:'Regular',wide:'Wide',narrow:'Narrow',heavy:'Heavy-lidded',cat:'Upturned',droop:'Downturned',deep:'Deep-set',big:'Big',sleepy:'Big and sleepy',side:'Side-eye',squint:'Squinting',reptile:'Reptile',glow:'Glowing',three:'Three eyes',buttons:'Buttons'}],
['eb','face','Eyebrows',{normal:'Regular',thin:'Thin',thick:'Thick',mono:'Monobrow',slit:'Slit',bushy:'Bushy',slant:'Angry slant',arch:'High arch',worry:'Worried',cock:'One raised',none:'None'},null,(w,k)=>k.k!=='lucha'],
['ns','face','Nose',{normal:'Regular',button:'Button',broad:'Broad',long:'Long',hook:'Hooked',broken:'Broken',big:'Big',red:'Big and red',wedge:'Pointed',snout:'Snout',slits:'Slits',beacon:'Glowing red'},null,(w,k)=>k.k!=='lucha'],
['dt','face','Details',{none:'None',freckles:'Freckles',lines:'Weathered',gaunt:'Hollow cheeks',spot:'Beauty spot',nosering:'Nose ring',studs:'Studs',plaster:'Nose plaster',shiner:'Black eye',rosy:'Rosy cheeks',folds:'Smile lines',grease:'Greasy shine',patches:'Itchy patches',melt:'Melting',cigar:'Cigar',wheat:'Stalk of wheat'},null,(w,k)=>k.k!=='lucha'],
['e','face','Eye colour',names(EYES),k=>EYES[k]],
['f','beard','Facial hair',flat(BEARDS),null,(w,k)=>k.k!=='lucha'],
['fc','beard','Facial hair colour',Object.assign({same:'Same as hair'},names(HAIR)),k=>k==='same'?null:HAIR[k][0],(w,k)=>k.k!=='lucha'&&k.f!=='none'],
['fp','paint','Face paint',{none:'None',star:'Star',band:'Smeared eyes',half:'Half face',under:'Under the eyes',mime:'Mime',stripes:'Tiger stripes',skull:'Skull',dog:'Dog nose',mouse:'Whiskers',hearts:'Hearts',catface:'Cat',toon:'Cartoon mouse',scaly:'Scales',milk:'Milk moustache',sauce:'Barbecue sauce'},null,(w,k)=>k.k!=='lucha'],
['pc','paint','Paint colour',names(COL),k=>COL[k],(w,k)=>k.k!=='lucha'&&k.fp&&k.fp!=='none'],
['mk','paint','Eye make-up',{none:'None',liner:'Eyeliner',shadow:'Eyeshadow',smoky:'Smoky',tears:'Running mascara'},null,(w,k)=>k.k!=='lucha'],
['mc','paint','Eyeshadow colour',names(COL),k=>COL[k],(w,k)=>k.k!=='lucha'&&['shadow','smoky'].includes(k.mk)],
['lc','paint','Lipstick',Object.assign({none:'None'},names(LIPS)),k=>LIPS[k]||null,(w,k)=>k.k!=='lucha'],
['h','hair','Hairstyle',flat(HAIRS),null,(w,k)=>k.k!=='lucha'],
['hc','hair','Hair colour',names(HAIR),k=>HAIR[k][0],(w,k)=>k.k!=='lucha'],
['hs','hair','Second streak',Object.assign({none:'None'},names(HAIR)),k=>k==='none'?null:HAIR[k][0],(w,k)=>k.h==='waves'],/* on Long waves only. It was the first streaks' row: clean() carries an old one over to sk */
['sk','hair','Streak',Object.assign({none:'None'},names(HAIR)),k=>k==='none'?null:HAIR[k][0],(w,k)=>k.k!=='lucha'&&!NOSTREAK.includes(k.h)],
['g','gear','Outfit',w=>M(w)?OUTM:OUTF],
['c1','gear','Main colour',COLX,k=>COL[k]],
['c2','gear','Second colour',COLX,k=>COL[k]],
['pt','gear','Pattern',{none:'Plain',stripes:'Stripes',pin:'Pinstripe',check:'Flannel',split:'Two-tone',tiger:'Tiger',leopard:'Leopard',camo:'Camo',flames:'Flames',floral:'Floral',stars:'Stars',dots:'Polka dots',checker:'Checkerboard',argyle:'Argyle',zigzag:'Zigzag',zebra:'Zebra',snake:'Snakeskin',hearts:'Hearts',skulls:'Skulls',bolts:'Lightning',splat:'Paint splatter',galaxy:'Galaxy',sequins:'Sequins',scales:'Fish scales',clay:'Clay splashes',brick:'Bricks',cow:'Cow',cells:'Cells',gilded:'Gilded mosaic',winks:'Tiddlywinks',rug:'Shag rug'},null,(w,k)=>!['bare','straps','armor','plate','net','harness','braces','ref','jersey','knit','puffer','mummy','skeleton','fursuit','shell','blocks','burlap','doormat','barrel','fridge','toon'].includes(k.g)],
['m','gear','Emblem',{none:'None',bolt:'Lightning',star:'Star',skull:'Skull',hammer:'Hammer',heart:'Heart',cross:'Cross',flame:'Flame',moon:'Moon',sun:'Sun',crown:'Crown',paw:'Paw print',spade:'Spade',dollar:'Dollar',anchor:'Anchor',eye:'Eye',rick:'RICK'},null,(w,k)=>['singlet','oneshoulder','tank','top','straps','tee','cutoff','jersey','hoodie','turtle','rash','varsity','gi','jumpsuit','overalls','apron','hero','armor','plate','maid','gown'].includes(k.g)],
['q','head','Headwear',flat(HATS)],
['qc','head','Headwear colour',COLX,k=>COL[k],(w,k)=>k.q&&k.q!=='none'],
['k','head','Mask',{none:'None',lucha:'Lucha mask'}],
['md','head','Mask design',{bolt:'Lightning',plain:'Plain',star:'Star',flame:'Flame',cross:'Cross',moon:'Moon',sun:'Sun',wings:'Wings',split:'Two-tone'},null,(w,k)=>k.k==='lucha'],
['v','head','Eyewear',{none:'None',shades:'Shades',gold:'Gold shades',up:'Shades up',glasses:'Glasses',goggles:'Goggles',patch:'Eyepatch',binos:'Binoculars',vision:'Headset'}],
['n','extra','Neck and back',{none:'None',gold:'Gold chain',silver:'Silver chain',crucifix:'Cross on a chain',tie:'Tie',bow:'Bow tie',clergy:'Priest collar',scarf:'Scarf',towel:'Towel',boa:'Feather boa',lei:'Flower garland',fins:'Fins',angel:'Feathered wings',batwings:'Bat wings',heartback:'Heart-shaped collar',nuts:'Chain with two nuts',pretzel:'Giant pretzel',posse:'Six more samurai',flies:'Flies',twin:'A second one of them',mess:'One half a mess'}],
['t','extra','Arm tattoos',{none:'None',left:'Left arm',right:'Right arm'},null,(w,k)=>!COVERED.includes(k.g)],
['w','extra','Wristbands',{no:'No',yes:'Yes'},null,(w,k)=>(k.o==='crossed'||k.o==='lean'||!!RAISE[k.o])&&!['suit','tux','trench','minis'].includes(k.g)],
['z','extra','Scar',{no:'No',yes:'Yes'},null,(w,k)=>k.k!=='lucha']
];
/* whole faces in one tap, at the top of the Face tab: each sets every row in FACE_ROWS, and any of them can be changed after */
const FACES={grump:['Grump',{x:'frown',es:'sleepy',eb:'bushy',ns:'big',j:'jowly'}],hothead:['Hothead',{x:'shout',es:'big',eb:'slant',ns:'red',j:'square'}],charmer:['Charmer',{x:'cheeky',es:'sleepy',eb:'cock',ns:'wedge',j:'lantern'}],schemer:['Schemer',{x:'smirk',es:'side',eb:'slant',ns:'hook',j:'point'}],
 oldhand:['Old hand',{x:'stern',es:'squint',eb:'bushy',ns:'broken',j:'heavy',dt:'folds'}],goofball:['Goofball',{x:'tongue',es:'big',eb:'arch',ns:'red',j:'round'}],sweetheart:['Sweetheart',{x:'smile',es:'big',ns:'button',j:'round',dt:'rosy'}],worrier:['Worrier',{x:'sad',es:'big',eb:'worry',ns:'wedge',j:'long'}],
 snob:['Snob',{x:'pout',es:'sleepy',eb:'arch',ns:'wedge',j:'long',dt:'spot'}],bruiser:['Bruiser',{x:'snarl',es:'squint',eb:'slant',ns:'broken',j:'heavy',dt:'shiner'}],star:['Star',{x:'grin',es:'cat',eb:'arch',j:'lantern'}],livewire:['Live wire',{x:'crazy',eb:'cock',ns:'wedge',j:'narrow'}]};
const FACE_ROWS={x:'stern',j:'normal',es:'normal',eb:'normal',ns:'normal',dt:'none'},faceSet=(v,w)=>{const o=Object.assign({},FACE_ROWS,FACES[v][1]);if(!M(w))o.j={square:'angular',narrow:'heart'}[o.j]||o.j;return o};
/* one change from the editor: a choice for one row, or a whole premade face (key 'face') */
window.lookPut=(look,k,v,w)=>{if(k!=='face')look[k]=v;else if(has(FACES,v))Object.assign(look,faceSet(v,w))};
const TABS=[['body','Body'],['pose','Pose'],['face','Face'],['hair','Hair'],['beard','Facial hair'],['paint','Make-up'],['gear','Gear'],['head','Head'],['extra','Extras']];
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const choices=(o,w)=>typeof o[3]==='function'?o[3](w):o[3];
/* every choice filled in with a real one */
function clean(k,w){const out={};k=k&&typeof k==='object'?k:{};OPTS.forEach(o=>{const c=choices(o,w),v=k[o[0]];out[o[0]]=typeof v==='string'&&has(c,v)?v:Object.keys(c)[0]});if(!k.sk&&out.h==='wave')out.sk=out.hs;if(out.k!=='lucha')delete out.k;return out}
/* the choices as the drawing reads them */
function recipe(w,look){const k=clean(look,w),F=!M(w),h=HAIR[k.hc],hd=k.h==='bald'&&k.hc==='black'?HAIR.brown:h,c1=k.g==='burlap'?mix2(COL[k.c1],'#cfa868',.7):COL[k.c1],c2=COL[k.c2];
 const r={skin:k.s,build:BODYT[F?'F':'M'][k.b][1],body:BODYT[F?'F':'M'][k.b][0],face:k.x,jaw:(F?JAWSF:JAWS)[k.k?'normal':k.j],es:k.es,eb:k.eb,ns:k.ns,dt:k.dt,mk:k.k||k.mk==='none'?null:{k:k.mk,c:rgb(COL[k.mc])},pose:k.o==='lean'?'crossed':k.o,key:k.l==='black'?'#5a5a68':COL[k.l],eye:EYES[k.e],lip:LIPS[k.lc]||(F?(k.s==='deep'?'#a8324a':'#b8433f'):null),brow:k.h==='bald'||['black','brown','blond','ginger','silver','white'].includes(k.hc)?(k.hc==='white'||k.hc==='silver'?hd[2]:dark(hd[0],.3)):INK};
 r.hair=k.k?{k:'none'}:{k:k.h,c:h[0],hi:h[1],sh:h[2],lo:dark(h[2],.35),side:dark(h[0],.45),streak:k.sk!=='none'?HAIR[k.sk][0]:null,streak2:k.h==='waves'&&k.hs!=='none'?HAIR[k.hs][0]:null};
 if(k.k)r.mask={c1,c2,d2:dark(c2,.3),k:k.md};
 else{if(k.f!=='none'){const b=k.fc==='same'?h:HAIR[k.fc];r.beard={k:k.f,c:b[0],hi:b[1],sh:b[2],lo:dark(b[2],.35)}};if(k.fp!=='none')r.paint={k:k.fp,c:COL[k.pc]};if(k.z==='yes')r.scar=1}
 if(k.v!=='none')r.eyes=k.v;if(k.q!=='none')r.hat={k:k.q,c:COL[k.qc],sh:dark(COL[k.qc],.42),c2:k.qc===k.c2?c1:c2};if(r.hat&&k.fp==='toon')r.hat.c2=r.hat.c;if(k.t!=='none')r.tattoo={side:k.t==='left'?-1:1};
 const jk=KIN[k.g]||k.g,W=WEARS[jk];r.gear={k:jk,v:k.g,x:W&&W.x||({net:'net',feather:'sequins',furcoat:'furry'})[k.g],c1,c2,dk:dark(c1,.72),lap:k.g==='biker'?mix2(c1,'#ffffff',.14):c2,studs:k.g==='studs',mark:k.m!=='none'?k.m:null,ms:.62,my:450,pt:k.pt!=='none'?k.pt:null};
 if(k.n==='gold'||k.n==='silver')r.gear.chain=k.n==='gold'?'#f7d774':'#c9ccd6';else if(k.n!=='none')r.gear.neck=k.n;if(k.w==='yes')r.gear.wrist=c2;
 if(k.g==='tux'&&k.n==='none')r.gear.neck='bow';if(F&&(UNDER.includes(jk)||k.g==='barrel')){r.under=k.g==='straps'?dark(c1,.35):dark(c2,.25)}
 return r}
/* ---------- the drawing ---------- */
/* smooth curve through points; a point with a third value 1 is a sharp corner */
function P(p,closed){const n=p.length,g=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];let d=`M${f1(p[0][0])} ${f1(p[0][1])}`;
 for(let i=0;i<(closed?n:n-1);i++){const a=g(i-1),b=g(i),c=g(i+1),e=g(i+2),k=6;
  const c1=b[2]?[b[0]+(c[0]-b[0])/4,b[1]+(c[1]-b[1])/4]:[b[0]+(c[0]-a[0])/k,b[1]+(c[1]-a[1])/k],c2=c[2]?[c[0]-(c[0]-b[0])/4,c[1]-(c[1]-b[1])/4]:[c[0]-(e[0]-b[0])/k,c[1]-(e[1]-b[1])/k];
  d+=`C${[...c1,...c2,c[0],c[1]].map(f1).join(' ')}`}return d+(closed?'Z':'')}
/* right half, top to bottom, mirrored into a closed shape */
const sym=h=>P([...h.map(([x,y,s])=>[CX+x,y,s]),...h.slice().reverse().filter(q=>q[0]!==0).map(([x,y,s])=>[CX-x,y,s])],true);
/* tapered brush stroke */
function ink(pts,w,c,taper){if(FLAT&&(c?c.startsWith('rgba'):w>30))return '';const q=[];const n=pts.length,N=7;for(let i=0;i<n-1;i++){const a=pts[Math.max(0,i-1)],b=pts[i],d=pts[i+1],e=pts[Math.min(n-1,i+2)];
  for(let j=0;j<N;j++){const t=j/N,t2=t*t,t3=t2*t;q.push([0,1].map(k=>.5*(2*b[k]+(d[k]-a[k])*t+(2*a[k]-5*b[k]+4*d[k]-e[k])*t2+(3*b[k]-a[k]-3*d[k]+e[k])*t3)))}}q.push(pts[n-1]);
 const L=[],R=[],m=q.length-1;q.forEach((v,i)=>{const a=q[Math.max(0,i-1)],b=q[Math.min(m,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;const t=i/m;const s=taper==='in'?Math.pow(1-t,.7):taper==='out'?Math.pow(t,.7):Math.pow(Math.sin(Math.PI*Math.min(.97,Math.max(.03,t))),.65);const h=w/2*s*.95;L.push([v[0]-dy/l*h,v[1]+dx/l*h]);R.push([v[0]+dy/l*h,v[1]-dx/l*h])});
 return `<path fill="${c||INK}" d="M${L.concat(R.reverse()).map(v=>v.map(f1).join(' ')).join('L')}Z"/>`}
const both=(pts,w,c,t)=>ink(pts.map(([x,y])=>[CX+x,y]),w,c,t)+ink(pts.map(([x,y])=>[CX-x,y]),w,c,t);
const at=(pts,s=1)=>pts.map(([x,y,k])=>[CX+s*x,y,k]);
/* FLAT: models.js asks for an outfit as plain colours, since the light comes from the body it's put on. Painted light, muscles and
   creases are left out, and emblems are only noted (FLAT.marks), to be stamped on the chest pixel by pixel */
let FLAT=null;
const fill=(d,c,o)=>FLAT&&(o||c==='#000'||c.startsWith('rgba'))?'':`<path d="${d}" fill="${c}"${o?` opacity="${o}"`:''}/>`;
function figure(r){const sk=SKINS[r.skin]||SKINS.tan,[S,SH,HI,DK]=sk,B=BUILD[r.build],F=/woman/.test(r.build);EDGE=!!r.gear&&(!!r.gear.pt||r.gear.c1===r.gear.c2);let cid=0,defs='';
 const HT=MARK;
 const form=(d,c,inner,sw=7)=>{const id='c'+(++cid);defs+=`<clipPath id="${id}"><path d="${d}"/></clipPath>`;return `<path d="${d}" fill="${c}"/><g clip-path="url(#${id})">${inner||''}</g><path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`};
 const clipTo=(d,x)=>{const id='c'+(++cid);defs+=`<clipPath id="${id}"><path d="${d}"/></clipPath>`;return `<g clip-path="url(#${id})">${x}</g>`};
 const FL=/^flex/.test(r.pose),{aw}=B,OUT=/^ear|^salute/.test(r.pose)/* one elbow out to the side */,wide1=s=>FL||OUT&&s>0,room=/^flex|^hips/.test(r.pose)&&r.build==='big'?.86:1/* a big belly leaves the elbows some air */,ww=B.ww*room,nw=B.nw*(FL&&room<1?.92:1),sw=FL?(F?90:112)+aw*.52:OUT?B.sw*(F?.96:r.build==='big'?.8:.88):B.sw/* flexed arms need the room: the shoulders draw in */,cw=B.cw*(FL?F?.94:.88:OUT&&!F?.92:1)*(room<1?.92:1),g=r.gear||{},c1=g.c1||'#c8302a',c2=g.c2||'#f2c14e',cd=g.dk||INK;
 const tone=(d,c)=>fill(d,c);
 const tx=g.x&&!(g.x==='sequins'&&g.pt)?g.x:g.pt,PT=tx?pattern(tx,c1,c2,cw):'',cloth=(d,c)=>fill(d,c)+(PT?clipTo(d,PT):'');
 r.PT=PT;
 /* sleeves: how far down, and in what */
 const WR=WEARS[g.k],hue=v=>v===1||v===undefined?c1:v===2?c2:typeof v==='number'?dark(c1,v):v,slv=g.k==='net'?[660,S]:WR&&WR.s?[WR.s[0],hue(WR.s[1])]:null,pat=c=>PT&&(c===c1&&!(WR&&WR.s&&WR.s[1]!==1)||g.k==='net'&&c===S)?PT:'';
 const wr=wear(g.v||g.k,{form,clipTo,cw,ww,nw,sw,aw,F,c1,c2,cd,PT,g,S,FL});
 r.pat=pat;r.slv=slv;
 /* --- torso with neck and traps --- */
 const tr=F?0:(r.build==='big'?14:4);
 const torso=sym([[0,236],[nw,238],[nw,282-tr],[nw+22,308-tr],[sw*.62,333-tr/2],[sw*.8,350],[sw*.76,410],[cw,460],[cw-6,520],[ww,600],[ww+4,690,1]]);
 let t='';
 /* shadow side, then the halftone that softens it */
 t+=fill(P([[CX+nw*.35,230],[CX+30,320],[CX+70,370],[CX+62,440],[CX+46,520],[CX+40,700],[520,700],[520,230]],true),HT);
 t+=fill(P([[CX+nw*.7,230],[CX+nw+22,320],[CX+sw*.62,380],[CX+cw*.78,470],[CX+ww*.62,560],[CX+ww*.6,700],[540,700],[540,230]],true),SH);
 t+=fill(P([[CX-nw+4,300],[CX-sw*.5,336],[CX-sw*.62,360],[CX-sw*.45,350]],true),HI);
 if(!F){const py=r.build==='big'?462:448;
  t+=fill(P([[CX-cw*.8,py-10],[CX-cw*.5,py+14],[CX-8,py-4],[CX,py-26],[CX+8,py-4],[CX+cw*.5,py+14],[CX+cw,py-14],[CX+cw,py+14],[CX+cw*.5,py+34],[CX,py+12],[CX-cw*.5,py+30]],true),SH);
  t+=fill(P([[CX-cw*.66,372],[CX-cw*.3,366],[CX-cw*.2,392],[CX-cw*.5,410],[CX-cw*.74,404]],true),HI);
  t+=ink([[CX-cw*.92,py-40],[CX-cw*.78,py-4],[CX-cw*.42,py+12],[CX-12,py-6],[CX-2,py-46]],8)+ink([[CX+cw*.95,py-46],[CX+cw*.8,py-2],[CX+cw*.42,py+12],[CX+12,py-6],[CX+2,py-46]],11);
  t+=ink([[CX,366],[CX+2,410],[CX,py-10]],6)+ink([[CX,py+20],[CX+3,540],[CX,640]],6);
  if(r.build!=='big')t+=both([[8,520],[40,512],[62,520]],6)+both([[8,570],[38,564],[58,570]],6)+both([[cw*.8,480],[cw*.6,540],[ww*.72,610]],7);
  else t+=both([[cw*.9,520],[cw*.5,540],[10,530]],6)}
 /* collarbones and neck cords */
 t+=ink([[CX-14,346],[CX-sw*.3,336],[CX-sw*.6,344]],7)+ink([[CX+14,346],[CX+sw*.3,336],[CX+sw*.62,346]],10);
 t+=ink([[CX-nw+6,262],[CX-nw*.5,310],[CX-8,346]],7,null,'out')+ink([[CX+nw-4,262],[CX+nw*.5,310],[CX+8,346]],11,null,'out');
 /* the head's cast shadow */
 t+=fill(P([[CX-nw-8,230],[CX-nw+2,274],[CX-6,306],[CX+nw*.7,300],[CX+nw+20,322],[CX+nw+20,230]],true),DK);
 t+=fill(P([[CX-nw*.1,230],[CX+nw*.2,296],[CX+nw*.75,300],[CX+nw+20,322],[CX+nw+20,230]],true),INK);
 
 /* --- arms --- */
 const jack=['jacket','robe','suit'].includes(g.k),cross=r.pose==='crossed',lift=RAISE[r.pose],bent=s=>cross||!!lift&&lift.some(q=>q[0]===s),hip=s=>r.pose==='hips'||r.pose==='flex1'&&s<0,FY=s=>lift&&lift[0][1]==='flex'&&bent(s)?396:cross?508:s>0||lift?500:532,FH=Math.max(36,aw*.5);
 /* hand on the hip: the upper arm goes out to a real elbow, the forearm comes back to the waist. cl: a jacket's sleeve */
 const hipArm=(s,cl)=>{const m=(F?1.26:1.12)*(cl?1.08:1),A=[sw-aw*.52,372],E=[Math.min(204,236-aw*m*.4,A[0]+(r.pose==='flex1'?aw*.95+22:aw*.5+20)),F?494:502],W1=[cw-14,590],dir=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l,l]},U=dir(A,E),V=dir(E,W1);
  const L=(o,[x,y,l],t,n,k)=>[o[0]+x*l*t+y*n,o[1]+y*l*t-x*n,k],u=(t,n,k)=>L(A,U,t,n*aw*m,k),v=(t,n,k)=>L(E,V,t,n*aw*m,k);/* n: how far out, in arm widths */
  const X=q=>at(q,s),pts=[[sw*.6,336],[sw*.8,335],[sw*.97,352],u(.18,.56),u(.42,.55),u(.68,.47),u(.88,.42),[E[0]+aw*.36*m,E[1]+4],[E[0]+aw*.2*m,E[1]+aw*.32*m],v(.2,.44),v(.5,.41),v(.8,.31),v(1,.27,1),v(1,-.27,1),v(.75,-.32),v(.5,-.36),v(.3,-.34),u(.86,-.38),u(.6,-.47),u(.35,-.48),[cw-14,430],[cw-30,400]];
  const d=P(X(pts),true),lit=s<0,col=cl||(slv&&slv[0]>500?slv[1]:null),sh=col?'rgba(0,0,0,.34)':SH,hi=col?'rgba(255,255,255,.32)':HI,Y=(a)=>P(X(a),true);
  let i=(col?fill(d,col)+pat(col):'');
  if(!lit)i+=fill(d,col?'rgba(0,0,0,.3)':HT)+fill(Y([u(-.2,.12),u(.4,.2),u(.8,.16),[E[0]+4,E[1]],v(.4,.1),v(1.1,.05),v(1.1,1.4),[E[0]+90,E[1]+60],u(.3,1.4),u(-.3,1.2)]),sh);
  else i+=fill(Y([u(.05,-.2),u(.5,-.22),u(.9,-.16),v(.3,.02),v(.7,.08),v(1.1,.08),v(1.1,1.2),v(.3,1.2),v(.12,.22),v(.2,-.05),u(.95,-.1),u(.8,-1),u(0,-1)]),sh)+ink(X([u(.06,.2),u(.26,.34),u(.44,.32)]),13,hi)+ink(X([v(.16,.1),v(.4,-.12),v(.62,-.14)]),9,hi);
  i+=ink(X([u(.62,.5),u(.72,.16),u(.66,-.12)]),7)+(col?ink(X([u(.8,.6),u(.86,.1),u(.84,-.2)]),7)+ink(X([v(.12,.5),v(.2,.05),v(.16,-.2)]),6):ink(X([u(.84,-.44),u(.92,-.08),v(.12,.02)]),7)+ink(X([v(.4,.16),v(.6,.08),v(.8,.06)]),5));
  if(slv&&slv[0]<500&&!cl){const q=Y([[0,280,1],u(-.4,1.2,1),u(.52,1.2,1),u(.46,-1.2,1),[0,470,1]]);i+=fill(q,slv[1])+(pat(slv[1])?clipTo(q,PT):'')+(g.k==='jersey'?fill(Y([u(.32,1.2,1),u(.42,1.2,1),u(.36,-1.2,1),u(.26,-1.2,1)]),c2):'')+(lit?ink(X([[sw*.8,350],u(.2,.4),u(.42,.38)]),10,'rgba(255,255,255,.35)'):clipTo(q,fill(d,'#000',.42)))+ink(X([u(.53,.8),u(.49,0),u(.46,-.8)]),9)}
  if(r.tattoo&&s===(r.tattoo.side||-1)&&!col)i+=tat(r.tattoo,X,sw,aw);
  if(cl)i+=ink(X([v(.9,1),v(.88,-1)]),7);
  return form(d,cl||S,i)};
 const arm=s=>{if(hip(s))return hipArm(s);if(wide1(s))return jack?'':flexArm(r,form,slv&&slv[0]>500?slv[1]:null,g,sw,aw,F,s);const lit=s<0;const X=pts=>at(pts,s);
  /* crossed: the arm stops at the elbow, under the forearm drawn below */
  const lo=bent(s)?[[sw+4,FY(s)],[sw-14,FY(s)+FH-12,1],[sw-aw+4,FY(s)+FH-12,1],[sw-aw-6,FY(s)-20]]:[[sw+3,528],[sw-8,600],[sw-10,690,1],[sw-aw-6,690,1],[sw-aw,600],[sw-aw-3,520]];
  const d=P(X([[sw*.6,336],[sw*.84,338],[sw+2,372],[sw+8,424],[sw-2,470],...lo,[cw-10,462],[cw-26,410]]),true);
  let i='';if(lit){i+=fill(P(X([[cw-30,380],[cw+2,440],[sw-aw+14,520],[sw-aw+16,700],[cw-60,700],[cw-60,380]]),true),SH)+fill(P(X([[sw*.8,352],[sw-8,384],[sw-4,420],[sw-20,410],[sw*.76,372]]),true),HI)+fill(P(X([[sw-14,490],[sw-6,530],[sw-20,580],[sw-28,530]]),true),HI)}
  else i+=fill(P(X([[sw*.66,330],[sw*.8,390],[sw-aw*.62,470],[sw-aw*.5,690],[600,690],[600,330]]),true),HT)+fill(P(X([[sw*.88,330],[sw-14,400],[sw-aw*.36,470],[sw-aw*.2,560],[sw-aw*.3,690],[600,690],[600,330]]),true),SH)+ink(X([[sw-22,350],[sw+4,392],[sw+4,440],[sw-6,476]]),22)+ink(X([[sw-4,484],[sw+2,532],[sw-12,600],[sw-12,690]]),22);
  i+=ink(X([[sw-2,446],[sw-aw*.4,470],[sw-aw*.62,450]]),lit?8:11)+ink(X([[sw-aw*.45,476],[sw-aw*.62,530],[sw-aw*.4,590]]),lit?6:9);
  if(FLAT)i='';
  if(r.tattoo&&s===(r.tattoo.side||-1))i+=tat(r.tattoo,X,sw,aw);
  if(slv){const [y,c]=slv,q=P(X([[0,300,1],[sw+80,300,1],[sw+80,y-8,1],[sw-aw*.5,y+6],[0,y-4,1]]),true);i+=fill(q,c)+(pat(c)?clipTo(q,PT):'')+(g.k==='jersey'?fill(P(X([[sw+80,y-34,1],[sw-aw*.5,y-22],[0,y-30,1],[0,y-48,1],[sw-aw*.5,y-40],[sw+80,y-52,1]]),true),c2):'')+clipTo(q,lit?ink(X([[sw*.7,346],[sw-6,376],[sw-2,y-12]]),10,'rgba(255,255,255,.35)'):fill(P(X([[sw*.8,320],[sw-aw*.5,400],[sw-aw*.45,700],[600,700],[600,320]]),true),'#000',.45))+ink(X([[sw+12,y-8],[sw-aw*.5,y+6],[cw-40,y-4]]),9)+(y>500?ink(X([[sw,470],[sw-aw*.5,486],[sw-aw*.8,474]]),7)+ink(X([[sw,498],[sw-aw*.4,516],[sw-aw*.8,504]]),6):'')}
  return form(d,S,i)};
 /* --- gear on the torso --- */
 let gt='';const line=(p,w,c,t2)=>ink(at(p),w,c,t2);
 if(g.k==='singlet'){const L=[[-cw*.42,300],[-cw*.5,390],[-cw*.62,440],[-cw-20,500],[-cw-20,700,1],[cw+20,700,1],[cw+20,500],[cw*.62,440],[cw*.5,390],[cw*.42,300,1],[cw*.2,300,1],[cw*.24,380],[cw*.16,440],[0,462],[-cw*.16,440],[-cw*.24,380],[-cw*.2,300,1]];const d=P(at(L),true);
  gt=cloth(d,c1)+clipTo(d,fill(P(at([[cw*.3,300],[cw*.34,400],[30,480],[40,560],[36,700],[300,700],[300,300]]),true),'#000',.38))+`<path d="${d}" fill="none" stroke="${c2}" stroke-width="15"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="5"/>`+(g.mark?mark(g.mark,CX,528,g.ms||1,c2):'');gt+=line([[-cw*.7,520],[-cw*.5,560],[-ww*.7,630]],8,'rgba(255,255,255,.22)')}
 const tp=g.k==='top'||g.k==='tank'||r.under;if(tp){const c1=r.under||g.c1,lo=g.k==='top'?548:700;const d=P(at([[-cw*.62,318],[-cw*.66,390],[-cw-8,440],[-cw-14,lo,1],[cw+14,lo,1],[cw+8,440],[cw*.66,390],[cw*.62,318,1],[cw*.42,318,1],[cw*.42,370],[cw*.2,405],[0,g.k==='top'?414:396],[-cw*.2,405],[-cw*.42,370],[-cw*.42,318,1]]),true);
  let i=(r.under?fill(d,c1):cloth(d,c1))+clipTo(d,fill(P(at([[cw*.4,310],[cw*.36,430],[18,470],[14,700],[300,700],[300,310]]),true),cd,.55)+(F?fill(P(at([[-cw*.86,446],[-cw*.5,486],[-10,470],[cw*.5,494],[cw,452],[cw,500],[cw*.5,516],[0,492],[-cw*.5,508],[-cw,490]]),true),cd,.5):''));
  i+=line([[-cw*.8,420],[-cw*.62,404],[-cw*.4,414]],9,'rgba(255,255,255,.4)')+`<path d="${d}" fill="none" stroke="${c2}" stroke-width="13"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="5"/>`+(F?line([[-cw*.9,470],[-cw*.5,496],[-6,476]],6)+line([[cw*.94,470],[cw*.5,498],[6,476]],9):'')+(g.mark?mark(g.mark,CX,g.my||450,g.ms||.8,c2):'');
  gt=i;if(lo<600)gt+=line([[0,562],[2,600],[0,640]],5)+line([[-ww*.6,560],[-ww*.45,610],[-ww*.5,650]],5)+line([[ww*.6,560],[ww*.45,610],[ww*.5,650]],7)}
 if(g.k==='straps'){[[-1,1],[1,-1]].forEach(([a])=>{const d=P(at([[a*sw*.42,318,1],[a*sw*.26,322,1],[-a*8,470,1],[a*18,500,1]]),true);gt+=fill(d,c1)+`<path d="${d}" fill="none" stroke="${INK}" stroke-width="5"/>`});gt+=`<circle cx="${CX-3}" cy="479" r="36" fill="${c2}" stroke="${INK}" stroke-width="6"/>`+(g.mark?mark(g.mark,CX,478,.42,INK):`<circle cx="${CX-3}" cy="479" r="18" fill="${dark(c2,.3)}"/>`)}
/* a shirt up to the neck: T-shirts, jumpsuits, under a suit or an apron, the plates of the armour */
 const suit=g.k==='suit',clergy=g.neck==='clergy';
 if(WR||suit){const sc=suit?(clergy?'#24242c':'#eceaf0'):hue(WR.b),v=suit?g.neck?334:396:WR.v;
  const d=P(at([[-sw-20,300,1],[-nw-16,292,1],[-nw*.7,322],[0,v],[nw*.7,322],[nw+16,292,1],[sw+20,300,1],[sw+20,720,1],[-sw-20,720,1]]),true);
  gt=(sc===c1&&!suit&&!WR.b?cloth(d,sc):fill(d,sc))+clipTo(d,fill(P(at([[cw*.3,290],[cw*.36,430],[24,500],[30,720],[400,720],[400,290]]),true),'#000',.36))+line([[-nw-14,298],[-nw*.7,324],[0,v+2],[nw*.7,324],[nw+14,298]],9)+line([[-cw*.8,420],[-cw*.66,400],[-cw*.4,404]],8,'rgba(255,255,255,.35)')+(F?line([[-cw*.9,470],[-cw*.5,498],[-10,480]],6)+line([[cw*.94,470],[cw*.5,500],[10,480]],8):['tee','cutoff','rash','hero'].includes(g.k)?line([[-cw*.8,470],[-cw*.4,482],[-14,468]],6)+line([[cw*.86,466],[cw*.4,484],[14,468]],8):'')
   +(g.mark&&!suit&&WR.m!==0?g.k==='jumpsuit'?mark(g.mark,CX-cw*.5,424,.5,c2):WR.m?mark(g.mark,CX+cw*WR.m[0],WR.m[1],WR.m[2],c2):mark(g.mark,CX,440,.72,c2):'');
  if(g.v==='tux')for(let y=372;y<620;y+=26)gt+=line([[-34,y-4],[-18,y+10],[-4,y],[10,y+12],[32,y-2]],9,'#8d93ad')+line([[-32,y-10],[-16,y+3],[-4,y-7],[10,y+5],[30,y-9]],6,'#ffffff');
  if(g.k==='jumpsuit')gt+=line([[0,336],[0,520],[0,700]],15,c2)+line([[8,336],[8,520],[8,700]],5)+fill(P(at([[cw*.3,400,1],[cw*.74,400,1],[cw*.74,424,1],[cw*.3,424,1]]),true),c2)+fill(P(at([[-cw-20,590,1],[cw+20,590,1],[cw+20,616,1],[-cw-20,616,1]]),true),dark(c1,.6));
  if(g.k==='apron'){const a=P(at([[-cw*.5,392,1],[cw*.5,392,1],[cw*.56,470],[cw+30,540,1],[cw+30,720,1],[-cw-30,720,1],[-cw-30,540,1],[-cw*.56,470]]),true);
   [-1,1].forEach(s=>gt+=ink(at([[cw*.44,400],[nw+6,340],[nw-6,290]],s),17)+ink(at([[cw*.44,400],[nw+6,340],[nw-6,290]],s),9,c1));gt+=form(a,c1,PT+fill(P(at([[cw*.2,380],[cw*.24,720],[400,720],[400,380]]),true),'#000',.32)+line([[-cw*.6,590],[0,598],[cw*.6,590]],7)+line([[-cw*.4,404],[-cw*.44,470],[-cw*.8,540]],7,'rgba(255,255,255,.3)'))+(g.mark?mark(g.mark,CX,474,.8,c2):'')}}
 if(g.k==='vest')[1,-1].forEach(s=>{const X=p=>at(p,s),d=P(X([[nw+6,290,1],[sw*.66,322,1],[sw*.7,380],[cw+26,470,1],[cw+26,720,1],[cw*.5,720,1],[cw*.46,560],[cw*.42,450],[nw*.7,360]]),true);
  gt+=form(d,c1,PT+(s>0?fill(d,'#000',.4):ink(X([[sw*.5,336],[cw*.8,420],[cw*.84,560]]),9,'rgba(255,255,255,.3)'))+ink(X([[cw*.5,520],[cw*.72,526],[cw,520]]),7))+ink(X([[nw*.8,350],[cw*.47,450],[cw*.52,560],[cw*.55,700]]),10,c2)});
 if(g.k==='fur'){const top=[],n=9;for(let i=0;i<=n;i++){const x=-sw*.72+i*(sw*.72+cw+20)/n,y=318+i*20;top.push([x,y-(i%2?0:14),1],[x+9,y+22,1])}
  const d=P(at([...top,[cw+30,720,1],[-sw,720,1],[-sw,330,1]]),true);gt+=form(d,c1,PT+fill(P(at([[cw*.2,300],[cw*.1,480],[cw*.2,720],[400,720],[400,300]]),true),'#000',.38)+Array.from({length:70},(_,i)=>{const j=Math.floor(i/7),x=-sw*.72+(i%7)*36+(j%2)*18+(i*7+j*3)%5*4-8,y=340+j*32+(i*5+j)%4*6;return line([[x-10,y-12],[x-6,y+6],[x+4,y+22]],15,dark(c1,.45),'in')+line([[x+4,y-14],[x+9,y],[x+18,y+12]],11,mix2(c1,'#ffffff',.3),'in')}).join(''))}
 gt+=wr.on;
 if((g.neck==='tie'||g.neck==='bow'||clergy)&&(suit||['tee','apron','jumpsuit','cutoff','jersey','waist'].includes(g.k)))gt+=neckwear(g.neck,nw,c2,line,F);
 if(r.chest==='hair')for(let i=0;i<16;i++){const a=(i%4-1.5)*20+(i%3)*4,b=380+Math.floor(i/4)*17;gt+=line([[a,b],[a+4,b+7],[a+2,b+14]],3.5,r.hc||DK)}
 t=FLAT?gt:t+gt;
 let body=r.only?(['cereal','blocks','doormat'].includes(g.k)?wr.on:g.k==='fridge'?form(P(at([[-cw-34,342,1],[cw+34,342,1],[cw+34,760,1],[-cw-34,760,1]]),true),c1,gt,8):gt)+wr.over:form(torso,S,t)+(r.armless?'':arm(1)+arm(-1));/* armless: the outfit where the arms would hang in front of it · r.only: a costume with a shape of its own, without the body in it (models.js) */
 if(r.only)return {body:`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="640" viewBox="0 0 480 640"><defs>${defs}</defs>${body}</svg>`};
 /* --- crossed arms --- */
 const ls=slv&&slv[0]>500?slv[1]:jack?c1:null;/* a long sleeve covers the forearm; over a jacket the arms go on after it */
 const crossed=()=>{/* an X: the near arm goes under and its hand is tucked behind the far biceps; the far arm lies on top, its hand on the near biceps */
  const fore=(s,x1,y1,tuck)=>{const E=[CX+s*(sw-aw*.36),522],h=[CX+s*x1,y1],l=Math.hypot(h[0]-E[0],h[1]-E[1]),ux=(h[0]-E[0])/l,uy=(h[1]-E[1])/l,d=s>0?-1:1,/* n: down the page is positive */Q=p=>p.map(([t,n,k])=>[E[0]+ux*l*t-uy*n*d,E[1]+uy*l*t+ux*n*d,k]),a=FH*1.04,b=Math.max(25,aw*.4);
   const p=P([...Q([[-.1,-a*.6],[.1,-a*.98],[.35,-a*.98],[.7,-b*1.02]]),...(tuck?[[h[0],h[1]-b,1],[h[0]-s*4,h[1]+b,1]]:Q([[1,-b*.9,1],[1,b*.9,1]])),...Q([[.7,b*1.05],[.35,a*.98],[.08,a],[-.1,a*.55]])],true);
   let i=(ls?fill(p,ls)+pat(ls):'')+fill(P(Q([[-.3,a*.3],[.3,a*.42],[.7,b*.35],[1.2,b*.3],[1.2,130],[-.3,130]]),true),ls?'rgba(0,0,0,.35)':SH)+(tuck?fill(P(Q([[.52,-120],[.6,0],[.52,120],[1.2,120],[1.2,-120]]),true),ls?'rgba(0,0,0,.3)':SH):'')+ink(Q([[.08,-a*.6],[.3,-a*.62],[.55,-b*.6]]),12,ls?'rgba(255,255,255,.3)':tuck?HI:HT)+ink(Q([[.3,a*.1],[.55,-b*.05],[.75,b*.02]]),6);
   if(g.wrist&&!ls)i+=fill(P(Q([[.78,-90,1],[.95,-90,1],[.95,90,1],[.78,90,1]]),true),g.wrist)+ink(Q([[.78,-90],[.78,90]]),6)+ink(Q([[.95,-90],[.95,90]]),6);
   if(ls&&!tuck)i+=ink(Q([[.94,-90],[.94,90]]),7)+ink(Q([[.2,-a],[.23,0]]),6);
   if(r.tattoo&&s===(r.tattoo.side||-1))i+=ink(Q([[.14,-a*.4],[.26,a*.3],[.38,-a*.4],[.5,a*.2]]),11,'#1d2a3a')+ink(Q([[.18,a*.6],[.32,a*.55],[.44,a*.6]]),8,'#1d2a3a');
   return form(p,S,i)};
  return fore(-1,-(sw-aw+6),450,true)+fore(1,-cw*.6,458,false)+hand(r,'arm',-cw*.6+4,F?486:496,1,F)};
 if(cross&&!jack)body+=crossed();
 /* --- jackets go over the arms --- */
 if(jack){const wide=g.k==='robe'?14:8;[1,-1].forEach(s=>{const X=p=>at(p,s),lit=s<0;const open=g.k==='robe'?.34:.46;
   const d=P(X([[nw+10,296],[sw*.6,322],[sw*.9,330],...(hip(s)||wide1(s)?[[sw,372],[cw+30,430]]:[[sw+wide+4,372],[sw+wide+12,440]]),...(bent(s)&&!wide1(s)?[[sw+wide+4,FY(s)],[sw-8,FY(s)+FH-8,1],[cw+14,FY(s)+FH-8,1],[cw+10,700,1]]:hip(s)||wide1(s)?[[cw+22,470,1],[cw+16,600],[cw+20,700,1]]:[[sw+wide+6,540],[sw+wide,700,1]]),...(suit?[[cw*.16,700,1],[-4,600],[4,540],[cw*.24,450]]:[[cw*.42,700,1],[cw*open,560],[cw*open+4,450]]),[cw*.4,370]]),true);
   let i=PT;i+=lit?fill(P(X([[cw*.4,340],[cw*.7,460],[cw*.66,700],[0,700],[0,340]]),true),cd,.55)+ink(X([[sw*.6,340],[sw*.95,350],[sw,410]]),10,'rgba(255,255,255,.38)')+ink(X([[sw-4,470],[sw+4,540],[sw-4,620]]),8,'rgba(255,255,255,.25)')
    :fill(P(X([[sw*.5,300],[sw*.6,420],[sw*.52,700],[600,700],[600,300]]),true),cd,.62)+ink(X([[sw*.86,336],[sw+2,380],[sw+6,450],[sw,560],[sw-4,690],[sw-4,740]]),46);
   i+=ink(X([[sw*.62,340],[cw+4,420],[cw+8,470],[cw+2,700]]),9)+ink(X([[sw+4,470],[sw-aw*.5,484],[sw-aw*.8,470]]),7)+ink(X([[sw+4,500],[sw-aw*.4,520],[sw-aw*.8,506]]),6);
   if(g.v==='jacket'||g.v==='studs')i+=ink(X([[cw*open+16,480],[cw*open+12,560],[cw*.42+14,700]]),7,c2)+ink(X([[cw*.72,560],[cw*.96,596]]),9)+ink(X([[cw*.73,566],[cw*.95,599]]),4,'rgba(255,255,255,.4)');
   body+=form(d,c1,i)+(hip(s)?hipArm(s,c1):wide1(s)?flexArm(r,form,c1,g,sw,aw,F,s):'');
   /* lapel or collar */
   const lp=g.k==='robe'?P(X([[nw-2,280],[nw+34,300],[sw*.52,350],[cw*.72,440],[cw*.62,560],[cw*.6,700,1],[cw*.26,700,1],[cw*.24,560],[cw*.2,450],[nw*.6,350]]),true):P(X([[nw-4,262,1],...(suit?[[nw+22,290],[cw*.72,378,1],[cw*.5,388,1],[cw*.6,408,1],[cw*.06,556,1],[cw*.2,440]]:g.v==='biker'?[[nw+34,288],[cw*.98,366,1],[cw*.72,384,1],[cw*.86,428,1],[cw*.5,500,1]]:[[nw+30,288],[cw*.8,350,1],[cw*.86,384,1],[cw*.6,392,1],[cw*.52,476,1]]),[nw*.7,344]]),true);
   body+=form(lp,g.k==='robe'?c2:g.v==='tux'?c2:suit?dark(c1,g.v==='trench'?.12:.3):(g.lap||c1),(lit?ink(X([[nw+20,306],[cw*.56,380],[cw*.5,460]]),9,'rgba(255,255,255,.4)'):fill(P(X([[nw+10,280],[cw*.42,400],[cw*.4,700],[600,700],[600,270]]),true),cd,.5)),6);
   if(g.studs)[[.52,322],[.68,328],[.84,336],[.97,354]].forEach(([k,y])=>{const x=CX+s*(sw*k),h=26;const q=`M${x-11} ${y+8}L${f1(x+s*6)} ${y-h}L${x+11} ${y+8}Z`;body+=`<path d="${q}" fill="${lit?'#eef1f6':'#8d93a3'}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`})})}
 body+=wr.over;if(cross&&jack)body+=crossed();
 if(g.chain)body+=chain(g.chain,nw,cw);
 if(g.neck&&!BACKS.includes(g.neck)&&(['scarf','towel','boa','lei','nuts','pretzel','crucifix'].includes(g.neck)||!(suit||['tee','apron','jumpsuit','cutoff','jersey','waist'].includes(g.k))))body+=neckwear(g.neck,nw,c2,line,F);
 if(FLAT)return {body:`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="720" viewBox="0 0 480 720"><defs>${defs}</defs>${body}</svg>`,slv:!!slv||jack||!!wr.over||!!wr.on||g.k==='net'};
 /* --- head --- */
 const [jw,ch,by,ck]=r.jaw;
 const head=sym([[0,F?56:48],[46,F?62:56],[73,96],[F?72:78,148],[ck,192],[jw,238],[ch,by-7],[0,by]]);
 let hs='';
 hs+=fill(P([[CX+30,40],[CX+50,130],[CX+40,176],[CX+48,212],[CX+26,250],[CX+14,300],[400,300],[400,40]],true),HT);
 hs+=fill(P([[CX+58,40],[CX+63,128],[CX+54,170],[CX+58,206],[CX+36,252],[CX+20,300],[400,300],[400,40]],true),SH);
 hs+=fill(P([[CX+77,150],[CX+66,205],[CX+52,248],[CX+26,284],[CX+60,300],[400,280],[400,150]],true),INK);
 hs+=fill(P([[CX-60,186],[CX-44,182],[CX-28,196],[CX-46,206],[CX-60,200]],true),HI)+fill(P([[CX-34,84],[CX-4,78],[CX+10,96],[CX-14,112],[CX-40,108]],true),HI);
 const ear=s=>r.mask?'':form(P(at([[70,146],[88,138],[96,152],[90,180],[80,200],[70,196]],s),true),s<0?S:SH,ink(at([[80,152],[88,160],[80,184]],s),5),6);
 let H=ear(-1)+ear(1);
 H+=form(head,S,hs+sockets(r,F,MARK),7);
 if(r.mask)H+=mask(r,form,head);
 const h0=hair(r,form),ht=r.hat?hat(r,form,['bald','thin','prof'].includes(r.hair.k)?-2:h0.up):null,hr=ht&&ht.cut&&LOWER[r.hair.k]?hair({...r,hair:{...r.hair,k:LOWER[r.hair.k]}},form):h0;/* a high ponytail comes out low under a hat, an afro at the sides */
 /* a hat sits on the hair: it presses flat under the brim and swells out below it. A hood or a helmet (tuck) holds it all in */
 if(ht&&(ht.cut||ht.tuck)){const id='c'+(++cid);defs+=`<clipPath id="${id}"><path d="${ht.tuck==='round'?`M${CX-124} 158A124 124 0 0 1 ${CX+124} 158A124 124 0 0 1 ${CX-124} 158Z`:ht.tuck?`M${CX-ht.tuck} ${ht.cut}H${CX+ht.tuck}V640H${CX-ht.tuck}Z`:`M${CX-84} ${ht.cut}H${CX+84}Q${CX+142} ${ht.cut+8} ${CX+166} ${ht.cut+84}L480 ${ht.cut+150}V640H0V${ht.cut+150}L${CX-166} ${ht.cut+84}Q${CX-142} ${ht.cut+8} ${CX-84} ${ht.cut}Z`}"/></clipPath>`;const cut=x=>x&&`<g clip-path="url(#${id})">${x}</g>`;hr.front=cut(hr.front);hr.back=cut(hr.back)}
 if(r.beard)H+=beard(r,form,jw,ch,by);H+=hr.front;if(ht)H+=ht.front;
 const UP=F?-8:-14;
 const hh=[1,-1].filter(hip).map(s=>hand(r,'hip',cw-(F?16:10),622,s,F)).join('');
 const up=Math.max(ht?ht.up:0,ht&&(ht.cut||ht.tuck)?0:hr.up);/* the picture starts higher when tall hair needs the room */
 const top=lift?lift.map(q=>raised(r,form,ls,g,sw,aw,F,...q)).join('')+hh:hh;
 if(r.hold)r.hold.defs=defs;
 const pic=x=>x&&`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="640" viewBox="0 ${-up*K} 480 640"><defs>${defs}</defs>${x}</svg>`;
 if(g.neck==='fins')wr.back=(wr.back||'')+[1,-1].map(s=>{const f=s<0?c2:dark(c2,.35),e=Math.min(sw+18,216),q=[[sw*.62,150,1],[sw*.86,176,1],[e,214,1],[237,268,1],[237,340,1]];return form(P(at([[sw*.4,360],q[0],[sw*.72,212],q[1],[sw*.92,236],q[2],[e+2,268],q[3],[222,310],q[4],[sw*.9,450]],s),true),f,q.map(z=>ink(at([[sw*.5,390],z],s),8,dark(f,.6))).join('')+ink(at([[sw*.46,340],[sw*.6,178]],s),10,'rgba(255,255,255,.4)'),6)}).join('');
 if(g.neck==='angel')wr.back=(wr.back||'')+[1,-1].map(s=>{const X=q=>at(q,s),lt=mix2(c2,'#ffffff',.6),q=(x,y,a,l,w,f)=>{const C=Math.cos(a),D=Math.sin(a),z=(u,v,k)=>[x+C*u-D*v,y+D*u+C*v,k];return form(P(X([z(0,-w*.4),z(l*.6,-w*.55),z(l,0),z(l*.6,w*.55),z(0,w*.4)]),true),s<0?f:dark(f,.16),ink(X([z(0,0),z(l*.8,0)]),6,dark(f,.35)),6)};
   /* the long quills first, then two shorter rows over their roots, then the leading edge */return [[96,330,.95,110],[100,300,.62,122],[108,270,.3,126],[118,240,-.02,120],[130,212,-.34,112],[142,186,-.66,104],[150,164,-1,92]].map(([x,y,a,l])=>q(x,y,a,l,40,c2)).join('')+[[90,320,.8,74],[96,286,.4,80],[106,252,.05,78],[120,220,-.3,74],[134,190,-.7,68]].map(([x,y,a,l])=>q(x,y,a,l,38,lt)).join('')+ink(X([[70,360],[92,270],[124,196],[156,146]]),36)+ink(X([[72,356],[93,270],[124,198],[154,152]]),24,s<0?'#ffffff':lt)}).join('');
 /* a stand-up collar cut like a heart, pleated, with a pale edge */
 if(g.neck==='heartback'){const h=(z,dy=0)=>P(at([[0,346+dy,1],[-96*z,318],[-186*z,214],[-206*z,130],[-160*z,72],[-92*z,64],[-34*z,92],[0,128,1],[34*z,92],[92*z,64],[160*z,72],[206*z,130],[186*z,214],[96*z,318]].map(([x,y,k])=>[x,196+(y-196)*z,k])),true);wr.back=(wr.back||'')+form(h(1),c2,fill(P(at([[40,0,1],[240,0,1],[240,400,1],[40,400,1]]),true),dark(c2,.22)),7)+form(h(.86),c1,fill(P(at([[70,0],[60,200],[40,400],[240,400,1],[240,0,1]]),true),dark(c1,.3))+[-164,-128,-92,92,128,164].map(x=>ink(at([[x*.3,330],[x*.8,200],[x,84]]),7,dark(c1,.5))).join(''),5)}
 if(g.neck==='batwings')wr.back=(wr.back||'')+[1,-1].map(s=>{const f=s<0?c2:dark(c2,.3),X=q=>at(q,s);return form(P(X([[sw*.4,370],[104,230],[128,150],[158,70,1],[180,120],[238,160,1],[222,206],[238,262,1],[212,282],[226,346,1],[200,344],[sw*.9,430]]),true),f,[[[158,76],[172,190],[236,162]],[[166,130],[170,230],[236,262]],[[160,110],[150,260],[224,344]]].map(q=>ink(X([q[0],[(q[0][0]+q[2][0])/2-6,(q[0][1]+q[2][1])/2],q[2]]),9,dark(f,.65))).join('')+ink(X([[120,230],[140,150],[156,92]]),12,mix2(f,'#ffffff',.35)),7)}).join('');
 /* the other six: heads and shoulders behind this one, each in a different hat, spears up */
 if(g.neck==='posse'){const tn=['#74757f','#8b8c96','#63646f'],one=([x,y,h],s,i)=>{const X=q=>at(q.map(([a,b,k])=>[x+a*.96,y+b,k]),s),f=s<0?tn[i]:dark(tn[i],.25),sk=s<0?'#c4c4ca':'#8d8d97',b=form(P(X([[-26,40],[26,40],[54,64],[62,760,1],[-62,760,1],[-54,64]]),true),f,ink(X([[-20,44],[0,84],[22,44]]),9)+ink(X([[-34,130],[34,130]]),8)+ink(X([[-36,180],[36,180]]),8),6)+form(P(X([[-28,-14],[28,-14],[26,26],[0,48],[-26,26]]),true),sk,ink(X([[-18,4],[-8,4]]),9)+ink(X([[8,4],[18,4]]),9)+ink(X([[-8,28],[8,28]]),7),6);
   return b+(h===0?form(P(X([[-62,2,1],[0,-46,1],[62,2,1],[0,10]]),true),s<0?'#b4b5bd':'#7f808b',ink(X([[0,-40],[-24,0]]),6)+ink(X([[0,-40],[24,0]]),6),6):h===1?form(P(X([[-34,4],[-30,-28],[0,-40],[30,-28],[34,4],[0,-6]]),true),'#3c3d48','',6)+form(P(X([[-30,-20,1],[-42,-62,1],[-14,-34],[14,-34],[42,-62,1],[30,-20,1],[0,-14]]),true),'#d0d1d8','',5):form(P(X([[-30,0],[-28,-20],[0,-28],[28,-20],[30,0],[0,-12]]),true),'#26262f','',6)+form(P(X([[-9,-24],[-12,-46],[12,-46],[9,-24]]),true),'#26262f','',5))};
  const sp=(x,y,s)=>ink(at([[x,y],[x,y],[x+2,420],[x+2,420]],s),16)+ink(at([[x,y],[x,y],[x+2,420],[x+2,420]],s),7,'#8a8b95')+form(P(at([[x-11,y+8],[x,y-44,1],[x+11,y+8]],s),true),'#dfe0e6','',5);
  wr.back=(wr.back||'')+[1,-1].map(s=>sp(s>0?150:222,s>0?10:60,s)+one(s>0?[118,96,1]:[112,80,0],s,0)+one(s>0?[204,150,0]:[200,132,2],s,1)+one(s>0?[162,232,2]:[164,222,1],s,2)).join('')}
 if(g.neck==='flies')wr.back=(wr.back||'')+[[-150,250,1],[-186,190,0],[160,240,0],[196,170,1]].map(([x,y,e])=>{const q=[[0,0],[e?14:-14,-34],[e?-12:12,-70],[e?10:-10,-108]].map(([a,b])=>[CX+x+a,y+b]);return ink(q,20,'#3c5a1c')+ink(q,11,'#a4c84a')}).join('')
   +(r.nofly?[]:[[-128,60],[-196,96],[-150,130],[-214,250],[126,84],[186,60],[150,150],[214,230],[-104,14],[96,20]]).map(([x,y])=>{const X=Math.round((CX+x)/6)*6,Y=Math.round(y/6)*6;return `<path d="M${X-12} ${Y-12}h12v6h6v-6h12v12h-30Z" fill="#e4eaf4"/><path d="M${X-6} ${Y-6}h18v12h-18Z" fill="#2a2734"/>`}).join('');
 return {back:pic((wr.back?`<g transform="translate(0 ${UP})">${wr.back}</g>`:'')+(ht&&ht.back||'')+hr.back),/* the same in two, for the ring (models.js, kit): what's worn on the back, and what hangs from the head */split:wr.back?[pic(`<g transform="translate(0 ${UP})">${wr.back}</g>`),pic((ht&&ht.back||'')+hr.back)]:null,body:pic(`<g transform="translate(0 ${UP})">${body}</g>`),head:pic(H),top:pic(top),up}}
/* ---------- outfits ----------
   WEARS: the ones built on a shirt: v where the neckline ends, s how far down the sleeve comes and in what (1 the main colour, 2 the
   second, or a colour), b the shirt's own colour if it isn't the main one, x its texture, m the emblem's place and size (or false).
   KIN: the ones that are another garment underneath. wear() draws what makes each one itself: on (under the arms), over (on top of them)
   and back (behind everyone) */
const WHITE='#eceaf0',STEEL='#c9ccd6';
const WEARS={tee:{v:350,s:[438,1]},apron:{v:350,b:2,s:[438,2],m:0},jumpsuit:{v:334,s:[660,1]},armor:{v:334,b:.55,s:[640,.55],m:0},
 cutoff:{v:372},shirt:{v:372,s:[446,1],m:0},ref:{v:366,s:[446,1],x:'ref',m:0},jersey:{v:362,s:[466,1],m:0},hoodie:{v:338,s:[660,1],m:[0,506,.72]},turtle:{v:300,s:[660,1],m:[0,450,.72]},knit:{v:334,s:[660,1],x:'knit',m:0},
 rash:{v:334,s:[660,2]},varsity:{v:340,s:[660,2],m:[-.5,436,.55]},track:{v:320,s:[660,1],m:0},puffer:{v:310,s:[660,1],x:'quilt',m:0},general:{v:318,s:[660,1],m:0},
 waist:{v:340,b:WHITE,s:[660,WHITE],m:0},vampire:{v:340,b:WHITE,s:[660,WHITE],m:0},gi:{v:470,s:[660,1],m:[-.5,452,.5]},hero:{v:334,s:[660,1],m:0},strait:{v:318,s:[660,1],m:0},skeleton:{v:334,s:[660,1],m:0},mummy:{v:306,s:[660,1],x:'wraps',m:0},plate:{v:334,b:.55,s:[640,.55],m:0},
 space:{v:334,s:[660,1],m:0},toon:{v:334,m:0},gown:{v:350,m:0},fursuit:{v:306,s:[660,1],x:'furry',m:0},maid:{v:340,s:[436,1],m:0},cereal:{v:350,b:WHITE,s:[438,WHITE],m:0},blocks:{v:350,b:2,s:[438,2],m:0},burlap:{v:320,s:[660,1],x:'weave',m:0},doormat:{v:350,b:2,s:[438,2],m:0},poncho:{v:372,b:.72,s:[660,.72],m:0},fridge:{v:320,s:[660,1],m:0}};
const KIN={bare:'none',studs:'jacket',biker:'jacket',furcoat:'robe',feather:'robe',tux:'suit',trench:'suit',minis:'suit',battle:'vest',barrel:'none'};
/* outfits with long sleeves: no tattoo shows */
const COVERED=['jacket','studs','robe','suit',...Object.keys(KIN).filter(k=>['jacket','robe','suit'].includes(KIN[k])),...Object.keys(WEARS).filter(k=>WEARS[k].s&&WEARS[k].s[0]>500)];
/* outfits a woman wears a top under */
const UNDER=['jacket','robe','straps','vest','fur','net','harness','braces','overalls','cape','toga'];
const SKINS_OF=s=>Object.values(SKINS).find(q=>q[0]===s)||SKINS.tan;
function wear(k,C){const {form,clipTo,cw,ww,nw,sw,aw,F,c1,c2,cd,PT,g,S,FL}=C,L=at,T=(p,w,c,t)=>ink(at(p),w,c,t),lt=mix2(c1,'#ffffff',.16),dk1=dark(c1,.42),G=COL.gold;
 const gl='rgba(255,255,255,.34)',shade=(a=.3,o=.36)=>fill(P(L([[cw*a,270],[cw*a+6,440],[cw*a-10,560],[cw*a,720],[420,720],[420,270]]),true),'#000',o);
 const st=(p,w,c)=>`<path d="${P(L(p))}" fill="none" stroke="${c}" stroke-width="${w}"/>`,rope=(p,w,c)=>st(p,w+10,INK)+st(p,w,c),B=(p,c,i='',w=6)=>form(P(L(p),true),c,i,w),sy=h=>[...h,...h.slice().reverse().filter(q=>q[0]).map(([x,y,z])=>[-x,y,z])],dot=(x,y,z,c,w=5)=>`<circle cx="${CX+x}" cy="${y}" r="${z}" fill="${c}" stroke="${INK}" stroke-width="${w}"/>`,two=f=>f(-1)+f(1),R=(x,y,w,h)=>[[x,y,1],[x+w,y,1],[x+w,y+h,1],[x,y+h,1]];
 const sh=(s,o=.4)=>s>0?fill('M0 0H480V720H0Z','#000',o):'';
 const zip=(y0,c=STEEL)=>T([[0,y0],[1,500],[0,740]],22)+Array.from({length:Math.ceil((700-y0)/18)},(_,i)=>fill(`M${CX-6} ${y0+8+i*18}h12v9h-12Z`,c)).join('');
 const crew=(c,v)=>rope([[-nw-14,296],[-nw*.7,324],[0,v+2],[nw*.7,324],[nw+14,296]],13,c);
 /* a collar standing up round the neck, open at the front or closed */
 const stand=(c,h,open,i='')=>two(s=>form(P(L([[nw+8,268],[nw+16,h],[cw*.3,h+16],[open?8:0,h+22,1],[open?14:0,286+(open?16:0),1],[nw*.6,284]],s),true),c,i+(s>0?sh(1,.38):T([[-nw+2,284],[-nw-2,h]],8,gl)),6));
 /* shirt collar: two points */
 const flaps=(c,i='',y=372)=>two(s=>form(P(L([[nw+2,280],[nw+20,302],[cw*.46,y+16,1],[6,y,1],[nw*.62,318]],s),true),c,i+sh(s,.34),6));
 const buttons=(y0,c,dy=52,x=0)=>Array.from({length:Math.ceil((690-y0)/dy)},(_,i)=>dot(x,y0+i*dy,8,c,5)).join('');
 /* torn edge where a sleeve was */
 const torn=()=>two(s=>{const p=[[sw*.58,322,1]];for(let i=0;i<7;i++){const t=i/6,x=sw*.68+(cw-sw*.68)*t*t,y=326+t*122;p.push([x+(i%2?4:22),y,1])}p.push([cw-26,450,1],[cw*.6,400,1]);return form(P(L(p,s),true),c1,PT+sh(s,.4),6)});
 /* tufts along a line: round for fur */
 const fluff=(p,z,c)=>{const q=p.map(([x,y])=>[CX+x,y]),D=(g,f,dx=0,dy=0)=>q.map(([x,y],i)=>`<circle cx="${f1(x+dx+(i%2?4:-4))}" cy="${y+dy}" r="${z+g+(i%3)*2}" fill="${f}"/>`).join('');return D(6,INK)+D(0,dark(c,.36))+D(-7,c,-4,-5)+q.map(([x,y])=>ink([[x-12,y-2],[x-6,y-12],[x+3,y-11]],8,mix2(c,'#ffffff',.5))).join('')};
 const capeBack=c=>{const p=sy([[0,290],[nw+20,290],[sw*.84,318],[Math.min(sw+22,226),384],[Math.min(sw+34,234),520],[236,720,1]]);return form(P(L(p),true),dark(c,.3),two(s=>ink(L([[sw*.9,360],[sw+6,520],[sw+10,720]],s),16,dark(c,.6))+ink(L([[sw+20,380],[sw+24,560],[sw+26,720]],s),12,s<0?c:dark(c,.5))),7)};
 const drape=c=>two(s=>form(P(L([[nw-2,276],[nw+32,298],[sw*.74,322],[sw*.8,350],[cw*.6,374],[nw*.62,352],[nw*.55,326]],s),true),c,(s<0?ink(L([[nw+14,300],[sw*.6,326]],s),10,gl):sh(1))+ink(L([[nw+2,308],[cw*.5,340],[sw*.74,344]],s),6),6));
 const pec=F?T([[-cw*.9,470],[-cw*.5,498],[-10,480]],6)+T([[cw*.94,470],[cw*.5,500],[10,480]],8):'';
 let on='',over='',back='';const W={
 tee:()=>{on=T([[-nw-8,312],[-nw*.62,340],[0,368],[nw*.62,340],[nw+8,312]],5,'rgba(0,0,0,.45)')},
 cutoff:()=>{on=[[-.52,520,30],[.42,470,26],[-.1,590,34],[.5,600,24]].map(([x,y,w])=>B([[cw*x-w,y,1],[cw*x,y-9],[cw*x+w,y-3,1],[cw*x+4,y+11]],x>0?dark(S,.35):S,'',5)).join('')+T([[-30,376],[-26,404]],5)+T([[24,378],[30,398]],5);over=torn()},
 shirt:()=>{on=T([[0,380],[2,540],[0,720]],7)+buttons(412,WHITE,56,-13)+B(R(cw*.28,420,cw*.42,54),c1,PT+sh(1,.36),5);over=flaps(lt,PT)},
 ref:()=>{on=T([[0,374],[0,440]],8)+dot(-10,400,6,STEEL,4);over=flaps(c2)},
 jersey:()=>{on=crew(c2,362)+B([[-cw-20,582,1],[cw+20,582,1],[cw+20,606,1],[-cw-20,606,1]],c2,shade())+(g.mark?mark(g.mark,CX,470,.95,c2):[['M-46 420H-20V516H-46V444H-60V428Z'],['M4 420H56V438L34 516H6L26 440H4Z']].map(d=>`<path transform="translate(${CX} 0)" d="${d}" fill="${c2}" stroke="${INK}" stroke-width="6"/>`).join(''))},
 hoodie:()=>{on=B([[-cw*.55,556,1],[cw*.55,556,1],[cw*.86,640],[cw*.86,740,1],[-cw*.86,740,1],[-cw*.86,640]],c1,PT+shade(.3,.42)+T([[-cw*.5,566],[-cw*.78,640]],8,gl));
  over=B([[nw-2,262],[nw+34,270],[nw+52,312],[cw*.56,362],[0,398],[-cw*.56,362],[-nw-52,312],[-nw-34,270],[-nw+2,262],[-nw*.72,316],[0,356],[nw*.72,316]],c1,PT+shade(.2)+T([[-nw-20,280],[-nw-28,316],[-cw*.4,352]],11,gl)+T([[-nw-4,290],[-nw*.9,330],[0,374],[nw*.9,330],[nw+4,290]],7))+two(s=>rope([[s*18,376],[s*21,g.mark?406:420],[s*18,g.mark?442:s<0?476:462]],7,c2))},
 turtle:()=>{const r=Array.from({length:9},(_,i)=>T([[(i-4)*nw*.26,276],[(i-4)*nw*.29,340]],5,'rgba(0,0,0,.5)')).join('');over=B([[-nw-6,272],[0,292],[nw+6,272],[nw+14,318],[nw*.6,336],[0,342],[-nw*.6,336],[-nw-14,318]],c1,PT+r+shade(.2)+T([[-nw,290],[-nw-2,316]],9,gl))},
 knit:()=>{on=pec;over=crew(c2,334)},
 rash:()=>{on=two(s=>form(P(L([[cw*.74,400],[cw+40,380,1],[cw+40,740,1],[ww*.62,740,1],[ww*.66,600],[cw*.6,500]],s),true),c2,sh(s,.42),6));over=crew(c2,334)+(g.mark?'':'')},
 varsity:()=>{on=T([[0,356],[1,540],[0,720]],7)+buttons(392,WHITE,54,-14)+two(s=>B([[s*cw*.4,560],[s*cw*.74,520],[s*cw*.84,532],[s*cw*.5,576]],c2,sh(s)))+(F?pec:'');over=rope([[-nw-16,292],[-nw*.74,328],[0,350],[nw*.74,328],[nw+16,292]],24,c2)+st([[-nw-14,298],[-nw*.72,332],[0,354],[nw*.72,332],[nw+14,298]],6,c1)},
 track:()=>{on=B([[-sw,372,1],[-cw*.6,408],[0,470,1],[cw*.6,408],[sw,372,1],[sw,412,1],[cw*.6,446],[0,512,1],[-cw*.6,446],[-sw,412,1]],c2,shade())+zip(350)+pec;over=stand(c1,326,1)},
 puffer:()=>{on=zip(340,c2);over=stand(c1,340,1,[300,322].map(y=>T([[-120,y-6],[0,y+8],[120,y-6]],6)).join(''))},
 general:()=>{on=T([[0,340],[0,740]],7)+[382,424,466,508,550,592,634].map((y,i)=>{const w=cw*(.74-i*.045);return rope([[-w,y-6],[0,y+4],[w,y-6]],8,c2)+dot(0,y+3,9,G)+dot(-w,y-6,8,G)+dot(w,y-6,8,dark(G,.3))}).join('');
  over=stand(c2,322,0)+two(s=>Array.from({length:7},(_,i)=>{const t=i/6,x=sw*.7+(sw+10-sw*.7)*t,y=342+t*t*34;return ink(L([[x,y],[x+5,y+18],[x+4,y+38]],s),17)+ink(L([[x,y],[x+5,y+17],[x+4,y+34]],s),10,s<0?(i%2?G:mix2(G,'#ffffff',.4)):dark(G,i%2?.45:.25))}).join('')+form(P(L([[nw+24,310],[sw*.76,320],[sw*.98,340],[sw+10,372],[sw*.86,366],[sw*.6,346]],s),true),c2,s<0?ink(L([[nw+40,318],[sw*.8,332]],s),8,gl):sh(1),6))},
 waist:()=>{on=B([[-sw*.62,300,1],[-nw-6,296,1],[-cw*.3,430],[0,520,1],[cw*.3,430],[nw+6,296,1],[sw*.62,300,1],[cw+30,480,1],[cw+30,740,1],[24,740,1],[-24,740,1],[-cw-30,740,1],[-cw-30,480,1]],c1,PT+shade(.3)+T([[0,520],[0,740]],7)+T([[-cw*.8,410],[-cw*.72,520]],9,gl)+two(s=>T([[s*cw*.42,612],[s*cw*.8,602]],8)))+two(s=>T([[s*(nw+2),300],[s*cw*.32,430],[s*4,518]],9,c2))+(FLAT?'':buttons(548,c2,44,-14)+T([[-14,594],[-cw*.3,622],[-cw*.56,608]],8,G));over=flaps(WHITE,'',360)},
 vampire:()=>{W.waist();back=capeBack(c1)+form(P(L(sy([[0,214],[nw+34,214],[nw+74,186,1],[nw+72,250],[nw+58,322,1],[0,322]])),true),c2,two(s=>ink(L([[nw+62,206],[nw+44,250],[nw+30,310]],s),10,dark(c2,.4)))+fill('M250 0H480V400H250Z','#000',.3),8);over=flaps(WHITE,'',360)+drape(c1)+dot(-nw*.9,346,12,G)+dot(nw*.9,346,12,dark(G,.25))+rope([[-nw*.8,350],[0,366],[nw*.8,350]],6,G)},
 cape:()=>{back=capeBack(c1);over=drape(c1)+rope([[-nw*.8,346],[0,372],[nw*.8,346]],7,c2)+dot(-nw*.9,342,14,c2)+dot(nw*.9,342,14,dark(c2,.25))},
 gi:()=>{on=B([[-cw-30,578,1],[cw+30,578,1],[cw+30,612,1],[-cw-30,612,1]],c2,shade())+pec;const lap=(p,i)=>B(p,c2,i,6);
  on=lap([[nw*.6,290,1],[nw+20,292,1],[cw*.42,400],[4,520,1],[-20,470,1]],sh(1,.4))+lap([[-nw*.6,290,1],[-nw-20,292,1],[-cw*.44,390],[-cw*.1,490],[cw*.36,590,1],[cw*.56,590,1],[cw*.16,480],[-cw*.16,370]],T([[-nw-6,304],[-cw*.3,392],[0,490]],9,gl))+on+B([[-26,570,1],[22,566,1],[26,620,1],[-22,624,1]],c2)+B([[-16,618,1],[8,620,1],[-14,720,1],[-44,712,1]],c2)+B([[10,618,1],[24,612,1],[52,700,1],[24,712,1]],dark(c2,.3))},
 hero:()=>{back=capeBack(c2);on=T([[-cw*.9,420],[-cw*.5,470],[-14,462]],6)+T([[cw*.92,420],[cw*.5,470],[14,462]],8)+B([[-cw-30,606,1],[cw+30,606,1],[cw+30,636,1],[-cw-30,636,1]],c2,shade())+B([[-62,384,1],[62,384,1],[72,424],[0,506,1],[-72,424]],c2,shade(.1,.22))+mark(g.mark||'star',CX+1,434,.68,dark(c1,c1===COL.black?0:.15));over=drape(c2)},
 strait:()=>{on=T([[0,340],[0,740]],8)+[398,462,526,590].map((y,i)=>B([[-cw-30,y,1],[cw+30,y,1],[cw+30,y+24,1],[-cw-30,y+24,1]],dark(c2,.1),shade(),5)+B(R(-22,y-7,44,38),STEEL,'',5)+fill(P(L(R(-9,y+4,18,16)),true),INK)).join('')+two(s=>dot(s*cw*.62,372,6,STEEL,4));over=stand(c1,322,0)+rope([[-nw-8,304],[0,324],[nw+8,304]],11,c2)},
 skeleton:()=>{const b=(p,w)=>rope(p,w,c2);on=b([[0,410],[0,700]],15)+two(s=>[[426,.86,468],[466,.8,506],[506,.7,542],[544,.56,574]].map(([y,w,e])=>b([[s*8,y],[s*cw*w*.7,y-6],[s*cw*w,y+14],[s*cw*w*.8,e]],10)).join('')+b([[s*8,372],[s*cw*.5,356],[s*sw*.66,350]],11))+[590,618,646].map(y=>b([[-13,y],[13,y]],11)).join('')+B([[-18,362],[18,362],[14,420],[0,436],[-14,420]],c2,shade(.05,.25))},
 mummy:()=>{over=B([[-nw-8,266],[0,290],[nw+8,266],[nw+18,322],[0,346],[-nw-18,322]],c1,PT+shade(.2))+B([[cw*.34,540,1],[cw*.5,536,1],[cw*.54,628],[cw*.42,660,1],[cw*.36,610]],lt,'',5)},
 plate:()=>{const riv=(p,c=c2)=>p.map(([x,y])=>dot(x,y,6,c,4)).join('');
  on=B([[-cw*.66,350,1],[0,372],[cw*.66,350,1],[cw*.84,420],[cw+18,490],[cw*.9,560],[0,604,1],[-cw*.9,560],[-cw-18,490],[-cw*.84,420]],c1,shade(.08,.34)+B([[-cw*.8,404],[-cw*.5,384],[-cw*.34,430],[-cw*.6,500]],mix2(c1,'#ffffff',.42),'',0.01).replace(/stroke="[^"]*"/g,'')+T([[0,366],[3,480],[0,610]],8)+st([[-cw*.66,352],[0,374],[cw*.66,352]],14,c2)+st([[-cw*.9,560],[0,604],[cw*.9,560]],14,c2))+[616,660].map(y=>B([[-cw*.86,y-36],[0,y],[cw*.86,y-36],[cw*.9,y+6],[0,y+46],[-cw*.9,y+6]],c1,shade(.08,.4)+st([[-cw*.9,y+2],[0,y+42],[cw*.9,y+2]],9,c2))).join('')+riv([[-cw*.7,540],[cw*.7,540]])+(g.mark?mark(g.mark,CX,466,.8,c2):'');
  over=stand(c1,314,0)+two(s=>[[470,0],[430,-3],[386,-6]].map(([y,d])=>form(P(L([[sw*.6,y-64],[sw*.86,y-78],[sw+16+d,y-44],[sw+22+d,y,1],[sw-aw*.78,y-4,1]],s),true),c1,st([[s*(sw+30),y-7],[s*(sw-aw),y-11]],10,c2)+(s<0?ink(L([[sw*.74,y-50],[sw*.94,y-50],[sw+6,y-26]],s),10,'rgba(255,255,255,.5)'):sh(1)),6)).join(''))},
 armor:()=>{const lace=(x0,x1,y)=>{let o='';for(let x=x0;x<x1;x+=42)o+=fill(`M${x} ${y}h6v24h-6ZM${x+12} ${y}h6v24h-6Z`,c2);return o};let i='';for(let y=452,j=0;y<720;y+=46,j++)i+=fill(`M0 ${y}H480V${y+7}H0Z`,INK)+fill(`M0 ${y+7}H240V${y+13}H0Z`,'#fff',.3)+lace(30+(j%2)*21,460,y-10);
  on=B([[-cw*.62,356,1],[cw*.62,356,1],[cw*.78,420],[cw+20,480,1],[cw+20,740,1],[-cw-20,740,1],[-cw-20,480,1],[-cw*.78,420]],c1,i+shade(.3)+st([[-cw*.6,362],[cw*.6,362]],12,c2)+T([[-cw*.56,380],[-cw*.66,430]],10,gl))+(g.mark?mark(g.mark,CX,408,.5,c2):dot(0,408,17,c2)+dot(0,408,6,INK,0));
  over=two(s=>{let j='';for(let y=396,n=0;y<480;y+=36,n++)j+=ink(L([[nw,y],[sw*.8,y],[sw+44,y+4]],s),9)+Array.from({length:5},(_,q)=>fill(P(L(R(sw*.6+q*30+(n%2)*14,y-9,7,20),s),true),c2)).join('');return form(P(L([[nw+34,318,1],[sw*.86,314],[sw+16,344],[sw+24,474,1],[sw-aw*.76,474,1],[sw*.56,400]],s),true),c1,j+(s<0?ink(L([[sw*.6,330],[sw*.9,334],[sw+4,360]],s),10,gl):sh(1)),6)})},
 /* over bare skin, or a woman's top */
 net:()=>{const d=P(L([[-sw-20,300,1],[-nw-14,292,1],[-nw*.7,324],[0,346],[nw*.7,324],[nw+14,292,1],[sw+20,300,1],[sw+20,740,1],[-sw-20,740,1]]),true);on=clipTo(d,PT);over=crew(c1,344)},
 oneshoulder:()=>{const p=[[-cw*.7,316,1],[-cw*.74,400],[-cw-12,450],[-cw-20,740,1],[cw+20,740,1],[cw+20,470],[cw+4,434],[cw*.5,430],[cw*.1,410],[-cw*.14,370],[-cw*.26,316,1]],d=P(L(p),true);on=fill(d,c1)+clipTo(d,PT+shade(.32))+st([...p,p[0]],15,c2)+st([...p,p[0]],5,INK)+(g.mark?mark(g.mark,CX,528,.7,c2):'')+T([[-cw*.8,520],[-cw*.6,560],[-ww*.8,630]],8,gl)+pec},
 harness:()=>{const b=(p,w=18)=>rope(p,w,c1)+st(p.map(([x,y])=>[x-3,y-3]),4,gl);on=two(s=>b([[s*sw*.5,318],[s*cw*.5,390],[0,452]])+b([[0,452],[s*cw*.6,488],[s*(cw+20),500]])+[[sw*.45,338],[cw*.42,404],[cw*.4,474],[cw*.76,492]].map(([x,y])=>dot(s*x,y,6,STEEL,3)).join(''))+b([[0,452],[0,560],[0,740]])+dot(0,454,26,c2,6)+dot(0,454,12,INK,0)+(F?'':[530,580].map(y=>dot(0,y,6,STEEL,3)).join(''))},
 braces:()=>{on=B([[-cw-30,628,1],[cw+30,628,1],[cw+30,740,1],[-cw-30,740,1]],dk1,shade())+two(s=>rope([[s*sw*.46,316],[s*cw*.58,430],[s*cw*.5,640]],22,c1)+(PT?'':st([[s*sw*.46-3,322],[s*cw*.58-4,430],[s*cw*.5-4,600]],5,s<0?gl:'rgba(0,0,0,.3)'))+B([[s*cw*.5-19,560,1],[s*cw*.5+22,560,1],[s*cw*.5+20,592,1],[s*cw*.5-17,592,1]],c2,sh(s,.25)))},
 overalls:()=>{const a=[[-cw*.56,412,1],[cw*.56,412,1],[cw*.6,490],[cw+26,560,1],[cw+30,740,1],[-cw-30,740,1],[-cw-26,560,1],[-cw*.6,490]];on=two(s=>rope([[s*cw*.46,430],[s*cw*.52,360],[s*sw*.5,314]],24,c1))+B(a,c1,PT+shade(.32)+st([[-cw*.5,424],[cw*.5,424]],5,c2)+T([[-cw*.5,430],[-cw*.54,500],[-cw*.9,570]],6,c2))+two(s=>B(R(s*cw*.46-16,404,32,30),STEEL,sh(s,.25),5)+dot(s*cw*.46,419,6,G,3))+(g.mark?mark(g.mark,CX,496,.8,c2):B([[-cw*.3,464,1],[cw*.3,464,1],[cw*.3,520],[0,540,1],[-cw*.3,520]],lt,shade(.1,.3)+st([[-cw*.3,476],[cw*.3,476]],5,c2),5))},
 toga:()=>{const p=[[-sw*.78,314,1],[-sw*.26,316],[cw*.1,400],[cw*.7,474],[cw+24,510,1],[cw+30,740,1],[-cw-30,740,1],[-cw-20,480],[-sw*.7,380]];on=B(p,c1,PT+shade(.3)+[[-.62,.1],[-.5,.4],[-.38,.72]].map(([a,b],i)=>T([[sw*a,330],[cw*(a+.3),440+i*6],[cw*b,560-i*20],[cw+20,600-i*34]],8,i%2?dk1:'rgba(0,0,0,.55)')).join('')+T([[-sw*.7,350],[-cw*.8,470],[-cw*.5,700]],9,gl)+st([[-sw*.26,316],[cw*.1,400],[cw*.7,474],[cw+30,512]],20,c2));over=B([[-sw*.8,322],[-sw*.6,304],[-sw*.24,312],[-sw*.3,350],[-sw*.56,372],[-sw*.76,356]],c1,PT+T([[-sw*.66,320],[-sw*.6,360]],6)+T([[-sw*.46,312],[-sw*.44,360]],6))+dot(-sw*.32,346,14,G)},
 halter:()=>{const p=[[-nw*.86,296,1],[-cw*.5,380],[-cw-10,452],[-cw-14,552,1],[cw+14,552,1],[cw+10,452],[cw*.5,380],[nw*.86,296,1],[nw*.3,316,1],[14,400],[0,424,1],[-14,400],[-nw*.3,316,1]],d=P(L(p),true);on=fill(d,c1)+clipTo(d,PT+shade(.3))+st([...p,p[0]],13,c2)+st([...p,p[0]],5,INK)+pec+two(s=>T([[s*ww*.6,566],[s*ww*.45,612],[s*ww*.5,650]],s<0?5:7));over=crew(c2,316)},
 corset:()=>{const p=[[-cw-12,428,1],[-cw*.5,398],[0,430,1],[cw*.5,398],[cw+12,428,1],[cw+10,500],[ww+6,590],[ww+22,740,1],[-ww-22,740,1],[-ww-6,590],[-cw-10,500]],d=P(L(p),true);on=fill(d,c1)+clipTo(d,PT+shade(.34)+two(s=>T([[s*cw*.46,410],[s*ww*.46,590],[s*ww*.56,740]],7)+T([[s*cw*.8,420],[s*ww*.8,590],[s*ww*.9,740]],6))+T([[-cw*.7,430],[-ww*.66,580]],9,gl))+st([...p,p[0]],6,INK)+st([[-cw-12,434],[-cw*.5,406],[0,438],[cw*.5,406],[cw+12,434]],11,c2)+[456,496,536,576,616,656].map(y=>st([[-15,y],[15,y+26]],7,c2)+st([[15,y],[-15,y+26]],7,c2)).join('')+pec},
 /* fur from neck to wrist, a pale belly and a ruff */
 fursuit:()=>{const f=(x,y)=>T([[x-6,y-10],[x-2,y+4],[x+7,y+16]],9,dark(c2,.3));on=B(sy([[0,372],[cw*.42,392],[cw*.6,470],[cw*.62,580],[cw*.5,740,1],[0,740]]),c2,shade(.12,.28)+[[-.3,430],[.1,420],[-.1,470],[.34,480],[-.36,520],[.06,530],[-.18,580],[.3,590],[-.36,640],[.04,650]].map(([x,y])=>f(cw*x,y)).join(''));over=fluff([[-nw-18,304],[-nw*.8,326],[-nw*.3,342],[nw*.3,342],[nw*.8,326],[nw+18,304]],F?17:21,c2)},
 /* a crab's carapace: a ridged back plate over the shoulders, a segmented belly */
 shell:()=>{on=B([[-sw*.72,330,1],[0,352],[sw*.72,330,1],[cw+10,430],[cw+22,560],[cw+6,740,1],[-cw-6,740,1],[-cw-22,560],[-cw-10,430]],c1,shade(.4,.34))+B(sy([[0,372],[cw*.5,386],[cw*.74,470],[cw*.66,740,1],[0,740]]),c2,shade(.1,.26)+[424,472,520,568,616,664].map(y=>T([[-cw,y-8],[0,y+8],[cw,y-8]],8,dark(c2,.5))).join('')+T([[-cw*.44,410],[-cw*.54,480]],9,gl));
  over=two(s=>form(P(L([[nw+16,300],[sw*.6,296],[sw*.72,262,1],[sw*.84,308],[sw+6,290,1],[sw+6,340],[Math.min(sw+36,238),350,1],[sw+12,392],[sw+16,430,1],[sw-aw*.5,412],[sw-aw,426,1],[sw*.5,366]],s),true),c1,sh(s,.4)+(s<0?ink(L([[sw*.52,316],[sw*.8,328],[sw,360]],s),10,gl):'')+[[.62,346],[.82,362],[.74,390]].map(([x,y])=>`<circle cx="${CX+s*sw*x}" cy="${y}" r="8" fill="${s<0?lt:dark(c1,.55)}"/>`).join(''),6))},
 /* shaped on the body itself (models.js): here only the cloth */
 gown:()=>{on=B([[-cw-30,410,1],[cw+30,410,1],[cw+30,740,1],[-cw-30,740,1]],c1,PT)+(g.mark?mark(g.mark,CX,560,.8,c1):'')},
 toon:()=>{on=B([[-cw-30,560,1],[cw+30,560,1],[cw+30,740,1],[-cw-30,740,1]],c1)},
 /* a black dress under a frilled apron */
 maid:()=>{const fr=(l,z=11)=>l.map(([x,y])=>`<circle cx="${f1(CX+x)}" cy="${f1(y)}" r="${z+4}" fill="${INK}"/>`).join('')+l.map(([x,y])=>`<circle cx="${f1(CX+x)}" cy="${f1(y)}" r="${z}" fill="${x>cw*.2?dark(c2,.32):c2}"/>`).join(''),e=[[.46,398],[.5,420],[.52,444],[.54,468],[.56,492],[.6,516]];
  on=pec+two(s=>rope([[s*cw*.44,410],[s*(nw+16),316]],20,s>0?dark(c2,.3):c2)+fr(e.map(([x,y])=>[s*cw*x,y])))+B([[-cw*.46,392,1],[cw*.46,392,1],[cw*.54,520],[cw*.8,560],[cw*.9,740,1],[-cw*.9,740,1],[-cw*.8,560],[-cw*.54,520]],c2,shade(.18,.28))+B([[-cw-20,528,1],[cw+20,528,1],[cw+20,556,1],[-cw-20,556,1]],c1,shade(.2,.3))+(g.mark?mark(g.mark,CX,462,.5,c1===c2?INK:c1):'')+fr([-.4,-.2,0,.2,.4].map(x=>[cw*x,394]),10);
  over=flaps(c2)+two(s=>B([[0,366],[s*34,346,1],[s*38,392,1]],c1,s>0?sh(1,.3):''))+dot(0,368,9,G)},
 /* a box with armholes, its lid open behind the head: rings of cereal in a bowl on the front */
 cereal:()=>{const w=cw+44,ring=(x,y,z,c=G)=>`<circle cx="${CX+x}" cy="${y}" r="${z}" fill="none" stroke="${INK}" stroke-width="${z*.9+11}"/><circle cx="${CX+x}" cy="${y}" r="${z}" fill="none" stroke="${c}" stroke-width="${z*.9}"/>`,oat='#e0a64e',b=sw*.86;
  back=B([[-b*.8,236,1],[b*.8,236,1],[b*.86,400,1],[-b*.86,400,1]],'#b98d5c',fill('M250 0H480V420H250Z','#000',.28)+T([[-b*.7,258],[b*.7,258]],8,'#d9b283'));
  on=B([[-w,362,1],[w,362,1],[w,740,1],[-w,740,1]],c1,PT+B([[-w-10,392,1],[w+10,374,1],[w+10,436,1],[-w-10,454,1]],c2,'',5)+[-52,0,52].map((x,i)=>ring(x,414-x*.07,12,WHITE)).join('')+[[-46,486],[0,474],[46,486],[-22,496],[24,496]].map(([x,y])=>ring(x,y,11,oat)).join('')+B([[-82,502,1],[82,502,1],[62,570],[30,590,1],[-30,590,1],[-62,570]],WHITE,shade(.05,.24)+T([[-60,524],[60,524]],10,c2))+shade(.42,.26)+T([[-w+10,376],[-w+10,600]],8,gl))},
 /* somebody is looking out from between the buttons, twice */
 minis:()=>{W.trench();if(FLAT)return;/* models.js draws them */const [,,HI]=SKINS_OF(S),peep=(y,h)=>B([[-56,y-34],[0,y-52],[56,y-34],[62,y],[54,y+36],[0,y+48],[-54,y+36],[-62,y]],'#15131c',`<circle cx="${CX}" cy="${y+10}" r="45" fill="${S}"/>`+fill(P(L([[16,y-40],[18,y+60],[70,y+60],[70,y-40]]),true),dark(S,.3))+fill(`M${CX-48} ${y-42}h96v24h-96Z`,h)+[-18,18].map(x=>fill(`M${CX+x-12} ${y-12}h24v24h-24Z`,'#f4f0e4')+fill(`M${CX+x-6} ${y-6}h12v18h-12Z`,INK)).join('')+fill(`M${CX-6} ${y+12}h12v6h-12Z`,dark(S,.4)),6)+two(s=>[20,34,48].map(d=>B([[s*d-7,y+30],[s*d,y+25],[s*d+7,y+30],[s*d+7,y+50],[s*d-7,y+50]],s<0?HI:S,'',4)).join(''));
  over+=peep(440,'#1d1a24')+peep(562,'#c9501c')},
 /* a tower of wooden blocks, long sides and ends by turns, with the ones already pulled out missing and the top one about to go */
 blocks:()=>{const w=cw+36,h=42,hole=[[1,1],[4,0],[7,2]],wd=mix2(c1,'#f0b765',.72),tone=[wd,mix2(wd,'#ffffff',.22),dark(wd,.14)],bk=(x,y,W,f,end)=>B(R(x,y,W,h),f,fill(P(L(R(x,y+h-12,W,14)),true),'#000',.22)+(x+W>cw*.45?fill(P(L(R(Math.max(x,cw*.45),y,W,h)),true),'#000',.26):'')+(end?T([[x+12,y+22],[x+W*.5,y+9],[x+W-12,y+22]],6,dark(f,.3))+T([[x+W*.3,y+27],[x+W*.5,y+19],[x+W*.7,y+27]],6,dark(f,.3)):T([[x+24,y+16],[x+W*.4,y+12],[x+W*.62,y+18]],6,dark(f,.35))+T([[x+W*.5,y+28],[x+W*.8,y+24]],6,dark(f,.35))),6);
  on=B([[-w,362,1],[w,362,1],[w,740,1],[-w,740,1]],dark(wd,.8))+Array.from({length:9},(_,j)=>{const y=362+j*h,d=[0,6,-6,0,8,-4,0,6,0][j];if(j%2===0)return hole.some(q=>q[0]===j)?bk(-w+d,y,w*.66,tone[0],1)+bk(w*.36+d,y,w*.64,tone[1],1):bk(-w+d,y,w*2,tone[(j/2)%3],0);
   return [0,1,2].filter(i=>!hole.some(q=>q[0]===j&&q[1]===i)).map(i=>bk(-w+d+i*w*2/3,y,w*2/3,tone[(i+j)%3],1)).join('')}).join('');
  over=form(P(L([[-w-6,336,1],[-w*.2,318,1],[-w*.16,354,1],[-w,374,1]]),true),tone[1],T([[-w+16,346],[-w*.6,340],[-w*.3,334]],6,dark(wd,.35)),6)},
 /* sacking: a patch, a rope for a belt and another round the neck, with the frayed top of the sack standing up over it */
 burlap:()=>{const rp='#e2c48c',cord=(p,w)=>rope(p,w,rp)+p.slice(1).map(([x,y],i)=>{const a=p[i];return [.25,.6].map(t=>T([[a[0]+(x-a[0])*t-5,a[1]+(y-a[1])*t-w*.4],[a[0]+(x-a[0])*t+5,a[1]+(y-a[1])*t+w*.4]],5,'#8a6532')).join('')}).join(''),st1=(x,y,v)=>T(v?[[x,y-9],[x,y+9]]:[[x-9,y],[x+9,y]],6,'#3a2412');
  on=pec+T([[0,372],[4,470],[-2,570]],7)+[392,424,456,488,520].map(y=>st1(2,y,0)).join('')+B(R(cw*.22,440,cw*.46,78),c2,shade(.4,.24)+T([[cw*.3,462],[cw*.6,458]],5,dark(c2,.4)))+[[.32,440],[.54,440],[.32,518],[.54,518]].map(([x,y])=>st1(cw*x,y,1)).join('')+[462,494].map(y=>st1(cw*.22,y,0)+st1(cw*.68,y,0)).join('')+cord([[-cw-24,584],[-cw*.5,596],[0,600],[cw*.5,596],[cw+24,584]],15)+cord([[-24,604],[-34,650],[-30,700]],11);
  over=B([[-nw-16,300],[-nw-26,262,1],[-nw*.8,278],[-nw*.6,256,1],[-nw*.2,284],[0,264,1],[nw*.3,284],[nw*.6,256,1],[nw*.8,278],[nw+26,262,1],[nw+16,300],[nw+22,340,1],[nw*.5,336],[0,352,1],[-nw*.5,336],[-nw-22,340,1]],c1,PT+shade(.2))+cord([[-nw-14,304],[-nw*.5,320],[0,326],[nw*.5,320],[nw+14,304]],14)+cord([[12,326],[24,356],[18,386]],10)},
 /* a bristly door mat with a name on it, hung from the shoulders */
 doormat:()=>{const w=cw+22,px=(m,x,y,c)=>m.map((l,j)=>[...l].map((h,i)=>h==='#'?`<path d="M${x+i*6} ${y+j*6}h6v6h-6Z" fill="${c}"/>`:'').join('')).join(''),G4={M:['#...#','##.##','#.#.#','#...#','#...#','#...#'],A:['.###.','#...#','#...#','#####','#...#','#...#'],T:['#####','..#..','..#..','..#..','..#..','..#..']},big=m=>m.flatMap(l=>[l,l]),W0=['M','A','T','T'],lw=36,x0=Math.round((CX-69)/6)*6;let br='';for(let y=396,j=0;y<740;y+=18,j++)for(let x=-w+8+(j%2)*12;x<w-6;x+=24)br+=fill(`M${CX+x} ${y}h6v12h-6Z`,j%3?dark(c1,.4):mix2(c1,'#ffd9a0',.45));
  let fr='';for(let x=-w;x<w-4;x+=16)fr+=B([[x,374,1],[x+10,374,1],[x+8,392,1],[x+2,392,1]],lt,'',4);
  on=pec+two(s=>rope([[s*sw*.46,316],[s*cw*.62,392]],18,dk1))+fr+B([[-w,386,1],[w,386,1],[w,740,1],[-w,740,1]],c1,br+fill(`M${CX-cw+(F?14:26)} 740V406H${CX+cw-(F?14:26)}V740h-12V418H${CX-cw+(F?26:38)}V740Z`,mix2(c2,'#ffffff',.2))+shade(.5,.28))+W0.map((l,i)=>px(big(G4[l]),x0+i*lw-6,Math.round(452/6)*6+2,INK)+px(big(G4[l]),x0+i*lw,Math.round(446/6)*6+2,mix2(c2,'#ffffff',.5))).join('')},
 /* a square of heavy cloth with a hole for the head, hanging in a point, fringed all the way along */
 poncho:()=>{const e=Math.min(sw+28,236),p=[[nw+2,288],[sw*.62,316],[sw+6,350],[e,410],[e,486,1],[0,622,1]],fr=two(s=>Array.from({length:13},(_,i)=>{const t=(i+.4)/13,x=e*(1-t),y=486+136*t;return ink(L([[x,y-6],[x,y+10],[x-2,y+30]],s),13,INK)+ink(L([[x,y-6],[x,y+8],[x-2,y+24]],s),6,s<0?c2:dark(c2,.3))}).join(''));
  over=fr+B([...p,...p.slice(0,-1).reverse().map(([x,y,k])=>[-x,y,k]),[-nw*.6,326],[0,372,1],[nw*.6,326]],c1,PT+shade(.34,.4)+st([[-e-6,464],[0,600],[e+6,464]],14,c2)+T([[-sw*.7,340],[-sw*.96,390],[-sw,500]],10,gl)+T([[-sw*.5,360],[-sw*.56,460],[-sw*.4,590]],7,'rgba(0,0,0,.5)')+T([[sw*.44,350],[sw*.5,470],[sw*.3,600]],9,'rgba(0,0,0,.5)'),7)
   +st([[-nw-4,292],[-nw*.6,328],[0,376],[nw*.6,328],[nw+4,292]],18,INK)+st([[-nw-4,292],[-nw*.6,328],[0,376],[nw*.6,328],[nw+4,292]],9,c2)},
 /* worn for want of anything else: staves, two hoops, and rope over the shoulders. The arms are inside it */
 barrel:()=>{const w=Math.min(sw+14,226),W1=w+10,wd=mix2(c1,'#c98a48',.6),hoop=y=>st([[-W1-10,y-22],[-W1*.5,y-4],[0,y],[W1*.5,y-4],[W1+10,y-22]],36,INK)+st([[-W1-10,y-22],[-W1*.5,y-4],[0,y],[W1*.5,y-4],[W1+10,y-22]],24,'#9a9fb0')+[-.7,-.25,.25,.7].map(k=>dot(W1*k,y-k*k*20,4,'#e6e9f1',3)).join('');
  back=form(P(L([[-w,470],[-w*.6,434],[0,424],[w*.6,434],[w,470],[w,560,1],[-w,560,1]]),true),dark(wd,.72),'',7);
  over=two(s=>rope([[s*sw*.5,316],[s*cw*.74,400],[s*cw*.8,500]],15,s>0?dark(c2,.25):c2))+B([[-w,466,1],[-w*.6,496],[0,508],[w*.6,496],[w,466,1],[W1+4,600],[W1,740,1],[-W1,740,1],[-W1-4,600]],wd,[-.84,-.6,-.3,0,.3,.6,.84].map((k,i)=>(i%2?fill(P(L([[w*k,440,1],[w*(k+.27),440,1],[W1*(k+.27),760,1],[W1*k,760,1]]),true),'#ffffff',.12):'')+T([[w*k,470],[W1*k+k*6,600],[W1*k,760]],7)).join('')+[[-.7,560],[-.14,610],[.16,548],[.44,600],[-.44,680],[.7,560]].map(([k,y])=>T([[w*k,y],[w*k+4,y+22],[w*k,y+40]],6,dark(wd,.4))).join('')+hoop(548)+hoop(640)+shade(.42,.34)+T([[-w+16,494],[-w+12,560],[-w+14,700]],10,gl),8)+two(s=>dot(s*cw*.8,512,8,STEEL,4))},
 /* two doors, a long handle, and what's stuck to them */
 fridge:()=>{const mg=(x,y,c,z=1)=>B(R(cw*x,y,24*z,24),c,fill(P(L(R(cw*x,y,9,9)),true),'#ffffff',.6),5),d1='#8a8d9c';
  on=T([[-cw-30,442],[0,446],[cw+30,442]],13)+T([[-cw-30,452],[0,456],[cw+30,452]],6,'#ffffff')+two(s=>T([[s*(cw-8),350],[s*(cw-4),500],[s*(cw-8),740]],6,'rgba(0,0,0,.4)'))+shade(.5,.2)
   +B(R(-cw*.78,376,20,50),STEEL,T([[-cw*.75,384],[-cw*.75,418]],6,'#ffffff'),5)+B(R(-cw*.78,474,20,140),STEEL,T([[-cw*.75,484],[-cw*.75,604]],6,'#ffffff'),5)
   +mg(-.3,384,COL.red)+mg(-.02,398,COL.gold)+mg(.24,380,COL.blue)+B([[-cw*.22,490,1],[cw*.42,482,1],[cw*.46,592,1],[-cw*.18,600,1]],'#fff6c4',[[-.08,.3,520],[-.08,.32,542],[-.06,.16,564]].map(([a,b,y])=>T([[cw*a,y+2],[cw*(a+b)/2,y],[cw*b,y]],6,d1)).join(''),5)+mg(.06,474,COL.green)+mg(.6,520,COL.orange)+mg(.56,610,COL.purple);
  over=st([[-nw-14,300],[-nw*.7,324],[0,336],[nw*.7,324],[nw+14,300]],18,INK)+st([[-nw-14,300],[-nw*.7,324],[0,336],[nw*.7,324],[nw+14,300]],9,'#c9ccd6')},
 /* over a jacket, a robe, a suit or a vest */
 biker:()=>{over=two(s=>ink(L([[cw*.7,520],[cw*.98,566]],s),17)+ink(L([[cw*.71,522],[cw*.97,564]],s),8,STEEL)+dot(s*cw*.66,350,6,STEEL,4)+dot(s*cw*.5,452,6,STEEL,4)+form(P(L([[sw*.52,318],[sw*.8,326],[sw*.92,342],[sw*.82,352],[sw*.54,340]],s),true),lt,sh(s,.4),5)+dot(s*sw*.6,330,5,STEEL,3))+Array.from({length:10},(_,i)=>fill(`M${CX-cw*.45-(i%2)*4} ${478+i*24}h12v12h-12Z`,STEEL)).join('')},
 trench:()=>{over=two(s=>[590].map(y=>form(P(L([[-6,y,1],[cw+22,y-6,1],[cw+22,y+26,1],[-6,y+32,1]],s),true),dk1,sh(s,.3),6)).join('')+[470,540].map(y=>dot(s*cw*.52,y+(s>0?0:0),9,c2)).join('')+form(P(L([[sw*.54,318],[sw*.82,326],[sw*.94,344],[sw*.84,354],[sw*.56,340]],s),true),lt,sh(s,.4),5)+dot(s*sw*.62,331,6,c2,4))+B(R(-24,584,48,44),G,'',5)+fill(P(L(R(-10,597,20,18)),true),INK)},
 tux:()=>{over=buttons(610,c2,60,0)},
 battle:()=>{over=torn();on=two(s=>B([[s*cw*.56,470,1],[s*cw*1.2,478,1],[s*cw*1.2,498,1],[s*cw*.8,514,1],[s*cw*.56,494,1]],lt,sh(s),5))+B(R(-cw*.53-46,528,48,48),c2,'',5)+mark('skull',CX-cw*.53-22,552,.4,c2===COL.black?WHITE:INK)+B([[cw*.53,534,1],[cw*.53+50,534,1],[cw*.53+25,582,1]],G,'',5)+dot(-cw*.56-16,606,18,COL.red)+dot(-cw*.56-16,606,6,WHITE,0)+B(R(cw*.55,596,60,26),dark(c2,.25),'',5)},
 /* deep shaggy fur: a wide shawl collar with a ragged edge, tufts all over it, and more at the shoulders */
 furcoat:()=>{const z=F?.8:1,O=[[nw+4,262],[nw+34,270],[sw*.5,300],[sw*.6,344],[cw*.92,392],[cw*.9,450],[cw*.86,520],[cw*.86,600],[cw*.88,700]],I=[[nw-4,276],[nw*.8,320],[nw*.62,356],[cw*.32,400],[cw*.3,450],[cw*.28,520],[cw*.28,600],[cw*.28,700]];
  /* an uneven number, the same every time */
  const u=n=>{const v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v)};
  const lock=(x,y,o,l,w,s,i)=>{const p=(d,k)=>L([[x+d,y-l*.45],[x+d+o*.35,y],[x+d+o,y+l*k]],s),b=s>0?mix2(dark(c2,.34),c2,(i%3)*.3):i%3===1?mix2(c2,'#ffffff',.2):c2;return ink(p(0,.62),w+12,dark(c2,.72),'in')+ink(p(0,.52),w,b,'in')+(i%2?ink(p(-w*.22,.2),7,s>0?c2:mix2(c2,'#ffffff',.5),'in'):'')};
  const at1=(p,y)=>{let i=1;while(i<p.length-1&&y>p[i][1])i++;const a=p[i-1],b=p[i],t=Math.max(0,Math.min(1,(y-a[1])/(b[1]-a[1]||1)));return a[0]+(b[0]-a[0])*t};
  over=two(s=>{let f='',i=0;for(let y=262;y<700;y+=27*z){const a=at1(I,y),b=at1(O,y),n=F?3:4;for(let j=0;j<=n;j++,i++){const e=j/n,x=a+(b-a)*(e+(u(i)-.5)*.22);f+=lock(x,y+u(i+50)*20,(e-.42)*46*z+(u(i+90)-.5)*22,(56+u(i+20)*26)*z,24*z,s,i)}}
   return fill(P(L([...O,...I.slice().reverse()],s),true),dark(c2,.6))+f});
  if(!FL)over=two(s=>Array.from({length:6},(_,i)=>{const x=sw*(.6+i*.085),y=326+i*i*2.4;return ink(L([[x-8,y+14],[x+4,y-2],[x+16,y-14+i*3]],s),24,INK,'in')+ink(L([[x-8,y+16],[x+3,y+2],[x+12,y-8+i*3]],s),14,s>0?dark(c1,.4):lt,'in')}).join(''))+over},
 /* a showman's robe: tall plumes standing up round the head, and a cape of them hanging off the shoulders. Few and big, so each one
    shows what makes it a feather: a pale quill all the way up, a split vane, a dark tip */
 feather:()=>{const z=F?.84:1,pale=mix2(c2,'#ffffff',.3),tip=dark(c2,.45);
  const plume=(x,y,a,l,w,s,bend,f=pale)=>{const q=(t,n,k)=>{const A=a+bend*t*t,X=x+Math.cos(a+bend*t*.4)*l*t,Y=y+Math.sin(a+bend*t*.4)*l*t;return [X-Math.sin(A)*n*w,Y+Math.cos(A)*n*w,k]},d=s>0?dark(f,.3):f,e=s>0?dark(tip,.2):tip;
   return form(P(L([q(0,-.1),q(.2,-.34),q(.45,-.5),q(.56,-.52,1),q(.54,-.26,1),q(.64,-.52,1),q(.84,-.42),q(1,0,1),q(.9,.4),q(.74,.52),q(.4,.5,1),q(.42,.24,1),q(.32,.46,1),q(.16,.3),q(0,.1)],s),true),d,
    fill(P(L([q(.74,-1,1),q(.66,0),q(.74,1,1),q(1.2,1,1),q(1.2,-1,1)],s),true),e)+[.3,.52].map(t=>ink(L([q(t,.1),q(t+.1,.62)],s),6,dark(d,.3))).join('')+`<path d="${P(L([q(0,0),q(.3,0),q(.6,0),q(.88,0)],s))}" fill="none" stroke="${mix2(d,'#ffffff',s>0?.45:.75)}" stroke-width="6"/>`,6)};
  back=two(s=>[[-.2,196],[-.62,212],[-1.02,214],[-1.4,196]].map(([a,l],i)=>plume(nw*.7,322,a-.02,l*z*(FL?.86:1),58*z,s,.16,i%2?mix2(c2,'#ffffff',.55):mix2(c2,'#ffffff',.38))).join(''));
  over=two(s=>[[sw*.62,322,.62,sw*.5+44],[sw*.5,316,1.12,166],[nw+14,298,1.5,196]].map(([x,y,a,l],i)=>plume(x,y,a,l*(i?z:1),60*z,s,i?.12:.45,i===1?mix2(c2,'#ffffff',.5):mix2(c2,'#ffffff',.22))).join(''))}
 };
 if(W[k])W[k]();return {on,over,back}}
/* ---------- hands ----------
   Drawn pixel by pixel, for the wrestler's left hand (the right of the picture) and mirrored for the other one. h lit, s skin, d shadow,
   k a line; the outline draws itself. [the column over the wrist, columns and rows a woman's smaller hand leaves out, the picture] */
const FISTLOW=['kkkkkkkkkkkssdd','hhhhhhhhsskssdd','hssssssssdkssdd','.ddddddddkssddd','..kkkkkkksssdd.','..hhsssssssddd.','...hssssssddd..','...hssssssdd...'];
/* the hand signs: a raised finger runs on into the palm with no line across it, and the thumb comes up from the wrist over the curled
   fingers only */
const HAND={
 fist:[7,[2, 13],[3, 8],['....hhs.hhs....','.hhskhsskhsskhs','hhsskhsskhsskss','hhsskhsskhsskss','hsssksssksssksd','hsssksssksssksd','dsddkdsdkdsdkdd',...FISTLOW]],
 point:[7,[2, 6, 10, 14],[8, 15],['.hs.............','hhs.............','hhs.............','hhs.............','hhs.............','hhdd............','hhss............','hhss............','hhss............','hhss............','hhss............','hhss.hhs.hs.....','hhsskhhskhhskhs.','hhsskhsskhsskhss','hhsskhsskhsskhsd','hhsskdsdkdsdkdsd','hhssskkkkkkkkksd','hhsskhhhhhhskssd','hhskhhsssssdkssd','hhkhhssssddkssdd','hhshsssddkkssdd.','.hhsssskksssdd..','.hhssssssssddd..','..hssssssssdd...','..hssssssssdd...']],
 rock:[8,[2, 7, 11, 15],[7, 14],['.hs..............','hhs..............','hhs...........hs.','hhs...........hhs','hhs...........hhs','hhdd..........hhs','hhss..........hdd','hhss..........hhs','hhss..........hhs','.hhss........hhss','.hhss.hhs.hs.hhss','.hhsskhhskhhskhss','.hhsskhsskhsskhss','.hhsskhsskhsskhsd','.hhsskdsdkdsdkhsd','.hhssskkkkkkksssd','.hhsskhhhhhhskssd','.hhskhhsssssdkssd','.hhkhhssssddkssdd','.hhshsssddkkssdd.','..hhsssskksssdd..','..hhssssssssddd..','...hssssssssdd...','...hssssssssdd...']],
 peace:[8,[2, 7, 11, 15],[7, 14],['.hs.......hs.....','hhs......hhs.....','hhs......hhs.....','hhs......hhs.....','hhs.....hhss.....','hhdd....hhdd.....','hhss...hhss......','hhss...hhss......','hhss...hhss......','.hhss.hhss.......','.hhss.hhss.hs....','.hhsskhhskhhs.hs.','.hhssshhskhhskhhs','.hhsssssskhsskhss','.hhsssssskhsskhsd','.hhsssssskdsdkdsd','.hhssssskkkkkkksd','.hhsssskhhhhskssd','.hhsskkhhsssdkssd','.hhskhhsssddkssdd','.hhkhhsssdkkssdd.','..hhsssskksssdd..','..hhssssssssddd..','...hssssssssdd...','...hssssssssdd...']],
 open:[12,[6, 10, 14, 18],[2, 9, 16],['.........hhs........','.....hs..hhs.hhs....','.....hhs.hhs.hhs....','.....hhs.hhs.hhs.hs.','.....hhs.hhs.hhs.hhs','.....hhs.hdd.hhs.hhs','.....hdd.hhs.hdd.hhs','.....hhs.hhs.hhs.hdd','hs...hhs.hhs.hhs.hhs','hhs..hhs.hhs.hhs.hhs','hhs..hhskhsskhhskhsd','hhhs.hsskhsskhsskhsd','.hhsshsssssssssssssd','.hhhsssssssssssssssd','..hhhssdsssssssssddd','..hhhhssdssssssssddd','...hhhksdssssssssdd.','....hhhkssssssssddd.','.....hhskssssssddd..','......hhsssssssddd..','.......hsssssssdd...','........sssssssd....']],
 thumb:[8,[5, 10],[4, 14],['....hhs.......','...hhhss......','...hhsss......','...hhssd......','...hhssd......','...hsssd......','..hhssssd.....','.hhssssssss...','dssssssshhsss.','kkkkkkkshhssss','dhhhhhhsshssss','dsssssshhssssd','kkkkkkkshhsssd','dhhhhhhsshsssd','dsssssshhssssd','kkkkkkkshhsssd','.dhhhhsshsssdd','.dsssssssssddd','..ddddssssssdd','....dsssssssdd','....dsssssssd.']],
 back:[7,[2, 10],[4, 9],['.....hhs.hhs.....','.hhskhhskhhskhs..','hhhskhhskhhskhss.','hhsskhsskhsskssd.','hsssksssksssksdd.','hsssksssksssksdd.','dhhsshhsshhsshsdd','.hhhshhhshhsshsdd','.hssssssssssssddd','.hhssssssssssssdd','.hhsssssssssssdd.','..hssssssssssddd.','..hhssssssssddd..','...hsssssssddd...','....hssssssdd....']],
 pray:[2,[3],[5, 16],['hs.....','hss....','hssd...','hssd...','hssd...','hssd...','dssd...','hsssd..','hsssd..','hsssd..','dsssd..','hsssdd.','hssssd.','kssssdd','hkssssd','hskssss','hsskssd','hsskssd','hssssdd','hssssdd','sssssdd','.ssssdd']],
 hip:[10,[4],[6],['......hhsss','....hhsssss','..hhhhsssss','.hhssshhsss','kkkkkkshhss','dhhhhhsshss','dsssssshsss','kkkkkkshhsd','dhhhhhsshsd','dssssshssdd','kkkkkksssd.','.dhhhhssdd.','..dddddddd.']],
 arm:[13,[3, 11],[1, 6],['.....hhhhhss..','...hhhsssssss.','.hhhssssshssss','dsssssssshhsss','kkkkkkkkshhsss','dhhhhhhhsshsss','dsssssssshhssd','kkkkkkkkshhssd','.dhhhhhhsshsdd','.dsssssshsssdd','..kkkkkkksddd.','...dhhhhsddd..','....ddddddd...']]};
/* a fist round a prop, from the back of the hand: the fingers go away round the far side of it, so no fingertips and no thumb, only the
   knuckles and a back that runs on into the wrist. grip: the prop stands upright. lean: it goes up to the right, the fingers straight across
   it; worked out along the two diagonals, u down the fingers to the wrist and v up the prop, p pixels to a finger */
HAND.claw=[10,[],[],['......hh....ss......','....hhhs....ssdd....','...hhhss....sssdd...','..hhhss......ssddd..','.hhhsss......sssddd.','.hhhs..........sddd.','hhhsss........sssddd','hhhss..........ssddd','hhssss........ssssdd','hhsss..........ssddd','hhssss........ssssdd','hhsssss......sssssdd','hhssssss....ssssssdd','hhsssssskkkkssssssdd','.hhsssssssssssssddd.','.hhhssssssssssssddd.','..hhsssssssssssddd..','...hhsssssssssddd...','.....hhsssssddd.....','.....kkkkkkkkkk.....','......hhsssddd......','......hhsssddd......']];/* a crab's: two saw-edged halves closing on each other */
HAND.grip=[5,[4,10],[4,10],['..hhhhhss.....','.hhssssshss...','dsssssshhsss..','kkkkkkshhssss.','dhhhhhsshssssd','dssssshhsssssd','kkkkkkshhssssd','dhhhhhsshssssd','dssssshhsssssd','kkkkkkshhssssd','.dhhhsshsssssd','.dssssshsssssd','..kkkkssssssdd','...dssssssssdd','...dsssssssddd']];
[['lean',4],['leanF',3]].forEach(([k,p])=>{const n=p*2,R=[],e=p===4?17:14;for(let j=0;j<20;j++){let q='';for(let i=0;i<20;i++){const u=i+j-(p===4?14:11),v=i-j+(p===4?3:2),f=((v%p)+p)%p,W=u>n+1,lo=W?-n+2:u<-4||u>n-1?-n+1:-n,hi=W?n-3:u<-4||u>n-1?n-2:n-1;
  q+=u<-6||u>e||v<lo||v>hi-(W?Math.max(0,u-e+3)*1.4:0)?'.':!W&&f===0&&v>-n&&u<(p===4?3:2)?'k':v<lo+2||u>n-2&&v<lo+3?'d':u<-4?'s':u<n-3&&u>-4&&(f===p-1||u>1&&u<4&&f>0)&&v<hi?'h':'s'}R.push(q)}HAND[k]=[p===4?8:6,[],[],R]});
/* puts a hand down with its wrist (the middle of the bottom row) at x out from the middle and y down, snapped to the big pixels */
function hand(r,k,x,y,s,F){const [S,SH,HI]=SKINS[r.skin]||SKINS.tan,[ax,dc,dr,map]=HAND[k],M0=F?map.filter((_,j)=>!dr.includes(j)).map(q=>[...q].filter((_,i)=>!dc.includes(i)).join('')):map;
 const a=F?ax-dc.filter(i=>i<ax).length:ax,x0=Math.round((CX+x)/K)-a,y0=Math.round(y/K)-M0.length+1,on=(i,j)=>{const v=(M0[j]||'')[i];return v&&v!=='.'?v:0},px={},add=(i,j,c)=>{const X=(s>0?x0+i:79-x0-i)*K,Y=(y0+j)*K;px[c]=(px[c]||'')+`M${X} ${Y}h${K}v${K}h-${K}Z`};
 const col=s>0?{h:HI,s:S,d:SH,k:INK}:{h:SH,s:S,d:HI,k:INK};/* the light comes from the left whichever hand it is */
 for(let j=-1;j<M0.length;j++)for(let i=-1;i<=20;i++){const v=on(i,j);if(v)add(i,j,col[v]);else if(k==='hip'&&i>a&&j<8)continue;/* the forearm comes in here */else if(on(i-1,j)||on(i+1,j)||on(i,j+1)||on(i,j-1))add(i,j,INK)}
 return Object.entries(px).map(([c,d])=>fill(d,c)).join('')}
/* ---------- arms that come up ----------
   RAISE: which arm (1: the wrestler's left, on the right of the picture), where the hand goes and what it does. AT: the hand's place,
   as far out from the middle and as high as this, for men and for women */
const RAISE={point:[[1,'up','point']],fist:[[1,'up','fist']],rock:[[1,'up','rock']],peace:[[1,'up','peace']],wave:[[1,'up','open']],thumb:[[1,'chest','thumb']],ear:[[1,'out','cup']],salute:[[1,'out','blade']],flex1:[[1,'flex','back']],flex:[[1,'flex','back'],[-1,'flex','back']],fists:[[1,'guard','back'],[-1,'guard','back']],pray:[[1,'pray','pray'],[-1,'pray','pray']],
 mic:[[1,'mic','grip','mic']],bat:[[1,'hold','lean','bat']],kendo:[[1,'hold','lean','kendo']],chair:[[1,'side','grip','chair']],cash:[[1,'fan','grip','cash']],rose:[[1,'rose','lean','rose']],broom:[[1,'pole','grip','broom']],cup:[[1,'fan','grip','cup']],book:[[1,'fan','grip','book']],knife:[[1,'side','grip','knife']],glass:[[1,'side','grip','glass']],pan:[[1,'side','grip','pan']],jug:[[1,'side','grip','jug']],sign:[[1,'pole','grip','sign']],claws:[[1,'claw','claw'],[-1,'claw','claw']],duster:[[1,'side','grip','duster']],katana:[[1,'side','grip','katana']],crutch:[[1,'side','grip','crutch']],puppet:[[1,'side','grip','puppet']],milk:[[1,'fan','grip','milk']],tallglass:[[1,'side','grip','tallglass']],phone:[[1,'fan','grip','phone']],mug:[[1,'side','grip','mug']],shrimpeggs:[[1,'side','grip','shrimpeggs']],ribs:[[1,'fan','grip','ribs']],pocket:[[1,'side','grip','pocket']],bigwink:[[1,'side','grip','bigwink']],trumpet:[[1,'horn','grip','trumpet']],megaphone:[[1,'horn','grip','megaphone']],crozier:[[1,'pole','grip','crozier']],squeegee:[[1,'side','grip','squeegee']],bigpencil:[[1,'side','grip','bigpencil']],stop:[[1,'pole','grip','stop']],wheel:[[1,'side','grip','wheel']],daisy:[[1,'rose','lean','daisy']],raygun:[[1,'side','grip','raygun']],briefcase:[[1,'side','grip','briefcase']],trophy:[[1,'side','grip','trophy']],guitar:[[1,'neck','grip','guitar'],[-1,'strum','back']]};
const AT={claw:[[150,286],[126,296]],pole:[[136,404],[114,398]],up:[[164,276],[140,296]],mic:[[74,372],[58,366]],chest:[[132,356],[108,356]],guard:[[88,272],[74,280]],pray:[[14,430],[12,424]],hold:[[58,430],[46,420]],rose:[[66,424],[52,414]],side:[[98,408],[84,398]],fan:[[82,412],[70,404]],neck:[[150,306],[122,310]],horn:[[112,304],[98,306]],strum:[[56,500],[50,490]]};
/* the hand that comes to the head, drawn along the forearm: flat with its fingertips at the brow, or cupped behind the ear */
function headHand(r,form,E,W,s,F){const [S,SH,HI]=SKINS[r.skin]||SKINS.tan,z=F?.86:1,X=q=>at(q,s),D=(q,f)=>fill(P(X(q),true),f);
 if(r.pose==='salute'){const T=F?[66,122]:[64,114],l=Math.hypot(T[0]-W[0],T[1]-W[1]),ux=(T[0]-W[0])/l,uy=(T[1]-W[1])/l,h=(t,n,k)=>[W[0]+ux*l*t-uy*n*z,W[1]+uy*l*t+ux*n*z,k];/* t along it, n across: up is positive */
  const ln=(p,w,c)=>ink(X(p.map(q=>h(...q))),w,c);
  return form(P(X([h(-.16,-19),h(.1,-27),h(.34,-31),h(.62,-29),h(.8,-24),h(.88,-14),h(.95,-13),h(.98,-1),h(1.04,1),h(1.04,13),h(.98,17),h(.94,29),h(.7,33),h(.34,33),h(.08,27),h(-.16,19)]),true),S,
    D([h(-.3,-6),h(.3,-12),h(.9,-14),h(1.1,-14),h(1.1,-60),h(-.3,-60)],SH)+ln([[.04,20],[.3,26],[.44,25]],11,HI)+[24,9,-6].map(n=>ln([[.54,n],[.74,n-1],[.94,n-1]],9,HI)).join('')+[[17,1],[1,1.02],[-14,.92]].map(([n,e])=>ln([[.46,n],[.7,n],[e,n]],9)).join(''),6)
   +form(P(X([h(0,-20),h(.14,-38),h(.34,-48),h(.5,-44),h(.5,-35),h(.36,-30),h(.24,-22)]),true),S,ln([[.12,-30],[.3,-40],[.44,-41]],8,HI),6)}
 const a=W[0],b=W[1],p=(x,y,k)=>[a+(x-134)*z,b+(y-252)*z,k];
 return D([p(98,124),p(118,136),p(122,200),p(100,214)],SH)+form(P(X([p(116,262),p(112,238),p(94,226),p(82,208),p(88,196),p(104,202),p(112,196),p(114,172),p(110,150),p(98,138),p(84,130),p(82,114),p(98,106),p(122,112),p(142,132),p(154,162),p(156,200),p(152,234),p(150,262)]),true),S,
   D([p(132,100),p(138,150),p(138,200),p(134,270),p(190,270),p(190,100)],SH)+ink(X([p(100,114),p(118,122),p(130,140)]),10,HI)+ink(X([p(86,122),p(108,128),p(124,150),p(128,186)]),8)+ink(X([p(112,110),p(132,126),p(143,154),p(145,190)]),8)+ink(X([p(116,200),p(126,214),p(126,236)]),8)+ink(X([p(92,212),p(106,220)]),8,HI),6)}
/* a flexed arm, drawn in one piece: up and out from the shoulder to the elbow, the biceps bunched in the bend, the forearm back up to a fist
   beside the head */
function flexArm(r,form,sleeve,g,sw,aw,F,s,part){/* the arm goes under the clothes, the hand over everything */const [S,SH,HI]=SKINS[r.skin]||SKINS.tan,w=Math.min(aw*(F?1.32:1.24),94)/* a flexed arm swells */,A=[sw-aw*.52,370],O=r.pose==='ear'?[F?[122,252]:[134,252],[F?192:206,F?346:340]]:r.pose==='salute'?[F?[130,212]:[150,220],[F?194:208,F?330:328]]:null,/* where the wrist and the elbow go when the hand comes to the head */
  E=O?[Math.min(O[1][0],236-w*.42),O[1][1]]:[Math.min(A[0]+(F?84:92),236-w*.46),F?312:298],W=O?O[0]:[E[0]-(F?26:36),E[1]-(F?92:106)];
 const dir=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l,l]},U=dir(A,E),V=dir(E,W),L=(o,[x,y,l],t,n,k)=>[o[0]+x*l*t+y*n*w,o[1]+y*l*t-x*n*w,k],u=(t,n,k)=>L(A,U,t,n,k),v=(t,n,k)=>L(E,V,t,n,k),X=q=>at(q,s),Y=q=>P(X(q),true);/* n, in arm widths: up on the upper arm, towards the head on the forearm */
 const pts=[[A[0]-w*.42,F?338:334],[A[0]-w*.2,F?332:322],[A[0]+w*.06,F?328:316],u(.22,.5),u(.34,.72),u(.47,.88),u(.62,.8),u(.74,.46),v(.34,.42),v(.55,.4),v(.8,.31),v(1.04,.27,1),v(1.04,-.29,1),v(.8,-.35),v(.5,-.45),v(.24,-.46),v(.04,-.42),v(-.16,-.26),u(1.02,-.34),u(.8,-.4),u(.52,-.53),u(.26,-.54),[A[0]+w*.06,416],[A[0]-w*.1,424]],d=Y(pts),lit=s<0,col=sleeve,sh=col?'rgba(0,0,0,.34)':SH,hi=col?'rgba(255,255,255,.32)':HI,mid=col?'rgba(0,0,0,.2)':MARK;
 let i=col&&r.pat(col)?`<g transform="translate(0 -150)">${r.PT}</g>`:'';/* the pattern starts at the chest: moved up to reach the wrist */
 i+=fill(Y([u(-.4,-.14),u(.2,-.2),u(.55,-.18),u(.86,-.12),v(.02,-.1),v(.02,-1),u(.6,-1.4),u(-.4,-1.2)]),sh)+(lit?fill(Y([v(.2,.2),v(.6,.16),v(1.1,.1),v(1.1,1),v(.3,1)]),sh):fill(Y([v(-.1,-.12),v(.4,-.1),v(1.1,-.04),v(1.1,-1),v(-.2,-1)]),mid)+fill(Y([v(-.1,-.28),v(.4,-.26),v(1.1,-.16),v(1.1,-1),v(-.2,-1)]),sh));
 i+=ink(X([u(.32,.46),u(.42,.64),u(.54,.62)]),14,hi)+ink(X([[A[0]-w*.12,342],[A[0]+w*.08,336]]),11,hi)+ink(X(lit?[v(.3,-.26),v(.55,-.26),v(.8,-.18)]:[v(.34,.18),v(.55,.2),v(.8,.14)]),10,hi);
 i+=ink(X([u(.2,.56),u(.26,.26),u(.18,-.02)]),7)+ink(X([[A[0]-w*.08,424],[A[0]-w*.16,400],[A[0]-w*.2,384]]),7)+ink(X([u(.3,-.06),u(.5,.02),u(.7,.12),u(.8,.46)]),7)+ink(X([v(.22,.04),v(.42,.0),v(.62,.02)]),6);
 if(col)i+=ink(X([u(.84,.5),u(.9,.1),u(.94,-.2)]),6)+ink(X([v(.2,.6),v(.3,.1)]),6);
 if(r.slv&&r.slv[0]<500){const q=Y([[0,260,1],u(.26,1.4,1),u(.36,-1.2,1),[0,480,1]]);i+=form(q,r.slv[1],r.pat(r.slv[1])+(g.k==='jersey'?fill(Y([u(.12,1.3,1),u(.21,1.3,1),u(.3,-1.2,1),u(.21,-1.2,1)]),g.c2):''),0)+fill(Y([u(-.6,-.16),u(.36,-.2),u(.38,-1.2),u(-.6,-1.2)]),'rgba(0,0,0,.34)')+ink(X([u(.26,1.2),u(.33,.1),u(.36,-1)]),8)}
 if(r.tattoo&&s===(r.tattoo.side||-1)&&!col)i+=ink(X([v(.3,.3),v(.42,-.1),v(.56,.26),v(.68,-.1)]),10,'#1d2a3a')+ink(X([u(.36,.3),u(.5,.36),u(.6,.24)]),8,'#1d2a3a');
 if(g.wrist&&!col)i+=fill(Y([v(.74,-1,1),v(.74,1,1),v(.95,1,1),v(.95,-1,1)]),g.wrist)+ink(X([v(.74,-1),v(.74,1)]),6)+ink(X([v(.95,-1),v(.95,1)]),6);
 /* no line where it joins the shoulder */let o=form(d,col||S,i,0)+`<path d="${P(X(pts))}" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;if(col)o+=form(Y([v(.9,-.37,1),v(.9,.37,1),v(1.02,.33,1),v(1.02,-.33,1)]),g.k==='suit'?'#eceaf0':dark(col,.3),'',5);
 if(part==='hand'&&O)return headHand(r,form,E,W,s,F);
 return part==='hand'?hand(r,'back',W[0],W[1]+(F?12:16),s,F):o}
/* the forearm from the bent elbow to the hand, and what the hand does */
function raised(r,form,ls,g,sw,aw,F,s,place,kind,prop){if(place==='flex'||place==='out')return flexArm(r,form,null,g,sw,aw,F,s,'hand');const [S,SH,HI]=SKINS[r.skin]||SKINS.tan,small=['mic','guard','pray','hold','rose','side','fan','chest','neck','strum','horn'].includes(place),u=small?F?.84:1:F?.9:1.08;
 const at0=AT[place][F?1:0],E=[CX+s*(sw-aw*(place==='guard'?.7:.42)),F?520:524],h=[CX+s*at0[0],at0[1]+(place==='guard'&&s<0?18:0)/* one fist leads */];
 const dx=h[0]-E[0],dy=h[1]-E[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,Q=p=>p.map(([t,n])=>[E[0]+ux*l*t-uy*n,E[1]+uy*l*t+ux*n]),a=aw*(F?.58:.52),b=aw*(F?.38:.32)+4;
 const sleeve=ls||(g.k==='robe'||g.k==='jacket'||g.k==='suit'?g.c1:null),c=sleeve||S;
 const pt=sleeve&&r.pat(sleeve)||'';/* the sleeve's pattern */
 let i=pt+fill(P(Q([[-.4,a*.1],[.3,a*.25],[.7,b*.2],[1.1,b*.2],[1.1,90],[-.4,90]]),true),sleeve?'rgba(0,0,0,.38)':MARK)+fill(P(Q([[-.4,a*.45],[.3,a*.6],[.7,b*.55],[1.1,b*.5],[1.1,90],[-.4,90]]),true),sleeve?'rgba(0,0,0,.3)':SH)+(sleeve?ink(Q([[.1,-a*.5],[.5,-b*.7],[.8,-b*.6]]),9,'rgba(255,255,255,.25)')+ink(Q([[.12,-a],[.16,0],[.1,a]]),7)+ink(Q([[.3,-a],[.34,0]]),6):fill(P(Q([[.06,-a*.7],[.4,-a*.9],[.7,-b*.7],[.4,-a*.35]]),true),HI)+ink(Q([[.2,a*.2],[.5,a*.1],[.8,b*.1]]),6));
 if(g.wrist&&!sleeve)i+=fill(P(Q([[.66,-80],[.66,80],[.88,80],[.88,-80]]).map(v=>[...v,1]),true),g.wrist)+ink(Q([[.66,-b*1.4],[.66,b*1.4]]),6)+ink(Q([[.88,-b*1.4],[.88,b*1.4]]),6);
 let o='';
 const ARM=form(P(Q([[-.16,-a*.7],[-.2,a*.5],[.1,a*1.05],[.4,a*.98],[.75,b*.95],[1.02,b*.8],[1.02,-b*.8],[.75,-b*.95],[.35,-a*1.05],[0,-a*1.05]]),true),c,i,6);
 const CUFF=!sleeve?'':form(P(Q([[.9,-b*1.05],[.9,b*1.05],[1.0,b],[1.0,-b]]).map(v=>[...v,1]),true),g.k==='suit'?'#eceaf0':dark(c,.3),'',5);
 /* what's in the hand, mirrored for the left */
 const [X,Y]=h,m=p=>p.map(([x,y,k])=>[X+s*x*u,Y+y*u,k]),T=(p,c,w)=>ink(m(p),w||6,c),K=(x,y)=>o=>`<g transform="translate(${f1(s*x*u)} ${f1(y*u)})">${o}</g>`,
  /* along a shaft that leans out over the shoulder: t up it from the fist, n across it */
  Z=(t,n,k)=>{t=t>66?66+(t-66)*.86:t;return [(t+n)*.707,-12+(n-t)*.707,k]};
 /* an upright handle runs down x=-13, where the fingers curl round it, and its end shows under the fist (y 50 to 80) */
 const PROP={
  broom:()=>form(P(m([[-9,330,1],[9,330,1],[9,-150,1],[-9,-150,1]]),true),'#9a6234',fill(P(m([[1,-160],[1,340],[30,340],[30,-160]]),true),'#5f3718'),5)
   +form(P(m([[-26,-140,1],[26,-140,1],[34,-176,1],[-34,-176,1]]),true),'#b97b35',fill(P(m([[6,-130],[6,-190],[60,-190],[60,-130]]),true),'#7d4c1c'),5)
   +form(P(m([[-34,-172,1],[34,-172,1],[50,-290,1],[34,-282,1],[22,-296,1],[8,-284,1],[-6,-298,1],[-20,-284,1],[-36,-294,1],[-50,-284,1]]),true),'#e0b45c',fill(P(m([[14,-160],[22,-310],[80,-310],[80,-160]]),true),'#b0803a')+[-30,-14,2,18,32].map(x=>T([[x*.8,-178],[x*1.1,-230],[x*1.35,-284]],'#8a5d22',5)).join('')+T([[-42,-206],[0,-212],[42,-206]],INK,24)+T([[-42,-206],[0,-212],[42,-206]],'#2c62d0',14),6),
  book:()=>K(-20,-10)(form(P(m([[-86,-104,1],[-4,-82,1],[78,-104,1],[78,34,1],[-4,56,1],[-86,34,1]]),true),'#233a7a','',6)+form(P(m([[-76,-108,1],[-40,-112],[-4,-90,1],[-4,42,1],[-40,22],[-76,26,1]]),true),'#f2ead2',[-80,-52,-24].map(y=>T([[-48,y-2],[-32,y],[-16,y+8]],'#8d8674',6)+fill(P(m([[-68,y-10,1],[-56,y-10,1],[-56,y+3,1],[-68,y+3,1]]),true),'#3a3c4a')).join(''),5)+form(P(m([[68,-108,1],[32,-112],[-4,-90,1],[-4,42,1],[32,22],[68,26,1]]),true),'#cfc5a8',[-80,-52,-24].map(y=>T([[8,y+8],[28,y],[56,y-2]],'#7d7664',6)).join(''),5)),
  cup:()=>K(-6,-26)(form(P(m([[-50,-112,1],[50,-112,1],[36,46,1],[-36,46,1]]),true),'#dd2f2a',fill(P(m([[14,-120],[8,60],[70,60],[70,-120]]),true),'#96161f')+T([[-36,-96],[-32,-40],[-26,30]],'#ff7d6e',9)+T([[-46,-62],[0,-56],[46,-62]],'#8e1219',6)+T([[-42,-24],[0,-18],[42,-24]],'#8e1219',6),6)+form(P(m([[-56,-124],[0,-130],[56,-124],[56,-106],[0,-100],[-56,-106]]),true),'#f4f2f8','',5)),
  guitar:()=>{const A=[X,Y-10],Bx=CX-s*62,By=462,dx=Bx-A[0],dy=By-A[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,G=(t,n,k)=>[A[0]+ux*t-uy*n,A[1]+uy*t+ux*n,k],F=(p,c,i,w)=>form(P(p.map(q=>G(...q)),true),c,i||'',w||6),I=(p,c,w)=>ink(p.map(q=>G(...q)),w,c);
   return F([[-102,-17,1],[-52,-20,1],[-42,-11,1],[-42,11,1],[-52,20,1],[-102,17,1]],'#5f3718',[-90,-74,-58].map(t=>I([[t,-20],[t,20]],'#c9ccd6',7)).join(''),5)
    +F([[l-122,0],[l-112,-46],[l-78,-60],[l-44,-46],[l-14,-62],[l+30,-84],[l+78,-68],[l+100,0],[l+78,68],[l+30,84],[l-14,62],[l-44,46],[l-78,60],[l-112,46]],'#d99a45',fill(P([G(l-130,-14),G(l-130,-100),G(l+120,-100),G(l+120,-30),G(l+20,-52)],true),'#a5682a')+I([[l-96,40],[l-50,34],[l,54],[l+60,56]],'#f8d59a',9),6)
    +`<circle cx="${f1(G(l-30,0)[0])}" cy="${f1(G(l-30,0)[1])}" r="25" fill="#3a2010" stroke="${INK}" stroke-width="6"/>`
    +F([[-52,-11,1],[-52,11,1],[l-52,12,1],[l-52,-12,1]],'#6d4019',[0,30,60,90,120].map(t=>I([[t,-14],[t,14]],'#e0b45c',5)).join(''),5)
    +F([[l+40,-24,1],[l+54,-24,1],[l+54,24,1],[l+40,24,1]],'#5f3718','',4)+[-5,5].map(n=>`<path d="${P([G(-50,n),G(l+46,n)])}" stroke="#eceaf0" stroke-width="3" fill="none"/>`).join('')},
  mic:()=>form(P(m([[-24,-104,1],[0,-104,1],[-3,74,1],[-21,74,1]]),true),'#2c2c36',T([[-18,-100],[-17,-70],[-17,70]],'#8a8ea2',8),5)+K(10,-26)(form(P(m([[-38,-72,1],[-6,-72,1],[-8,-54,1],[-36,-54,1]]),true),'#c9ccd6',fill(P(m([[-18,-80],[-18,-40],[30,-40],[30,-80]]),true),'#6e7386'),5)
   +form(P(m([[-60,-92],[-50,-118],[-26,-128],[-2,-118],[10,-96],[6,-76],[-24,-60],[-46,-68]]),true),'#a4a9b8',fill(P(m([[-14,-140],[-8,-100],[-34,-50],[40,-40],[40,-140]]),true),'#5c6072')+[-112,-94,-76].map(y=>T([[-62,y+4],[-24,y-2],[14,y-2]],'#3a3c4a',5)).join('')+[-44,-22,0].map(x=>T([[x-8,-130],[x,-96],[x+4,-58]],'#3a3c4a',5)).join('')+T([[-48,-98],[-40,-112],[-26,-118]],'#f4f6fc',10),5)),
  /* on the shoulder: the knob out below the fist, a taped handle, a barrel twice as thick */
  bat:()=>form(P(m([Z(-50,-9,1),Z(-50,9,1),Z(60,10),Z(110,15),Z(150,25),Z(204,29),Z(222,20),Z(227,0),Z(222,-20),Z(204,-29),Z(150,-25),Z(110,-15),Z(60,-10)]),true),'#d09552',fill(P(m([Z(-60,3),Z(110,5),Z(170,9),Z(290,10),Z(290,60),Z(-60,60)]),true),'#8a5628')+T([Z(84,-6),Z(160,-14),Z(208,-17)],'#f8d59a',11)+T([Z(150,-4),Z(180,-5),Z(206,-4)],'#a56c36',6)+T([Z(168,14),Z(190,17),Z(208,14)],'#6d4019',5),6)
   +form(P(m([Z(-66,-10,1),Z(-66,10,1),Z(76,12,1),Z(76,-12,1)]),true),'#34343f',[-36,46,64].map(t=>T([Z(t-6,-16),Z(t+6,16)],'#7c8094',6)).join(''),5)+form(P(m([Z(-64,-19),Z(-64,19),Z(-76,21),Z(-85,0),Z(-76,-21)]),true),'#d09552',fill(P(m([Z(-50,4),Z(-95,4),Z(-95,40),Z(-50,40)]),true),'#8a5628'),5),
  /* on the shoulder: bamboo slats side by side, white leather at the grip, a band up the blade and the tip */
  kendo:()=>{const q=(a,b,w)=>P(m([Z(a,-w,1),Z(a,w,1),Z(b,w,1),Z(b,-w,1)]),true),ln=(n,c,w)=>T([Z(60,n),Z(150,n),Z(250,n)],c,w),wh='#f4f2f8',gr='#a9aec2',cap=(a,b,w)=>form(q(a,b,w),wh,fill(P(m([Z(a-9,4,1),Z(b+9,4,1),Z(b+9,40,1),Z(a-9,40,1)]),true),gr),5);
   return form(q(50,232,17),'#eccf85',fill(P(m([Z(40,5,1),Z(300,5,1),Z(300,40,1),Z(40,40,1)]),true),'#b98f42')+ln(-10,'#fff0bd',12)+[96,132,200].map(t=>T([Z(t,-22),Z(t,22)],'#7a5620',7)).join(''),6)+cap(160,176,18)+cap(222,242,16)+cap(-88,66,14)+[-72,48].map(t=>T([Z(t,-14),Z(t,14)],'#6a6f88',6)).join('')},
  /* folded flat and held by its side: back rest, seat, and the legs below with their rubber feet */
  chair:()=>K(18,0)((()=>{const tube=(p,w=0)=>`<path d="${P(m(p))}" fill="none" stroke="${INK}" stroke-width="${27+w}" stroke-linejoin="round"/>`,lit=(p,c='#9a9fb0',w=15)=>`<path d="${P(m(p))}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
   const f=[[-30,118],[-30,-190],[-22,-222],[2,-236],[58,-236],[80,-222],[86,-190],[86,118]],pane=(p,x)=>form(P(m(p),true),'#8d93a6',fill(P(m([[50,-240],[42,130],[140,130],[140,-240]]),true),'#5c6174')+x,5);
   return tube(f)+tube([[-30,84],[36,82],[86,84]])+lit([[-30,84],[36,82],[86,84]],'#767b8d',13)+lit(f)+lit([[-34,110],[-34,-188],[-24,-220],[4,-239],[56,-239]],'#eef1f7',5)
    +pane([[-20,-200,1],[-8,-216],[36,-222],[66,-216],[77,-200,1],[77,-140,1],[36,-134],[-20,-140,1]],T([[-6,-198],[16,-206],[42,-208]],'#dfe3ec',9)+T([[-8,-150],[36,-145],[66,-150]],'#4a4e5f',5))
    +pane([[-22,-92,1],[36,-98],[79,-92,1],[79,22],[66,40],[36,46],[-8,40],[-22,22]],T([[-8,-78],[-10,-30],[-6,14]],'#dfe3ec',9)+T([[10,-70],[36,-74],[60,-70],[64,-20],[58,20],[36,26],[4,20]],'#4a4e5f',5))
    +[-30,86].map(x=>form(P(m([[x-13,108,1],[x+13,108,1],[x+13,130,1],[x-13,130,1]]),true),'#2c2c36','',5)).join('')})()),
  /* five notes, white round the edge, with a portrait in the middle */
  cash:()=>[56,30,4,-22,-48].map((t,j)=>{const A=t*Math.PI/180,k=(x,y,z)=>[x*Math.cos(A)-y*Math.sin(A),x*Math.sin(A)+y*Math.cos(A)+4,z];return form(P(m([k(-29,-26,1),k(-29,-146,1),k(29,-146,1),k(29,-26,1)]),true),'#d9efcb',fill(P(m([k(-19,-34,1),k(-19,-136,1),k(19,-136,1),k(19,-34,1)]),true),j%2?'#4f9a55':'#62ad62')+fill(P(m([k(-12,-88),k(0,-104),k(12,-88),k(0,-72)]),true),'#e6f6d8')+T([k(0,-98),k(0,-88),k(0,-78)],'#2c6a37',8)+T([k(-10,-124),k(0,-125),k(10,-124)],'#d9efcb',7),6)}).join(''),
  /* a kitchen knife, point up */
  knife:()=>K(-12,0)(form(P(m([[-16,-40,1],[18,-40,1],[18,-120],[6,-168],[-16,-196,1]]),true),'#dfe3ec',fill(P(m([[4,-36],[6,-200],[40,-200],[40,-36]]),true),'#8d93a6')+T([[-9,-54],[-9,-110],[-10,-164]],'#ffffff',8),6)+form(P(m([[-22,-44,1],[24,-44,1],[24,-30,1],[-22,-30,1]]),true),'#c9ccd6','',5)+form(P(m([[-13,-30,1],[13,-30,1],[14,78],[-14,78]]),true),'#8a5628',T([[-7,-20],[-7,70]],'#d09552',5),5)),
  glass:()=>K(-12,0)((()=>{const [x,y]=m([[0,-108]])[0],z=u*54;return form(P(m([[-11,-54,1],[11,-54,1],[14,78],[-14,78]]),true),'#7a4a2a','',5)+`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(z)}" fill="#bfe3f2" stroke="${INK}" stroke-width="${f1(26*u)}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(z)}" fill="none" stroke="${COL.gold}" stroke-width="${f1(14*u)}"/>`+T([[-30,-108],[-22,-130],[-2,-140]],'#ffffff',11)+T([[12,-82],[28,-96]],'#7fb8d2',10)})()),
  /* a frying pan held up to the crowd: a slice of ham and a fried egg */
  pan:()=>K(-12,0)((()=>{const C=(x,y,z,f,w=5)=>{const [a,b]=m([[x,y]])[0];return `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(z*u)}" fill="${f}" stroke="${INK}" stroke-width="${w}"/>`};return form(P(m([[-10,-50,1],[10,-50,1],[14,82],[-14,82]]),true),'#2c2c36','',5)+C(0,-116,78,'#4a4c5a',6)+C(0,-116,62,'#2f303b',0)
   +form(P(m([[-50,-128],[-34,-160],[-6,-164],[8,-140],[-2,-112],[-34,-104]]),true),'#f08a94',T([[-38,-128],[-24,-146],[-8,-148]],'#ffc6cb',8),5)+C(-26,-134,6,'#fff3ea',0)+form(P(m([[-14,-104],[2,-134],[34,-138],[54,-112],[42,-80],[14,-70],[-14,-80]]),true),'#fbf8f0','',5)+C(20,-106,17,'#f7b52c',0)+C(14,-112,5,'#fff0bd',0)})()),
  /* carried by its loop: the fist is round the handle and the jug hangs beside it */
  jug:()=>{const h=[[-52,-62],[-16,-72],[-6,-46],[-8,40],[-20,80],[-44,82]];return T(h,INK,30)+T(h,'#7a4a2a',18)+K(-84,36)(form(P(m([[-15,-134,1],[15,-134,1],[15,-122],[46,-98],[52,-50],[46,86,1],[-46,86,1],[-52,-50],[-46,-98],[-15,-122]]),true),'#d9c39a',fill(P(m([[-70,-170],[70,-170],[70,-62],[-70,-62]]),true),'#7a4a2a')+fill(P(m([[20,-160],[24,100],[80,100],[80,-160]]),true),'#000',.28)+T([[-24,-34],[14,18]],'#3a2010',15)+T([[14,-34],[-24,18]],'#3a2010',15)+T([[-36,-88],[-40,-40]],'#ffffff',7),6)+form(P(m([[-13,-152,1],[13,-152,1],[12,-132,1],[-12,-132,1]]),true),'#b97b35','',5))},
  /* a maid's: a plume of soft feathers on a short stick */
  duster:()=>K(-12,-4)(form(P(m([[-10,-70,1],[10,-70,1],[13,84],[-13,84]]),true),'#7a4a2a','',5)+form(P(m([[-14,-58],[-46,-72],[-40,-96],[-66,-118],[-50,-142],[-58,-172],[-28,-180],[-12,-208],[14,-194],[42,-196],[46,-166],[66,-142],[50,-118],[56,-90],[30,-76],[16,-58]]),true),'#f3a9c6',fill(P(m([[12,-220],[22,-150],[8,-50],[90,-50],[90,-220]]),true),'#c06a93')+T([[-36,-88],[-14,-100],[-4,-78]],'#8f3f68',6)+T([[-46,-130],[-20,-134],[-4,-112]],'#8f3f68',6)+T([[-32,-166],[-8,-164],[4,-142]],'#8f3f68',6)+T([[40,-160],[22,-148],[14,-126]],'#8f3f68',6)+T([[42,-108],[24,-104],[14,-88]],'#8f3f68',6)+T([[-44,-148],[-30,-154]],'#ffe0ec',9)+T([[-26,-186],[-10,-188]],'#ffe0ec',9)+T([[-50,-106],[-34,-112]],'#ffe0ec',9),6)+form(P(m([[-17,-62,1],[17,-62,1],[14,-44,1],[-14,-44,1]]),true),COL.gold,'',5)),
  /* held upright: wrapped grip, round guard, one long curved edge */
  katana:()=>K(-12,0)(form(P(m([[-10,-50,1],[11,-50,1],[14,-150],[24,-238],[36,-286,1],[10,-262],[-4,-160]]),true),'#e6e9f1',fill(P(m([[4,-44],[7,-150],[18,-250],[60,-300],[60,-40]]),true),'#8d93a6')+T([[-5,-60],[-2,-150],[8,-240]],'#ffffff',7),6)+form(P(m([[-28,-54],[28,-54],[28,-40],[-28,-40]]),true),COL.gold,'',5)+form(P(m([[-12,-42,1],[12,-42,1],[13,90,1],[-13,90,1]]),true),'#2b2b34',[-26,56,76].map(y=>T([[-10,y-6],[10,y+6]],'#e8e4da',7)).join(''),5)),
  /* two rails from a padded top down to one rubber foot, the fist on the bar between them */
  crutch:()=>{const rail=(p,c)=>T(p,INK,25)+T(p,c,14);return K(16,14)(rail([[-46,-150],[-46,-150],[-44,40],[-8,190],[-6,300],[-6,300]],'#d9a45a')+rail([[34,-150],[34,-150],[32,40],[-4,190],[-6,300],[-6,300]],'#a8713a')+T([[-46,-86],[-46,-86],[34,-86],[34,-86]],INK,20)+T([[-46,-86],[-46,-86],[34,-86],[34,-86]],'#c98d46',10)+T([[-46,2],[-46,2],[34,2],[34,2]],INK,30)+T([[-46,2],[-46,2],[34,2],[34,2]],'#6a6f80',18)+form(P(m([[-64,-150],[-60,-178],[-6,-170],[48,-178],[52,-150],[-6,-140]]),true),'#f0ede4',fill(P(m([[8,-190],[8,-130],[80,-130],[80,-190]]),true),'#b4b1ac'),6)+form(P(m([[-20,290,1],[8,290,1],[12,322,1],[-24,322,1]]),true),'#2c2c36','',5))},
  /* Daniel: button eyes, a little suit and a stick */
  puppet:()=>K(-12,0)((()=>{const C=(x,y,z,f,w=5)=>{const [a,b]=m([[x,y]])[0];return `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(z*u)}" fill="${f}" stroke="${INK}" stroke-width="${w}"/>`};
   return form(P(m([[-8,-60,1],[8,-60,1],[10,84,1],[-10,84,1]]),true),'#b97b35','',5)+[-1,1].map(e=>T([[e*26,-104],[e*52,-124],[e*66,-150]],INK,24)+T([[e*26,-104],[e*52,-124],[e*64,-146]],'#2c62d0',14)+C(e*67,-154,10,'#e8b48a',4)).join('')
    +form(P(m([[-34,-118],[34,-118],[42,-42,1],[-42,-42,1]]),true),'#2c62d0',fill(P(m([[10,-126],[14,-30],[70,-30],[70,-126]]),true),'#173a86')+fill(P(m([[-13,-122,1],[13,-122,1],[0,-84,1]]),true),'#ffffff')+T([[0,-116],[0,-92]],'#d8322a',9),6)
    +C(0,-168,48,'#e8b48a',6)+form(P(m([[-50,-172],[-46,-214],[-6,-226],[42,-214],[50,-172],[30,-190],[-10,-192],[-34,-186]]),true),'#7a4a2a','',5)+C(-17,-166,8,INK,0)+C(17,-166,8,INK,0)+T([[-18,-144],[0,-136],[18,-144]],'#7a2320',8)})()),
  /* a dairy's glass bottle, full */
  milk:()=>K(-8,-14)(form(P(m([[-20,-138,1],[20,-138,1],[20,-104],[38,-70],[40,86,1],[-40,86,1],[-38,-70],[-20,-104]]),true),'#fbfaf4',fill(P(m([[12,-150],[14,-90],[20,100],[70,100],[70,-150]]),true),'#c3c9da')+fill(P(m([[-50,-142],[50,-142],[50,-116],[-50,-116]]),true),'#cfe6f2')+T([[-26,-60],[-27,-20],[-26,60]],'#ffffff',9),6)+form(P(m([[-25,-154,1],[25,-154,1],[25,-134,1],[-25,-134,1]]),true),'#2c62d0','',5)),
  /* far too tall: ice, a straw and a slice of lemon on the rim */
  tallglass:()=>K(-8,6)(T([[0,-120],[-8,-200],[-16,-262]],INK,20)+T([[0,-120],[-8,-200],[-15,-258]],'#e8463c',11)+form(P(m([[-40,-206,1],[40,-206,1],[31,88,1],[-31,88,1]]),true),'#e4f4fb',fill(P(m([[-50,-172],[50,-172],[50,100],[-50,100]]),true),'#7cc4e6')+fill(P(m([[12,-240],[10,100],[60,100],[60,-240]]),true),'#1c5a86',.34)+[[-22,-160],[4,-142],[-18,-118]].map(([x,y])=>fill(P(m([[x,y,1],[x+22,y-6,1],[x+26,y+16,1],[x+4,y+22,1]]),true),'#f4fcff')).join('')+T([[-27,-184],[-24,-60],[-21,60]],'#ffffff',9),6)+(()=>{const [x,y]=m([[44,-206]])[0];return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(25*u)}" fill="#fff2a0" stroke="${INK}" stroke-width="5"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(19*u)}" fill="none" stroke="${COL.gold}" stroke-width="8"/>`})()),
  /* filming: the screen side, a red dot in the corner */
  /* a finned barrel with cooling rings and an icy bulb at the end, and frost coming off it */
  raygun:()=>K(-12,0)(form(P(m([[-14,-70,1],[14,-70,1],[16,82],[-16,82]]),true),'#3a3c4a',T([[-7,-50],[-8,64]],'#8a8ea2',6),5)
   +form(P(m([[-62,-150,1],[-34,-126],[-34,-88],[-62,-66,1]]),true),COL.red,fill(P(m([[-70,-104],[-70,-50],[-20,-50],[-20,-104]]),true),'#8e1219'),5)
   +form(P(m([[-44,-128],[-20,-146],[30,-144],[56,-126],[56,-90],[30,-72],[-20,-70],[-44,-88]]),true),STEEL,fill(P(m([[-60,-102],[70,-102],[70,-60],[-60,-60]]),true),'#7d8296')+T([[-28,-130],[24,-130]],'#ffffff',8),6)
   +[62,80].map(x=>form(P(m([[x-6,-136],[x+6,-136],[x+6,-80],[x-6,-80]]),true),COL.teal,'',4)).join('')
   +form(P(m([[88,-124],[104,-130],[120,-118],[124,-108],[120,-98],[104,-86],[88,-92]]),true),'#a8f0ff',T([[98,-116],[108,-118]],'#ffffff',9),5)
   +[[104,-168],[136,-146],[140,-74]].map(([x,y])=>T([[x-13,y],[x+13,y]],'#e8fbff',8)+T([[x,y-13],[x,y+13]],'#e8fbff',8)).join('')),
  briefcase:()=>K(2,26)(T([[-34,-118],[-30,-150],[30,-150],[34,-118]],INK,26)+T([[-34,-118],[-30,-149],[30,-149],[34,-118]],'#4a2a14',13)+form(P(m([[-92,-120,1],[92,-120,1],[92,36,1],[-92,36,1]]),true),'#8a5228',fill(P(m([[34,-130],[34,50],[110,50],[110,-130]]),true),'#5f3718')+T([[-84,-108],[30,-108]],'#b97b45',8)+T([[-92,-62],[92,-62]],INK,7),6)+[-52,40].map(x=>form(P(m([[x-11,-80,1],[x+11,-80,1],[x+11,-46,1],[x-11,-46,1]]),true),COL.gold,'',5)).join('')),
  trophy:()=>K(-12,0)([-1,1].map(q=>T([[q*48,-196],[q*92,-198],[q*88,-148],[q*36,-120]],INK,27)+T([[q*48,-196],[q*91,-196],[q*87,-149],[q*36,-122]],q>0?dark(COL.gold,.3):COL.gold,13)).join('')+form(P(m([[-14,-110],[14,-110],[14,46],[44,58,1],[44,86,1],[-44,86,1],[-44,58,1],[-14,46]]),true),COL.gold,fill(P(m([[4,-120],[4,100],[60,100],[60,-120]]),true),dark(COL.gold,.35)),5)+form(P(m([[-60,-222,1],[60,-222,1],[54,-150],[32,-108],[0,-94],[-32,-108],[-54,-150]]),true),COL.gold,fill(P(m([[20,-230],[16,-90],[80,-90],[80,-230]]),true),dark(COL.gold,.35))+T([[-42,-204],[-38,-154],[-22,-124]],'#fff3b8',11)+T([[-60,-210],[60,-210]],dark(COL.gold,.45),7),6)),
  phone:()=>K(-10,-22)(form(P(m([[-42,-112],[-34,-120],[34,-120],[42,-112],[42,72],[34,80],[-34,80],[-42,72]]),true),'#23232c',fill(P(m([[-31,-102,1],[31,-102,1],[31,62,1],[-31,62,1]]),true),'#8fd0ee')+fill(P(m([[-31,10,1],[31,10,1],[31,62,1],[-31,62,1]]),true),'#4a4e5f')+fill(P(m([[-16,-48],[0,-62],[16,-48],[14,-16],[0,-4],[-14,-16]]),true),S)+fill(P(m([[-20,-46],[0,-72],[20,-46],[0,-52]]),true),'#5f3718')+fill(P(m([[12,-94,1],[25,-94,1],[25,-81,1],[12,-81,1]]),true),'#ff2f2f'),6)),
  mug:()=>K(-4,-4)(T([[-16,-40],[-10,-46],[-6,0],[-10,46],[-20,42]],INK,28)+T([[-20,-42],[-10,-44],[-6,0],[-10,44],[-24,42]],'#f4f2f8',16)+[-78,-50].map(x=>T([[x,-82],[x+9,-102],[x-3,-122],[x+7,-146]],'#dfe3ec',9)).join('')+form(P(m([[-104,-66,1],[-22,-66,1],[-25,60],[-34,66],[-92,66],[-101,60]]),true),'#f4f2f8',fill(P(m([[-50,-80],[-50,80],[0,80],[0,-80]]),true),'#b4b8cc')+T([[-100,-56],[-62,-52],[-26,-56]],'#5f3718',11)+fill(P(m([[-76,14],[-90,-4],[-82,-18],[-72,-10],[-62,-18],[-52,-4],[-64,12],[-70,20]]),true),'#d8322a'),6)),
  shrimpeggs:()=>K(-12,0)((()=>{const C=(x,y,z,f,w=5)=>{const [a,b]=m([[x,y]])[0];return `<circle cx="${f1(a)}" cy="${f1(b)}" r="${f1(z*u)}" fill="${f}" stroke="${INK}" stroke-width="${w}"/>`},Sh=(p)=>T(p,INK,32)+T(p,'#ff8f6b',22)+T(p.map(([x,y])=>[x-3,y-4]),'#ffc9b0',7);
   return form(P(m([[-10,-50,1],[10,-50,1],[14,82],[-14,82]]),true),'#2c2c36','',5)+C(0,-122,86,'#4a4c5a',6)+C(0,-122,70,'#2f303b',0)+form(P(m([[-20,-88],[-6,-124],[28,-130],[58,-104],[46,-72],[14,-60],[-12,-70]]),true),'#fbf8f0','',5)+C(20,-96,18,'#f7b52c',0)+C(14,-102,5,'#fff0bd',0)+Sh([[-52,-100],[-58,-134],[-34,-154],[-12,-140]])+Sh([[2,-150],[14,-176],[42,-168],[46,-144]])})()),
  /* pressed into the shape of a rack of ribs, onions and pickles, sauce getting away */
  ribs:()=>K(-14,-34)(form(P(m([[-84,-24],[-74,-6],[0,0],[74,-6],[84,-24],[84,-40,1],[-84,-40,1]]),true),'#d99a4e',fill(P(m([[24,-60],[24,20],[110,20],[110,-60]]),true),'#96602a'),6)
   +form(P(m([[-94,-58],[-78,-70],[78,-70],[94,-58],[90,-38],[74,-30],[56,-38],[38,-28],[20,-38],[2,-14],[-14,-36],[-34,-28],[-54,-38],[-72,-22],[-90,-38]]),true),'#7d2a18',[-66,-38,-10,18,46,72].map(x=>T([[x,-68],[x+3,-52],[x,-38]],'#4a130c',7)).join('')+T([[-82,-60],[-40,-64],[10,-64]],'#d2563a',7),6)
   +[-58,-6,48].map(x=>form(P(m([[x-17,-72],[x-10,-80],[x+12,-80],[x+18,-72],[x+10,-64],[x-10,-64]]),true),'#6fae3a','',4)).join('')+[-32,22,70].map(x=>T([[x-12,-74],[x,-80],[x+12,-73]],'#ffffff',9)).join('')
   +form(P(m([[-90,-82],[-86,-112],[-60,-130],[0,-136],[60,-130],[86,-112],[90,-82],[0,-78]]),true),'#dd9a4c',fill(P(m([[34,-150],[40,-70],[110,-70],[110,-150]]),true),'#a5682a')+T([[-72,-104],[-48,-118],[-6,-124]],'#ffd9a0',12),6)),
  /* fresh out of the microwave, a bite gone and the middle coming out */
  pocket:()=>K(-10,-6)(form(P(m([[-46,-30,1],[-44,-138],[-30,-150,1],[-18,-132],[-4,-146,1],[10,-128],[26,-140,1],[40,-126],[44,-30,1]]),true),'#dc9a48',fill(P(m([[16,-160],[16,-20],[70,-20],[70,-160]]),true),'#a5682a')+T([[-36,-124],[-37,-90],[-36,-40]],'#ffd08c',9)+[-104,-80,-56].map(y=>T([[-20,y+6],[0,y-2],[22,y+6]],'#8a5222',6)).join(''),6)
   +form(P(m([[-38,-142],[-20,-154],[0,-148],[18,-156],[36,-138],[38,-108],[28,-104],[24,-122],[8,-118],[2,-92],[-8,-94],[-12,-120],[-34,-124]]),true),'#d8322a',T([[-26,-140],[-8,-136],[-3,-104]],'#ffd65a',13)+T([[12,-144],[26,-134],[32,-114]],'#ffd65a',11),5)
   +form(P(m([[-54,-44,1],[54,-44,1],[50,78,1],[-50,78,1]]),true),'#eceaf0',fill(P(m([[-60,-26],[60,-26],[60,10],[-60,10]]),true),'#d8322a')+fill(P(m([[20,-50],[20,90],[70,90],[70,-50]]),true),'#000',.26),6)),
  /* a counter big enough to flick a person with */
  bigwink:()=>K(-12,0)((()=>{const [x,y]=m([[0,-96]])[0],C=(z,f,w)=>`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(z*u)}" fill="${f}" stroke="${INK}" stroke-width="${w}"/>`,c=g.c2;return C(80,c,7)+C(66,dark(c,.45),0)+C(58,c,0)+T([[-34,-104],[-26,-120],[-8,-130]],'#ffffff',12)})()),
  /* held to the mouth and pointed out to the side: drawn from the lips to the bell */
  trumpet:()=>{const A=[CX+s*16,r.build==='big'?240:240],Bx=CX+s*206,By=232,dx=Bx-A[0],dy=By-A[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,Q=(t,n,k)=>[A[0]+ux*t*l/190-uy*n*s,A[1]+uy*t*l/190+ux*n*s,k],F1=(p,c,i,w)=>form(P(p.map(q=>Q(...q)),true),c,i||'',w||6),I=(p,c,w)=>ink(p.map(q=>Q(...q)),w,c),gd='#a8701c',W=(p,w,c)=>`<path d="${P(p.map(q=>Q(...q)))}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`,lp=[[44,2],[44,2],[36,20],[44,42],[118,42],[128,22],[118,2]];
   return W(lp,24,INK)+W(lp,12,COL.gold)+[[70],[88],[106]].map(([t])=>F1([[t-7,-24,1],[t+7,-24,1],[t+7,54,1],[t-7,54,1]],'#e0a62a',I([[t-3,-18],[t-3,10],[t-3,50]],'#fff0bd',5),5)+F1([[t-8,-36,1],[t+8,-36,1],[t+8,-26,1],[t-8,-26,1]],'#f4f2f8','',4)).join('')
    +F1([[0,-11,1],[12,-7],[24,-8],[110,-9],[140,-16],[162,-34],[178,-62,1],[192,-62],[192,62],[178,62,1],[162,34],[140,16],[110,9],[24,8],[12,7],[0,11,1]],COL.gold,fill(P([Q(-10,3),Q(110,3),Q(150,12),Q(200,30),Q(200,90),Q(-10,90)],true),gd)+I([[30,-4],[110,-5],[150,-18],[176,-44]],'#fff0bd',8)+I([[180,-50],[182,0],[180,50]],gd,8),6)},
  megaphone:()=>{const X0=CX+s*26,y=236,q=(t,n,k)=>[X0+s*t,y+n-t*.06,k],F1=(p,c,i,w)=>form(P(p.map(v=>q(...v)),true),c,i||'',w||6),I=(p,c,w)=>ink(p.map(v=>q(...v)),w,c),rd=g.c1===COL.black?COL.red:g.c1;
   return F1([[62,24,1],[84,28,1],[82,96,1],[64,96,1]],'#3a3c4a','',5)+F1([[0,-24,1],[16,-22],[40,-24],[150,-72,1],[150,76,1],[40,28],[16,24],[0,26,1]],'#f4f2f8',fill(P([q(-10,8),q(50,10),q(160,34),q(160,90),q(-10,90)],true),'#a9aec2')+I([[24,-14],[70,-26],[136,-54]],'#ffffff',10),6)+F1([[146,-80,1],[172,-82],[180,-40],[182,2],[180,46],[172,86],[146,82,1],[152,2]],rd,fill(P([q(140,14),q(190,14),q(190,100),q(140,100)],true),dark(rd,.4))+I([[160,-68],[166,-30],[168,0]],'rgba(255,255,255,.5)',8),6)+F1([[-6,-30,1],[12,-30,1],[12,32,1],[-6,32,1]],'#3a3c4a','',5)},
  /* gold, and curled over at the top */
  crozier:()=>{const l=(p,w,f)=>`<path d="${P(m(p))}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`,a=[[0,330],[0,60],[0,-150],[-10,-196],[8,-240],[44,-250],[70,-222],[64,-188],[38,-178],[24,-198],[36,-212]];
   return l(a,25,INK)+l(a,13,COL.gold)+l(a.slice(0,5).map(([x,y])=>[x-3,y]),4,'#fff0bd')+form(P(m([[-17,-150,1],[17,-150,1],[14,-126,1],[-14,-126,1]]),true),'#d8322a','',5)+[-120,56].map(y=>form(P(m([[-13,y,1],[13,y,1],[13,y+12,1],[-13,y+12,1]]),true),'#c98a1c','',4)).join('')},
  squeegee:()=>K(-12,0)(form(P(m([[-11,-96,1],[11,-96,1],[13,82],[-13,82]]),true),'#3a3c4a',T([[-5,-80],[-6,60]],'#8a8ea2',6),5)+form(P(m([[-26,-120,1],[26,-120,1],[14,-84,1],[-14,-84,1]]),true),COL.gold,'',5)+form(P(m([[-80,-142,1],[80,-142,1],[80,-116,1],[-80,-116,1]]),true),STEEL,fill(P(m([[24,-150],[24,-100],[90,-100],[90,-150]]),true),'#8d93a6')+T([[-70,-134],[0,-134]],'#ffffff',7),5)+form(P(m([[-86,-162,1],[86,-162,1],[80,-140,1],[-80,-140,1]]),true),'#2b2b34','',5)
   +[[-66,-104,22],[-34,-104,10],[50,-104,14],[72,-102,34]].map(([x,y,k])=>T([[x,y],[x,y],[x,y+k],[x,y+k]],INK,19)+T([[x,y-4],[x,y-4],[x,y+k-3],[x,y+k-3]],'#9adcf2',10)).join('')),
  bigpencil:()=>K(-10,0)(form(P(m([[-21,-150,1],[21,-150,1],[21,70,1],[-21,70,1]]),true),'#f7bf33',fill(P(m([[7,-160],[7,80],[40,80],[40,-160]]),true),'#b57d17')+fill(P(m([[-40,-160],[-9,-160],[-9,80],[-40,80]]),true),'#ffe08a'),6)+form(P(m([[-21,-148,1],[-10,-158],[0,-148],[10,-158],[21,-148,1],[6,-216,1],[-6,-216,1]]),true),'#f0d0a0',fill(P(m([[5,-230],[8,-130],[40,-130],[40,-230]]),true),'#b98f5c'),5)+form(P(m([[-9,-204,1],[9,-204,1],[0,-238,1]]),true),'#2b2b34','',5)
   +form(P(m([[-22,60,1],[22,60,1],[22,82,1],[-22,82,1]]),true),STEEL,'',5)+form(P(m([[-20,82,1],[20,82,1],[18,106],[-18,106]]),true),'#ff8fb4','',5)),
  stop:()=>{const [x,y]=m([[4,-196]])[0],o8=(z,f,w)=>`<path d="${[...Array(8)].map((_,i)=>{const a=Math.PI/8+i*Math.PI/4;return (i?'L':'M')+f1(x+Math.cos(a)*z)+' '+f1(y+Math.sin(a)*z)}).join('')}Z" fill="${f}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`,X0=Math.round((x-45)/6)*6,Y0=Math.round((y-18)/6)*6,W4=[['###','#..','###','..#','###'],['###','.#.','.#.','.#.','.#.'],['###','#.#','#.#','#.#','###'],['###','#.#','###','#..','#..']];
   return form(P(m([[-9,330,1],[9,330,1],[9,-150,1],[-9,-150,1]]),true),'#c9ccd6',fill(P(m([[1,-160],[1,340],[30,340],[30,-160]]),true),'#7d8296'),5)+o8(82,'#f4f2f8',7)+o8(69,'#d8322a',0)+W4.map((q,n)=>q.map((l,j)=>[...l].map((v,i)=>v==='#'?`<path d="M${X0+(n*4+i)*6} ${Y0+j*6+(j>2?6:0)}h6v${j===2?12:6}h-6Z" fill="#ffffff"/>`:'').join('')).join('')).join('')},
  sign:()=>form(P(m([[-8,330,1],[8,330,1],[8,-170,1],[-8,-170,1]]),true),'#b97b35',fill(P(m([[1,-180],[1,340],[30,340],[30,-180]]),true),'#7d4c1c'),5)+form(P(m([[-46,-296,1],[88,-288,1],[84,-160,1],[-48,-166,1]]),true),'#f4efdf',fill(P(m([[50,-310],[46,-150],[110,-150],[110,-310]]),true),'#cfc5a8')
   +fill(P(m([[-14,-196,1],[-18,-244],[14,-272],[62,-270,1],[54,-222],[24,-192]]),true),'#2f9a4a')+T([[-22,-184],[8,-216],[44,-254]],'#17602a',8),6),
  /* a bud of petals wrapped round each other, cupped in green, with leaves and thorns down the stem */
  wheel:()=>K(-26,-62)((()=>{const c=(z,f,w)=>`<circle cx="${f1(X)}" cy="${f1(Y)}" r="${f1(z*u)}" fill="none" stroke="${f}" stroke-width="${f1(w*u)}"/>`,sp=[[[-70,-6],[0,-2]],[[70,-6],[0,-2]],[[0,72],[0,0]]];return sp.map(q=>T(q,INK,30)).join('')+c(80,INK,36)+c(80,'#3a3b49',23)+T([[-72,-34],[-44,-66],[0,-80],[30,-74]],'#8d91a6',9)+sp.map(q=>T(q,'#aeb4c4',17)).join('')+form(P(m([[-24,-20],[24,-20],[28,8],[0,28],[-28,8]]),true),'#d8322a','',6)})()),
  daisy:()=>{const st=[[0,56],[0,2],[0,-40],[0,-92]];return `<g transform="rotate(${s*45} ${f1(X)} ${f1(Y-12*u)})">`+ink(m(st),24,INK)+ink(m([[0,54],[0,2],[0,-40],[0,-96]]),13,'#3fa04c')+[0,1,2,3,4,5,6,7].map(i=>{const a=i*Math.PI/4,C=Math.cos(a),D=Math.sin(a),q=(p,n)=>[p*C-n*D,-132+p*D+n*C];return form(P(m([q(14,-10),q(46,-20),q(62,0),q(46,20),q(14,10)]),true),i>1&&i<5?'#ffffff':'#dfe2f0','',6)}).join('')+form(P(m([[-20,-132],[0,-152],[20,-132],[0,-112]]),true),'#f2b632','',6)+'</g>'},
  rose:()=>{const G='#3fa04c',GD='#226b33',R='#dd3030',RD='#96161f',RL='#ff7d6e',st=[[0,56],[0,2],[0,-40],[0,-92]];
   return `<g transform="rotate(${s*45} ${f1(X)} ${f1(Y-12*u)})">`+ink(m(st),24,INK)+ink(m([[0,54],[0,2],[0,-40],[0,-96]]),13,G)
    +form(P(m([[0,-58,1],[16,-84],[44,-92],[66,-84,1],[54,-62],[28,-50]]),true),G,fill(P(m([[4,-56],[34,-70],[70,-86],[60,-40],[10,-40]]),true),GD),5)+form(P(m([[-2,-54,1],[-20,-74],[-44,-76],[-60,-66,1],[-46,-50],[-22,-44]]),true),G,T([[-52,-64],[-30,-62],[-8,-54]],GD,7),5)
    +form(P(m([[-34,-108,1],[-6,-84],[22,-108,1],[14,-84],[-4,-74],[-26,-84]]),true),G,'',5)
    +form(P(m([[-56,-140],[-52,-164],[-34,-172],[-20,-184],[6,-184],[20,-172],[38,-164],[44,-140],[36,-112],[14,-94],[-8,-90],[-30,-94],[-48,-112]]),true),R,fill(P(m([[10,-190],[14,-150],[2,-88],[60,-88],[60,-190]]),true),RD)
      +T([[-50,-142],[-34,-120],[-6,-112],[22,-122],[38,-144]],INK,7)+T([[-34,-166],[-30,-146],[-8,-134],[14,-144],[20,-166]],INK,7)+T([[-16,-172],[-14,-160],[-2,-156],[6,-166]],INK,7)
      +T([[-46,-130],[-34,-108],[-14,-100]],RL,9)+T([[-44,-152],[-38,-136],[-22,-128]],RL,7)+T([[-22,-164],[-18,-152],[-8,-146]],RL,7),6)+'</g>'}};
 if(r.hold){/* models.js draws the arm itself: only what's in the hand, and where that hand is */if(prop)r.hold.push({k:prop,x:X,y:Y,svg:PROP[prop]()});return ''}
 o+=(prop?PROP[prop]():'')+ARM+CUFF;/* what's held is behind the arm that holds it, and the hand closes over both */
 return o+hand(r,F&&kind==='lean'?'leanF':kind,Math.abs(X-CX),Y+(kind==='lean'?F?50:42:small?30*(F?.85:1):42*(F?.85:1)),s,F)}
function tat(t,X,sw,aw){const c='#1d2a3a',f=Math.min(1,aw/76),w=n=>Math.max(8.5,n*f);return ink(X([[sw-60*f,352],[sw-20*f,372],[sw-36*f,402],[sw-68*f,392]]),w(11),c)+ink(X([[sw-6*f,392],[sw-30*f,424],[sw-8*f,440]]),w(10),c)+(f<.8?'':ink(X([[sw*.62,384],[sw*.74,424],[sw*.92,414]]),8,c))+ink(X([[sw-8*f,486],[sw-aw*.5,506],[sw-8*f,528]]),w(12),c)+ink(X([[sw-aw*.8,490],[sw-aw*.4,540],[sw-aw*.8,570]]),w(9),c)}
/* points an even distance apart along the loop a necklace hangs in: n gaps, half its width, its depth, how round it is */
function loop(n,hw,top,deep,pw){const q=[];let L=0;for(let i=0;i<=200;i++){const t=i/200,x=(t-.5)*2*hw,y=top+Math.pow(Math.sin(Math.PI*t),pw)*deep;if(i)L+=Math.hypot(x-q[i-1][0],y-q[i-1][1]);q.push([x,y,L])}
 return Array.from({length:n+1},(_,i)=>q.find(p=>p[2]>=L*i/n-.01))}
/* links laid out pixel by pixel (the body is drawn 2 lower than a whole pixel), so the metal's colour survives the shrinking */
function chain(c,nw,cw){const seen=new Set(),px=(i,j,g,f)=>`<path d="M${i*6-g} ${j*6+2-g}h${6+2*g}v${6+2*g}h${-6-2*g}Z" fill="${f}"/>`;let a='',b='',n=0;
 loop(90,nw+22,314,80,1).forEach(([x,y])=>{const i=Math.floor((CX+x)/6),j=Math.floor((y-2)/6),k=i+','+j;if(seen.has(k))return;seen.add(k);const f=n++%3===2?dark(c,.5):x>nw*.5?dark(c,.22):c;a+=px(i,j,6,INK)+px(i,j+1,6,INK);b+=px(i,j,0,f)+px(i,j+1,0,f)});return a+b}
/* what goes round the neck */
function neckwear(k,nw,c,line,F){const bx=(p,f,w=5)=>{const d=P(at(p),true);return fill(d,f)+`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}"/>`};let o='';
 if(k==='tie'||k==='bow')o=[-1,1].map(s=>bx([[s*2,344,1],[s*(nw+2),296,1],[s*(nw+10),332,1],[s*26,372,1]],'#f6f4fa')).join('');
 if(k==='tie')return o+bx([[-13,340,1],[13,340,1],[9,366,1],[24,560,1],[0,592,1],[-24,560,1],[-9,366,1]],c,6)+line([[-10,366],[0,370],[10,366]],6)+line([[-8,390],[-13,480],[-14,550]],6,'rgba(255,255,255,.4)');
 if(k==='bow')return o+bx([[0,350],[-40,330,1],[-44,384,1],[0,364],[44,384,1],[40,330,1]],c,6)+bx([[-9,344,1],[9,344,1],[9,370,1],[-9,370,1]],c,5);
 if(k==='clergy')return bx([[-nw-6,300,1],[-nw*.7,316],[0,328],[nw*.7,316],[nw+6,300,1],[nw+8,334,1],[0,364],[-nw-8,334,1]],'#24242c')+bx([[-15,328,1],[15,328,1],[15,358,1],[-15,358,1]],'#ffffff',4);
 const N=F?nw+18:nw+22;
 if(k==='towel')return [-1,1].map(s=>bx([[s*nw*.7,290],[s*(nw+22),300],[s*(nw+40),520,1],[s*(nw-6),526,1]],s>0?dark(c,.2):c,7)+line([[s*(nw-4),488],[s*(nw+36),484]],9,dark(c,.5))).join('');
 if(k==='scarf')return bx([[-N,296],[-nw*.5,322],[0,332],[nw*.5,322],[N,296],[N+12,336],[nw*.6,366],[0,378],[-nw*.6,366],[-N-12,336]],c,7)+bx([[-40,360,1],[4,368,1],[-2,530,1],[-50,524,1]],c,7)+line([[-46,500],[-26,504],[-4,506]],8,dark(c,.45))+line([[-N,330],[0,356],[N,330]],7,dark(c,.45));
 /* boa: one fluffy rope of overlapping puffs */
 if(k==='boa'){const q=loop(17,N+20,312,150,.6).map(([x,y],i)=>[CX+x+(i%2?5:-5),y+(i%2?6:-4),i%3?19:23]),dot=(g,f,dx=0,dy=0)=>q.map(([x,y,z])=>`<circle cx="${f1(x+dx)}" cy="${f1(y+dy)}" r="${z+g}" fill="${f}"/>`).join('');
  return dot(6,INK)+dot(0,dark(c,.38))+dot(-6,c,-4,-5)+q.map(([x,y],i)=>ink([[x-12,y-4],[x-5,y-12],[x+4,y-10]],8,mix2(c,'#ffffff',.5))+(i%2?ink([[x+2,y+14],[x+9,y+8],[x+12,y-2]],7,INK):'')).join('')}
 if(k==='crucifix')return chain('#f7d774',nw)+bx([[-11,392,1],[11,392,1],[11,420,1],[36,420,1],[36,442,1],[11,442,1],[11,496,1],[-11,496,1],[-11,442,1],[-36,442,1],[-36,420,1],[-11,420,1]],COL.gold,7)+fill(P(at([[2,394,1],[10,394,1],[10,494,1],[2,494,1]]),true),'#b07818')+line([[-6,398],[-6,440],[-6,488]],6,'#fff0bd');
 /* two big hex nuts on a chain, swinging side by side */
 if(k==='nuts'){const hx=(x,y,s,f)=>{const q=[0,1,2,3,4,5].map(i=>[x+Math.sin(i*Math.PI/3)*s,y-Math.cos(i*Math.PI/3)*s,1]);return bx(q,f,7)+fill(P(at([[x+s*.2,y-s],[x+s*.9,y-s*.5],[x+s*.9,y+s*.5],[x+s*.1,y+s]]),true),dark(f,.32),.7)+line([[x-s*.6,y+s*.2],[x-s*.6,y-s*.4],[x-s*.1,y-s*.72]],8,'#ffffff')+`<circle cx="${CX+x}" cy="${y}" r="${s*.44}" fill="#1a1820" stroke="${INK}" stroke-width="5"/>`};return chain('#c9ccd6',nw)+line([[-4,392],[-24,410],[-28,424]],12)+line([[4,392],[24,410],[28,430]],12)+hx(30,466,35,'#aab0c0')+hx(-32,456,37,'#d4d8e2')}
 /* a soft pretzel the size of a chest, on a string: salt on top */
 if(k==='pretzel'){const Y=F?434:438,z=F?.86:1.08,q=[[-46,58],[-16,22],[22,-18],[64,-46],[92,-14],[74,34],[34,60],[0,64],[-34,60],[-74,34],[-92,-14],[-64,-46],[-22,-18],[16,22],[46,58]].map(([x,y])=>[CX+x*z,Y+y*z]),d=P(q),s=(w,f)=>`<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return [-1,1].map(e=>line([[e*(nw+12),300],[e*(nw+6),340],[e*58*z,Y-46*z]],8,'#e8dcc0')).join('')+s(42,INK)+s(29,'#a85a22')+`<g transform="translate(-4 -5)">${s(11,'#dc9044')}</g>`+[[-84,-10],[-62,-40],[-60,40],[-22,58],[30,56],[70,28],[84,-14],[58,-40],[0,2],[-28,34],[30,34]].map(([x,y])=>`<path d="M${Math.round((CX+x*z)/6)*6} ${Math.round((Y+y*z)/6)*6+2}h6v6h-6Z" fill="#ffffff"/>`).join('')}
 /* garland: round flowers with a middle, pixel by pixel */
 loop(F?9:10,N+12,312,F?112:124,.75).forEach(([x,y],n)=>{const X=Math.round((CX+x)/6)*6-12,Y=Math.round((y-2)/6)*6-10,f=[COL.pink,'#ffffff',COL.orange,COL.gold][n%4];
  o+=`<path d="M${X} ${Y-6}h24v6h6v24h-6v6h-24v-6h-6v-24h6Z" fill="${INK}"/>`+`<path d="M${X+6} ${Y}h12v6h6v12h-6v6h-12v-6h-6v-12h6Z" fill="${f}"/>`+`<path d="M${X+6} ${Y+6}h12v12h-12Z" fill="${n%4===3?COL.red:COL.gold}"/>`});
 return o}
/* cloth patterns, over the whole body; whoever wears one clips it to the garment */
function pattern(k,c1,c2,cw){let o='';const bar=(x,y,w,h,c,a)=>`<path d="M${x} ${y}h${w}v${h}h${-w}Z" fill="${c}"${a?` opacity="${a}"`:''}/>`,L=dark(c1,.45);
 if(k==='stripes')for(let y=314;y<700;y+=48)o+=bar(0,y,480,22,c2);
 if(k==='pin')for(let x=18;x<480;x+=30)o+=bar(x,280,6,440,c2,.75);
 if(k==='check'){for(let x=12;x<480;x+=54)o+=bar(x,280,24,440,c2,.5);for(let y=296;y<700;y+=54)o+=bar(0,y,480,24,c2,.5);for(let x=48;x<480;x+=54)o+=bar(x,280,6,440,INK,.6);for(let y=332;y<700;y+=54)o+=bar(0,y,480,6,INK,.6)}
 if(k==='split')o=bar(CX,280,240,440,c2);
 if(k==='tiger')for(let y=326,i=0;y<720;y+=40,i++)[-1,1].forEach(s=>{const e=i%2?cw*.12:cw*.42;o+=ink(at([[cw+30,y-22],[cw*.72,y-2],[e,y+18]],s),30,c2,'in')+ink(at([[260,y-26],[(260+cw)/2,y-8],[cw+4,y]],s),26,c2,'in')});
 if(k==='leopard')for(let y=310,j=0;y<700;y+=36,j++)for(let x=(j%2)*24+6,i=0;x<480;x+=48,i++){const a=(i*7+j*5)%3*4;o+=`<ellipse cx="${x+a}" cy="${y+a}" rx="15" ry="12" fill="${INK}"/><ellipse cx="${x+a+2}" cy="${y+a+1}" rx="7" ry="5" fill="${c2}"/>`}
 if(k==='camo')for(let y=310,j=0;y<710;y+=40,j++)for(let x=(j%2)*36,i=0;x<490;x+=72,i++){const a=(i*5+j*3)%4*5;o+=`<path d="M${x-24} ${y+a}h18v-12h30v12h12v18h-24v10h-30v-10h-6Z" fill="${[c2,L,INK][(i+j)%3]}" opacity="${(i+j)%3===2?.75:.9}"/>`}
 if(k==='flames'){const f=(d,c)=>{let p='M0 720';for(let i=0,x=0;x<=480;x+=40,i++)p+=`L${x} ${560+d}Q${x+4} ${500+d} ${x+20+(i%2?6:-4)} ${(i%2?410:454)+d}Q${x+26} ${510+d} ${x+40} ${560+d}`;return fill(p+'L480 720Z',c)};o=f(0,c2)+f(62,mix2(c2,'#ffffff',.45))}
 if(k==='floral')for(let y=322,j=0;y<710;y+=56,j++)for(let x=(j%2)*36+10,i=0;x<480;x+=72,i++){const c=(i+j)%2?c2:'#fff6e0';o+=[[0,-12],[12,-2],[7,12],[-7,12],[-12,-2]].map(([a,b])=>`<circle cx="${x+a}" cy="${y+b}" r="9" fill="${c}"/>`).join('')+`<circle cx="${x}" cy="${y+2}" r="6" fill="${INK}"/>`}
 if(k==='stars')for(let y=326,j=0;y<710;y+=50,j++)for(let x=(j%2)*30;x<=480;x+=60)o+=`<path transform="translate(${x} ${y}) scale(.46)" d="${MK.star}" fill="${c2}"/>`;
 const every=(dx,dy,f,y0=322)=>{let q='';for(let y=y0,j=0;y<715;y+=dy,j++)for(let x=(j%2)*dx/2+6,i=0;x<=486;x+=dx,i++)q+=f(x,y,i,j);return q},px=(m,x,y,c)=>m.map((l,j)=>[...l].map((h,i)=>h==='#'?bar(x+i*6,y+j*6,6,6,c):'').join('')).join('');
 if(k==='dots')o=every(60,42,(x,y)=>px(['.##.','####','####','.##.'],x-12,y-12,c2));
 if(k==='checker')o=every(72,36,(x,y)=>bar(x-18,y-18,36,36,c2),300);
 if(k==='argyle')o=every(96,66,(x,y)=>fill(`M${x} ${y-60}L${x+42} ${y}L${x} ${y+60}L${x-42} ${y}Z`,c2),330)+every(96,66,(x,y)=>fill(`M${x-48} ${y-66}l6 0L${x+48} ${y+66}h-6ZM${x+48} ${y-66}h-6L${x-48} ${y+66}h6Z`,'#ffffff',.55),330);
 if(k==='zigzag')for(let y=320;y<730;y+=54){let d=`M-20 ${y}`,e='';for(let x=-20,i=0;x<=500;x+=30,i++){d+=`L${x} ${y+(i%2?0:26)}`;e=`L${x} ${y+(i%2?0:26)+22}`+e}o+=fill(d+e+'Z',c2)}
 if(k==='zebra')for(let y=300,i=0;y<760;y+=44,i++)[-1,1].forEach(s=>o+=ink(at([[270,y-34],[cw+10,y-14],[cw*.6,y+(i%2?14:2)],[i%2?4:cw*.2,y+(i%2?16:34)]],s),32,c2,'in'));
 if(k==='snake')o=every(36,27,(x,y,i,j)=>fill(`M${x} ${y-24}L${x+18} ${y}L${x} ${y+24}L${x-18} ${y}Z`,(i*2+j)%5<2?c2:(i+j)%4?c1:L)+`<path d="M${x} ${y-24}L${x+18} ${y}L${x} ${y+24}L${x-18} ${y}Z" fill="none" stroke="${INK}" stroke-width="5"/>`,308);
 if(k==='hearts')o=every(66,46,(x,y)=>px(PXS.heart,x-21,y-18,c2));if(k==='skulls')o=every(72,54,(x,y)=>px(PXS.skull,x-21,y-18,c2));if(k==='bolts')o=every(60,52,(x,y)=>px(PXS.bolt,x-18,y-18,c2));
 if(k==='splat')[[70,350,24],[150,330,15],[196,392,27],[258,346,14],[300,420,30],[388,350,22],[430,430,26],[94,440,28],[176,490,18],[240,520,30],[350,520,22],[410,560,30],[60,560,26],[140,590,30],[290,610,26],[210,650,20],[370,660,26]].forEach(([x,y,z],i)=>{const c=[c2,'#ffffff',mix2(c2,c1,.35)][i%3];o+=`<circle cx="${x}" cy="${y}" r="${z}" fill="${c}"/>`+[[1.5,.3,.3],[-1.3,.8,.28],[.4,-1.5,.26],[-.7,-1.3,.34]].map(([a,b,q])=>`<circle cx="${x+a*z}" cy="${y+b*z}" r="${f1(Math.max(4,z*q))}" fill="${c}"/>`).join('')+bar(x-4,y,8,z*1.9,c)});
 if(k==='galaxy'){[[90,380,80],[330,350,90],[210,520,110],[420,560,90],[60,640,90]].forEach(([x,y,z],i)=>[1,.66,.34].forEach((q,j)=>o+=`<circle cx="${x}" cy="${y}" r="${f1(z*q)}" fill="${j===2?mix2(c2,'#ffffff',.3):c2}" opacity="${[.35,.45,.6][j]}"/>`));o+=every(66,38,(x,y,i,j)=>{const a=(i*23+j*17)%5*8;return (i+j)%3?bar(x+a,y+a%14,6,6,'#ffffff'):px(['.#.','###','.#.'],x+a,y,'#ffffff')})}
 if(k==='scales'){const f=(x,y)=>`<path d="M${x-24} ${y}a24 24 0 0 0 48 0Z" fill="${c2}" stroke="${INK}" stroke-width="5"/><path d="M${x-14} ${y+4}a16 14 0 0 0 12 13" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="6"/>`;for(let y=716,j=0;y>400;y-=26,j++)for(let x=(j%2)*24;x<=490;x+=48)o+=f(x,y)}
 if(k==='clay')[[160,470,20],[206,520,13],[250,452,11],[286,540,22],[320,480,12],[190,600,18],[250,610,12],[330,600,16],[140,550,12]].forEach(([x,y,z])=>o+=`<circle cx="${x}" cy="${y}" r="${z}" fill="${c2}"/><circle cx="${x+z}" cy="${y+z*.8}" r="${z*.4}" fill="${c2}"/>`);
 if(k==='sequins')o=every(36,18,(x,y,i,j)=>{const v=(i*7+j*5)%6;return bar(x-6,y,12,12,v===0?'#ffffff':v===1?c2:v<4?mix2(c1,'#ffffff',.34):L)},300);
 /* gold leaf set with little tiles, whorls and eyes, after a painter from Vienna */
 if(k==='gilded')o=every(54,54,(x,y,i,j)=>{const v=(i+j*4+i*j%3)%6,A=mix2(c1,'#ffffff',.45),j2=[COL.teal,COL.red,COL.green][(i+j)%3];
  return v===0?bar(x-18,y-24,18,42,c2)+bar(x,y-24,18,42,'#f4efe0')+bar(x-12,y-12,6,12,'#f4efe0')+bar(x+6,y,6,12,c2):v===1||v===4?px(['.####.','#....#','#.##.#','#.#..#','#.####','#.....','.####.'],x-18,y-18,v===1?INK:L):v===2?px(['.####.','######','######','######','######','.####.'],x-18,y-18,c2)+px(['.##.','####','####','.##.'],x-12,y-12,A)+px(['##','##'],x-6,y-6,j2):v===3?[0,1,2].map(n=>bar(x-18,y-22+n*15,12,9,A)+bar(x+2,y-22+n*15,12,9,n%2?j2:L)).join(''):px(['..#..','.###.','#####'],x-15,y-18,j2)+px(['..#..','.###.','#####'],x-15,y+3,c2)},322);
 if(k==='winks')o=every(66,46,(x,y,i,j)=>{const f=[COL.red,COL.blue,COL.gold,COL.green][(i*2+j*3+(j>>1))%4];return px(['.#####.','#######','#######','#######','#######','#######','.#####.'],x-21,y-21,INK)+px(['.###.','#####','#####','#####','.###.'],x-15,y-15,f)+px(['##','#.'],x-9,y-9,'#ffffff')},328);
 if(k==='brick'){for(let y=306,j=0;y<740;y+=36,j++){o+=bar(0,y,480,6,c2);for(let x=(j%2)*36+6;x<480;x+=72)o+=bar(x,y,6,36,c2)+((x*7+j*5)%4<1?bar(x+6,y+6,66,30,L,.55):(x+j)%5<1?bar(x+6,y+6,66,30,'#ffffff',.14):'')}}
 if(k==='cow')[[110,350,34,26],[196,420,30,34],[300,356,40,26],[374,440,34,40],[256,500,42,28],[130,520,32,40],[340,560,36,30],[200,610,44,30],[410,350,26,30],[90,440,24,20],[300,660,36,30],[400,630,30,30],[110,640,28,26]].forEach(([x,y,a,b])=>o+=`<path d="${P([[x-a,y-b*.3],[x-a*.4,y-b],[x+a*.5,y-b*.7],[x+a,y],[x+a*.6,y+b*.5],[x+a*.2,y+b],[x-a*.5,y+b*.6]],true)}" fill="${c2}"/>`);
 if(k==='cells')o=every(78,58,(x,y,i,j)=>{const a=(i*11+j*7)%3*8,z=20+(i*5+j*3)%3*5;return `<circle cx="${x+a}" cy="${y+a}" r="${z}" fill="${mix2(c2,'#ffffff',.25)}" stroke="${dark(c2,.55)}" stroke-width="7"/>`+bar(x+a-6,y+a-6,12,12,dark(c2,.6))},326);
 /* textures that come with a garment */
 if(k==='ref')for(let x=CX-27-54*5;x<520;x+=54)o+=bar(x,270,27,470,c2);
 if(k==='quilt')for(let y=314;y<760;y+=48)o+=bar(0,y-12,480,12,'#000000',.24)+bar(0,y,480,6,INK)+bar(0,y+6,480,6,'#ffffff',.36);
 if(k==='wraps')for(let y=254,i=0;y<770;y+=36,i++)for(let x=0,n=0;x<480;x+=60,n++){const d=6*[n%8<4?0:1,n<3?1:0,n<5?2:1,Math.abs(n-4)>2?1:0][i%4];o+=bar(x,y+d,60,6,INK)+bar(x,y+d+6,60,6,'#ffffff',.6)+(i%3===1?bar(x,y+d+18,60,6,c2,.5):'')}
 if(k==='net')for(let y=266,j=0;y<740;y+=6,j++)for(let x=0;x<480;x+=48){const q=j%8;[q,(8-q)%8].forEach(n=>o+=bar(x+n*6,y,6,6,c1))}
 if(k==='knit')for(let y=360,j=0;y<740;y+=96,j++){o+=bar(0,y,480,6,'#ffffff')+bar(0,y+42,480,6,'#ffffff');for(let x=0;x<480;x+=48)o+=px(j%2?['...#...','..###..','.#####.','..###..','.#####.']:['#..#..#','.#.#.#.','..###..','.#.#.#.','#..#..#'],x+3,y+8,c2);for(let x=0;x<480;x+=24)o+=bar(x+(j%2)*12,y+62,6,6,'#ffffff')+bar(x+12-(j%2)*12,y+74,6,6,c2)}
 if(k==='weave')for(let y=250,j=0;y<740;y+=12,j++)for(let x=(j%2)*12;x<480;x+=24)o+=bar(x,y,12,6,j%4<2?dark(c1,.24):mix2(c1,'#ffffff',.22));
 if(k==='furry')o=every(42,32,(x,y,i,j)=>{const a=(i*7+j*3)%5*4;return ink([[x-10+a,y-12],[x-6+a,y+6],[x+4+a,y+22]],15,dark(c1,.45),'in')+ink([[x+6+a,y-14],[x+11+a,y],[x+20+a,y+12]],11,mix2(c1,'#ffffff',.3),'in')},300);
 return o}
const mix2=(a,b,t)=>hex(mix(rgb(a),rgb(b),t));
/* hats: cut is how far down the hair is hidden; back goes behind the head; up: room for a tall one, in pixels; hup: how tall the hair is */
function hat(r,form,hup){const {k,c,sh,c2}=r.hat,L=q=>at(q),B=(p,f,i='',w=6)=>form(P(L(p),true),f,i,w),gl='rgba(255,255,255,.38)',G=COL.gold,sy=h=>[...h,...h.slice().reverse().filter(q=>q[0]).map(([x,y,k])=>[-x,y,k])];let front='',back='',cut=0,up=0,tuck=0;
 const dk=(x=34,f=sh)=>fill(P(L([[x,-140],[x+14,60],[x+20,130],[240,130],[240,-140]]),true),f),T=(p,w,f,t)=>ink(L(p),w,f,t),dot=(x,y,z,f,w=5)=>`<circle cx="${CX+x}" cy="${y}" r="${z}" fill="${f}" stroke="${INK}" stroke-width="${w}"/>`;
 const dome=(top,lo,x='')=>B([[-84,lo,1],[-82,56],[-46,top+8],[0,top],[46,top+8],[82,56],[84,lo,1],[40,lo-6],[0,lo-8],[-40,lo-6]],c,dk()+T([[-62,70],[-50,40],[-20,top+14]],11,gl)+x);
 /* a curved band round the head from y to y+h */
 const band=(y,h,f,w=88,x='',d=.45)=>B([[-w,y+8],[-w*.45,y],[0,y-2],[w*.45,y],[w,y+8],[w,y+h+8],[w*.45,y+h],[0,y+h-2],[-w*.45,y+h],[-w,y+h+8]],f,dk(40,dark(f,d))+T([[-w*.8,y+h*.35+5],[-w*.4,y+h*.3],[-10,y+h*.28]],6,gl)+x,5);
 /* a flat brim seen from just below: half as wide as w */
 const brim=(w,y,f,h=20,lift=0)=>B(sy([[0,y+h*.3],[w*.5,y+2],[w*.86,y-6-lift],[w,y+2-lift],[w*.9,y+h*.62-lift*.4],[w*.5,y+h],[0,y+h+3]]),f,fill(P(L([[14,y-60],[40,y+60],[260,y+60],[260,y-60]]),true),dark(f,.42))+T([[-w*.85,y+4-lift*.7],[-w*.5,y+9],[-10,y+h*.5]],6,gl));
 /* the bill of a cap: turned a little to the left, its near edge curving down over the brow */
 const peak=f=>B([[-78,84],[-30,76],[24,78],[62,92,1],[58,108],[20,112],[-30,116],[-76,126],[-112,140],[-126,132],[-116,108]],f,fill(P(L([[-140,146],[-110,126],[-60,112],[0,103],[80,98],[80,160],[-140,160]]),true),dark(f,.5))+T([[-108,116],[-72,94],[-24,86],[30,88]],9,gl)+T([[-116,126],[-74,108],[-24,98],[50,100]],5,dark(f,.3)));
 const H={
 headband:()=>{front=T([[74,94],[104,120],[112,164]],18)+T([[74,94],[104,120],[110,160]],9,sh)+T([[76,96],[94,130],[92,176]],16)+T([[76,96],[93,130],[92,170]],8,c)+band(76,24,c,84)},
 bandana:()=>{cut=84;front=B([[74,90],[104,100],[128,136],[120,146],[96,126],[80,110]],sh,'',5)+B([[74,92],[98,122],[104,170],[92,168],[80,130],[72,108]],c,'',5)+dome(22,102,[[-52,72],[-26,46],[-16,80],[10,60],[18,34],[46,52],[40,84],[62,76],[-62,92]].map(([x,y])=>`<path d="M${CX+x-7} ${y-3}h4v-4h6v4h4v6h-4v4h-6v-4h-4Z" fill="${c2}"/>`).join('')+T([[-82,90],[0,84],[82,90]],6))},
 cap:()=>{cut=84;up=1;front=B([[-80,98,1],[-82,56],[-64,20],[-34,2],[4,-4],[44,4],[72,26],[84,60],[82,98,1]],c,dk(38)+T([[-66,64],[-56,34],[-30,14]],11,gl)+T([[-6,0],[-58,40],[-72,96]],5)+T([[2,0],[40,34],[48,96]],5))+dot(2,-4,7,sh,4)
  +`<path transform="translate(${CX-16} 50) scale(.6)" d="${MK.star}" fill="${c2}" stroke="${INK}" stroke-width="9"/>`+peak(c)},
 backcap:()=>{cut=60;front=dome(18,94,T([[0,18],[0,50]],5)+T([[-22,24],[-48,56],[-54,88]],5)+T([[22,24],[48,56],[54,88]],5))+fill(P(L([[-32,96,1],[-26,66],[0,58],[26,66],[32,96,1]]),true),['none','bald'].includes(r.hair.k)?SKINS[r.skin][0]:r.hair.c)+T([[-34,96],[-26,64],[0,55],[26,64],[34,96]],7)+T([[-40,92],[0,86],[40,92]],17)+T([[-40,92],[0,86],[40,92]],10,c2)+dot(0,18,6,sh,4)},
 visor:()=>{front=band(70,24,c2,86)+B([[-80,92],[-40,84],[0,81],[40,84],[80,92],[110,122],[102,132],[50,122],[0,119],[-50,122],[-102,132],[-110,122]],c,fill(P(L([[20,60],[40,140],[200,140],[200,60]]),true),dark(c,.4))+T([[-90,114],[-40,100],[14,96]],9,gl))},
 beanie:()=>{cut=84;front=dome(10,96,[-56,-28,0,28,56].map(x=>T([[x*.5,14],[x,46],[x*1.15,86]],5)).join(''))+band(68,30,c2===c?sh:c,88,[-69,-45,-21,3,27,51,75].map(x=>fill(`M${CX+x-3} 56h6v56h-6Z`,INK,.5)).join(''))},
 bobble:()=>{cut=84;up=2;front=dome(14,96,[34,58].map((y,i)=>[-3,-2,-1,0,1,2,3].map(j=>fill(`M${CX+j*24-6+(i%2)*12} ${y}h12v12h-12Z`,c2)).join('')).join(''))+band(68,30,c2,88,[-69,-45,-21,3,27,51,75].map(x=>fill(`M${CX+x-3} 56h6v56h-6Z`,INK,.5)).join(''))+dot(0,10,21,c2)+T([[-12,12],[-8,0],[2,-4]],7,gl)+T([[4,20],[12,12],[12,2]],6)},
 bucket:()=>{cut=80;front=B(sy([[0,18],[52,22],[66,34],[76,78,1],[0,82]]),c,dk(30)+T([[-58,70],[-52,40],[-36,30]],11,gl)+T([[-64,38],[0,32],[64,38]],5))+B(sy([[0,72],[74,74,1],[112,116],[60,112],[0,110]]),c,dk(26)+T([[-78,82],[-90,104]],8,gl)+T([[-100,108],[-50,98],[0,96],[50,98],[100,108]],4)+T([[-86,94],[-44,86],[0,84],[44,86],[86,94]],4))},
 beret:()=>{cut=78;front=T([[26,14],[32,2],[38,0]],12)+B([[-82,96],[-92,72],[-72,40],[-20,18],[50,12],[104,28],[122,58],[96,78],[50,82],[0,84],[-44,88]],c,fill(P(L([[30,0],[60,60],[40,100],[200,100],[200,0]]),true),sh)+T([[-68,68],[-40,42],[10,28]],12,gl)+T([[20,28],[70,40],[98,64]],6))+T([[-84,94],[-30,87],[30,83],[82,82]],16)+T([[-82,93],[-30,86],[30,82],[80,81]],7,c2)},
 cowboy:()=>{cut=84;up=5;front=B([[-72,90,1],[-72,40],[-64,-4],[-44,-30],[-20,-26],[0,-10],[20,-26],[44,-30],[64,-4],[72,40],[72,90,1]],c,dk(22)+T([[-58,54],[-54,10],[-38,-14]],12,gl)+T([[0,-8],[-6,14],[-2,36]],10)+T([[-36,-24],[-30,4],[-34,24]],6)+T([[36,-24],[30,4],[36,28]],7))+B([[-73,48,1],[0,56],[73,48,1],[73,78,1],[0,86],[-73,78,1]],c2,dk(24,dark(c2,.4)),5)+B([[-14,54,1],[14,54,1],[14,80,1],[-14,80,1]],G,fill(P(L([[-5,62,1],[5,62,1],[5,72,1],[-5,72,1]]),true),INK),4)
  +B([[-172,28],[-160,26],[-138,48],[-104,64],[-60,74],[0,78],[60,74],[104,64],[138,48],[160,26],[172,28],[176,46],[158,82],[118,104],[60,112],[0,114],[-60,112],[-118,104],[-158,82],[-176,46]],c,fill(P(L([[14,60],[26,130],[220,130],[220,10]]),true),sh)+T([[-162,44],[-134,70],[-70,88],[-10,92]],9,gl)+T([[-150,82],[-70,104],[0,107],[70,104],[150,82]],5,dark(c,.5)))},
 fedora:()=>{cut=84;front=B([[-70,88,1],[-68,40],[-52,14],[-22,18],[0,30],[22,14],[54,10],[70,38],[72,88,1]],c,dk(24)+T([[-56,58],[-48,30],[-30,26]],10,gl)+T([[2,30],[-8,44],[-10,58]],7))+B([[-72,60,1],[0,66],[73,58,1],[74,86,1],[0,92],[-73,88,1]],c2,dk(24,dark(c2,.4))+T([[46,64],[52,76],[46,90]],7),4)+brim(118,84,c,18,-4)},
 bowler:()=>{cut=84;front=B(sy([[0,8],[46,14],[72,44],[76,88,1],[0,92]]),c,dk(26)+T([[-58,64],[-50,34],[-24,20]],12,gl))+B(sy([[0,70],[76,66,1],[77,84,1],[0,90]]),c2,dk(26,dark(c2,.4)),4)+brim(104,82,c,18,8)},
 tophat:()=>{cut=84;up=7;front=B([[-74,-24],[-40,-32],[0,-34],[40,-32],[74,-24],[66,20],[70,88,1],[0,94],[-70,88,1],[-66,20]],c,dk(28)+T([[-56,70],[-54,20],[-60,-10]],12,gl))+B([[-70,54,1],[0,60],[70,54,1],[71,86,1],[0,92],[-71,86,1]],c2,dk(28,dark(c2,.4)),4)+brim(112,84,c,18,6)},
 sombrero:()=>{cut=84;up=4;front=B(sy([[0,-18],[26,-12],[46,30],[66,86,1],[0,92]]),c,dk(12)+T([[-46,66],[-32,26],[-18,2]],10,gl)+T([[-34,20],[0,26],[34,20]],6,c2))+B(sy([[0,64],[60,60,1],[67,82,1],[0,88]]),c2,dk(18,dark(c2,.4)),4)+B([[-196,70],[-180,96],[-110,110],[0,116],[110,110],[180,96],[196,70],[184,60],[120,82],[66,88],[0,92],[-66,88],[-120,82],[-184,60]],c,fill(P(L([[10,60],[30,130],[230,130],[230,40]]),true),sh)+T([[-184,78],[-110,100],[0,106],[110,100],[184,78]],8,c2)+T([[-176,72],[-110,88]],6,gl))+[-150,-90,-30,30,90,150].map(x=>dot(x,x*x>12000?106:x*x>2000?116:120,7,c2,4)).join('')},
 pirate:()=>{cut=84;up=4;const h=[[0,-36],[42,-28],[76,2],[106,32],[150,40,1],[132,78],[92,96],[46,88],[0,84]];front=B(sy(h),c,dk(30)+T([[-104,58],[-76,34],[-40,4]],11,gl)+T([[-140,46],[-106,44],[-74,16],[-40,-14],[0,-22],[40,-14],[74,16],[106,44],[140,46]],11,c2))+`<path transform="translate(${CX} 34) scale(.64)" d="${MK.skull}" fill="#f4f1ea" stroke="${INK}" stroke-width="7" fill-rule="evenodd"/>`+T([[-34,70],[0,60],[34,70]],8,'#f4f1ea')},
 wizard:()=>{cut=84;up=9;front=B([[-74,88,1],[-54,40],[-30,-10],[-6,-40],[34,-50],[62,-34,1],[34,-26],[36,8],[56,46],[76,88,1],[0,94]],c,dk(8)+T([[-54,70],[-34,20],[-10,-18]],11,gl)+T([[-20,-8],[8,0],[34,-10]],6)+[[-24,56,.3],[22,30,.24],[36,66,.26]].map(([x,y,z])=>`<path transform="translate(${CX+x} ${y}) scale(${z})" d="${MK.star}" fill="${c2}"/>`).join(''))+B(sy([[0,70],[72,66,1],[76,86,1],[0,92]]),c2,dk(24,dark(c2,.4)),4)+brim(134,84,c,20,-6)},
 santa:()=>{cut=84;front=B([[-82,90,1],[-78,44],[-40,10],[10,4],[70,20],[108,62],[116,118],[96,122],[84,86],[60,72],[84,92,1],[0,88]],c,fill(P(L([[30,0],[56,60],[70,130],[200,130],[200,-20]]),true),sh)+T([[-62,62],[-40,30],[0,16]],12,gl)+T([[26,30],[60,48],[80,80]],7))+dot(108,132,19,'#f6f4fa')+T([[98,132],[102,122],[110,120]],6,'#ffffff')+B([[-92,78],[-70,70],[-46,72],[-24,64],[0,68],[24,64],[46,72],[70,70],[92,78],[94,104],[70,108],[46,102],[24,104],[0,98],[-24,104],[-46,102],[-70,108],[-94,104]],'#f6f4fa',fill(P(L([[36,50],[50,120],[200,120],[200,50]]),true),'#a9aec2'))},
 party:()=>{up=8+Math.max(0,hup-3);const y=-hup*3;front=B([[-46,58+y],[0,66+y],[46,58+y],[6,-46+y,1],[-6,-46+y,1]],c,fill(P(L([[4,-60+y],[14,70+y],[90,70+y],[90,-60+y]]),true),sh)+T([[-40,44+y],[0,30+y],[24,8+y]],10,c2)+T([[-24,6+y],[0,-8+y],[14,-22+y]],9,c2)+T([[-10,62+y],[24,52+y],[44,36+y]],9,c2),5)+dot(0,-46+y,14,c2)+T([[-46,60+y],[-74,120],[-70,190]],4)+T([[46,60+y],[74,120],[70,190]],4)},
 chef:()=>{cut=84;up=6;front=B([[-70,74],[-100,44],[-88,6],[-58,-4],[-40,-26],[0,-30],[40,-26],[58,-4],[88,6],[100,44],[70,74],[0,80]],'#f4f2f8',fill(P(L([[30,-40],[50,20],[44,90],[200,90],[200,-40]]),true),'#a9aec2')+T([[-80,40],[-72,16],[-52,10]],10,'#ffffff')+[-34,0,34].map(x=>T([[x*1.1,0],[x*.8,34],[x,72]],6)).join(''))+band(66,32,c===COL.white?'#d9dbe6':c,78)},
 peaked:()=>{cut=84;front=B([[-108,46],[-84,18],[-30,2],[30,2],[84,18],[108,46],[80,62],[0,66],[-80,62]],c,fill(P(L([[30,-20],[46,80],[200,80],[200,-20]]),true),sh)+T([[-88,42],[-60,24],[-16,14]],10,gl))+B(sy([[0,56],[80,54,1],[82,80,1],[0,82]]),c2,dk(30,dark(c2,.42)),5)+B(sy([[0,78],[80,76],[90,98],[50,108],[0,112]]),'#23232c',T([[-70,92],[-40,98],[0,100]],7,'#8a8d9c'))+`<path transform="translate(${CX} 44) scale(.52)" d="${MK.star}" fill="${G}" stroke="${INK}" stroke-width="9"/>`},
 /* tartan, for a hatter */
 plaidhat:()=>{cut=84;up=10;const T1=dark(c,.4),T2=mix2(c,'#ffffff',.16);front=B([[-80,-40],[-42,-50],[0,-52],[42,-50],[80,-40],[70,14],[70,88,1],[0,94],[-70,88,1],[-70,14]],c,[-58,-10,38].map(x=>fill(`M${CX+x} -80h18v190h-18Z`,T1)).join('')+[-28,20].map(y=>fill(`M0 ${y}h480v18h-480Z`,T1)).join('')+[-40,8,56].map(x=>fill(`M${CX+x-6} -80h6v190h-6Z`,c2)).join('')+[-6,42].map(y=>fill(`M0 ${y}h480v6h-480Z`,c2)).join('')+T([[-62,-20],[-58,30]],9,T2)+dk(46,dark(c,.62)))+B([[-72,56,1],[0,62],[72,56,1],[73,86,1],[0,92],[-73,86,1]],'#6a35d8',dk(28,'#43207a'),4)+B([[34,64,1],[78,30,1],[88,74,1],[50,88,1]],'#f2ead2','',4)+T([[58,56],[60,74]],7)+brim(116,84,c,18,8)},
 /* a stovepipe burning down like a candle: a wick in its crown, wax run over its sides and brim */
 candlehat:()=>{cut=84;up=20;const W0='#f3e2ac',W1='#c9a862',run=(x,y,l,w=9)=>B([[x-w,y,1],[x+w,y,1],[x+w,y+l],[x,y+l+13],[x-w,y+l]],x>20?W1:W0,x>20?'':T([[x-3,y],[x-3,y+l-4]],6,'#fffbe2'),5);front=T([[0,-32],[0,-58]],12)+B([[0,-118,1],[17,-88],[18,-66],[0,-52],[-18,-66],[-15,-86]],'#ff9a24',B([[0,-92],[9,-72],[0,-58],[-9,-72]],'#ffe98a','',0),5)
  +B([[-72,-22],[-40,-30],[0,-32],[40,-30],[72,-22],[66,20],[70,88,1],[0,94],[-70,88,1],[-66,20]],c,dk(28)+T([[-56,70],[-54,20],[-58,-4]],12,gl))+B([[-70,54,1],[0,60],[70,54,1],[71,86,1],[0,92],[-71,86,1]],c2,dk(28,dark(c2,.4)),4)+brim(112,84,c,18,6)
  +run(-54,-16,40)+run(-16,-14,22)+run(18,-14,58)+run(56,-16,26)+B(sy([[0,-42],[44,-40],[74,-26],[72,-8],[40,-2],[0,0]]),W0,dk(24,W1)+T([[-56,-22],[-20,-30]],8,'#fffbe2'),5)},
 /* a bubble of glass in a white frame, worn over the whole head */
 astro:()=>{up=5;tuck='round';const C=(z,f,w,o='none')=>`<circle cx="${CX}" cy="158" r="${z}" fill="${o}" stroke="${f}" stroke-width="${w}"/>`;back=C(136,INK,20,'#7fa6c8')+`<path d="M${CX+30} 30A130 130 0 0 1 ${CX+30} 288Z" fill="#5f86ab"/>`;
  front=C(136,INK,34)+C(136,c,22)+`<path d="M${CX+50} ${158+126}A136 136 0 0 0 ${CX+50} ${158-126}" fill="none" stroke="${mix2(c,'#6a6f8e',.45)}" stroke-width="22"/>`+[-1,1].map(s=>B([[s*128,130,1],[s*158,136,1],[s*158,186,1],[s*128,192,1]],s<0?c2:dark(c2,.3),'',6)).join('')+T([[-100,122],[-84,86],[-56,62]],13,'#ffffff')+T([[-106,150],[-105,140]],12,'#ffffff')},
 crown:()=>{cut=52;up=5;front=B([[-82,94,1],[-94,14,1],[-52,48],[-46,-2,1],[-16,42],[0,-14,1],[16,42],[46,-2,1],[52,48],[94,14,1],[82,94,1],[0,90]],c,dk(28)+T([[-76,76],[-78,46],[-86,28]],9,gl))+band(76,20,c,85)+[[-94,14],[-46,-2],[0,-14],[46,-2],[94,14]].map(([x,y])=>dot(x,y,9,c2,4)).join('')+[-54,0,54].map((x,i)=>B([[x,76,1],[x+10,86,1],[x,97,1],[x-10,86,1]],i===1?c2:'#eceaf0','',4)).join('')},
 tiara:()=>{up=2;const m='#e8ebf4',md='#8f96ac',gem=c===COL.white||c===COL.grey?c2:c,j=(x,y,z,f=gem)=>`<path d="M${CX+x} ${y-z*1.3}L${CX+x+z} ${y}L${CX+x} ${y+z*1.3}L${CX+x-z} ${y}Z" fill="${x>30?dark(f,.3):f}" stroke="${INK}" stroke-width="5"/>`;
  front=B([[-88,112,1],[-86,78],[-74,56,1],[-62,72],[-50,30,1],[-34,56],[-20,14],[0,-14,1],[20,14],[34,56],[50,30,1],[62,72],[74,56,1],[86,78],[88,112,1],[46,98],[0,94],[-46,98]],m,dk(30,md)+[-1,1].map(s=>fill(P(at([[26,86],[36,70],[50,54],[58,78],[42,82]],s),true),INK)).join('')+fill(P(L([[-20,80],[-20,46],[0,14],[20,46],[20,80],[0,76]]),true),INK)+T([[-84,100],[-44,88],[0,84],[44,88],[84,100]],5,'#5d637a')+T([[-80,92],[-40,78]],6,'#ffffff'),6)
  +j(0,48,13)+[[-50,28],[50,28],[0,-14]].map(([x,y])=>dot(x,y,8,'#ffffff',4)).join('')+[[-74,58],[74,58]].map(([x,y])=>dot(x,y,7,gem,4)).join('')+j(-64,92,8)+j(-33,88,8)+j(33,88,8)+j(64,92,8)},
 viking:()=>{cut=84;up=4;front=[-1,1].map(s=>form(P(at([[72,72],[104,66],[122,40],[124,4],[116,-22,1],[140,2],[150,40],[136,78],[104,98],[76,96]],s),true),s<0?'#efe4c8':'#a8977a',ink(at([[94,80],[122,66],[134,32]],s),8,s<0?'#ffffff':'#cbbb9c')+ink(at([[84,68],[92,96]],s),6),6)).join('')+dome(12,96,T([[0,12],[0,50],[0,90]],20)+T([[0,12],[0,50],[0,90]],11,c2))+band(72,24,c2,88,[-66,-36,36,66].map(x=>dot(x,86,5,'#eceaf0',3)).join(''))+B([[-10,90,1],[10,90,1],[8,142],[0,150],[-8,142]],c2,fill(P(L([[2,80],[2,160],[30,160],[30,80]]),true),dark(c2,.4)),5)},
 spartan:()=>{cut=90;tuck=104;up=6;front=B([[-40,44],[-66,18],[-60,-10],[-36,-28],[0,-34],[36,-28],[60,-10],[66,18],[40,44]],c2,fill(P(L([[14,-50],[18,50],[90,50],[90,-50]]),true),dark(c2,.42))+[-48,-32,-16,0,16,32,48].map(x=>T([[x*1.1,-24],[x*.9,4],[x*.6,38]],5)).join(''))+dome(16,98,T([[0,16],[0,90]],7))+[1,-1].map(s=>form(P(at([[58,94,1],[88,86,1],[92,150],[86,210],[58,250,1],[42,226],[62,190],[62,140]],s),true),s<0?c:sh,ink(at([[80,104],[84,150],[74,210]],s),8,s<0?gl:'rgba(0,0,0,.3)'),6)).join('')+band(80,20,c,88)+B([[-11,92,1],[11,92,1],[8,190],[0,200],[-8,190]],c,fill(P(L([[2,80],[2,210],[40,210],[40,80]]),true),sh),5)},
 kabuto:()=>{cut=86;up=2;back=[-1,1].map(s=>form(P(at([[60,70,1],[112,104],[140,200,1],[84,220,1],[64,150]],s),true),s<0?c:sh,[116,146,176].map(y=>ink(at([[60,y+6],[100,y],[144,y-8]],s),8,c2)).join(''))).join('');
  front=dome(24,94,[-60,-30,0,30,60].map(x=>T([[x*.4,28],[x*.9,56],[x,88]],6)).join(''))+B([[-92,84],[-40,76],[0,74],[40,76],[92,84],[100,108,1],[44,98],[0,96],[-44,98],[-100,108,1]],sh,T([[-84,92],[0,83],[84,92]],7,c2))+B([[0,86],[-26,74],[-56,44],[-72,-4,1],[-36,38],[0,56],[36,38],[72,-4,1],[56,44],[26,74]],c2,fill(P(L([[8,30],[8,90],[90,90],[90,-20]]),true),dark(c2,.35))+T([[-60,22],[-40,48],[-14,64]],7,'rgba(255,255,255,.55)'))+dot(0,72,12,c2)},
 hardhat:()=>{cut=84;front=dome(8,92,T([[-24,14],[-30,46],[-30,84]],7)+T([[24,14],[30,46],[30,84]],7))+B([[-12,6],[0,2],[12,6],[14,84],[-14,84]],c,fill(P(L([[4,0],[4,90],[40,90],[40,0]]),true),sh)+T([[-5,14],[-6,70]],7,gl),5)+B(sy([[0,80],[84,82],[104,98],[60,106],[0,112]]),c,dk(26)+T([[-88,96],[-40,98],[0,100]],7,gl))+B([[-22,46,1],[22,46,1],[20,72,1],[-20,72,1]],c2,'',4)},
 horns:()=>{up=2;front=[-1,1].map(s=>form(P(at([[36,72],[44,46],[70,36],[96,30],[112,4],[112,-22,1],[136,4],[140,42],[120,76],[86,94],[52,92]],s),true),s<0?c:sh,ink(at([[58,60],[92,52],[120,20]],s),9,s<0?gl:'rgba(255,255,255,.14)')+[[62,40,72,92],[88,34,102,86],[108,14,134,50]].map(([a,b,x,y])=>ink(at([[a,b],[(a+x)/2+4,(b+y)/2],[x,y]],s),5)).join(''),6)).join('')},
 /* Seat each ear at the temple. A tall central hairstyle can leave the sides of the scalp bare. */
 ears:()=>{up=3;front=[-1,1].map(s=>form(P(at([[29,69],[39,39],[78,0,1],[94,40],[88,83],[60,87]],s),true),s<0?c:sh,fill(P(at([[47,64],[57,40],[76,22,1],[82,46],[76,71]],s),true),s<0?c2:dark(c2,.2)),6)).join('')},
 bunny:()=>{up=8+hup;const y=-hup*5;front=form(P(L([[-60,58+y],[-74,10+y],[-66,-40+y],[-48,-54+y],[-32,-38+y],[-24,10+y],[-22,54+y]]),true),c,fill(P(L([[-50,50+y],[-58,10+y],[-54,-26+y],[-47,-34+y],[-40,-20+y],[-36,14+y],[-36,50+y]]),true),c2)+T([[-66,10+y],[-60,-34+y]],6,gl))+form(P(L([[22,54+y],[26,14+y],[40,-22+y],[62,-42+y],[96,-30+y,1],[104,-2+y],[88,-4+y],[74,-6+y],[64,20+y],[60,58+y]]),true),sh,fill(P(L([[36,50+y],[40,14+y],[52,-12+y],[64,-18+y],[56,14+y],[50,52+y]]),true),dark(c2,.3))+T([[62,-20+y],[78,-12+y],[96,-10+y]],7))+T([[-86,96],[-70,58+y],[0,44+y],[70,58+y],[86,96]],13)+T([[-84,94],[-70,60+y],[0,46+y],[70,60+y],[84,94]],6,c)},
 halo:()=>{up=5+hup;const y=-4-hup*6,p=`cx="${CX}" cy="${y}" rx="66" ry="15" fill="none"`;front=`<ellipse ${p} stroke="${INK}" stroke-width="22"/><ellipse ${p} stroke="${c}" stroke-width="11"/>`+T([[-62,y],[-40,y-10],[0,y-14]],7,'rgba(255,255,255,.8)')},
 flowers:()=>{const lf=(x,y,a,f='#3c9a4a')=>{const C=Math.cos(a),D=Math.sin(a),q=(u,v,k)=>[x+C*u-D*v,y+D*u+C*v,k];return form(P(L([q(0,-8),q(18,-11),q(36,0,1),q(18,11),q(0,8)]),true),f,ink(L([q(2,0),q(26,0)]),5,'#1f5c2c'),5)};
  /* blooms drawn pixel by pixel: l lit, p petal, d shaded, k a fold, g the gold middle */
  const bl=(x,y,big,f)=>{const m=big?['.ll..pp.','lpppkppp','lppkkppd','..kggk..','..kggk..','pppkkpdd','pppkpddd','.pp..dd.']:['.lp..','lpkpp','.kgk.','ppkpd','..dd.'],X=Math.round((CX+x)/6-m[0].length/2)*6,Y=Math.round(y/6-m.length/2)*6,d=x>40?dark(f,.28):f,C={l:mix2(d,'#ffffff',.5),p:d,d:dark(d,.25),k:dark(d,.5),g:c===G||c2===G?COL.brown:G};let a='',o='';
   m.forEach((q,j)=>[...q].forEach((v,i)=>{if(v==='.')return;const h=`M${X+i*6} ${Y+j*6}`;a+=`<path d="M${X+i*6-6} ${Y+j*6}h6v-6h6v6h6v6h-6v6h-6v-6h-6Z" fill="${INK}"/>`;o+=`<path d="${h}h6v6h-6Z" fill="${C[v]}"/>`}));return a+o};
  const w=f=>f===COL.black?COL.white:mix2(f,'#ffffff',[COL.navy,COL.purple,COL.blue,COL.brown].includes(f)?.3:.08);up=1;front=T([[-90,114],[-50,84],[0,74],[50,84],[90,114]],20)+T([[-90,114],[-50,84],[0,74],[50,84],[90,114]],12,'#2f7d3b')+[[-66,78,-2.2],[-40,62,-1.2],[-20,60,-2],[24,62,-1.1],[44,64,-1.9],[70,80,-.9],[-88,112,1.9],[88,112,1.3],[-24,96,.8],[26,96,2.3]].map(q=>lf(...q)).join('')+bl(-84,102,0,w(c2))+bl(84,102,0,w(c2))+bl(-50,82,1,w(c))+bl(50,82,1,w(c))+bl(0,68,1,w(c2))},
 mouse:()=>{up=9+hup;const y=-hup*3;front=T([[-86,110],[-74,62+y],[-34,30+y],[0,24+y],[34,30+y],[74,62+y],[86,110]],20)+T([[-86,110],[-74,62+y],[-34,30+y],[0,24+y],[34,30+y],[74,62+y],[86,110]],10,c)+[-1,1].map(s=>`<circle cx="${CX+s*82}" cy="${6+y}" r="46" fill="${s<0?c:sh}" stroke="${INK}" stroke-width="6"/><circle cx="${CX+s*82}" cy="${10+y}" r="27" fill="${s<0?c2:dark(c2,.2)}"/>`+ink(at([[116,-6+y],[104,-26+y],[84,-34+y]],s),8,s<0?gl:'rgba(255,255,255,.12)')).join('')},
 dogears:()=>{up=1+hup;const y=-hup*3;front=[1,-1].map(s=>form(P(at([[42,38+y],[70,16+y],[110,26+y],[142,66],[154,120],[146,168],[124,188],[102,176],[92,140],[88,104],[70,76]],s),true),s<0?c:sh,fill(P(at([[112,84],[130,104],[136,140],[126,166],[112,160],[106,124]],s),true),s<0?c2:dark(c2,.3))+ink(at([[64,40+y],[96,42+y],[122,70]],s),9,s<0?gl:'rgba(255,255,255,.12)'),6)).join('')},
 laurel:()=>{up=1;const lf=(x,y,a,f)=>{const C=Math.cos(a),D=Math.sin(a),q=(u,v,k)=>[x+C*u-D*v,y+D*u+C*v,k];return form(P(L([q(0,-6),q(18,-13),q(42,0,1),q(18,13),q(0,6)]),true),f,ink(L([q(2,0),q(30,0)]),5,'#17602a'),5)};front=T([[-88,128],[-74,84],[-34,66],[0,64],[34,66],[74,84],[88,128]],12,'#17602a')+[1,-1].map(s=>[[90,134,-.7],[92,108,-1],[84,86,-1.2],[64,72,-1.6],[42,66,-1.9],[20,64,-2.2],[96,130,.5],[84,100,.1],[60,82,-.2],[34,76,-.3]].map(([x,y,a],i)=>lf(s*x,y,s>0?a:Math.PI-a,s<0?(i%2?'#38b04c':'#4fc25f'):(i%2?'#23783a':'#2c8f45'))).join('')).join('')},
 bow:()=>{const y=-hup*3;front=form(P(L([[34,44+y],[6,14+y],[-8,22+y],[-6,62+y],[4,72+y],[34,56+y]]),true),c,T([[4,34+y],[16,44+y],[28,50+y]],7)+T([[0,28+y],[8,24+y]],7,gl))+form(P(L([[50,44+y],[78,10+y],[94,20+y],[96,60+y],[84,70+y],[50,56+y]]),true),sh,T([[84,32+y],[70,44+y],[58,50+y]],7))+B([[32,38+y],[52,38+y],[54,62+y],[30,62+y]],c2,'',5)},
 phones:()=>{const y=-hup*5;up=Math.max(0,hup-1);front=T([[-94,140],[-92,60+y*.5],[-50,14+y],[0,4+y],[50,14+y],[92,60+y*.5],[94,140]],24)+`<path d="${P(L([[-92,136],[-90,60+y*.5],[-50,17+y],[0,8+y],[50,17+y],[90,60+y*.5],[92,136]]))}" fill="none" stroke="${INK}" stroke-width="20"/><path d="${P(L([[-92,136],[-90,60+y*.5],[-50,17+y],[0,8+y],[50,17+y],[90,60+y*.5],[92,136]]))}" fill="none" stroke="${c}" stroke-width="10"/>`+[1,-1].map(s=>form(P(at([[72,118],[98,112],[114,130],[116,176],[100,196],[74,190]],s),true),s<0?c:sh,ink(at([[106,134],[108,168]],s),8,s<0?gl:'rgba(255,255,255,.12)')+ink(at([[84,116],[82,150],[86,192]],s),7)+`<circle cx="${CX+s*101}" cy="154" r="8" fill="${c2}"/>`,6)).join('')},
 jester:()=>{cut=84;up=3;front=form(P(L([[-84,96,1],[-80,50],[-56,14],[-96,-2],[-128,16],[-140,58],[-122,60],[-104,44],[-96,70]]),true),c,T([[-70,44],[-90,18],[-122,30]],10,gl))+form(P(L([[84,96,1],[80,50],[56,14],[96,-2],[128,16],[140,58],[122,60],[104,44],[96,70]]),true),dark(c2,.42),T([[84,24],[104,14],[124,32]],7,c2))+B([[-82,94,1],[-74,42],[-30,6],[0,-10],[30,6],[74,42],[82,94,1],[0,88]],c,fill(P(L([[0,-30],[0,100],[200,100],[200,-30]]),true),dark(c2,.2))+T([[-58,66],[-46,36],[-20,16]],11,gl)+T([[0,-14],[0,90]],6))+dot(-132,68,12,G)+dot(132,68,12,dark(G,.3))+dot(0,-8,12,G)+B([[-90,80],[0,70],[90,80],[72,112,1],[54,94],[34,114,1],[14,92],[-8,114,1],[-28,92],[-50,112,1],[-64,96],[-84,110,1]],c2,dk(34,dark(c2,.42)))},
 flatcap:()=>{cut=78;front=B([[-90,96],[-106,74],[-92,50],[-40,36],[30,30],[84,40],[108,66],[96,96],[0,88]],c,dk(34)+T([[-90,72],[-66,54],[-20,46]],10,gl)+T([[0,34],[-34,56],[-52,90]],6,dark(c,.4))+T([[4,34],[38,54],[58,88]],6,dark(c,.6)))+B([[-13,34,1],[13,33,1],[11,24],[-11,24]],c,'',5)+B(sy([[0,86],[58,86],[100,98,1],[88,120],[46,128],[0,130]]),dark(c,.28),dk(20,dark(c,.62))+T([[-84,106],[-34,100],[10,100]],7,gl))},
 porkpie:()=>{cut=84;const [S,SH,HI]=SKINS[r.skin];/* a pig's ears come out from under it */front=(r.ns==='snout'?[1,-1].map(s=>form(P(at([[60,84],[84,44],[128,30,1],[140,70],[120,108],[86,116]],s),true),s<0?S:SH,fill(P(at([[82,84],[98,58],[122,50,1],[124,76],[106,98]],s),true),s<0?SH:dark(SH,.3))+(s<0?ink(at([[74,72],[92,50],[116,40]],s),8,HI):''),6)).join(''):'')+B(sy([[0,28],[50,24],[70,32,1],[70,88,1],[0,92]]),c,dk(26)+T([[-60,38],[0,44],[60,38]],6)+T([[-58,70],[-58,48]],11,gl))+B(sy([[0,64],[70,62,1],[72,86,1],[0,90]]),c2,dk(26,dark(c2,.4)),4)+brim(106,82,c,17,8)},
 habit:()=>{cut=60;tuck=100;up=k==='habitears'?6:1;back=form(P(L(sy([[0,6],[78,20],[124,90],[136,220],[164,400,1],[0,400]])),true),dark(c,.5),'',6);const W='#f4f2f8',WD='#b4b8cc',h=r.hair,Y=-18;
  const both1=(outer,inner,f,i)=>B([...outer,...inner.slice().reverse(),...inner.slice(1).map(([x,y,z])=>[-x,y,z]),...outer.slice(1).reverse().map(([x,y,z])=>[-x,y,z])],f,i);
  front=(k==='habitears'?[-1,1].map(s=>form(P(at([[16,54+Y],[36,20+Y],[84,-18+Y,1],[100,34+Y],[96,84+Y],[56,70+Y]],s),true),s<0?h.c:h.sh,fill(P(at([[44,54+Y],[54,28+Y],[78,6+Y,1],[86,40+Y],[82,66+Y]],s),true),'#ef8fa6'),6)).join(''):'')
   +B([[-84,268],[-40,296],[0,304],[40,296],[84,268],[120,344],[60,372],[0,380],[-60,372],[-120,344]],W,fill(P(L([[24,250],[30,390],[160,390],[160,250]]),true),WD)+T([[-80,300],[-70,346]],7,'#ffffff')+T([[-30,316],[0,322],[30,316]],6,WD))
   +both1([[0,34],[56,42],[92,84],[102,160],[98,250],[86,310]],[[0,68],[40,74],[70,100],[80,152],[78,232],[62,300]],W,fill(P(L([[40,20],[60,120],[60,330],[160,330],[160,20]]),true),WD))
   +both1([[0,2],[62,12],[108,64],[124,150],[130,250],[158,376,1]],[[0,46],[52,54],[84,92],[96,160],[96,260],[108,376,1]],c,fill(P(L([[30,-10],[76,60],[90,380],[220,380],[220,-10]]),true),sh)+T([[-104,190],[-104,110],[-72,44],[-20,18]],10,gl)+T([[-134,350],[-116,260],[-112,200]],8,gl))},
 habitears:()=>H.habit(),
 /* the creatures: on the head, or on the hair when there's plenty of it */
 antennae:()=>{up=10+hup;const y=-hup*4;front=[-1,1].map(s=>{const p=[[26,66+y],[34,20+y],[56,-10+y],[80,-26+y]];return ink(at([p[0],...p],s),22)+ink(at([p[0],...p],s),12,s<0?c:sh)+`<circle cx="${CX+s*84}" cy="${-32+y}" r="19" fill="${s<0?c2:dark(c2,.3)}" stroke="${INK}" stroke-width="6"/>`+ink(at([[s<0?92:76,-34+y],[s<0?86:80,-42+y]],s),8,'rgba(255,255,255,.6)')}).join('')},
 eyestalks:()=>{up=12+hup;const y=-hup*4;front=[-1,1].map(s=>form(P(at([[22,74+y],[34,20+y],[40,-16+y],[72,-16+y],[70,24+y],[66,78+y]],s),true),s<0?c:sh,[54,30,6].map(j=>ink(at([[24,j+y],[72,j+4+y]],s),6,dark(c,.6))).join('')+ink(at([[34,60+y],[44,10+y]],s),8,s<0?gl:'rgba(255,255,255,.1)'),6)+`<circle cx="${CX+s*56}" cy="${-34+y}" r="30" fill="${s<0?'#f8f5ea':'#cfccc4'}" stroke="${INK}" stroke-width="6"/><circle cx="${CX+s*56+4}" cy="${-32+y}" r="14" fill="${INK}"/><circle cx="${CX+s*56-1}" cy="${-38+y}" r="5" fill="#ffffff"/>`).join('')},
 antlers:()=>{up=15+hup;const y=-hup*4,l=[[[34,66+y],[62,40+y],[104,30+y],[134,-2+y],[138,-46+y],[120,-78+y]],[[64,38+y],[66,10+y],[56,-20+y]],[[104,28+y],[104,-8+y],[90,-42+y]],[[132,6+y],[156,-10+y],[166,-34+y]]],N=[COL.red,G,COL.teal,COL.lime];front=[-1,1].map(s=>l.map(q=>ink(at([q[0],...q,q[q.length-1]],s),25)).join('')+l.map(q=>ink(at([q[0],...q,q[q.length-1]],s),14,mix2(s<0?c:sh,'#ffffff',s<0?.22:.08))).join('')+[[84,46],[122,36],[148,8],[134,-34]].map(([a,b],i)=>`<circle cx="${CX+s*a}" cy="${b+y}" r="13" fill="${N[(i+(s>0?2:0))%4]}" stroke="${INK}" stroke-width="5"/>`).join('')).join('')},
 crest:()=>{up=7;front=B(sy([[0,-36,1],[12,14],[34,-20,1],[38,26],[66,8,1],[62,46],[92,44,1],[74,96],[34,72],[0,66]]),c,dk(20)+[-1,1].map(s=>[[[0,60],[0,-24]],[[18,62],[32,-8]],[[40,70],[62,18]],[[60,84],[86,50]]].map(q=>ink(at(q,s),8,s<0?c2:dark(c2,.3))).join('')).join(''))},
 earfins:()=>{front=[1,-1].map(s=>form(P(at([[70,122],[96,92],[132,72,1],[122,116],[152,124,1],[132,154],[154,178,1],[122,184],[126,214,1],[80,200]],s),true),s<0?c:sh,[[[78,136],[126,82]],[[80,152],[146,128]],[[80,168],[148,174]],[[80,184],[122,206]]].map(q=>ink(at(q,s),8,s<0?c2:dark(c2,.35))).join(''),6)).join('')},
 squid:()=>{cut=86;up=13;front=[1,-1].map(s=>form(P(at([[40,-46],[92,-62],[134,-30,1],[116,2],[74,26]],s),true),s<0?c:sh,ink(at([[60,-34],[92,-38],[116,-24]],s),9,s<0?gl:'rgba(255,255,255,.12)'),6)).join('')+B([[-86,104,1],[-94,60],[-80,4],[-46,-44],[0,-74],[46,-44],[80,4],[94,60],[86,104,1],[44,94],[0,90],[-44,94]],c,dk(26)+T([[-74,60],[-62,8],[-32,-36]],13,gl)+[[-34,30,11],[-8,-10,9],[20,40,10],[42,2,9],[-52,72,8],[4,68,7],[58,66,9],[10,-42,7]].map(([x,y,z])=>`<circle cx="${CX+x}" cy="${y}" r="${z}" fill="${x>26?dark(c2,.35):c2}"/>`).join(''))},
 /* woven, with a wide brim coming apart at the edge */
 straw:()=>{cut=84;up=3;const d1=dark(c,.3),tick=(l)=>l.map(([x,y])=>fill(`M${CX+x} ${y}h12v6h-12Z`,d1,.75)).join('');front=B(sy([[0,-14],[44,-10],[66,16],[74,88,1],[0,94]]),c,dk(26)+tick([[-54,10],[-30,-2],[-6,10],[18,-2],[-42,26],[-18,26],[6,26],[30,22],[-60,40],[44,38]])+T([[-60,54],[-54,16],[-34,2]],10,gl))+B([[-75,46,1],[0,54],[75,46,1],[77,76,1],[0,84],[-77,76,1]],c2,dk(26,dark(c2,.4)),5)
  +[-164,-150,-118,-70,-20,34,80,126,158,170].map((x,i)=>T([[x*.94,88+(1-x*x/30000)*18],[x*1.04,98+(1-x*x/30000)*(20+i%3*6)]],9,i%2?c:d1)).join('')+B(sy([[0,74],[70,70],[130,60],[170,64],[176,80],[140,98],[70,112],[0,116]]),c,fill(P(L([[14,60],[30,130],[230,130],[230,40]]),true),sh)+T([[-168,74],[-100,86],[0,94],[100,86],[168,74]],6,d1)+T([[-140,92],[-70,104],[0,107],[70,104],[140,92]],5,d1)+T([[-158,68],[-110,72],[-70,78]],8,gl))},
 /* a long floppy one, its bobble hanging by the cheek */
 nightcap:()=>{cut=84;const s1=(p)=>T(p,17,c2);front=B([[-82,92,1],[-76,42],[-40,8],[12,0],[76,18],[118,70],[134,150],[132,200],[112,204],[104,150],[84,92],[60,72],[84,92,1],[0,88]],c,fill(P(L([[36,-10],[60,60],[84,220],[200,220],[200,-20]]),true),sh)+s1([[-84,62],[-40,48],[0,44],[50,54]])+s1([[-60,24],[-10,12],[34,16],[60,40]])+s1([[44,0],[74,30],[78,70]])+s1([[84,20],[104,64],[92,104]])+s1([[98,132],[136,120]])+s1([[104,172],[140,164]])+T([[-64,70],[-54,40],[-24,18]],9,gl))+dot(122,216,20,'#f6f4fa')+T([[112,216],[116,206],[124,204]],6,'#ffffff')+band(72,28,c2,90)},
 /* bun, lettuce, tomato, cheese and a patty, sat on like a hat */
 burger:()=>{cut=92;up=10;const bn='#dd9040',bd='#9c5a20',lf=c;front=B([[-92,76,1],[92,76,1],[96,92],[84,108],[0,112],[-84,108],[-96,92]],'#7a4326',dk(30,'#4a2614')+[-70,-40,-8,20].map(x=>dot(x,92,4,'#4a2614',0)).join(''))+B([[-94,66,1],[94,66,1],[86,80,1],[52,78],[30,104,1],[6,80],[-40,78],[-60,98,1],[-78,80]],'#ffc23a',dk(34,'#c98a1c'))
   +B([[-88,48,1],[88,48,1],[90,66],[0,70],[-90,66]],'#e2442f',dk(34,'#9a2018'),5)+B([[-104,36],[104,36],[110,54],[92,64],[76,50],[56,66],[36,52],[14,68],[-8,52],[-30,68],[-52,52],[-72,66],[-92,52],[-112,58]],lf,dk(34)+T([[-96,44],[-40,46]],7,gl),6)
   +B([[-100,40],[-98,2],[-66,-34],[0,-52],[66,-34],[98,2],[100,40],[60,46],[0,48],[-60,46]],bn,dk(36,bd)+T([[-78,18],[-66,-10],[-34,-30]],14,'#ffd08c')+[[-44,-10],[-16,-30],[16,-14],[-24,8],[48,-18],[36,14],[70,8],[-62,18],[4,20]].map(([x,y])=>fill(`M${Math.round((CX+x)/6)*6} ${Math.round(y/6)*6}h12v6h-12Z`,x>44?'#c9b48c':'#fff3d0')).join(''))},
 /* one chip the size of a head, with cheese running down it */
 nacho:()=>{cut=80;up=15;front=B([[-124,82],[-120,62],[-62,-20],[-16,-82],[0,-90],[16,-82],[62,-20],[120,62],[124,82],[112,98],[60,92],[0,96],[-60,92],[-112,98]],'#f3c457',fill(P(L([[30,-90],[60,10],[76,110],[200,110],[200,-90]]),true),'#cf9432')+T([[-108,72],[-58,0],[-10,-68]],11,'#ffeaa8')+[[-90,76],[-62,30],[-20,-40],[8,-62],[86,62],[60,8],[-34,78],[40,80]].map(([x,y])=>fill(`M${CX+x} ${y}h12v6h-12Z`,'#b3752a')).join(''))
   /* melted cheese running down from its point, one slice of jalapeño and a little salsa */
   +B([[0,-74,1],[16,-68],[56,0],[66,30],[56,42],[46,28],[38,14],[28,22],[26,52],[14,60],[4,48],[0,24],[-12,16],[-24,24],[-28,36],[-40,38],[-46,24],[-56,20],[-64,14],[-56,-4],[-16,-66]],c,fill(P(L([[26,-74],[34,0],[40,60],[90,60],[90,-74]]),true),sh)+T([[-10,-44],[-34,-6]],9,'#ffd08a'),5)+dot(6,56,17,'#3f9a3a',5)+dot(6,56,7,'#d6efa0',0)+dot(2,-60,8,'#d8322a',4)+dot(40,-2,8,'#d8322a',4)+dot(-84,74,8,'#d8322a',4)},
 /* the face looks out of a slice of bread, a pat of butter going soft on top */
 toast:()=>{cut=0;up=8+Math.min(hup,2);const cr=mix2(c,'#d07a2c',.5),e=r.hair&&WRAPS.includes(r.hair.k)?30:0,q=z=>sy([[0,-34+z],[50,-40+z],[116+e-z,-30+z],[150+e-z,10],[146+e-z,58],[124+e-z,84],[128+e-z,200],[126+e-z,318-z,1],[0,324-z]]);/* wide enough to show past long hair */back=B(q(0),cr,fill(P(L([[70,-60],[90,340],[240,340],[240,-60]]),true),dark(cr,.4)),8)+B(q(18),'#f4dca6',fill(P(L([[90,-60],[96,340],[240,340],[240,-60]]),true),'#c9a566')+[[-112,30],[-100,120],[-112,200],[-94,270],[104,50],[106,160],[100,250],[-60,-8],[60,-6]].map(([x,y])=>fill(`M${CX+x} ${y}h12v6h-12Z`,'#c9a566')).join(''),0);
  const hy=-Math.min(hup,5)*4;front=B([[-70,62+hy],[-50,46+hy],[56,44+hy],[74,60+hy],[66,78+hy],[50,76+hy],[46,96+hy],[34,96+hy],[28,78+hy],[-30,80+hy],[-44,90+hy],[-54,78+hy]],'#ffe89a',dk(30,'#dcb04a')+T([[-54,60+hy],[-34,54+hy]],7,'#ffffff'),5)+B([[-48,-6+hy,1],[30,-14+hy,1],[52,6+hy,1],[52,48+hy,1],[-28,58+hy,1],[-48,38+hy,1]],'#ffd034',fill(P(L([[-48,-6+hy,1],[30,-14+hy,1],[52,6+hy,1],[-28,16+hy,1]]),true),'#fff6c4')+fill(P(L([[-60,-20+hy,1],[-28,16+hy,1],[-28,70+hy,1],[-60,60+hy,1]]),true),'#d99a1e')+T([[-28,16+hy],[-28,58+hy]],5,'#a87414'),6)},
 /* a whole sock pulled up from the brow, its toe flopped over */
 sock:()=>{cut=92;up=9;front=B([[-90,112,1],[-94,50],[-86,-14],[-50,-54],[10,-62],[80,-42],[136,2],[168,66],[162,112],[132,122],[108,98],[94,64],[92,112,1],[40,104],[0,102],[-40,104]],c,fill(P(L([[52,-80],[50,20],[90,130],[240,130],[240,-80]]),true),sh)+T([[-92,54],[-40,42],[20,42],[92,58]],20,c2)+T([[-90,14],[-40,-2],[24,-2],[84,20]],20,c2)+fill(P(L([[112,-30],[96,30],[104,140],[200,140],[200,-30]]),true),dark(c2,.12))+T([[112,-20],[98,26],[106,96]],7)+T([[-76,30],[-68,-14],[-40,-38]],10,gl))+band(86,26,c2===c?sh:c,92,[-76,-52,-28,-4,20,44,68].map(x=>fill(`M${CX+x} 72h6v60h-6Z`,INK,.45)).join(''))},
 /* bolted on top, stuck on red */
 traffic:()=>{cut=78;up=20+Math.min(hup,3);const y=-Math.min(hup,3)*6,hs=c===COL.black?'#f0b429':c,lamp=(j,f,on)=>`<circle cx="${CX}" cy="${j+y}" r="${on?30:0}" fill="${f}" opacity=".5"/>`+dot(0,j+y,20,f,6)+T([[-24,j-10+y],[-12,j-23+y],[0,j-26+y],[12,j-23+y],[24,j-10+y]],13)+(on?fill(`M${CX-12} ${j-10+y}h12v6h-12Z`,'#ffe6da'):'');front=B([[-58,54+y,1],[58,54+y,1],[70,86+y],[0,96+y],[-70,86+y]],'#4a4c5a',dk(24,'#2b2b34'))
   +B([[-44,-102+y],[44,-102+y],[46,-96+y],[46,64+y],[40,70+y],[-40,70+y],[-46,64+y],[-46,-96+y]],hs,fill(P(L([[26,-110+y],[26,80+y],[80,80+y],[80,-110+y]]),true),dark(hs,.35))+T([[-38,-88+y],[-38,50+y]],7,gl),6)+B([[-30,-92+y],[30,-92+y],[32,58+y],[-32,58+y]],'#23232c','',0)+lamp(-62,'#ff3322',1)+lamp(-12,'#5e4716',0)+lamp(38,'#1c4a2a',0)},
 /* balls and sticks, balanced on the head */
 molecule:()=>{up=17+Math.min(hup,4);const y=-Math.min(hup,4)*5,N=[[0,30,25,0],[-64,-4,21,1],[62,-14,21,1],[-20,-62,23,0],[-110,-54,16,2],[52,-82,17,2],[120,24,16,2]],b=(i,j)=>T([[N[i][0],N[i][1]+y],[(N[i][0]+N[j][0])/2,(N[i][1]+N[j][1])/2+y],[N[j][0],N[j][1]+y]],30)+`<path d="${P(L([[N[i][0],N[i][1]+y],[N[j][0],N[j][1]+y]]))}" stroke="#d9dbe6" stroke-width="12" fill="none"/>`;
  front=T([[0,30+y],[0,56+y],[0,76+y]],26)+[[0,1],[0,2],[1,3],[1,4],[3,5],[2,6],[2,5]].map(q=>b(...q)).join('')+N.map(([x,j,z,k])=>{const f=[c,c2,'#eceaf0'][k];return dot(x,j+y,z,x>40?dark(f,.25):f,6)+fill(`M${CX+x-12} ${j+y-12}h9v9h-9Z`,'#ffffff',.8)}).join('')},
 /* an open clam: the ribbed upper shell behind the head, the lower one under the chin */
 clam:()=>{up=11;const n=7,fan=(r0,cy,ry,z)=>Array.from({length:n+1},(_,i)=>{const a=Math.PI*(1.04-1.08*i/n),b=a-Math.PI*.54/n;return i<n?[[Math.cos(a)*r0,cy-Math.sin(a)*ry],[Math.cos(b)*r0*z,cy-Math.sin(b)*ry*z]]:[[Math.cos(a)*r0,cy-Math.sin(a)*ry]]}).flat();
  back=B([...fan(160,150,182,1.1),[112,270],[0,310],[-112,270]],c,fill(P(L([[90,-90],[60,330],[260,330],[260,-90]]),true),sh),8)+B([...fan(136,152,154,1.08),[96,260],[0,300],[-96,260]],mix2(c2,'#ffffff',.55),fill(P(L([[90,-90],[90,330],[260,330],[260,-90]]),true),dark(mix2(c2,'#ffffff',.55),.28))+Array.from({length:n-1},(_,i)=>{const a=Math.PI*(1.04-1.08*(i+1)/n);return T([[Math.cos(a)*70,152-Math.sin(a)*80],[Math.cos(a)*142,152-Math.sin(a)*162]],9,dark(c2,.2))}).join(''),5);
  const low=[[-152,262],[-120,292],[-60,304],[0,308],[60,304],[120,292],[152,262],[166,290,1],[150,322],[136,344,1],[112,352],[92,374,1],[60,370],[40,390,1],[0,382],[-40,390,1],[-60,370],[-92,374,1],[-112,352],[-136,344,1],[-150,322],[-166,290,1]];
  front=B(low,c,fill(P(L([[50,250],[40,400],[240,400],[240,250]]),true),sh)+[-112,-72,-26,26,72,112].map(x=>T([[x*.8,304],[x*1.06,346],[x*1.12,380]],8,dark(c,.45))).join('')+T([[-138,286],[-90,312],[-30,322]],9,gl),7)+dot(0,318,17,'#fdf7f0')+fill(`M${CX-9} 308h8v8h-8Z`,'#ffffff')},
 /* a shrimp's: a plated cap with a saw-toothed horn, and feelers sweeping right down past the shoulders */
 shrimp:()=>{cut=88;up=10;front=[-1,1].map(s=>[[[52,56],[96,-8],[150,-30],[204,20],[222,120],[214,220]],[[62,70],[112,30],[160,40],[190,110],[184,180]]].map((q,i)=>[[i?17:20,INK],[i?7:9,s<0?(i?c2:c):i?dark(c2,.3):sh]].map(([w,f])=>`<path d="${P(at(q,s))}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round"/>`).join('')).join('')).join('')+B([[-88,108,1],[-90,56],[-62,8],[0,-10],[62,8],[90,56],[88,108,1],[44,96],[0,94],[-44,96]],c,dk(28)+[30,58,84].map(y=>T([[-90,y+14],[-40,y],[0,y-4],[40,y],[90,y+14]],7,dark(c,.45))).join('')+T([[-70,60],[-54,26],[-24,10]],10,gl))+B([[-22,98],[-16,40],[-18,18,1],[-11,14],[-13,-10,1],[-7,-14],[0,-62,1],[7,-14],[13,-10,1],[11,14],[18,18,1],[16,40],[22,98],[0,108,1]],c2,dk(4,dark(c2,.35)),6)},
 /* it has come up for air: spout going, tail in the air */
 whale:()=>{cut=88;up=16;const wt='#8fd4f2',bl=mix2(c,'#ffffff',.5);front=T([[-34,0],[-34,-34],[-34,-56]],24)+T([[-34,0],[-34,-34],[-34,-56]],13,wt)+[-1,1].map(s=>T([[-34,-50],[-34+s*18,-78],[-34+s*44,-72],[-34+s*56,-42]],25)+T([[-34,-50],[-34+s*18,-78],[-34+s*44,-72],[-34+s*55,-46]],13,wt)).join('')
   +B([[78,60],[104,38],[116,4],[92,-14],[82,-46,1],[112,-42],[130,-18],[150,-48],[182,-54,1],[174,-20],[146,2],[142,44],[116,88],[80,96]],dark(c,.22),T([[128,-4],[128,34],[106,70]],8,c),6)+B([[-116,72],[-108,26],[-70,0],[-20,-8],[40,4],[86,34],[112,70],[96,102],[40,110],[-40,112],[-100,102]],c,fill(P(L([[-130,84],[-40,92],[40,90],[130,74],[130,130],[-130,130]]),true),bl)+fill(P(L([[50,-20],[60,130],[200,130],[200,-20]]),true),'#000',.26)+[-70,-40,-10,20].map(x=>T([[x,92],[x+2,112]],6,dark(bl,.35))).join('')+T([[-116,80],[-60,92],[0,84]],7)+T([[-92,40],[-64,18],[-26,8]],11,gl))+dot(-74,52,9,INK,0)+fill(`M${CX-80} 44h6v6h-6Z`,'#ffffff')},
 /* long ears through the hair, and a thin crown with a drop on the brow */
 elf:()=>{const [S,SH,HI]=SKINS[r.skin].map(h=>hex(rgb(h).map(v=>v>250?v-2:v+2)))/* a shade off the face's own skin: models.js trims bare skin that sticks out of a head */;front=[1,-1].map(s=>form(P(at([[64,192],[64,146],[88,126],[130,102],[176,72,1],[162,116],[130,160],[96,192]],s),true),s<0?S:SH,fill(P(at([[86,176],[90,148],[124,128],[152,102],[134,138],[104,170]],s),true),s<0?SH:dark(SH,.35))+(s<0?ink(at([[88,138],[122,118],[156,92]],s),8,HI):''),6)).join('')+T([[-84,112],[-46,92],[0,102],[46,92],[84,112]],19)+T([[-84,112],[-46,92],[0,102],[46,92],[84,112]],10,c)+B([[0,96,1],[13,112],[0,134,1],[-13,112]],c2,'',5)+dot(-46,90,7,c2,4)+dot(46,90,7,dark(c2,.3),4)},
 donkey:()=>{up=14+hup;const y=-hup*4;front=[1,-1].map(s=>form(P(at([[26,66+y],[34,20+y],[58,-40+y],[92,-84+y,1],[114,-48+y],[112,4+y],[84,60+y],[62,84+y]],s),true),s<0?c:sh,fill(P(at([[50,52+y],[58,10+y],[76,-28+y],[92,-52+y,1],[98,-24+y],[92,14+y],[70,54+y]],s),true),s<0?c2:dark(c2,.32))+(s<0?ink(at([[40,40+y],[54,-10+y],[78,-54+y]],s),8,gl):'')+ink(at([[84,-72+y],[96,-78+y],[106,-54+y]],s),15,dark(c,.6)),6)).join('')},
 /* a bishop's, split at the top, gold down the middle and round the bottom */
 mitre:()=>{cut=84;up=17;front=B(sy([[0,-72],[30,-66],[58,-26],[74,20,1],[0,30]]),dark(c,.45),'',6)+B(sy([[0,-94,1],[36,-52],[70,6],[82,90,1],[0,98]]),c,dk(30)+T([[-62,40],[-46,-8],[-20,-52]],11,gl)+fill(P(L([[-13,-110,1],[13,-110,1],[13,110,1],[-13,110,1]]),true),c2)+T([[-15,-70],[-15,0],[-15,90]],5)+T([[15,-70],[15,0],[15,90]],5),7)+band(66,30,c2,86)+B([[-9,-46,1],[9,-46,1],[9,-22,1],[32,-22,1],[32,-4,1],[9,-4,1],[9,44,1],[-9,44,1],[-9,-4,1],[-32,-4,1],[-32,-22,1],[-9,-22,1]],COL.red,'',5)+[-52,0,52].map((x,i)=>dot(x,82-(i===1?3:0),8,i===1?COL.red:COL.teal,4)).join('')},
 /* turned out of its mould on to a plate */
 pudding:()=>{cut=88;up=15;const ca='#8a4218';front=B([[-128,86],[-60,78],[60,78],[128,86],[104,104],[0,112],[-104,104]],'#eceaf0',dk(30,'#a9aec2'),6)+B(sy([[0,-30],[54,-26],[68,-12],[92,80],[60,92],[0,96]]),c===COL.gold?'#ffdf7a':c,dk(30,c===COL.gold?'#d49a35':sh)+T([[-70,60],[-58,10],[-52,-6]],11,'rgba(255,255,255,.6)'))
   +B([[-62,-14],[-46,-32],[0,-38],[46,-32],[62,-14],[70,16],[64,40],[52,38],[46,14],[34,10],[28,30],[16,32],[8,12],[-6,10],[-12,46],[-26,48],[-32,14],[-46,12],[-52,28],[-66,26]],ca,dk(30,'#5a2810')+T([[-48,-14],[-20,-24],[8,-26]],10,'#d98a4a'))+T([[2,-52],[8,-70],[22,-80]],9)+dot(0,-44,15,COL.red)+fill(`M${CX-9} -54h8v8h-8Z`,'#ffffff')},
 /* tucked in over one ear */
 lemon:()=>{up=2;const y=-Math.min(hup,3)*3+44,x0=-52;front=dot(x0,y,46,c,7)+`<circle cx="${CX+x0}" cy="${y}" r="35" fill="#fff2a6"/>`+[0,1,2,3,4].map(i=>{const a=i*Math.PI*2/5-Math.PI/2,q=(b,z)=>[x0+Math.cos(b)*z,y+Math.sin(b)*z];return fill(P(L([q(a,8),q(a-.42,28),q(a,32),q(a+.42,28)]),true),c)}).join('')+T([[x0-38,y-8],[x0-24,y-32],[x0-2,y-39]],7,'#ffffff')},
 /* the pot everybody is aiming for, and a few that made it */
 winkpot:()=>{cut=86;up=17;const ch=(x,y,a,f)=>`<g transform="rotate(${a} ${CX+x} ${y})"><ellipse cx="${CX+x}" cy="${y}" rx="29" ry="17" fill="${f}" stroke="${INK}" stroke-width="6"/><path d="M${CX+x-16} ${y-6}h18v6h-18Z" fill="#ffffff" opacity=".75"/></g>`;front=B([[-82,-4],[-40,-20],[40,-20],[82,-4],[40,16],[-40,16]],dark(c,.7),'',6)+ch(-44,-20,-28,COL.blue)+ch(40,-22,24,COL.green)+ch(-2,-30,4,COL.gold)+ch(-70,-66,-34,COL.red)+ch(58,-76,30,COL.pink)+B([[-84,-6,1],[-40,8],[0,12],[40,8],[84,-6,1],[68,90,1],[0,100],[-68,90,1]],c,dk(28)+T([[-66,18],[-58,74]],12,gl)+T([[-80,18],[-36,32],[0,36],[36,32],[80,18]],9,c2)+T([[-70,66],[0,82],[70,66]],9,c2))},
 /* a whole molar: the crown on top, a root down each side of the face */
 tooth:()=>{cut=90;tuck=100;up=6;const w=c===COL.white?'#fbfaf4':c;front=B([[0,14],[20,-10],[54,-22],[94,-14],[122,16],[120,56],[100,96],[104,150],[100,210],[84,262],[70,226],[72,160],[66,108],[36,84],[0,80],[-36,84],[-66,108],[-72,160],[-70,226],[-84,262],[-100,210],[-104,150],[-100,96],[-120,56],[-122,16],[-94,-14],[-54,-22],[-20,-10]],w,fill(P(L([[34,-50],[56,30],[72,100],[90,250],[200,250],[200,-50]]),true),dark(w,.27))+T([[-104,50],[-102,20],[-70,0]],15,'#ffffff')+T([[0,16],[-4,34],[2,50]],8)+T([[-60,8],[-34,28],[-8,30]],6,'rgba(0,0,0,.35)')+T([[60,8],[34,28],[8,30]],6,'rgba(0,0,0,.45)')+T([[-94,116],[-90,170]],8,'#ffffff'),7)},
 /* the other end of a pencil */
 eraser:()=>{cut=84;up=9;front=B(sy([[0,-50],[50,-47],[72,-32],[76,22,1],[0,28]]),c,dk(26)+T([[-56,10],[-54,-20],[-34,-34]],12,gl)+T([[6,-46],[30,-40]],7,dark(c,.3)))+B([[-82,16,1],[0,26],[82,16,1],[84,96,1],[0,104],[-84,96,1]],'#d9a93a',dk(28,'#8a6418')+[34,56,78].map(y=>T([[-90,y-6],[0,y+4],[90,y-6]],8,y===56?'#2f7d3b':'#7a5614')).join('')+T([[-68,26],[-66,90]],9,'#fff0bd'))},
 hood:()=>{cut=60;tuck=104;up=1;back=form(P(L(sy([[0,20],[70,30],[116,90],[124,180],[118,270],[150,330],[90,360],[0,360]])),true),dark(c,.6),'',6);
  front=B([[0,2],[56,14],[100,66],[116,140],[112,220],[104,290],[150,330],[96,352],[70,310],[82,230],[84,150],[70,92],[36,64],[0,58],[-36,64],[-70,92],[-84,150],[-82,230],[-70,310],[-96,352],[-150,330],[-104,290],[-112,220],[-116,140],[-100,66],[-56,14]],c,fill(P(L([[30,-20],[80,90],[92,180],[80,370],[220,370],[220,-20]]),true),sh)+T([[-96,240],[-100,140],[-80,70],[-40,28]],11,gl)+T([[-94,320],[-92,240],[-96,160]],6)+T([[0,6],[4,30],[0,56]],6))
   /* gathered round the neck */+B([[-80,258],[-44,296],[0,308],[44,296],[80,258],[118,290],[150,332],[92,356],[0,372],[-92,356],[-150,332],[-118,290]],c,fill(P(L([[34,240],[24,390],[220,390],[220,240]]),true),sh)+T([[-108,318],[-50,342],[10,350]],9,gl)+T([[-84,286],[-40,322],[20,334]],6))}
 };
 (H[k]||H.cap)();return {front,back,cut,tuck,up:Math.round(up)}}
const MK={bolt:'M14 -58L-34 10L-6 10L-20 58L36 -14L6 -14Z',star:'M0 -48L13 -15L48 -14L20 8L30 42L0 21L-30 42L-20 8L-48 -14L-13 -15Z',skull:'M0 -44C-34 -44 -44 -20 -38 4C-36 14 -24 16 -22 24L-20 40L20 40L22 24C24 16 36 14 38 4C44 -20 34 -44 0 -44ZM-16 -12a10 11 0 1 0 .1 0ZM16 -12a10 11 0 1 0 .1 0ZM0 8L-6 20L6 20Z',hammer:'M-44 -40L44 -40L44 -4L12 -4L12 52L-12 52L-12 -4L-44 -4Z',heart:'M0 44C-60 0 -48 -44 -22 -42C-8 -41 0 -28 0 -22C0 -28 8 -41 22 -42C48 -44 60 0 0 44Z',cross:'M-13 -50H13V-19H42V7H13V50H-13V7H-42V-19H-13Z',flame:'M4 -56C10 -26 40 -14 34 18C30 42 12 48 0 48C-20 48 -36 36 -34 12C-33 -4 -22 -10 -20 -28C-8 -20 -4 -14 -4 -4C6 -18 8 -34 4 -56Z',moon:'M14 -46C-60 -40 -52 48 20 44C-14 30 -18 -26 14 -46Z',sun:'M0 -52L12 -28L37 -37L28 -12L52 0L28 12L37 37L12 28L0 52L-12 28L-37 37L-28 12L-52 0L-28 -12L-37 -37L-12 -28Z'};
/* emblems whose shape is lost when a drawing shrinks, laid out pixel by pixel; PXS: the small ones, for a medal or a breast pocket */
const PXM={rick:['#####..##..####..##..##','##..##.##.##..##.##..##','##..##.##.##.....##.##.','##..##.##.##.....####..','#####..##.##.....###...','####...##.##.....####..','##.##..##.##.....##.##.','##..##.##.##..##.##..##','##..##.##..####..##..##'],crown:['#...##...#','##..##..##','###.##.###','##########','##########','##########','..........','##########'],paw:['..##..##..','..##..##..','#.##..##.#','##......##','##.####.##','..######..','.########.','.########.','..##..##..'],spade:['....##....','...####...','..######..','.########.','##########','##########','.##.##.##.','....##....','..######..'],dollar:['....##....','..######..','.##.##.##.','.##.##....','..######..','....##.##.','.##.##.##.','..######..','....##....'],anchor:['...####...','...#..#...','...####...','....##....','.########.','....##....','#...##...#','##..##..##','.########.','...####...'],eye:['....####....','..##....##..','.##..##..##.','##..####..##','.##..##..##.','..##....##..','....####....'],heart:['.##....##.','####..####','##########','##########','.########.','..######..','...####...','....##....'],
 skull:['..######..','.########.','##########','##..##..##','##..##..##','####..####','.########.','..#.##.#..','..#.##.#..'],
 moon:['...####..','..###....','.###.....','.###.....','.###.....','.###.....','..###...#','...#####.'],
 bolt:['....####','...####.','..####..','.######.','....###.','...###..','...##...','..##....','..#.....'],
 hammer:['##########','##########','##########','##########','....##....','....##....','....##....','....##....','....##....','...####...'],
 flame:['....#.....','....##....','..#.###...','..##.###..','.###.####.','.####.###.','.##....##.','.##....##.','..##..##..','...####...'],
 sun:['....##....','.#..##..#.','..#....#..','...####...','##.####.##','##.####.##','...####...','..#....#..','.#..##..#.','....##....']};
const PXS={rick:['#####..','##..##.','##..##.','#####..','##.##..','##..##.'],crown:['#..#..#','##.#.##','#######','#######','.......','#######'],paw:['.#.#.#.','.#.#.#.','.......','..###..','.#####.','.##.##.'],spade:['...#...','..###..','.#####.','#######','#.###.#','..###..'],dollar:['..#.#..','.#####.','.#.....','.#####.','.....#.','.#####.','..#.#..'],anchor:['..###..','..#.#..','.#####.','...#...','#..#..#','.#####.'],eye:['..###..','.#####.','##.#.##','##.#.##','.#####.','..###..'],bolt:['...##..','..##...','.#####.','...##..','..##...','..#....'],star:['...#...','..###..','#######','.#####.','..###..','.##.##.','.#...#.'],skull:['.#####.','#..#..#','#..#..#','###.###','.#####.','.#.#.#.'],hammer:['#######','#######','...#...','...#...','...#...','...#...'],heart:['.##.##.','#######','#######','.#####.','..###..','...#...'],
 cross:['...#...','...#...','.#####.','...#...','...#...','...#...'],flame:['...#...','..##...','..###..','.#####.','.##.##.','..###..'],moon:['..###..','.##....','##.....','##.....','.##...#','..####.'],sun:['#..#..#','.......','..###..','#.###.#','..###..','.......','#..#..#']};
let EDGE=false;/* an emblem on a pattern, or in the cloth's own colour, gets a dark edge so it still shows */
/* small (a medal, a breast pocket): the laid-out one, a pixel to a square; larger, the drawing holds its shape by itself */
function mark(k,x,y,s,c,off=2){if(FLAT){FLAT.marks.push([k,x,y,s,c]);return ''}const d=MK[k],sm=s<=.55,p=(sm?PXS:PXM)[k];
 if(p){const X=Math.round((x-p[0].length*3-(sm?1:0))/6)*6,Y=Math.round((y-p.length*3-off)/6)*6+off;const px=(g,f)=>p.map((l,j)=>[...l].map((ch,i)=>ch==='#'?`<path d="M${X+i*6-g} ${Y+j*6}h${6+2*g}v6h${-6-2*g}ZM${X+i*6} ${Y+j*6-g}h6v${6+2*g}h-6Z" fill="${f}"/>`:'').join('')).join('');return (EDGE&&!sm?px(6,INK):'')+px(0,c)}
return `<path transform="translate(${x} ${y}) scale(${s})" d="${d}" fill="${c}" fill-rule="evenodd" stroke="${INK}" stroke-width="${(EDGE&&s>.55?16:5)/s}" stroke-linejoin="round" paint-order="stroke"/>`}
function paint(r,ey){const p=r.paint,c=p.c;const L=q=>at(q);if(p.k==='hearts')return '';
 if(p.k==='star')return `<path transform="translate(${CX-35} ${ey}) scale(1.05)" d="M0 -52L13 -15L48 -14L20 8L30 46L0 23L-30 42L-20 8L-46 -14L-13 -15Z" fill="${c}"/>`;
 if(p.k==='half')return fill(P(L([[0,30,1],[4,120],[-4,200],[2,320,1],[-120,320,1],[-120,30,1]]),true),c);
 if(p.k==='catface')return fill(P(L([[0,190],[26,196],[48,222],[44,254],[20,274],[0,278],[-20,274],[-44,254],[-48,222],[-26,196]]),true),c)+[-1,1].map(s=>fill(P(at([[14,ey-26],[36,ey-40],[62,ey-26],[50,ey-20],[34,ey-24]],s),true),c)).join('');
 if(p.k==='scaly'){const q=(x,y,f)=>`<path d="M${CX+x-12} ${y}h24v6h-6v6h-12v-6h-6Z" fill="${f}"/>`;return [-1,1].map(s=>[[66,186],[48,198],[66,210],[48,222],[60,234],[36,258],[66,120],[54,108]].map(([x,y])=>q(s*x,y,s>0?dark(c,.3):c)).join('')).join('')+[[0,78],[-24,84],[24,84],[-12,96],[12,96],[0,108]].map(([x,y])=>q(x,y,x>12?dark(c,.3):c)).join('')}
 if(p.k==='under')return [-1,1].map(s=>fill(P(at([[16,ey+16,1],[58,ey+12,1],[56,ey+26,1],[18,ey+30,1]],s),true),c)).join('');
 if(p.k==='mime')return fill(P(L([[-100,60,1],[100,60,1],[100,320,1],[-100,320,1]]),true),c)+[-1,1].map(s=>fill(P(at([[35,ey-46,1],[43,ey],[35,ey+52,1],[27,ey]],s),true),INK)).join('');
 if(p.k==='stripes')return [-1,1].map(s=>[[[94,ey+10],[58,ey+20],[24,ey+32]],[[92,ey+38],[58,ey+48],[26,ey+58]],[[84,ey+68],[60,ey+78],[42,ey+90]],[[66,60],[48,88],[30,112]]].map(q=>ink(at(q,s),26,c,'in')).join('')).join('')+ink(L([[0,60],[0,90],[0,130]]),20,c,'in');
 if(p.k==='skull')return fill(P(L([[-100,40,1],[100,40,1],[100,320,1],[-100,320,1]]),true),c)+[-1,1].map(s=>fill(P(at([[10,ey+4],[18,ey-26],[44,ey-30],[64,ey-8],[56,ey+22],[30,ey+28]],s),true),INK)+fill(P(at([[82,ey+32],[52,ey+54],[48,ey+84],[90,ey+110]],s),true),INK)).join('')+fill(P(L([[0,ey+22,1],[16,ey+48,1],[-16,ey+48,1]]),true),INK);
 if(p.k==='band')return fill(P(L([[-90,ey-20],[-40,ey-26],[0,ey-14],[40,ey-26],[90,ey-20],[90,ey+16],[60,ey+20],[56,ey+58],[50,ey+22],[38,ey+24],[34,ey+44],[28,ey+20],[0,ey+10],[-28,ey+22],[-34,ey+66],[-40,ey+24],[-52,ey+22],[-56,ey+42],[-62,ey+20],[-90,ey+16]]),true),c);
 return ''}
/* lucha mask */
function mask(r,form,head){const m=r.mask,a=m.c1,b=m.c2,ey=158;EDGE=a===b;const L=q=>at(q);
 let i=(m.k==='split'?fill(`M${CX} 0H480V320H${CX}Z`,b):'')+fill(P(L([[34,30],[50,150],[36,220],[20,300],[200,300],[200,30]]),true),'#000',.34);
 i+=fill(P(L([[-70,96],[-52,70],[-30,62],[-44,92],[-62,122]]),true),'rgba(255,255,255,.4)');
 [-1,1].forEach(s=>{const d=P(at([[6,ey+10],[14,ey-22],[40,ey-34],[84,ey-52,1],[66,ey-4],[60,ey+18],[34,ey+24]],s),true);i+=fill(d,m.k==='split'?(s<0?b:a):s<0?b:m.d2)+`<path d="${d}" fill="none" stroke="${INK}" stroke-width="5"/>`;
  i+=fill(P(at([[15,ey+5],[30,ey-11],[54,ey-12],[50,ey+6],[32,ey+12]],s),true),INK);
  i+=fill(P(at([[20,ey+4],[31,ey-7],[45,ey-7],[50,ey-2],[40,ey+6],[28,ey+7]],s),true),'#fbf6ec')+`<circle cx="${CX+s*35+2}" cy="${ey-1}" r="6.5" fill="${r.eye||'#3c2415'}"/><circle cx="${CX+s*35+2}" cy="${ey-1}" r="3.6" fill="${INK}"/><circle cx="${CX+s*35-1}" cy="${ey-3}" r="2" fill="#fff"/>`+ink(at([[14,ey+5],[30,ey-10],[56,ey-9]],s),7)});
 const K=m.k||'bolt';
 if(K==='wings')i+=[-1,1].map(s=>[[[4,118],[30,74],[74,58]],[[8,132],[40,96],[84,88]]].map(q=>ink(at(q,s),26)+ink(at(q,s),16,s<0?b:m.d2)).join('')).join('');
 else if(MK[K])i+=mark(K,CX,92,K==='sun'||K==='star'?.7:.66,b,0);
 i+=ink(L([[12,166],[9,190],[17,206],[10,212],[-10,212],[-17,206]]),7);
 const mo=P(L([[-40,240],[-22,222],[0,220],[22,222],[42,240],[24,264],[0,268],[-24,264]]),true);const sk=SKINS[r.skin];
 i+=fill(mo,sk[0])+fill(P(L([[10,220],[22,240],[14,266],[24,264],[42,240],[22,222]]),true),sk[1])+`<path d="${mo}" fill="none" stroke="${b}" stroke-width="13"/><path d="${mo}" fill="none" stroke="${INK}" stroke-width="4.5"/>`+ink(L([[-25,243],[-8,240],[10,241],[27,238]]),7)+ink(L([[-12,254],[0,256],[13,254]]),5);
 return form(head,a,i,7)}
/* what hair and beards are drawn with, in one colour. Most styles are built from locks: lock(A,B,n) is the hair between two edges,
   both running from the root to the tip, with n strands following them. s is the side: -1 the lit one, 1 the one in shadow */
function strandKit(form,h){const c=h.c,hi=h.hi||'#fff',sh=h.sh||INK,lo=h.lo||INK,L=q=>at(q);
 const shape=(p,f,i='',w=6)=>form(P(L(p),true),f,i,w),sy=p=>[...p,...p.slice().reverse().filter(q=>q[0]).map(([x,y,k])=>[-x,y,k])],flip=p=>p.map(([x,y,k])=>[-x,y,k]);
 const strands=(l,w,col)=>l.map(p=>ink(L(p),w,col)).join(''),lit=(...l)=>strands(l,8,hi),cut=(...l)=>strands(l,6,INK),tint=(...l)=>h.streak?strands(l,16,h.streak):'';
 const shade=(x=44,o)=>fill(P(L([[x,-90],[x+14,90],[x+32,170],[x+32,720],[320,720],[320,-90]]),true),sh,o);
 /* n strands between two edges, a dark one then a light one with bare hair between them; they start and stop at different
    heights so they don't look combed by a machine */
 const deep=mix2(sh,lo,.35),glow=mix2(sh,c,.95),flow=(A,B,n,s)=>{let o='';for(let i=0;i<n;i++){const t=(i+.5)/n,q=A.map((a,j)=>[a[0]+(B[j][0]-a[0])*t,a[1]+(B[j][1]-a[1])*t]),m=q.length>4?q.slice(i%4===1?1:0,i%4===2?-1:undefined):q;o+=i%2?ink(L(m),i%4===1?9:7,s>0?glow:hi):ink(L(m),7,s>0?lo:deep)}return o};
 const lock=(A,B,n=3,s=-1,x='',w=6)=>shape([...A,...B.slice().reverse()],s>0?sh:c,flow(A,B,n,s)+x,w);
 const pair=(A,B,n,x='')=>lock(flip(A),flip(B),n,1,x)+lock(A,B,n,-1,x);
 /* points an even step apart along a path, each with its direction */
 const walk=(p,step)=>{const q=[];for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],d=p[i+1],e=p[Math.min(p.length-1,i+2)];for(let j=0;j<20;j++){const t=j/20;q.push([0,1].map(k=>.5*(2*b[k]+(d[k]-a[k])*t+(2*a[k]-5*b[k]+4*d[k]-e[k])*t*t+(3*b[k]-a[k]-3*d[k]+e[k])*t*t*t)))}}
  const o=[];let l=step;q.forEach((v,i)=>{const u=q[i-1]||v;l+=Math.hypot(v[0]-u[0],v[1]-u[1]);if(l>=step){l-=step;const e=q[i+1]||v,b=q[i+1]?v:u;o.push([v[0],v[1],Math.atan2(e[1]-b[1],e[0]-b[0])])}});return o};
 /* round curls, one over the other */
 const puffs=(l,mk=1)=>{const dot=(g,f,dx=0)=>l.map(([x,y,z])=>`<circle cx="${f1(CX+x+dx)}" cy="${f1(y+dx)}" r="${z+g}" fill="${f(x)}"/>`).join('');return dot(6,()=>INK)+dot(0,x=>x>34?sh:c)+(mk?l.map(([x,y,z],i)=>ink(L([[x-z*.6,y+z*.1],[x-z*.3,y-z*.55],[x+z*.35,y-z*.5]]),8,x>34?c:hi)+(i%2?ink(L([[x+z*.55,y-z*.2],[x+z*.3,y+z*.55],[x-z*.4,y+z*.6]]),7):'')).join(''):'')};
 /* curly hair is one mass that grows out of the head: body (a closed outline) and the curls round its edge share one line, and the curls
    inside are only marks on it, a shadow under each and a light on top: [x,y,size]. No curl is a ball of its own */
 const coil=([x,y,z])=>ink(L([[x+z*.85,y-z*.25],[x+z*.5,y+z*.65],[x-z*.55,y+z*.75]]),7,x>34?lo:deep)+ink(L([[x-z*.6,y+z*.15],[x-z*.25,y-z*.5],[x+z*.4,y-z*.45]]),8,x>34?glow:hi);
 const curls=(body,edge,marks)=>{const d=P(L(body),true),dot=(g,f)=>edge.map(([x,y,z])=>`<circle cx="${f1(CX+x)}" cy="${f1(y)}" r="${z+g}" fill="${f(x)}"/>`).join('');
  return `<path d="${d}" fill="${INK}" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>`+dot(6,()=>INK)+`<path d="${d}" fill="${c}"/>`+dot(0,()=>c)+marks.map(coil).join('')};
 /* curly hair: loose locks in layers, back to front: [path, width]. Each is fullest near its root and thins to a tip that flicks, and they differ in
    length and width: even ones side by side read as noodles. r is how much of its width a lock keeps at the tip. All share one dark outline; inside, a soft line only under a lock's lower half, and a
    patch of light where it bends */
 const locks=(l,r=.3)=>{const q=l.map(([p,w])=>{const t=walk(p,6),n=t.length,E=[[],[]];t.forEach(([x,y,a],i)=>{const u=i/(n-1),z=w*.5*(u<.3?.72+u*.93:(1-(1-r)*((u-.3)/.7)**1.5)*(u>.86?Math.sqrt(Math.max(.02,1-((u-.86)/.15)**2)):1)),C=-Math.sin(a),D=Math.cos(a);E[0].push([x+C*z,y+D*z]);E[1].push([x-C*z,y-D*z])});
   const sum=e=>e.reduce((a,b)=>a+b[0]*.7+b[1],0),up=sum(E[0])<sum(E[1])?0:1,m=t.map(([x,y],i)=>[x+(E[up][i][0]-x)*.4,y+(E[up][i][1]-y)*.4]),f=e=>e.filter((_,i)=>i%2===0||i===n-1);
   return [P(L([...f(E[0]),...f(E[1]).reverse()]),true),m,E,n,w]});
  return `<path d="${q.map(v=>v[0]).join('')}" fill="${INK}" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>`+q.map(([d,m,E,n,w],i)=>{const k=Math.round(n*(.3+i%3*.08)),e=Math.round(n*(.3+i%4*.05)),b=Math.min(n,e+Math.max(3,Math.round(n*.26)));
   return E.map(v=>ink(L(v.slice(k).filter((_,i)=>i%2===0)),12,deep)).join('')+`<path d="${d}" fill="${c}"/>`+(i%3===1?'':ink(L(m.slice(e,b)),w>30?12:8,hi))}).join('')};
 /* a plait: links that shrink towards the tie */
 const plait=(p,w,s,tie)=>{const q=walk(p,w*1.05),n=q.length;let o='';q.forEach(([x,y,a],i)=>{const z=w*(1-.35*i/n),C=Math.cos(a),D=Math.sin(a),T=(u,v)=>[x+C*u*z-D*v*z,y+D*u*z+C*v*z];o+=shape([T(-.55,0),T(-.1,-.75),T(.55,-.62),T(.85,0),T(.55,.62),T(-.1,.75)],s>0?sh:c,ink(L([T(-.2,.45),T(.2,.1),T(.6,0)]),7,s>0?c:hi),5)});
  const e=q[n-1];return o+(tie?shape([[e[0]-w*.45,e[1]+w*.35,1],[e[0]+w*.45,e[1]+w*.35,1],[e[0]+w*.4,e[1]+w*.95,1],[e[0]-w*.4,e[1]+w*.95,1]],tie,'',4):'')};
 /* one dreadlock or thin braid; bead: its end */
 const rope=(p,w,s,bead,f)=>{f=f&&h.streak;const d=P(L(p)),q=(f,z)=>`<path d="${d}" fill="none" stroke="${f}" stroke-width="${z}" stroke-linecap="round"/>`,e=p[p.length-1];return q(INK,w+12)+q(f||(s>0?sh:c),w)+walk(p,w*1.1).slice(1,-1).map(([x,y],i)=>i%2?ink(L([[x-w*.6,y-4],[x+w*.6,y+4]]),7,f?dark(f,.5):s>0?lo:deep):f?'':ink(L([[x-w*.25,y-9],[x-w*.2,y+9]]),8,s>0?glow:hi)).join('')+(bead?`<path d="M${f1(CX+e[0]-9)} ${f1(e[1]-8)}h18v18h-18Z" fill="${bead}" stroke="${INK}" stroke-width="6"/>`:'')};
 return {shape,sy,flip,strands,lit,cut,tint,shade,flow,lock,pair,walk,puffs,curls,locks,plait,rope,deep}}
/* hair: back goes behind the shoulders, front over the head, up is how many pixels the whole wrestler sits lower so tall hair fits.
   The strokes come from strandKit */
function hair(r,form){const h=r.hair||{k:'bald'};if(h.k==='none')return {back:'',front:'',up:0};
 const c=h.c,hi=h.hi||'#fff',sh=h.sh||INK,lo=h.lo||INK,[S,SH]=SKINS[r.skin]||SKINS.tan,L=q=>at(q);
 const {shape,sy,flip,strands,lit,cut,tint,shade,flow,lock,pair,walk,puffs,curls,locks,plait,rope,deep}=strandKit(form,h);
 /* clipped close: the skin shows through. fade: the sides, thinner towards the ears */
 const speck=(l,f)=>l.map(([x,y])=>`<path d="M${Math.round((CX+x)/6)*6} ${Math.round(y/6)*6}h6v6h-6Z" fill="${f}"/>`).join('');
 const fade=(a=.8,b=.28)=>h.photo?'':[-1,1].map(s=>{const k=s>0?SH:S,q=s>0?sh:c,m=t=>mix2(k,q,t),B=(y,z,t)=>`<path d="M0 ${y}H480V${z}H0Z" fill="${m(t)}"/>`;return form(P(at([[30,58],[60,56],[78,78],[86,108],[84,152],[74,146],[70,114],[60,92],[36,80]],s),true),m(a),B(94,112,(a+b)/2)+B(112,170,b)+speck([[66,92],[74,96],[78,90],[70,110],[80,114]].map(([x,y])=>[x*s,y]),m((a+b)/2)),0)}).join('');
 /* hair pulled back tight off the face, from a natural hairline; y: how high the crown is */
 const back0=(y=32,part=0)=>{const A=[[-80,140],[-90,104],[-74,58],[-34,y+4]],B=[[0,86],[0,68],[0,50],[0,y]];return shape(sy([[0,y],[42,y+5],[76,60],[90,106],[88,154],[78,146],[72,116],[56,94],[30,84],[0,90]]),c,shade(42)+flow(A,B,5,-1)+flow(flip(A),B,4,1)+(part?ink(L([[0,92],[0,62],[0,y]]),8):''))};
 const band=(x,y,w,a=0,f=COL.pink)=>`<g transform="rotate(${a} ${CX+x} ${y})"><path d="M${CX+x-w} ${y-7}h${2*w}v14h${-2*w}Z" fill="${f}" stroke="${INK}" stroke-width="5"/></g>`;
 const mass=(w,y,t=36)=>shape(sy([[0,t],[70,t+20],[w-8,120],[w,220],[w,y-30],[w-22,y],[0,y-6]]),lo,[-.85,-.62,.62,.85].map(k=>ink(L([[w*k,130],[w*k*1.05,(y+130)/2],[w*k,y-10]]),8,k<0?c:sh)).join(''));
 const ST={
 bald:()=>({front:ink(L([[-46,72],[-24,60],[2,58]]),10,'rgba(255,255,255,.6)')}),
 buzz:()=>{const m=mix2(S,c,.74);return {front:fade(.74,.3)+form(P(L(sy([[0,46],[48,54],[74,82],[70,104],[58,92],[34,84],[0,86]])),true),m,fill(P(L([[34,30],[44,90],[60,130],[140,130],[140,30]]),true),mix2(SH,sh,.8))+speck([[-54,78],[-42,66],[-30,78],[-18,60],[-6,72],[6,58],[18,74],[30,64],[-48,90],[-24,90],[12,90]],mix2(S,c,.95))+speck([[-36,60],[-24,66],[-12,54]],mix2(m,hi,.5)),0)+speck([[-66,96],[-50,96],[-30,90],[-6,90],[18,90],[40,90]],mix2(S,c,.5))}},
 short:()=>({front:fade()+shape([[-80,102],[-86,70],[-64,36],[-18,20],[38,24],[74,48],[84,88],[76,100],[64,84],[34,76],[8,84],[-16,98],[-34,88],[-54,96],[-68,112]],c,shade(46)+lit([[-72,92],[-64,60],[-36,38]],[[-46,88],[-34,58],[-2,36]],[[-14,86],[6,60],[36,42]])+cut([[-60,96],[-50,62],[-18,36]],[[-28,88],[-14,58],[18,36]],[[12,78],[30,58],[54,46]],[[44,76],[58,64],[70,60]])+tint([[-34,88],[-22,58],[8,34]]))}),
 crop:()=>({front:fade()+shape([[-78,100],[-84,68],[-62,38],[-16,26],[34,28],[68,46],[82,78],[76,102,1],[66,92],[58,106,1],[46,94],[36,110,1],[24,96],[12,112,1],[0,97],[-12,112,1],[-24,97],[-36,110,1],[-46,95],[-58,106,1],[-66,94]],c,shade(46)+lit([[-62,92],[-60,66],[-44,46]],[[-34,96],[-30,68],[-14,44]],[[-10,98],[-4,70],[8,48]])+cut([[-48,92],[-44,64],[-30,42]],[[-22,94],[-16,66],[0,40]],[[2,94],[8,66],[18,44]],[[26,92],[30,66],[34,46]],[[50,92],[50,70],[46,54]])+tint([[-40,98],[-34,68],[-18,42]]))}),
 part:()=>({front:fade(.9,.4)+shape([[42,30],[70,46],[84,82],[80,100],[68,88],[52,72]],sh,ink(L([[52,44],[66,60],[76,82]]),7,c))+shape([[46,72],[38,40],[20,18],[-26,12],[-66,30],[-88,66],[-84,104],[-72,112],[-62,92],[-34,80],[8,78]],c,shade(24,.7)+flow([[42,40],[0,18],[-50,30],[-84,74],[-80,106]],[[46,70],[14,72],[-24,74],[-52,84],[-68,106]],5,-1)+tint([[40,52],[-6,44],[-46,58],[-74,98]]))+cut([[48,74],[42,44],[34,28]])}),
 slick:()=>({back:shape(sy([[0,50],[76,80],[86,130],[82,186],[60,206],[0,206]]),lo),front:shape(sy([[0,12],[46,16],[80,46],[92,92],[88,146],[78,142],[72,112],[62,84],[40,68],[18,66],[0,74]]),c,shade(42)+flow([[-86,138],[-92,96],[-78,48],[-34,14]],[[0,70],[-2,56],[-2,34],[0,12]],6,-1)+flow([[86,138],[92,96],[78,48],[34,14]],[[0,70],[2,56],[2,34],[0,12]],5,1)+tint([[-40,72],[-42,46],[-18,18]]))}),
 peak:()=>({front:fade(.95,.6)+shape(sy([[0,22],[44,26],[76,52],[88,96],[82,118],[74,100],[62,72],[42,62],[22,76],[0,112,1]]),c,shade(38)+flow([[-78,108],[-84,76],[-62,44],[-28,26]],[[0,104],[0,76],[0,50],[0,22]],5,-1)+flow([[78,108],[84,76],[62,44],[28,26]],[[0,104],[0,76],[0,50],[0,22]],4,1)+tint([[-6,100],[-10,66],[-14,28]],[[8,100],[12,66],[16,28]]))}),
 quiff:()=>({up:5,front:fade()+shape([[-78,104],[-90,66],[-96,24],[-72,-8],[-26,-20],[24,-10],[62,16],[84,54],[78,98],[66,88],[42,72],[4,72],[-30,82],[-58,94],[-68,108]],c,shade(46)+flow([[-70,98],[-84,56],[-78,14],[-40,-10],[0,-12]],[[52,74],[56,58],[58,44],[62,38],[72,46]],8,-1)+tint([[-34,80],[-46,40],[-20,10],[20,8]]))}),
 spiky:()=>({up:6,front:fade()+shape([[-76,106],[-88,84],[-106,54,1],[-80,54],[-86,12,1],[-56,34],[-50,-12,1],[-24,22],[-8,-26,1],[14,18],[36,-18,1],[46,26],[78,2,1],[74,42],[102,40,1],[88,76],[78,102],[64,88],[48,96,1],[36,82],[14,94,1],[0,82],[-20,96,1],[-34,83],[-52,98,1],[-62,90]],c,shade(46)+lit([[-70,86],[-82,68],[-98,56]],[[-56,80],[-68,46],[-82,20]],[[-32,76],[-42,34],[-48,-2]],[[-6,74],[-8,28],[-8,-14]],[[22,74],[28,30],[36,-6]])+cut([[-62,84],[-66,58],[-60,40]],[[-42,82],[-36,54],[-28,26]],[[-18,84],[2,50],[12,22]],[[34,78],[46,50],[46,28]],[[58,82],[70,62],[74,44]])+tint([[-32,70],[-42,30],[-48,-8]],[[22,70],[28,30],[36,-14]]))}),
 curly:()=>({up:4,front:fade(.95,.6)+shape(sy([[0,28],[44,32],[72,56],[80,96],[70,98],[54,82],[0,78]]),c,'',4)+locks([
  [[[-60,86],[-86,106],[-82,134],[-102,150]],28],[[[60,86],[88,104],[82,128],[98,144]],26],[[[-46,58],[-88,68],[-92,96],[-116,110]],34],[[[50,58],[88,72],[94,102],[118,104]],32],
  [[[-32,46],[-74,38],[-88,64],[-114,66]],34],[[[36,46],[74,34],[92,58],[114,72]],34],[[[-20,44],[-40,18],[-70,22],[-90,8]],32],[[[24,44],[46,16],[70,26],[94,22]],32],
  [[[-2,40],[-8,14],[-34,12],[-46,-4]],28],[[[12,40],[18,10],[40,14],[56,0]],30],[[[4,40],[2,12],[14,6],[8,-8]],22],
  [[[-30,40],[-64,56],[-58,84],[-80,98]],28],[[[44,40],[70,62],[62,86],[82,104]],26],[[[-14,32],[-44,52],[-34,80],[-54,102]],30],[[[26,32],[50,54],[38,80],[56,100]],28],[[[-2,30],[-20,52],[-8,78],[-26,104]],26],[[[10,28],[28,50],[12,74],[26,106]],28],[[[2,30],[8,50],[-4,70],[2,92]],18]],.36)}),
 flat:()=>({up:2,front:fade()+shape([[-74,104],[-84,70],[-84,18],[-74,6,1],[-30,2],[30,2],[74,6,1],[84,18],[84,70],[74,104],[62,88],[30,82],[-30,82],[-62,88]],c,shade(46)+Array.from({length:13},(_,i)=>{const x=-72+i*12;return ink(L([[x,i%2?78:66],[x*1.04,40],[x*1.04,i%2?20:12]]),i%2?6:8,i%2?INK:x>40?c:hi)}).join(''))}),
 thin:()=>({front:[-1,1].map(s=>form(P(at([[66,84],[86,92],[98,126],[98,164],[86,176],[78,160],[74,130]],s),true),s>0?sh:c,ink(at([[84,100],[90,130],[86,164]],s),7,s>0?c:hi)+ink(at([[76,96],[82,126],[80,158]],s),6),5)).join('')+form(P(L([[-86,104],[-78,70],[-44,40],[4,30],[52,42],[78,72],[70,76],[40,62],[2,60],[-34,72],[-60,98]]),true),c,ink(L([[-78,88],[-40,54],[4,44],[56,58]]),6,hi)+[[[-72,98],[-40,64],[2,53],[48,58]],[[-70,70],[-34,44],[8,36],[50,48]]].map(q=>ink(L(q),6,S)).join(''),5)}),
 wave:()=>{const A=[[8,24],[-48,20],[-94,60],[-110,130],[-108,210],[-124,290],[-114,360],[-130,428,1]],B=[[8,40],[-22,60],[-50,94],[-72,136],[-80,196],[-82,270],[-70,340],[-92,408]];
  return {back:mass(108,410),front:pair(A,B,5)+tint([[-4,34],[-54,52],[-86,110],[-92,200],[-102,290],[-94,360]])}},
 curtains:()=>({back:mass(92,262),front:pair([[4,22],[-44,18],[-88,50],[-104,110],[-104,180],[-96,244]],[[4,34],[-16,62],[-42,94],[-68,112],[-82,170],[-80,236]],5)+tint([[-2,34],[-40,50],[-76,96],[-92,170]])}),
 wet:()=>({back:mass(104,400),front:pair([[2,30],[-44,30],[-82,64],[-96,130],[-100,220],[-104,320],[-108,420,1]],[[2,42],[-20,70],[-42,102],[-56,150],[-64,230],[-72,310],[-88,396]],5)+strands([[[-14,44],[-44,92],[-46,170],[-54,250]],[[22,44],[40,100],[38,190],[46,262]]],16,INK)+strands([[[-14,48],[-44,92],[-46,166],[-53,236]],[[22,48],[40,100],[38,184],[45,248]]],9,c)+tint([[-10,44],[-54,80],[-76,150],[-82,260],[-92,370]])}),
 bangs:()=>({back:mass(108,410),front:pair([[0,24],[-52,22],[-94,64],[-108,140],[-110,230],[-116,320],[-108,416]],[[0,40],[-34,60],[-60,96],[-76,140],[-80,220],[-80,310],[-84,400]],5)+shape([[0,30],[44,38],[72,76],[78,118],[60,110],[50,120,1],[36,108],[24,120,1],[10,108],[-4,120,1],[-18,108],[-32,120,1],[-46,108],[-60,120,1],[-80,116],[-72,76],[-44,38]],c,shade(40)+flow([[-14,32],[-50,54],[-72,112]],[[10,32],[36,56],[62,110]],7,-1))+tint([[-60,36],[-94,100],[-98,220],[-98,340]])}),
 side:()=>({back:mass(96,300),front:lock([[-28,24],[24,16],[72,44],[92,100],[92,170],[98,226]],[[-28,44],[10,58],[46,84],[70,120],[78,170],[84,220]],4,1)+lock([[-18,18],[-70,24],[-104,80],[-116,160],[-122,250],[-134,340],[-116,430,1]],[[-18,48],[-40,72],[-62,110],[-78,170],[-76,250],[-60,330],[-72,410]],7)+tint([[-24,34],[-74,60],[-96,150],[-102,260],[-100,370]])}),
 half:()=>({up:6,back:mass(106,410),front:pair([[-60,70],[-94,96],[-106,160],[-108,250],[-116,330],[-106,412,1]],[[-60,90],[-72,120],[-80,170],[-82,250],[-80,320],[-88,396]],4)+puffs([[0,6,30]],0)+lit([[-20,12],[-14,-10],[6,-16]],[[-10,24],[-2,4],[14,-4]])+cut([[-22,20],[-6,-2],[18,-8]],[[2,30],[16,14],[20,0]])+back0()+band(0,34,15)+tint([[-82,110],[-94,190],[-96,280],[-98,370]])}),
 big:()=>({up:7,back:mass(134,420,10),front:pair([[4,-24],[-60,-24],[-118,20],[-138,90],[-142,170],[-136,250],[-146,330],[-126,410,1]],[[4,20],[-28,46],[-58,86],[-76,130],[-84,190],[-86,260],[-80,320],[-94,390]],7)+shape([[-52,52],[-30,8],[8,-2],[46,14],[62,58],[70,104,1],[50,90],[34,112,1],[16,92],[-4,116,1],[-18,92],[-42,110,1],[-52,92],[-72,106,1]],c,shade(34)+flow([[-10,6],[-44,40],[-60,96]],[[20,6],[44,42],[56,92]],5,-1))+tint([[-30,-8],[-90,40],[-112,140],[-112,260],[-118,360]])}),
 longcurl:()=>{const q=[
  [[[84,250],[112,290],[92,336],[122,372]],44],[[[72,240],[82,288],[66,326],[82,362]],34],[[[94,190],[136,226],[116,268],[156,300]],46],[[[72,180],[104,222],[80,268],[104,306]],42],
  [[[84,116],[130,150],[118,196],[156,222]],46],[[[70,120],[104,160],[78,206],[106,246]],38],[[[56,56],[110,82],[108,126],[146,146]],46],[[[66,150],[84,188],[64,222],[78,258]],24],
  [[[30,34],[84,60],[86,112],[118,150]],44],[[[10,28],[70,30],[92,70],[126,84]],40],[[[6,34],[52,56],[76,96],[64,140],[84,172]],32]];
  return {up:3,back:shape(sy([[0,40],[84,70],[104,180],[96,310],[70,326],[0,310]]),lo,''),front:shape([[4,28],[60,40],[92,84],[106,170],[108,250],[96,310],[70,296],[66,200],[76,130],[60,80],[0,56]],c,'',4)+shape(flip([[4,28],[60,40],[92,84],[106,170],[108,250],[96,310],[70,296],[66,200],[76,130],[60,80],[0,56]]),c,'',4)
   +locks(q.flatMap(([p,w],i)=>[[p,w],[flip(p).map(([x,y],k)=>[x+(i%2?3:-2)*k,y+(i%3-1)*5*(k&&1)]),w+(i%2?-3:3)]]))}},
 shag:()=>({back:mass(100,300),front:pair([[0,20],[-50,16],[-92,54],[-108,112],[-104,160],[-120,214],[-102,250],[-116,300,1]],[[0,36],[-32,58],[-58,92],[-74,130],[-82,170],[-84,214],[-76,246],[-80,276]],5)+shape([[-4,26],[36,34],[64,70],[74,120,1],[56,104],[44,126,1],[30,102],[10,118,1],[-6,98],[-28,122,1],[-40,102],[-62,124,1],[-70,82],[-42,36]],c,shade(36)+flow([[-10,32],[-46,58],[-60,108]],[[10,32],[36,60],[58,104]],6,-1))+tint([[-20,34],[-46,62],[-40,112]],[[14,38],[30,70],[34,106]])}),
 lob:()=>({back:mass(106,264,28),front:pair([[4,22],[-52,20],[-98,66],[-112,140],[-118,210],[-108,262],[-84,262]],[[4,40],[-32,60],[-58,94],[-76,132],[-82,190],[-78,236],[-76,254]],5)+tint([[-8,34],[-60,54],[-92,120],[-98,220]])}),
 bob:()=>({back:mass(108,256,28),front:pair([[0,22],[-56,20],[-100,66],[-112,140],[-116,210],[-106,254],[-84,254]],[[0,40],[-40,56],[-66,92],[-78,132],[-82,190],[-78,232],[-76,246]],4)+shape(sy([[0,26],[46,34],[74,74],[80,122,1],[40,116],[0,114]]),c,shade(42)+flow([[-14,30],[-50,54],[-74,118]],[[14,30],[50,56],[72,118]],8,-1))+tint([[-60,34],[-94,90],[-98,220]])}),
 mullet:()=>{const A=[[-74,120],[-98,156],[-104,220],[-118,290],[-104,340],[-118,384,1]],B=[[-70,136],[-80,170],[-82,220],[-84,280],[-76,330],[-84,360]];return {back:mass(104,370),front:pair(A,B,4)+shape([[-86,142],[-94,92],[-76,44],[-46,24],[-22,30],[0,14],[24,28],[50,20],[80,50],[94,92],[86,142],[76,122],[66,94],[42,108,1],[26,88],[6,106,1],[-14,86],[-34,106,1],[-54,90],[-70,118]],c,shade(46)+lit([[-78,112],[-74,70],[-46,38]],[[-46,90],[-36,60],[-12,36]],[[-6,90],[4,62],[22,42]])+cut([[-62,96],[-54,62],[-28,38]],[[-26,88],[-14,58],[4,30]],[[14,88],[24,60],[40,40]],[[50,92],[58,68],[58,46]])+tint([[-34,96],[-26,62],[-4,34]]))}},
 skullet:()=>({back:mass(104,390),front:ink(L([[-46,68],[-24,58],[2,56]]),10,'rgba(255,255,255,.55)')+pair([[-62,74],[-92,92],[-104,150],[-106,230],[-116,310],[-104,400,1]],[[-66,96],[-74,122],[-80,170],[-82,230],[-82,300],[-90,380]],4)+tint([[-80,104],[-92,170],[-94,260],[-98,360]])}),
 undercut:()=>({up:1,front:fade(.8,.4)+lock([[60,40],[14,8],[-46,8],[-96,56],[-112,130],[-108,200],[-122,274,1]],[[66,80],[30,88],[-14,98],[-52,122],[-74,170],[-78,220],[-92,272]],7,-1,shade(34,.7))+tint([[56,56],[0,46],[-56,74],[-88,140],[-94,230]])}),
 tail:()=>({back:lock([[24,40],[84,48],[128,96],[142,180],[140,270],[146,340],[116,404,1]],[[30,66],[64,84],[92,130],[98,200],[96,270],[104,330],[106,380]],5,1),front:back0()+tint([[-50,96],[-58,68],[-24,38]])+ink(L([[-78,134],[-88,176],[-80,218]]),13,INK)+ink(L([[-79,138],[-87,174],[-81,206]]),7,c)}),
 hightail:()=>({up:5,back:lock([[0,6],[60,-20],[118,10],[142,90],[140,190],[148,280],[126,370,1]],[[10,36],[50,28],[84,56],[98,120],[96,200],[106,270],[112,340]],6,1,tint([[34,2],[92,20],[120,100],[118,200],[126,310]])),front:shape([[-22,34],[-26,6],[-10,-14],[24,-20],[50,-8],[40,14],[22,34]],c,shade(20)+lit([[-14,24],[-12,4],[10,-10]])+cut([[2,28],[6,8],[30,-6]]))+back0()+band(0,33,20)}),
 topknot:()=>({up:4,front:fade(.85,.4)+puffs([[0,8,27]],0)+lit([[-18,12],[-12,-8],[6,-12]],[[-8,24],[2,6],[14,0]])+cut([[-20,20],[-4,0],[18,-4]],[[4,30],[16,14],[20,4]])+shape(sy([[0,34],[34,38],[62,60],[70,90],[52,88],[26,82],[0,88]]),c,shade(36)+flow([[-64,88],[-58,62],[-22,38]],[[0,86],[0,62],[0,36]],4,-1)+flow([[64,88],[58,62],[22,38]],[[0,86],[0,62],[0,36]],3,1))+band(0,34,14,0,COL.black)}),
 /* long hair in waves from a middle parting; a streak down each side of the face, a second colour further out */
 waves:()=>{const A=[[6,20],[-46,16],[-90,48],[-108,100],[-100,144],[-122,188],[-108,234],[-130,280],[-114,326],[-128,366],[-104,414,1]],B=[[6,38],[-20,56],[-48,88],[-72,126],[-64,168],[-82,212],[-68,256],[-84,302],[-72,342],[-84,380],[-80,404]],mid=t=>A.map((a,i)=>{const b=B[Math.min(i,B.length-1)];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}),st=(t,c,w)=>c?[-1,1].map(s=>ink(at(mid(t).slice(1).map(([x,y])=>[-x,y]),s),w,s>0?dark(c,.2):c)).join(''):'';
  return {back:mass(114,404),front:pair(A,B,5)+st(.74,h.streak,h.streak2?12:17)+st(.26,h.streak2,12)}},
 /* parted in the middle and blown back off the face in wings */
 feathered:()=>{const w=(p,x)=>[-1,1].map(s=>shape(p.map(([a,b,k])=>[-a*s,b,k]),s<0?c:sh,x.map((q,i)=>ink(at(q.map(([a,b])=>[-a,b]),s),i%2?7:9,i%2?s<0?deep:lo:s<0?hi:glow)).join(''))).join(''),glow=mix2(sh,c,.95);return {up:4,back:mass(128,330,6),
  front:w([[-70,196],[-104,214],[-150,206,1],[-128,246],[-152,262,1],[-120,296],[-134,328,1],[-96,318],[-78,268]],[[[-80,214],[-108,234],[-136,216]],[[-80,240],[-108,264],[-138,260]],[[-82,270],[-102,296],[-122,318]]])
   +w([[-74,132],[-100,150],[-156,142,1],[-136,182],[-158,206,1],[-112,226],[-76,214]],[[[-80,150],[-112,170],[-144,150]],[[-80,176],[-108,194],[-146,200]]])
   +w([[4,6],[-44,-8],[-96,10],[-130,58],[-160,84,1],[-142,118],[-160,144,1],[-116,164],[-84,150],[-66,114],[-34,82],[4,40]],[[[-2,20],[-52,24],[-94,66],[-140,100]],[[-4,30],[-48,48],[-84,96],[-122,122]],[[-2,38],[-40,66],[-68,108],[-102,144]]])}},
 /* a coat of fur: sleek over the skull, a point on the brow, and tufts down the cheeks */
 ruff:()=>({up:1,back:shape(sy([[0,40],[80,60],[98,120],[116,170,1],[104,176],[118,214,1],[96,214],[104,252,1],[74,250],[0,262]]),c,shade(40)),front:[-1,1].map(s=>shape([[84,84],[100,128],[122,164,1],[104,168],[120,206,1],[98,206],[104,246,1],[78,226],[66,196],[72,150]].map(([x,y,k])=>[x*s,y,k]),s<0?c:sh,[[[86,130],[98,154]],[[86,170],[100,194]],[[80,202],[92,226]]].map(p=>ink(at(p,s),8,s<0?hi:deep)).join(''),5)).join('')
  +shape(sy([[0,28],[48,34],[82,64],[92,112],[86,142],[74,118],[58,92],[36,86],[22,96],[0,126,1]]),c,shade(42)+lit([[-68,84],[-58,58],[-34,44]])+[[0,46,104],[-22,46,86],[22,46,86]].map(([x,a,b])=>ink(L([[x,a],[x*.8,b]]),10,lo)).join(''))}),
 /* bare on top, a cloud of hair round the sides */
 prof:()=>({back:shape(sy([[0,100],[78,100],[88,150],[80,192],[60,202],[0,200]]),lo,''),front:ink(L([[-44,62],[-24,50],[2,48]]),10,'rgba(255,255,255,.6)')+[-1,1].map(s=>speck([[62,96],[58,108],[62,120],[58,132],[64,144]].map(([x,y])=>[x*s,y]),mix2(s>0?SH:S,c,.45))).join('')
  +locks([-1,1].flatMap(s=>[[[[72,148],[92,160],[86,182],[104,194]],24],[[[70,122],[98,130],[98,154],[122,162]],32],[[[68,98],[96,96],[104,122],[128,126]],32],[[[70,94],[84,76],[102,86],[116,76]],22],[[[72,106],[82,128],[74,146],[86,166]],20]].map(([p,w])=>[p.map(([x,y])=>[x*s,y]),w])),.36)}),
 tuft:()=>({up:7,front:fade(.95,.6)+shape([[-80,112],[-90,72],[-74,34],[-46,8],[-26,-24],[8,-44],[48,-40],[74,-14],[70,14,1],[52,-4],[34,2],[44,26],[74,44],[88,78],[80,112],[66,92],[34,82],[0,88],[-32,82],[-62,94]],c,shade(48)+flow([[-72,96],[-70,56],[-40,16],[-4,-22],[40,-26]],[[52,82],[48,58],[26,30],[20,2],[56,-14]],6,-1))+shape([[-88,96,1],[-100,128],[-92,150,1],[-104,170,1],[-82,170],[-74,126]],c,'',5)+shape([[88,96,1],[100,128],[92,150,1],[104,170,1],[82,170],[74,126]],sh,'',5)}),
 wild:()=>({up:3,back:shape([[-60,20,1],[-96,6,1],[-92,42,1],[-126,48,1],[-106,78,1],[-138,100,1],[-108,118,1],[-134,152,1],[-104,158,1],[-120,196,1],[-90,190,1],[-84,222,1],[84,222,1],[90,190,1],[120,196,1],[104,158,1],[134,152,1],[108,118,1],[138,100,1],[106,78,1],[126,48,1],[92,42,1],[96,6,1],[60,20,1]],c,shade(40)+[-1,1].map(s=>[[[92,70],[124,56]],[[96,110],[130,104]],[[92,150],[126,150]],[[84,182],[110,190]]].map(p=>ink(at(p,s),7,s<0?hi:deep)).join('')).join('')),front:shape([[-86,120,1],[-96,84],[-88,50,1],[-104,30,1],[-70,30,1],[-74,2,1],[-40,16,1],[-24,-14,1],[-4,10,1],[24,-12,1],[34,14,1],[68,0,1],[66,30,1],[100,28,1],[88,52,1],[96,86],[86,120,1],[70,86,1],[58,108,1],[42,84,1],[24,112,1],[8,84,1],[-14,114,1],[-28,84,1],[-48,110,1],[-62,86,1]],c,shade(36)+lit([[-72,82],[-66,54],[-48,34]],[[-34,80],[-26,48],[-10,24]],[[8,78],[14,48],[24,22]])+cut([[-52,92],[-46,62],[-30,36]],[[-6,94],[-4,62],[6,32]],[[36,88],[38,60],[44,34]]))+[-1,1].map(s=>shape([[-70,92,1],[-72,150,1],[-80,134,1],[-86,176,1],[-96,140,1],[-104,150,1],[-96,88,1]].map(([x,y,k])=>[-x*s,y,k]),s<0?c:sh,'',5)).join('')}),
 potter:()=>({up:10,front:back0(34,1)+shape([[-70,-34,1],[-62,-44,1],[72,30,1],[66,42,1]],'#ffe0a8',fill(P(L([[-80,-20],[80,60],[80,44],[-60,-34]]),true),'#8a5628'),5)+puffs([[-24,10,25],[24,12,24],[0,-16,26],[-14,22,22],[18,28,20]])+[[[-34,-8],[-52,-22],[-58,-40]],[[20,-34],[34,-52],[52,-50]],[[44,6],[64,-2],[74,-18]],[[-46,24],[-66,18],[-78,2]]].map(p=>ink(L(p),13,INK,'in')+ink(L(p),7,c,'in')).join('')+[-1,1].map(s=>[[[70,104],[92,150],[84,190],[98,232]],[[60,92],[78,130],[72,168]]].map(p=>ink(at(p,s),14,INK)+ink(at(p,s),8,s>0?sh:c)).join('')).join('')+strands([[[-20,64],[-34,84],[-30,108]],[[10,62],[26,86],[20,112]]],9,INK)}),
 buns:()=>({up:3,front:back0(32,1)+[-1,1].map(s=>puffs([[s*62,26,31]],0)+ink(L([[s*62-20,30],[s*62-12,8],[s*62+10,4]]),9,s>0?c:hi)+ink(L([[s*62-10,40],[s*62-2,22],[s*62+14,18]]),6)+ink(L([[s*62+6,46],[s*62+20,34],[s*62+18,16]]),6)).join('')+[-1,1].map(s=>ink(at([[74,120],[88,166],[82,214]],s),13,INK)+ink(at([[75,124],[87,164],[82,202]],s),7,s>0?sh:c)).join('')}),
 pigtails:()=>({front:pair([[-72,70],[-112,58],[-140,104],[-142,180],[-136,250],[-146,310,1]],[[-76,94],[-98,104],[-102,150],[-102,210],[-108,250],[-116,288]],4)+back0(32,1)+band(-82,78,13,60)+band(82,78,13,-60)+tint([[-90,78],[-120,120],[-120,220]])}),
 braids:()=>({front:plait([[84,140],[96,190],[100,260],[96,350],[98,392]],25,1,COL.pink)+plait([[-84,140],[-96,190],[-100,260],[-96,350],[-98,392]],25,-1,COL.pink)+back0(32,1)}),
 sidebraid:()=>({back:mass(92,250),front:back0()+plait([[-84,214],[-94,256],[-96,320],[-90,380],[-94,424]],32,-1,COL.gold)+lock([[-60,96],[-96,120],[-108,180],[-104,226],[-92,244]],[[-64,112],[-74,140],[-84,180],[-84,214],[-86,240]],3)}),
 crownbraid:()=>({front:back0(30)+plait([[-92,128],[-88,88],[-62,56],[-22,42],[22,42],[62,56],[88,88],[92,128]],26,-1)}),
 cornrows:()=>({back:[-104,-84,84,104].map(x=>rope([[x*.7,120],[x*.95,200],[x,300],[x,350]],13,x)).join(''),front:shape(sy([[0,42],[46,48],[76,78],[86,118],[80,148],[72,118],[56,94],[28,84],[0,88]]),mix2(S,lo,.62),shade(60,.5)+[-68,-46,-23,0,23,46,68].map(x=>{const p=[[x*1.04,Math.abs(x)>60?136:92+Math.abs(x)*.2],[x*1.08,72+Math.abs(x)*.3],[x*.62,42]];return ink(L(p.map(([a,b])=>[a,b])),24,INK,'in')+ink(L(p),17,x>30?sh:c,'in')+walk(p,11).map(([a,b],i)=>i%2?ink(L([[a-7,b-2],[a,b+3],[a+7,b-2]]),5):ink(L([[a-4,b-3],[a-1,b+3]]),6,x>30?c:hi)).join('')}).join(''),5)}),
 boxbraids:()=>{const q=[[62,130,420],[52,108,404],[36,88,380]];return {back:mass(116,380),front:q.map(([x,e,z],i)=>rope([[x*.9,70],[e*.92,120],[e+4,220],[e,z]],15,1,COL.gold,i===1)+rope([[-x*.9,70],[-e*.92,120],[-e-4,220],[-e,z]],15,-1,COL.gold,i===1)).join('')+shape(sy([[0,26],[50,32],[84,64],[94,112],[84,126],[70,104],[52,90],[0,86]]),c,shade(44)+[-70,-50,-30,-10,10,30,50,70].map((x,i)=>ink(L([[x*1.15,112-Math.abs(x)*.1],[x*1.1,70],[x*.3,30]]),6)+ink(L([[x*1.15+8,96],[x*1.02+7,64],[x*.3+4,36]]),7,x>28?c:hi)).join(''))}},
 viking:()=>({front:fade(.55,.18)+plait([[66,96],[96,150],[106,230],[102,310],[104,384]],30,1,COL.gold)+shape(sy([[0,18],[34,24],[56,46],[62,92],[48,90],[0,98]]),c,shade(30)+flow([[-58,90],[-52,60],[-28,28]],[[-22,96],[-22,60],[-14,24]],3,-1)+flow([[58,90],[52,60],[28,28]],[[22,96],[22,60],[14,24]],3,1))+plait([[0,96],[0,70],[0,46],[0,28]],27,-1)}),
 dreads:()=>{const q=[[66,134,372],[60,114,408],[48,92,384]];return {back:mass(118,360),front:q.map(([x,e,z],i)=>rope([[x*.8,60],[e*.9,120],[e+5,220],[e-2,z]],21,1,'',i===1)+rope([[-x*.8,60],[-e*.9,120],[-e-5,220],[-e+2,z]],21,-1,'',i===1)).join('')+shape(sy([[0,26],[50,32],[84,62],[94,110],[84,128],[70,104],[52,88],[0,86]]),lo,'')+[70,46,22].map(x=>rope([[x*1.14,82+x*.36],[x*1.08,68],[x*.8,48],[x*.3,34]],20,1)+rope([[-x*1.14,82+x*.36],[-x*1.08,68],[-x*.8,48],[-x*.3,34]],20,-1)).join('')+rope([[0,80],[0,60],[0,36]],20,-1)}},
 twists:()=>({up:2,front:fade()+[[-62,72,-58],[62,72,58],[-46,54,-38],[46,54,38],[-24,46,-20],[24,46,20],[0,44,0],[-54,86,-52],[54,86,50],[-34,76,-28],[34,76,28],[-12,72,-10],[13,72,10]].map(([x,y,a],i)=>{const t=a*Math.PI/180,l=i<7?48:40,d=k=>[x+Math.sin(t)*k,y-Math.cos(t)*k];return ink(L([d(-14),d(l*.45),d(l+6)]),34,INK,'in')+ink(L([d(-12),d(l*.45),d(l)]),24,x>34?sh:c,'in')+ink(L([d(l*.05),d(l*.75)].map(([p,q])=>[p-3,q])),8,x>34?c:hi)+[.2,.5].map(k=>{const [p,q]=d(l*k);return ink(L([[p-7,q-4],[p+7,q+4]]),5)}).join('')}).join('')}),
 /* pushed out below a brim, big round clouds either side of the face */
 afrohat:()=>({front:[-1,1].map(s=>{const f=l=>l.map(([x,y,z])=>[x*s,y,z]);return curls(f([[60,72],[100,64],[128,94],[134,136],[116,176],[88,194],[78,168],[74,130],[66,100]]),f([[92,64,13],[114,76,13],[130,100,13],[135,128,13],[128,156,13],[110,180,13],[90,192,11]]),f([[84,84,12],[108,90,12],[90,110,12],[118,116,12],[96,136,12],[122,142,12],[96,162,12],[110,170,11]]))}).join('')}),
 puffhat:()=>({front:[-1,1].map(s=>{const f=l=>l.map(([x,y,z])=>[x*s,y,z]);return curls(f([[74,96],[104,100],[134,120],[144,150],[128,180],[98,184],[80,164],[74,130]]),f([[98,102,12],[122,108,13],[142,130,13],[144,156,12],[126,180,12],[100,184,11]]),f([[92,116,11],[116,122,12],[98,142,12],[126,146,12],[110,166,11]]))}).join('')}),
 afro:()=>{const o=[[0,-14],[34,-12],[66,-2],[94,18],[116,44],[129,76],[131,110],[122,142],[106,170]];return {up:5,front:curls(sy([[0,-10],[64,0],[112,42],[126,106],[114,160],[94,182],[80,146],[68,108],[36,88],[0,86]]),[...o,...flip(o)].map(([x,y])=>[x,y,12]),
  [[-14,4],[24,6],[58,18],[-50,18],[-84,42],[-30,34],[6,34],[42,42],[78,52],[-62,56],[-104,78],[-14,64],[24,66],[60,76],[102,86],[-84,88],[-44,82],[-108,118],[-86,132],[88,112],[112,124],[-100,154],[96,150]].map(([x,y])=>[x,y,12]))}},
 puffpair:()=>({up:3,front:[-1,1].map(s=>{const f=l=>l.map(([x,y,z])=>[x*s,y,z]);return curls(f([[62,40],[70,8],[100,0],[126,22],[132,56],[114,86],[84,82],[70,66]]),f([[78,10,13],[104,6,14],[126,28,14],[130,58,13],[112,82,13],[88,84,10]]),f([[84,18,11],[108,22,12],[92,44,12],[118,48,12],[104,70,11]]))}).join('')+back0(34,1)+band(-70,64,13,-50,COL.gold)+band(70,64,13,50,COL.gold)}),
 hightop:()=>({up:10,front:fade()+shape([[-72,104],[-82,70],[-88,-26],[-78,-42,1],[-30,-48],[30,-48],[78,-42,1],[88,-26],[82,70],[72,104],[62,88],[30,82],[-30,82],[-62,88]],c,shade(50)+Array.from({length:55},(_,i)=>{const x=-78+(i*47)%160,y=-34+Math.floor(i/5)*11;return ink(L([[x-8,y+4],[x,y-5],[x+8,y+3]]),7,i%2?INK:x>44?c:x<0&&y<30?hi:mix2(c,hi,.4))}).join(''))}),
 mohawk:()=>({up:9,front:fade(.5,.18)+shape([[-26,92],[-34,50],[-46,8,1],[-30,14],[-34,-26,1],[-14,-14],[-6,-46,1],[8,-18],[28,-36,1],[28,-4],[46,-6,1],[38,48],[28,92],[0,102]],c,shade(16)+lit([[-20,84],[-26,44],[-38,16]],[[-12,88],[-16,32],[-28,-14]],[[0,90],[-2,30],[-6,-32]])+cut([[-16,90],[-22,40],[-28,16]],[[-6,92],[-8,34],[-14,-10]],[[10,92],[10,34],[10,-14]],[[20,88],[24,40],[28,0]])+tint([[-6,86],[-6,30],[-6,-36]]))}),
 liberty:()=>({up:8,front:fade(.5,.18)+[[-38,82,-62,86],[38,82,62,86],[-26,74,-38,102],[26,74,38,102],[-10,70,-13,108],[12,72,13,106]].map(([x,y,a,l])=>{const t=a*Math.PI/180,q=(d,w)=>[x+Math.sin(t)*d+Math.cos(t)*w,y-Math.cos(t)*d+Math.sin(t)*w];return shape([q(-16,-17),q(l*.4,-13),[...q(l,0),1],q(l*.4,13),q(-16,17)],x>20?sh:c,fill(P(L([q(-30,5),q(l*.5,4),q(l,1),q(l*.5,40),q(-30,40)]),true),x>20?lo:sh)+ink(L([q(0,-8),q(l*.4,-6),q(l*.85,-1)]),8,x>20?c:hi)+(h.streak?fill(P(L([[...q(l*.62,-30),1],[...q(l*1.1,-30),1],[...q(l*1.1,30),1],[...q(l*.62,30),1]]),true),h.streak):''),5)}).join('')})
 };
 return Object.assign({back:'',front:'',up:0},(ST[h.k]||ST.short)())}
/* where the mouth sits (in pixels) when a moustache pushes it down; 39 otherwise */
const MOUTH={pencil:41,stache:41,handlebar:41,walrus:43,friendly:41};
/* facial hair, over the face and under the hair. jw, ch, by: half the jaw's width, half the chin's, where the chin ends */
function beard(r,form,jw,ch,by){const b=r.beard,c=b.c,hi=b.hi,sh=b.sh,[S,SH]=SKINS[r.skin],L=q=>at(q),{shape,sy,flip,strands,lit,cut,shade,flow,lock,pair,puffs,plait,deep}=strandKit(form,b),e=jw-62;
 /* a moustache: half of it, mirrored, with a strand along l */
 const mo=(p,l,w=5)=>[1,-1].map(s=>form(P(at(p,s),true),s>0?sh:c,l?ink(at(l,s),7,s>0?c:hi):'',w)).join('');
 const tache=()=>mo([[0,212],[16,208],[36,216],[54,228],[44,236],[20,232],[0,230]],[[8,216],[26,218],[42,226]]);
 /* the skin round the mouth */
 const lips=(y=244,w=30,h=12)=>fill(P(L([[-w,y],[-w*.6,y-h],[w*.6,y-h],[w,y],[w*.6,y+h],[-w*.6,y+h]]),true),S)+fill(P(L([[4,y-h],[w*.6,y-h],[w,y],[w*.6,y+h],[4,y+h]]),true),SH);
 /* a band along the jaw: out, the outer edge and in, the inner one, both from the ear to the middle of the chin */
 const jaw=(out,inn,n=3)=>shape([...out,...flip(out.slice(0,-1)).reverse(),...flip(inn),...inn.slice(0,-1).reverse()],c,shade(30)+flow(flip(out),flip(inn),n,-1)+flow(out,inn,n,1),5);
 /* a full beard from the sideburns down; end: its lower edge on the right, from the jaw to the middle */
 const full=(end,x='',cl)=>{const lo=end[end.length-1][1];return shape(sy([[0,212],[18,212],[40,226],[56,222],[68,196],[74,150],[86,146],[88,196],[84+e*.6,244],...end]),c,shade(32)+
   flow([[-82,170],[-82,226],[-72,268],[end[end.length-2][0]*-1-4,lo-16]],[[-30,254],[-24,270],[-14,290],[-4,lo-4]],5,-1)+flow([[82,170],[82,226],[72,268],[end[end.length-2][0]+4,lo-16]],[[30,254],[24,270],[14,290],[4,lo-4]],4,1)+(cl?'':cut([[0,266],[1,(266+lo)/2],[0,lo-6]]))+x,cl===2?0:6)+lips(246,27,9)+tache()};
 const at0=(p,s)=>s>0?p:flip(p);
 /* tight round curls: each one a ring with its own dark middle */
 const curls=l=>l.map(([x,y,z])=>{const d=x>30,X=CX+x;return `<circle cx="${X}" cy="${y}" r="${z}" fill="${d?sh:c}" stroke="${INK}" stroke-width="6"/>`+ink(L([[x-z*.62,y+z*.2],[x-z*.5,y-z*.5],[x+z*.1,y-z*.66],[x+z*.5,y-z*.3]]),9,d?c:hi)+(z>15?ink(L([[x-z*.3,y+z*.1],[x,y-z*.25],[x+z*.34,y+z*.05],[x+z*.1,y+z*.42],[x-z*.36,y+z*.45]]),8,d?b.lo:deep):'')}).join('');
 /* short tufts pointing down and out, like coarse hair */
 const tufts=l=>l.map(([x,y],i)=>{const o=x/9+(i%3-1)*5,d=x>38;return ink(L([[x,y-14],[x+o*.4,y+4],[x+o,y+22]]),12,d?b.lo:deep,'in')+ink(L([[x-9,y-18],[x-9+o*.4,y-2],[x-9+o,y+14]]),11,d?c:hi,'in')}).join('');
 /* a thick plait hanging from the chin, its strands crossing left and right, tied off with a tuft */
 const ring=(y,w)=>shape([[-w-4,y,1],[w+4,y,1],[w+3,y+18,1],[-w-3,y+18,1]],COL.gold,fill(P(L([[w*.3,y-4],[w*.3,y+24],[w+9,y+24],[w+9,y-4]]),true),dark(COL.gold,.42))+ink(L([[-w,y+7],[-w*.2,y+7]]),7,'#fff0bd'),5);
 const braid=(y0,y1,w)=>{const n=Math.max(3,Math.round((y1-y0)/(w*1.5)));let o=shape([[-w*.5,y1-6,1],[w*.5,y1-6,1],[w*.75,y1+w*.7],[0,y1+w*1.5,1],[-w*.75,y1+w*.7]],c,shade(4)+ink(L([[-w*.2,y1],[-w*.3,y1+w]]),7,hi),5);
  /* each side bulges between the other side's crossings */
  const m=n*2,k=y=>w*(1-.3*(y-y0)/(y1-y0)),e=s=>{const q=[];for(let i=0;i<=m;i++){const y=y0+i*(y1-y0)/m;q.push([s*k(y)*(((i+(s>0?1:0))%2)?1.08:.74),y])}return q},hh=(y1-y0)/n;let x=shade(w*.45);
  for(let i=-1;i<n;i++)[-1,1].forEach(s=>{const y=y0+(i+(s>0?.5:0))*hh,z=k(y);x+=ink(L([[s*z*1.1,y],[s*z*.5,y+hh*.28],[-s*z*.3,y+hh*.86]]),8)+ink(L([[s*z*.8,y+hh*.42],[s*z*.4,y+hh*.6],[s*z*.05,y+hh*.9]]),8,s>0?mix2(sh,c,.8):hi)});
  o+=shape([...e(-1),...e(1).reverse()],c,x,6);
  return o+ring(y1-10,w*.6)};
 const tuft=()=>shape([[-9,252,1],[9,252,1],[7,268],[0,274],[-7,268]],c,'',4);
 const goat=(lo=318)=>shape([[-8,254,1],[8,254,1],[14,264],[36,262,1],[36,288],[18,lo-8],[0,lo],[-18,lo-8],[-36,288],[-36,262,1],[-14,264]],c,shade(12)+lit([[-26,272],[-22,290],[-12,lo-14]],[[-6,264],[-7,284],[-4,lo-8]])+cut([[-16,272],[-14,292],[-6,lo-8]],[[6,266],[7,286],[4,lo-8]]),5);
 const chop=(low)=>pair([[-74,142],[-88,150],[-88,206],[-76,244],[-52,low]],[[-70,150],[-70,176],[-62,206],[-46,224],[-34,low-18]],3);
 const ST={
 stubble:()=>'',heavy:()=>'',
 tentacles:()=>{const l=[[[58,214],[84,262],[70,316],[96,356],[122,340]],[[40,250],[54,312],[36,366],[58,410],[84,398]],[[14,262],[20,330],[6,386],[22,430],[44,424]]];const one=(q,s)=>ink(at([q[0],...q],s),38,INK,'in')+ink(at([q[0],...q],s),27,s>0?sh:c,'in')+[1,2,3].map(i=>{const [x,y]=q[i];return `<circle cx="${f1(CX+s*x-(s<0?4:0))}" cy="${y-14}" r="6" fill="${s>0?c:hi}"/>`}).join('');
  return [0,1,2].map(i=>one(l[i],1)+one(l[i],-1)).join('')},
 soul:()=>shape([[-13,236,1],[13,236,1],[10,252],[0,264],[-10,252]],c,'',4),
 strap:()=>jaw([[86,146],[86,200],[jw+11,242],[ch+14,by+2],[0,by+9]],[[75,146],[74,198],[jw-2,234],[ch,by-16],[0,by-10]],1),
 boxed:()=>full([[jw+8,266],[ch+16,by+6],[0,by+12]]),
 stache:()=>mo([[0,212],[16,206],[38,216],[62,236],[52,246],[26,240],[0,234]],[[8,216],[30,220],[50,234]]),
 pencil:()=>strands([[[-5,207],[-24,206],[-48,217]]],13,b.lo)+strands([[[5,207],[24,206],[48,217]]],13,b.lo),
 handlebar:()=>mo([[0,212],[18,206],[42,218],[60,224],[70,212],[72,196,1],[84,206],[84,226],[70,242],[46,244],[22,238],[0,232]],[[8,216],[34,222],[62,234],[76,222]]),
 walrus:()=>mo([[0,206],[22,202],[48,214],[66,244],[62,264,1],[50,252],[40,264,1],[28,252],[16,262,1],[0,252]],[[10,210],[34,216],[50,240]])+cut([[-20,216],[-32,234],[-36,250]],[[-6,216],[-12,234],[-14,250]],[[20,216],[32,234],[36,250]],[[6,216],[12,234],[14,250]]),
 horse:()=>mo([[0,212],[24,208],[46,220],[54,250],[53,300],[36,304],[32,256],[22,236],[0,231]],[[8,216],[34,222],[44,248],[45,290]]),
 fu:()=>mo([[0,214],[26,210],[46,222],[55,252],[58,304],[54,362,1],[43,304],[40,256],[28,234],[0,228]],[[10,218],[36,224],[48,254],[51,320]]),
 chops:()=>chop(268),
 friendly:()=>chop(262)+mo([[0,210],[16,206],[38,214],[62,228],[60,250],[40,246],[20,238],[0,232]],[[8,215],[30,220],[52,236]]),
 goatee:()=>goat(),
 circle:()=>shape(sy([[0,210],[24,208],[46,222],[52,250],[46,284],[24,306],[0,310]]),c,shade(22)+lit([[-40,230],[-46,254],[-36,286]],[[-20,274],[-18,290],[-8,302]])+cut([[-30,268],[-28,284],[-16,300]],[[8,276],[10,290],[6,302]]),5)+lips(246,30,15)+tache()+tuft(),
 vandyke:()=>mo([[0,212],[18,207],[40,217],[58,222],[68,208],[70,196,1],[79,206],[76,226],[60,238],[36,236],[0,230]],[[8,216],[34,221],[60,229]])+shape([[-8,252,1],[8,252,1],[12,264],[28,268,1],[22,302],[0,344,1],[-22,302],[-28,268,1],[-12,264]],c,shade(8)+lit([[-18,276],[-14,300],[-4,328]])+cut([[-4,266],[-5,296],[-1,326]]),5),
 goatbraid:()=>braid(306,430,21)+goat(322),
 beard:()=>full([[jw+14,272],[ch+26,304],[20,322],[0,318]]),
 lincoln:()=>jaw([[87,146],[88,204],[jw+16,254],[ch+22,304],[0,322]],[[75,150],[70,200],[jw-14,232],[ch-2,256],[0,262]],4),
 curlbeard:()=>curls([...flip([[80,158,13],[84,184,16],[84,212,19]]),[80,158,13],[84,184,16],[84,212,19],[-78,244,23],[78,244,23],[-30,340,22],[32,340,22],[-66,280,25],[66,280,25],[0,346,22],[-50,316,25],[50,316,25],[-20,314,24],[20,314,24],[-38,278,23],[38,278,23],[0,284,24]])+lips(246,24,9)+tache(),
 bushy:()=>{const half=[[90,150],[98,186],[112,196,1],[106,220],[126,236,1],[116,256],[134,278,1],[118,294],[128,322,1],[106,328],[108,356,1],[84,352],[78,380,1],[54,366],[42,394,1],[22,374],[0,396,1]];
  return shape([[0,212],[18,212],[40,226],[56,222],[68,196],[74,150],...half,...flip(half.slice(0,-1)).reverse(),[-74,150],[-68,196],[-56,222],[-40,226],[-18,212]],c,shade(40)+tufts([[-92,200],[-100,236],[-104,276],[-96,314],[-78,344],[-46,364],[-10,370],[28,366],[60,350],[84,320],[98,280],[96,240],[90,204],[-76,234],[-74,276],[-62,312],[-32,334],[2,342],[36,332],[62,306],[72,270],[-46,276],[-26,304],[8,312],[36,290],[0,280]]))+lips(246,27,9)+tache()},
 long:()=>full([[jw+14,280],[62,330],[44,372],[18,388],[0,380]]),
 forked:()=>{const tail=s=>lock(at0([[jw+16,262],[88,310],[92,360],[100,410],[84,474,1]],s),at0([[2,290],[12,336],[24,378],[46,424],[84,474,1]],s),4,s);
  return tail(1)+tail(-1)+full([[jw+16,268],[70,304],[30,322],[0,306,1]],'',1)},
 braidbeard:()=>braid(312,524,33)+full([[jw+16,272],[62,314],[28,334],[0,332]],'',1)+ring(326,30),
 wizard:()=>{const A=[[jw+18,262],[92,318],[80,372],[88,424],[62,478],[44,530],[18,574],[-30,596,1]],B=[[-jw-18,262],[-94,320],[-82,376],[-78,430],[-54,484],[-40,530],[-34,560],[-30,596,1]];
  const w=(t,i0,i1)=>A.slice(i0,i1).map((p,i)=>[B[i+i0][0]+(p[0]-B[i+i0][0])*t+(i%2?6:-6),p[1]]);
  return shape([...B,...A.slice(0,-1).reverse()],c,shade(36)+[[.1,0,5],[.3,1,7],[.46,2,6]].map(q=>ink(L(w(...q)),12,hi)).join('')+[[.2,0,6],[.4,1,8]].map(q=>ink(L(w(...q)),7,deep)).join('')+[[.62,0,5],[.8,2,7]].map(q=>ink(L(w(...q)),9,mix2(sh,c,.95))).join('')+[[.72,1,7],[.9,0,5],[.55,3,8]].map(q=>ink(L(w(...q)),7,b.lo)).join(''))+full([[jw+10,262],[52,288],[26,300],[0,302]],'',2)
   +mo([[0,208],[22,204],[46,216],[64,246],[72,290],[68,330],[84,372,1],[56,352],[46,310],[40,266],[24,238],[0,232]],[[10,215],[34,222],[50,252],[56,300],[62,340]],6)},
 };
 return (ST[b.k]||ST.stubble)()}
function sockets(r,F,SH){return (r.mask?'':[-1,1].map(s=>fill(P(at([[14,146],[36,142],[60,148],[58,166],[36,174],[16,168]],s),true),SH)).join(''))+(r.paint?paint(r,F?162:158):'')}
/* ---------- the pixels ---------- */
/* the picture is W x H pixels of K units each; a stamp's place is in those pixels, measured from the middle of the face (column 60) */
const K=6,W=80,H=107,NP=W*H;
const load=svg=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(new Error('look'));im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
const CK=new Int32Array(36),CN=new Float64Array(36),INKN=0x0d0b11,MARKN=0xff00fe;
/* chin down: the forehead comes forward and the face sits lower. nod(y): where a height on the upright head ends up · unnod: the way back */
const NOD=[[-40,-26],[40,56],[96,144],[150,194],[198,233],[234,262],[290,308],[400,406],[720,723]],lerp=(t,y,a,b)=>{let i=1;while(i<t.length-1&&y>t[i][a])i++;const p=t[i-1],q=t[i];return p[b]+(y-p[a])*(q[b]-p[b])/(q[a]-p[a])},nod=y=>lerp(NOD,y,0,1),unnod=y=>lerp(NOD,y,1,0);
/* turned: the shoulder on the left comes to the camera, the other one goes away from it, from the neck down */
const turn=(x,y)=>{const f=Math.max(0,Math.min(1,(y-286)/70)),d=x-CX-26*f;return [CX+d*(d<0?1-.12*f:1+.34*f),y+f*(d<0?0:-d*.08)]};
/* a drawing as w x h pixels of its own flat colours, the same ones in every browser. With shape-rendering="crispEdges" Safari paints every pixel a
   shape touches and Chrome only those whose middle is inside it, which made lines thicker on an iPhone than in cast.webp. So it is drawn ZM times
   the size with soft edges, which they agree on, and the middle of each pixel is read: on an edge, it takes the nearest flat colour beside it */
const ZM=3;let ZC=null;
async function flatPix(svg,w,h,mv){const im=await load(svg.replace(/ width="(\d+)" height="(\d+)"/,(m,a,b)=>` width="${a*ZM}" height="${b*ZM}"`)),Wz=w*ZM,Hz=h*ZM,c=ZC=ZC||document.createElement('canvas');c.width=Wz;c.height=Hz;
 const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,mv?mv[0]*ZM:0,mv?mv[1]*ZM:0);const s=new Uint32Array(x.getImageData(0,0,Wz,Hz).data.buffer),o=new Uint32Array(w*h),flat=new Set([0]);
 for(const [,q] of svg.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)){const v=parseInt(q.length===3?q.replace(/./g,'$&$&'):q,16);flat.add((0xff000000|(v&255)<<16|v&0xff00|v>>16)>>>0)}
 /* a see-through colour isn't in the list: it counts where everything round it is the same */
 const sure=(X,Y)=>{const v=s[Y*Wz+X];if(flat.has(v))return true;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(X+a>=0&&Y+b>=0&&X+a<Wz&&Y+b<Hz&&s[(Y+b)*Wz+X+a]!==v)return false;return true};
 for(let j=0,p=0;j<h;j++)for(let i=0;i<w;i++,p++){const X=i*ZM+(ZM>>1),Y=j*ZM+(ZM>>1),v=s[Y*Wz+X];if(v>>>24<128)continue;if(sure(X,Y)){o[p]=v;continue}
  let best=v,top=1e9;for(let b=-2;b<3;b++)for(let a=-2;a<3;a++){const A=X+a,B=Y+b;if(A<0||B<0||A>=Wz||B>=Hz)continue;const q=s[B*Wz+A];if(q>>>24<128||q===best||!sure(A,B))continue;
   const e=((q&255)-(v&255))**2+((q>>8&255)-(v>>8&255))**2+((q>>16&255)-(v>>16&255))**2+(a*a+b*b)*.01;if(e<top){top=e;best=q}}
  o[p]=(best|0xff000000)>>>0}
 return o}
/* one layer, shrunk to the grid: the commonest colour of each block wins (the outline counts a little extra); null is see-through */
async function layer(svg,x,warp){const d=await flatPix(svg,480,640),G=new Array(NP);
 for(let j=0,at=0;j<H;j++)for(let i=0;i<W;i++,at++){let n=0,best=-2,top=0;for(let b=0;b<K;b++)for(let a=0;a<K;a++){let X=i*K+a,Y=j*K+b;if(warp){[X,Y]=warp(X,Y);X=Math.round(X);Y=Math.round(Y)}
   const v=X<0||Y<0||X>479?0:d[Math.min(639,Y)*480+X],k=v>>>24<128?-1:(v&255)<<16|v&0xff00|v>>>16&255;let q=0;while(q<n&&CK[q]!==k)q++;if(q===n){CK[n]=k;CN[n++]=0}CN[q]+=k===INKN?1.2:1;if(k===best)top=CN[q];else if(CN[q]>top){best=k;top=CN[q]}}
  G[at]=best<0?null:best}
 return G}
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
/* lines inside the figure take a dark tone of what they run through, as folds and shadows do in a photo */
function tones(G,Z,{S,SH,MID,HS,HIN,INKc}){const src=G.slice();for(let j=0;j<H;j++)for(let i=0;i<W;i++){const p=j*W+i,v=src[p];if(v===null)continue;if((v>>16)>90&&(v>>8&255)<30&&Math.abs((v>>16)-(v&255))<30){G[p]=(i+j)%2?S:SH;continue}if(v===HIN){G[p]=HS;continue}G[p]=[v>>16,v>>8&255,v&255];if(v!==INKN)continue;
  let q=null;for(let d=1;d<5&&q===null;d++)for(const [a,b] of[[-d,0],[0,-d],[d,0],[0,d],[-d,-d],[d,-d]]){if(i+a<0||i+a>=W||j+b<0||j+b>=H)continue;const u=src[p+b*W+a];if(u!==null&&u!==INKN&&Z[p+b*W+a]===Z[p]){q=u===MARKN?MID:[u>>16,u>>8&255,u&255];break}}
  if(q)G[p]=mix(q,INKc,Math.max(...q)>90?.72:.6)}}
const TALL=7;/* rows a tall one stands above everyone else: as far as a bare head can go */
async function lookDraw(w,look){if(window.modelDraw&&!(look&&look.old))try{const u=await modelDraw(w,look);if(u)return u}catch(e){console.warn('model',e)}
 const r=recipe(w,look),F=!M(w),down=r.pose==='chin';
 const c=document.createElement('canvas');c.width=480;c.height=640;const x=c.getContext('2d',{willReadFrequently:true}),f=figure(r),u=f.up*K,L=[];
 for(const k of['back','body','head','top'])L.push(f[k]?await layer(f[k],x,k==='body'&&r.pose==='turned'?(a,b)=>{const q=turn(a,b-u);return [q[0],q[1]+u]}:k==='body'&&down?(a,b)=>[a,b+20]/* the shoulders come up round it */:down&&(k==='head'||k==='back')?(a,b)=>{const y=unnod(b-u),t=k==='head'?Math.max(-.6,Math.min(1,(y-150)/110)):0;return [CX+(a-CX)*(1+t*.13),y+u]}/* the jaw goes away from the camera, the forehead comes to it */:null):null);
 const sk=SKINS[r.skin].map(rgb),[S,SH,HI,DK]=sk,MID=mix(S,SH,.5),INKc=rgb(INK),HS=mix(S,HI,.68),HIN=HI[0]<<16|HI[1]<<8|HI[2],G=new Array(NP).fill(null),Z=new Uint8Array(NP);/* Z: the layer each pixel came from */
 L.forEach((g,z)=>{if(g)for(let i=0;i<NP;i++)if(g[i]!==null){G[i]=g[i];Z[i]=z}});
 tones(G,Z,{S,SH,MID,HS,HIN,INKc});
 const put=(i,j,v)=>{if(i>=0&&j>=0&&i<W&&j<H&&Z[j*W+i]!==3)G[j*W+i]=v},get=(i,j)=>i<0||j<0||i>=W||j>=H?null:G[j*W+i];
 const row=y=>(down?Math.round(nod(y*K)/K):y)+f.up;
 face(r,F,put,get,{S,SH,HI:HS,DK,MID,INKc,ey:row(F?26:25),ny:row(33),my:row(r.beard&&MOUTH[r.beard.k]||39),up:f.up,down});
 if(r.paint&&r.paint.k==='hearts'){const c=rgb(r.paint.c),n=row(31);['.#.#.','#####','#####','.###.','..#..'].forEach((l,j)=>[...l].forEach((h,i)=>{if(h==='#')for(const x of[F?30:29,F?45:46])put(x+i,n+j,x>40?mix(c,[20,10,20],.18):i===1&&j===1?mix(c,[255,255,255],.45):c)}))}
 if(r.paint&&['dog','mouse','catface'].includes(r.paint.k)){const n=row(33),dg=r.paint.k==='dog',c=dg?INKc:rgb('#ff6fae');for(let i=37;i<43;i++)put(i,n-1,c);for(let i=38;i<42;i++)put(i,n,c);if(r.paint.k==='catface')for(let j=n+1;j<row(38);j++){put(39,j,INKc);put(40,j,INKc)}if(dg)put(38,n-1,[120,118,132]);else for(const d of[-1,1])for(const [y,a] of[[35,-.12],[37.4,.12]])for(let q=0;q<7;q++)put(Math.round(39.5+d*(6+q)),row(Math.round(y+a*q)),INKc)}
 if(r.paint&&r.paint.k==='milk'){const y=row(39)-2,w=[252,251,246],d=[206,210,224];['..www..www..','.wwwwwwwwww.','wwwwwwwwwwww','wdd.wddw.ddw'].forEach((l,j)=>[...l].forEach((v,i)=>{if(v!=='.')put(34+i,y-2+j,v==='w'?w:d)}))}
 if(r.paint&&r.paint.k==='sauce'){const y=row(39),c={s:[138,38,20],h:[212,92,52],d:[88,20,14]};['.................','.hs...........s..','hss..........hss.','.ssd........hssd.','..sd.........sd..','...s.........d...','.....h...........','....hss..........','....sssd.........','.....sd..........','......d..........'].forEach((l,j)=>[...l].forEach((v,i)=>{if(c[v])put(31+i,y-4+j,c[v])}))}
 light(r,F,G,Z,u);
 const o=new ImageData(W,H);for(let i=0;i<NP;i++)if(G[i]){o.data[i*4]=G[i][0];o.data[i*4+1]=G[i][1];o.data[i*4+2]=G[i][2];o.data[i*4+3]=255}
 const s=document.createElement('canvas');s.width=W;s.height=H;s.getContext('2d').putImageData(o,0,0);x.clearRect(0,0,480,640);x.imageSmoothingEnabled=false;
 /* height: a short one stands lower in the picture; a tall one higher, the middle drawn out to keep their feet on the ground (whole pixels, so nothing goes soft) */
 const ht=look&&look.ht,q=document.createElement('canvas');q.width=W;q.height=H;const z=q.getContext('2d');z.imageSmoothingEnabled=false;
 if(ht==='short')z.drawImage(s,0,17);else if(ht==='tall'){const n=Math.max(0,Math.min(TALL,Math.floor(G.findIndex(Boolean)/W)-1));for(let j=0;j<H;j++)z.drawImage(s,0,j<72?j+n:72+n+Math.floor((j-72)*(H-72-n)/(H-72)),W,1,0,j,W,1)}else z.drawImage(s,0,0);
 /* the second one of them stands at the shoulder, a step further from the lights */
 if(look&&look.n==='twin'){x.filter='brightness(.66)';x.drawImage(q,0,0,W,H,90,-12,480,640);x.drawImage(q,0,H-3,W,3,90,622,480,18);x.filter='none';x.drawImage(q,0,0,W,H,-54,0,480,640)}else x.drawImage(q,0,0,480,640);
 return new Promise((ok,no)=>c.toBlob(b=>b?ok(URL.createObjectURL(b)):no(new Error('look')),'image/png'))}
/* ---------- one piece of a look on its own, to lay over a photo (pieces.js) ----------
   The figure is drawn with the piece and without it, and what differs is the piece. Skin never counts: the photo has its own.
   Gives see-through W x H canvases: head (hair, hat), eyes (eyewear) and body (outfit, neckwear), beard (facial hair), with up = how many rows lower
   the head's picture sits, and top = the head picture's first row with anything in it. */
const WRAPS=['waves','feathered','ruff','wild','wave','curtains','bangs','side','half','wet','longcurl','big','shag','bob','lob','mullet','skullet','undercut','pigtails','braids','sidebraid','cornrows','boxbraids','viking','dreads','afro'];
async function pieceDraw(w,look){const F=!M(w),k=clean(Object.assign({},look,{b:F?'fit':'athletic',o:'down',k:'none',f:'none',fp:'none',mk:'none',dt:'none',t:'none',z:'no',w:'no',j:'normal',x:'stern',s:'tan',l:'grey'}),w),fk=look.f&&look.f!=='none'?clean({b:k.b,k:'none',f:look.f,fc:look.fc||'black',hc:k.hc,s:'tan'},w):null;
 /* nothing chosen: their own hair, their own clothes */
 const own=!look.h||look.h==='none',r=recipe(w,k),no={k:'none',v:'bare',c1:r.gear.c1,c2:r.gear.c2,dk:r.gear.dk},r0=recipe(w,k);delete r0.eyes;delete r0.hat;delete r.under;delete r0.under;r0.hair={k:'none'};r0.gear=no;
 if(own)r.hair={k:'none'};else r.hair.photo=1;if(!look.g||look.g==='none')r.gear=Object.assign({},no,{chain:r.gear.chain,neck:r.gear.neck});const wrap=!own&&WRAPS.includes(k.h);
 const c=document.createElement('canvas');c.width=480;c.height=640;const x=c.getContext('2d',{willReadFrequently:true}),draw=async f=>{const L=[];for(const q of['back','body','head'])L.push(f[q]?await layer(f[q],x):null);return L};
 const f=figure(Object.assign({},r,{gear:no})),u=f.up,A=await draw(f),B=await draw(figure(r0)),E=await draw(figure(Object.assign({},r,{hair:{k:'none'},hat:null}))),sk=SKINS[r.skin].map(rgb),[S,SH,HI,DK]=sk,num=a=>a[0]<<16|a[1]<<8|a[2],SKN=new Set(sk.map(num).concat(MARKN));
 const MID=mix(S,SH,.5),INKc=rgb(INK),HS=mix(S,HI,.68),C={S,SH,MID,HS,HIN:num(HI),INKc};
 const cv=(G,Z,key,own)=>{light(key?Object.assign({},r,{key}):r,F,G,Z,u*K);if(own)own.forEach((v,i)=>{if(!v)G[i]=null});const o=new ImageData(W,H);for(let i=0;i<NP;i++)if(G[i]){o.data[i*4]=G[i][0];o.data[i*4+1]=G[i][1];o.data[i*4+2]=G[i][2];o.data[i*4+3]=255}const q=document.createElement('canvas');q.width=W;q.height=H;q.getContext('2d').putImageData(o,0,0);return q};
 const G=new Array(NP).fill(null),Z=new Uint8Array(NP),D=new Array(NP).fill(null),Y=new Uint8Array(NP),V=new Array(NP).fill(null),X=new Uint8Array(NP),b0=(z,i)=>i-u*W<0||!B[z]?null:B[z][i-u*W];
 for(let i=0;i<NP;i++){const hd=A[2]&&A[2][i],bd=E[1]&&E[1][i],bk=E[0]&&E[0][i],base=B[1]&&B[1][i];
  if(hd!=null&&hd!==b0(2,i)&&!SKN.has(hd)){G[i]=hd;Z[i]=2}
  else if(A[0]&&A[0][i]!=null&&b0(2,i)==null&&b0(1,i)==null){G[i]=A[0][i];Z[i]=0}
  if(bd!=null&&bd!==base&&!SKN.has(bd)){D[i]=bd;Y[i]=1}
  else if(bk!=null&&base==null&&bd==null&&i>=52*W){D[i]=bk;Y[i]=1}/* a cape: what hangs behind the shoulders goes over the real ones */}
 /* a fold that falls on one of the body's own lines looks like nothing changed there: it belongs to the garment when cloth is right on both sides, with no skin between */
 {const cl=D.map(v=>v!=null);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const p=j*W+i,v=E[1]&&E[1][p];if(cl[p]||v==null||SKN.has(v))continue;const to=s=>{for(let n=1;n<5;n++){const q=i+s*n;if(q<0||q>=W)return false;if(cl[p+s*n])return true;const e=E[1][p+s*n];if(e==null||SKN.has(e))return false}return false};if(to(-1)&&to(1)){D[p]=v;Y[p]=1}}}
 tones(G,Z,C);tones(D,Y,C);
 /* hair that comes down past the face closes in on it, so none of their own shows between */
 if(wrap){const h=r.hair,cy=31+u,tn=[h.c,h.sh,h.c,h.lo].map(rgb);for(let j=14+u;j<cy+(k.h==='afro'?-3:10);j++)for(const s of[-1,1]){let e=0;const lim=Math.abs(j-cy)<18?(F?11:12)*Math.sqrt(1-((j-cy)/18)**2):0;for(let n=Math.ceil(lim)+1;n<24;n++)if(G[j*W+40+s*n]&&Z[j*W+40+s*n]!==1){e=n;break}
   if(e)for(let n=Math.ceil(lim)+1;n<e;n++){const p=j*W+40+s*n;G[p]=n===Math.ceil(lim)+1?rgb(h.lo):tn[(n>>1)%4];Z[p]=2}}}
 /* eyewear is stamped with the face: stamp it with and without */
 if(k.v!=='none'){const face1=v=>{const g=new Array(NP).fill(null),z=new Uint8Array(NP);for(let i=0;i<NP;i++)for(const q of[1,2])if(b0(q,i)!=null){g[i]=b0(q,i);z[i]=q}tones(g,z,C);const row=y=>y+u;face(Object.assign({},r0,{eyes:v||undefined}),F,(i,j,a)=>{if(i>=0&&j>=0&&i<W&&j<H)g[j*W+i]=a},(i,j)=>i<0||j<0||i>=W||j>=H?null:g[j*W+i],{S,SH,HI:HS,DK,MID,INKc,ey:row(F?26:25),ny:row(33),my:row(39),up:u,down:false});return g};
  const a=face1(k.v),b=face1(null);for(let i=0;i<NP;i++)if(a[i]&&String(a[i])!==String(b[i])){V[i]=a[i];X[i]=2}}
 /* facial hair, on a face with nothing else on it: pieces.js fits it to the mouth and the chin on its own */
 let bd=null;if(fk){const q=Object.assign({},r0,{beard:recipe(w,fk).beard}),f0=figure(q),h=await draw(f0),n=new Array(NP).fill(null),z=new Uint8Array(NP),up=f0.up*W,cz=rgb(q.beard.c),cs=rgb(q.beard.sh);
  for(let i=0;i<NP;i++){const v=h[2]&&h[2][i],o=B[2]&&B[2][i];if(v!=null&&v!==o&&!SKN.has(v)&&i>=up){n[i-up]=v;z[i-up]=2}}tones(n,z,C);
  /* on a photo the sideburns run out to a point by the middle of the ear, and there's no rim light or black edge: it has to look grown, not stuck on */
  const e0=30;for(let j=0;j<e0+3;j++)for(const s of[-1,1]){let k=j<e0?0:j-e0+1;for(let m=39;m>=0;m--){const p=j*W+(s<0?39-m:40+m);if(!n[p])continue;if(k<1)n[p]=null;else{n[p]=s<0?cz:cs;k--}}}
  /* where its line falls on the chin's own, nothing looks changed: fill the pinholes that leaves, drop the loose bits under it */
  for(let t=0;t<2;t++)for(let j=44;j<H-3;j++)for(let i=1;i<W-1;i++){const p=j*W+i;if(!n[p]&&n[p-1]&&n[p+1]&&n[p-W]&&(n[p+W]||n[p+2*W])){n[p]=i<40?cz:cs;z[p]=2}}
  for(let j=H-2;j>43;j--)for(let i=1;i<W-1;i++){const p=j*W+i;if(n[p]&&!n[p-1]&&!n[p+1]&&!n[p+W])n[p]=null}
  const own=n.map(Boolean);bd=cv(n,z,q.beard.c,own)}
 const top=G.findIndex(Boolean);return {beard:bd,head:cv(G,Z),body:cv(D,Y),eyes:k.v!=='none'?cv(V,X):null,up:u,top:top<0?null:Math.floor(top/W)}}
window.pieceDraw=pieceDraw;
/* what models.js builds the figures from */
window.LK={opts:w=>OPTS.map(o=>[o[0],Object.keys(choices(o,w))]),recipe,figure,layer,flatPix,load,face,clean,M,SKINS,HAIR,COL,EYES,LIPS,HAND,PXM,PXS,MK,RAISE,BACKS,WEARS,KIN,WRAPS,rgb,mix,MARKN,INKN,flat:v=>{FLAT=v},svg:(x,h=640)=>`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="${h}" viewBox="0 0 480 ${h}">${x}</svg>`,draw:(...a)=>lookDraw(...a)};
/* arena light: a soft key from the upper left, the far side and everything below the chest falling into the dark, muted
   colours, and one thin rim of the wrestler's own light down the right side */
function light(r,F,G,Z,up){const key=rgb(r.key),B=BUILD[r.build],cool=[22,20,34],warm=[255,232,204],op=(i,j)=>i<0||i>=W||j>=H?true:j<0?false:!!G[j*W+i],R=new Uint8Array(NP);
 for(let j=0;j<H;j++)for(let i=W>>1;i<W;i++){const p=j*W+i;if(!G[p])continue;R[p]=!op(i+1,j)||!op(i+1,j-1)&&!op(i,j-1)?1:!op(i+2,j)?2:0}
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const p=j*W+i;let v=G[p];if(!v)continue;const X=i*K+2-CX,Y=j*K+2-up,z=Z[p];let l;
  if(z===2){const a=X/88,b=(Y-150)/150;l=1.22-Math.max(0,a+.12)*.46-Math.max(0,b)*.2-Math.max(0,-a-.55)*.35}
  else{const a=X/B.sw;l=1.17-Math.max(0,a+.1)*.42-Math.max(0,(Y-400)/240)*.5;if(z===0)l*=.68;if(z===3)l=Math.max(l,1.1-Math.max(0,(Y-440)/200)*.5);if(z===1&&X>90&&/^flex|^ear|^salute/.test(r.pose)&&Y<430)l+=Math.min(1,(X-90)/70)*(Math.max(l,1.1)-l)/* a flexed arm is lit like its fist */}
  l=Math.round(l/.1+(BAY[(j&3)*4+(i&3)]-7.5)/22)*.1;
  const g=v[0]*.3+v[1]*.59+v[2]*.11;v=mix(v,[g,g,g],.08);v=l>1?mix(v.map(q=>Math.min(250,q*(1+(l-1)*.75))),warm,(l-1)*.22):mix(v,cool,(1-l)*.92);
  if(R[p]){const fade=Math.max(0,1-Math.max(0,Y-330)/230);v=mix(v,key,(R[p]===1?.88:0)*fade)}
  G[p]=v}
 /* a dark edge keeps the figure clear of the card's lines */
 const E=[];for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(!G[j*W+i]&&[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>i+a>=0&&i+a<W&&j+b>=0&&j+b<H&&G[(j+b)*W+i+a]))E.push(j*W+i);E.forEach(p=>G[p]=[7,6,10])}
/* expressions that show an open mouth: they're drawn over a skull's stitches and by a mouth of their own */
const EBS={slant:[-1,-2,-3,-4,-5,-6,-6],arch:[-5,-6,-7,-8,-8,-7,-5],worry:[-8,-7,-6,-6,-5,-4,-3],cock:[[-4,-4,-4,-4,-4,-4,-3],[-6,-7,-8,-8,-8,-7,-5]],bushy:[-3,-4,-4,-5,-5,-5,-4]};
const OPEN=['fangs','fork','foam','cheeky','grin','snarl','laugh','shout','tongue','shock','crazy'];
/* how high the brow sits above the eye at each column, from the nose out; a pair when the two sides differ (left, right) */
const BROWS={stern:[-3,-4,-4,-5,-5,-4,-4],smile:[-5,-5,-6,-6,-6,-5,-4],sweet:[-5,-5,-6,-6,-6,-5,-4],grin:[-5,-5,-6,-6,-6,-5,-4],laugh:[-5,-6,-7,-7,-6,-5,-4],smirk:[[-5,-6,-6,-6,-6,-5,-4],[-3,-4,-4,-5,-5,-4,-4]],wink:[[-5,-6,-7,-7,-6,-5,-4],[-3,-3,-4,-4,-4,-3,-3]],scowl:[-2,-2,-3,-4,-4,-4,-3],snarl:[-2,-2,-3,-4,-5,-5,-4],shout:[-2,-3,-3,-4,-5,-5,-5],
 shock:[-7,-8,-8,-8,-8,-7,-6],crazy:[[-6,-7,-8,-8,-7,-6,-5],[-3,-3,-4,-5,-6,-6,-5]],tongue:[[-5,-6,-7,-7,-6,-5,-4],[-3,-4,-5,-5,-5,-4,-4]],frown:[-3,-3,-4,-4,-5,-5,-4],cheeky:[[-4,-5,-5,-5,-5,-4,-3],[-6,-7,-7,-7,-6,-5,-4]],sad:[-6,-6,-5,-5,-4,-4,-3],stitched:[-5,-5,-6,-6,-6,-5,-4],pout:[-4,-5,-6,-6,-6,-5,-4],fangs:[-2,-2,-3,-4,-5,-5,-4],fork:[[-5,-6,-6,-6,-6,-5,-4],[-3,-4,-4,-5,-5,-4,-4]],foam:[[-6,-7,-8,-8,-7,-6,-5],[-3,-3,-4,-5,-6,-6,-5]]};
function face(r,F,put,get,C){const {S,SH,HI,DK,INKc,ph=()=>0}=C,e=r.face,wh=[230,223,210],ir=rgb(r.eye||'#3c2415'),br=rgb(r.brow||INK),ey=C.ey,pk=r.paint&&r.paint.k,okS=[S,SH,HI,mix(S,SH,.5)].map(String);
 const skin=(i,j)=>{const v=get(i,j);return v&&okS.includes(String(v))},on=(i,j,c,t=1)=>{if(skin(i,j))put(i,j,t<1?mix(get(i,j),c,t):c)};
 const mk=r.mk||{},odd=['reptile','glow','three','buttons'].includes(r.es)?r.es:'',big=!odd&&['shock','crazy','foam'].includes(e),es=big?'wide':odd?'big':r.es;/* odd: a creature's eyes, drawn over the big ones */
 for(const s of[-1,1]){ph('eyes');const q=(n,j,v)=>put(s<0?39-n:40+n,j,v),shut=e==='laugh'||e==='wink'&&s>0,y=ey;
  const up=es==='wide'?1:0,lid=y-1-up;/* wide: a row of eye above, so the lid sits higher */
  /* make-up goes under the lines: colour on the lid, or smoke all round */
  if(mk.k==='shadow'||mk.k==='smoky'){const c=mk.c;for(let j=lid-(mk.k==='smoky'?2:3);j<lid+1;j++)for(let n=j<lid-1?4:2;n<=(j<lid-2?8:10);n++)q(n,j,mix(j<lid-1?S:SH,c,j<lid-1?.6:.85));if(mk.k==='smoky')for(let j=y+1;j<=y+3;j++)for(let n=j>y+2?4:2;n<=(j>y+2?7:9);n++)q(n,j,mix(SH,c,j>y+2?.5:.8))}
  if(es==='deep'&&!shut){for(let n=2;n<=8;n++){q(n,lid-1,SH);if(n<5)q(n,lid-2,SH)}q(2,y,DK);q(2,y+1,SH);for(let n=3;n<=8;n++)q(n,y+3,SH)}
  if(shut){/* closed, curved up by the smile */for(let n=4;n<=7;n++)q(n,y,INKc);q(3,y+1,INKc);q(8,y+1,INKc);q(9,y+1,INKc);for(let n=4;n<=7;n++)q(n,y+2,SH);if(F){q(10,y,INKc)}}
  else if(['big','sleepy','side','squint'].includes(es)){const lt=[250,246,236],rim=mix(DK,INKc,.35),cr=mix(SH,DK,.55),w2=mix(wh,SH,.35);
   if(es==='squint'){for(let n=2;n<=9;n++){q(n,y-1,INKc);q(n,y+2,cr)}q(10,y,INKc);q(2,y,rim);q(9,y,rim);for(let n=3;n<=8;n++){q(n,y,n===5||n===6?(n===(s<0?6:5)?ir:INKc):wh);q(n,y+1,n>3&&n<8?rim:SH)}for(let n=4;n<=8;n++)q(n,y-2,SH);q(11,y-1,SH);q(12,y-2,SH);q(11,y+1,SH);q(12,y+2,SH)}
   else{const hd=es!=='big',top=hd?y-1:y-3;
    for(let n=3;n<=8;n++)q(n,top,INKc);for(let j=top+1;j<=y+1;j++){for(let n=3;n<=8;n++)q(n,j,j===top+1&&!hd?w2:wh);q(2,j,rim);q(9,j,rim)}for(let n=4;n<=7;n++)q(n,y+2,rim);q(3,y+2,SH);q(8,y+2,SH);
    if(hd){for(let n=3;n<=8;n++){q(n,y-2,mix(S,SH,.45));q(n,y-3,cr)}q(2,y-2,cr);q(9,y-2,cr);q(2,y-1,INKc);q(9,y-1,INKc);for(let n=4;n<=8;n++)q(n,y+3,SH)}
    const a=es==='side'?(s<0?3:6):5,T=hd?y:y-1;for(let j=T-(hd?0:1);j<=T+1;j++){q(a,j,ir);q(a+1,j,ir)}q(s<0?a:a+1,T,INKc);q(s<0?a+1:a,T,INKc);q(s<0?a+1:a,hd?T:T-1,lt);if(hd){q(s<0?a+1:a,T,INKc);q(s<0?a+1:a,T+1,mix(ir,lt,.35))}
    if(F){q(9,top,INKc);q(10,top-1,INKc);q(10,top,INKc);if(!hd)q(8,top-1,INKc)}
    if(odd==='reptile'){for(let j=top+1;j<=y+1;j++){for(let n=3;n<=8;n++)q(n,j,j===top+1?mix(ir,INKc,.35):n===3||n===8?mix(ir,INKc,.2):ir);q(5,j,INKc);if(j>top+1&&j<y+1)q(6,j,INKc)}q(4,y-1,mix(ir,[255,255,255],.6))}
    if(odd==='buttons'){/* a coat button, four holes and thread through them; the light catches its rim */const bt=s<0?[58,54,74]:[92,58,44],b2=mix(bt,[255,255,255],.42),b3=mix(bt,INKc,.45),th=[236,228,206];['.kkkkkk.','kbbbbbbk','kbmmmmdk','kbmtmtdk','kbmmmmdk','kbmtmtdk','kbmmmmdk','kddddddk','.kkkkkk.'].forEach((l,j)=>[...l].forEach((v,i)=>{const n=s<0?9-i:2+i;if(v!=='.')q(n,y-5+j,v==='k'?INKc:v==='b'?b2:v==='d'?b3:v==='t'?th:bt);else q(n,y-5+j,j<4?S:SH)}));for(let n=3;n<=8;n++)q(n,y+4,SH)}
    if(odd==='glow'){const g=mix(ir,[255,255,255],.55);for(let j=top+1;j<=y+1;j++)for(let n=3;n<=8;n++)q(n,j,j===top+1||j===y+1||n===3||n===8?ir:g);for(let n=3;n<=8;n++){q(n,top,mix(ir,INKc,.35));q(n,y+2,mix(ir,INKc,.45))}for(let j=top+1;j<=y+1;j++){q(2,j,mix(ir,INKc,.45));q(9,j,mix(ir,INKc,.45))}}}}
  else{for(let n=3;n<=8;n++)q(n,lid,INKc);
   if(F){q(9,lid-1,INKc);q(9,lid,INKc);q(10,lid-2,INKc)}
   for(let j=lid+1;j<=y;j++)for(let n=3;n<=8;n++)q(n,j,wh);
   const thin=es==='narrow'||e==='scowl'&&!F&&!up;
   if(!thin)for(let n=4;n<=7;n++)q(n,y+1,wh);
   /* the iris, with the pupil towards the light and a glint in it */
   if(big){for(let n=4;n<=7;n++)q(n,y+1,wh);q(5,y,INKc);q(6,y,INKc);q(5,y-1,ir);q(6,y-1,ir)}
   else if(up){for(let j=y-1;j<=y+1;j++){q(5,j,ir);q(6,j,ir)}q(s<0?5:6,y,INKc);q(s<0?6:5,y,INKc);q(s<0?6:5,y-1,[250,248,240])}
   else{if(!thin){q(5,y+1,ir);q(6,y+1,ir);q(s<0?5:6,y+1,INKc)}q(s<0?5:6,y,INKc);q(s<0?6:5,y,ir)}
   if(C.down&&!big&&!thin&&!['heavy','narrow'].includes(es)){/* looking up from under the brow: the white shows below */for(let n=3;n<=8;n++)q(n,lid-1,SH);for(let n=4;n<=7;n++){q(n,y,n===5||n===6?INKc:wh);q(n,y+1,wh)}q(5,y+1,ir);q(6,y+1,ir);for(let n=4;n<=7;n++)q(n,y+2,wh);q(3,y+1,SH);q(8,y+1,SH);for(let n=4;n<=7;n++)q(n,y+3,SH)}
   if(es==='narrow'){for(let n=3;n<=8;n++)q(n,y+1,SH);q(3,y,INKc);q(8,y,INKc)}
   if(es==='heavy'){for(let n=3;n<=8;n++)q(n,y,n===5||n===6?INKc:mix(SH,DK,.35));for(let n=3;n<=8;n++)q(n,lid,mix(S,SH,.7));for(let n=3;n<=8;n++)if(n<5||n>6)q(n,y,INKc);q(5,y+1,ir);q(6,y+1,ir)}
   if(es==='cat'){q(3,lid,SH);q(3,y,INKc);q(2,y+1,INKc);q(9,lid-1,INKc);q(9,lid,INKc);q(10,lid-2,INKc);q(8,y+1,SH)}
   if(es==='droop'){q(3,lid,INKc);q(8,lid,SH);q(8,y,INKc);q(9,y+1,INKc);q(9,y,SH);if(!thin)q(7,y+1,wh)}
   if(F||up)for(let n=4;n<=7;n++)q(n,y+2,['band','mime','skull'].includes(pk)?INKc:SH);
   if(mk.k==='liner'){for(let n=4;n<=8;n++)q(n,y+(thin?1:2),INKc);q(9,lid,INKc);q(9,y,INKc);q(10,lid-1,INKc);q(11,lid-2,INKc)}
   if(mk.k==='tears'){for(let n=3;n<=8;n++)q(n,y+2,INKc);for(let j=y+3;j<=y+10;j++){on(s<0?39-5:40+5,j,INKc,j>y+7?.45:.8);if(j<y+7)on(s<0?39-7:40+7,j,INKc,.6)}}}
  ph('brows');if(!r.mask&&r.eb!=='none'){const B0=BROWS[C.down&&e==='stern'?'scowl':e]||BROWS.stern;let B=(F&&(e==='scowl'||e==='shout')?[-2,-3,-4,-5,-5,-5,-4]:Array.isArray(B0[0])?B0[s<0?0:1]:B0),V=EBS[r.eb];if(V)B=Array.isArray(V[0])?V[s<0?0:1]:V;const tall=['big','sleepy','side'].includes(es);if(tall)B=B.map(h=>Math.min(h-(es==='big'?V?1:2:V?0:1),-4));
   B.forEach((h,n)=>{if(C.down&&!up)h=Math.min(h+(F?1:0),-2);if(up)h=Math.min(h-1,-4);if(r.eb==='slit'&&s>0&&n===4)return;const two=F?e==='scowl'&&n<5&&n>0:n<6;q(n+2,y+h,br);
    if(r.eb==='thin')return;if(two||r.eb==='thick')q(n+2,y+h+1,br);if(r.eb==='thick'&&n<6)q(n+2,y+h-1,br);if(r.eb==='bushy'){q(n+2,y+h+1,br);q(n+2,y+h-1,br);if(n===2||n===5)q(n+2,y+h-2,br)}if(V&&r.eb!=='bushy'&&n>0&&n<5&&(!F||n>1))q(n+2,y+h-1,br);else if(F&&tall&&n>0&&n<4)q(n+2,y+h+1,br)});
   if(r.eb==='mono'){const h=(up?Math.min(B[0]-1,-4):B[0]);for(const n of[0,1]){q(n,y+h,br);if(!F)q(n,y+h+1,br)}}}
  else if(!r.mask)for(let n=2;n<=7;n++)on(s<0?39-n:40+n,y-4,SH,.6)}
 ph('third');if(r.es==='three'&&!r.mask){/* the third one, in the middle of the forehead */const y=ey-10,lt=[250,246,236],rim=mix(DK,INKc,.35);for(let i=37;i<=42;i++){put(i,y-3,INKc);put(i,y+2,rim)}for(let j=y-2;j<=y+1;j++){put(36,j,rim);put(43,j,rim);for(let i=37;i<=42;i++)put(i,j,lt)}for(let j=y-2;j<=y+1;j++)for(let i=39;i<=40;i++)put(i,j,j<y||j>y?ir:INKc);put(39,y-1,INKc);put(40,y-1,INKc);put(39,y-2,lt)}
 ph('nose');if(!r.mask){/* nose */
  const pf=['mime','skull'].includes(pk)?rgb(r.paint.c):null;if(pk!=='skull'&&!['snout','slits'].includes(r.ns)){const sh=pf?mix(pf,[13,11,17],.25):SH,hi=pf||HI,dk=pf?mix(pf,[13,11,17],.5):DK,N=r.ns,n=C.ny+(N==='long'?1:N==='button'?-1:0);
   const x=j=>N==='broken'&&j>=ey+3&&j<=ey+5?1:0;/* a break pushes the bridge sideways */
   for(let j=ey+(N==='button'?4:1);j<n;j++)put(41+x(j),j,sh);if(!F&&N!=='button')for(let j=ey+3;j<n;j++)put(42+x(j),j,sh);for(let j=ey+(N==='button'?4:2);j<n;j++)put(39+x(j),j,hi);
   if(N==='broken'){put(40,ey+2,dk);put(41,ey+6,dk);put(38,ey+4,sh)}
   if(N==='hook'){put(42,ey+2,sh);put(42,ey+3,dk);put(38,ey+3,hi);put(39,ey+3,hi);put(43,ey+4,sh);put(40,n+1,sh);put(41,n+1,dk);put(39,n+1,sh)}
   if(N==='broad'){for(const i of[37,43])put(i,n-1,sh);put(36,n-1,sh);put(36,n,dk);put(44,n,dk);put(37,n,dk);put(43,n,dk);put(38,n-1,hi);put(42,n-1,sh)}
   if(!F&&N!=='button'){put(37,n,dk);put(43,n,dk);put(42,n-1,sh)}
   for(let i=38;i<=(F||N==='button'?41:42);i++)put(i,n,i===39||i===40?sh:dk);
   if(N==='button'){put(39,n-1,hi);put(40,n-1,hi)}}
  if(r.ns==='slits'&&pk!=='skull')for(const i of[37,41])for(let j=0;j<3;j++)put(i+(i<40?j>>1:1-(j>>1)),C.ny-2+j,mix(DK,INKc,.4));
  if(r.ns==='snout'&&pk!=='skull'){const n=C.ny,b=mix(S,[246,120,140],.28),d=mix(SH,[190,60,90],.3),h=mix(HI,[255,200,205],.4),dk=mix(DK,INKc,.3);for(let j=n-4;j<=n+1;j++){const e=j===n-4||j===n+1?1:0;for(let i=33+e;i<=46-e;i++)put(i,j,j===n+1||i>44-e?d:j===n-4?h:b);put(32+e,j,dk);put(47-e,j,dk)}for(let i=34;i<=45;i++){put(i,n-5,dk);put(i,n+2,dk)}for(let j=n-2;j<=n;j++)for(const i of[36,37,42,43])put(i,j,INKc);put(35,n-3,mix(h,[255,255,255],.5));put(36,n-3,h)}
  if(['big','red','wedge','beacon'].includes(r.ns)&&!pf){const N=r.ns,n=C.ny+1,bc=N==='beacon',rd=N==='red',b=bc?[240,40,34]:rd?mix(S,[206,70,52],.34):mix(S,[214,96,70],.1),d=bc?[186,18,26]:rd?mix(SH,[150,34,34],.42):SH,h=bc?[255,120,96]:rd?mix(HI,[240,140,116],.45):HI,dk=mix(DK,INKc,.25),row=(j,a,z)=>{for(let i=a;i<=z;i++)put(i,j,i>=z-1?d:i<=a+1&&i>a?h:b)};
   if(bc)for(let j=n-9;j<=n+5;j++)for(let i=29;i<=51;i++){const q=((i-40)/11)**2+((j-n+2)/7)**2;if(q<1.05)on(i,j,[255,86,62],q<.55?.5:(i+j)&1?.4:.2)}/* it lights up the face round it */
   if(N==='wedge'){for(let j=ey;j<=n;j++){const w=Math.min(3,Math.round((j-ey)*.55));row(j,39-w,40+w)}for(let i=36;i<=43;i++)put(i,n+1,dk);put(44,n,dk);put(44,n-1,d);put(35,n,d)}
   else{put(38,n-4,h);row(n-4,38,42);row(n-3,37,43);row(n-2,36,44);row(n-1,36,44);row(n,36,44);put(35,n-1,d);put(35,n,dk);put(45,n-1,dk);put(45,n,dk);put(45,n-2,d);for(let i=36;i<=44;i++)put(i,n+1,dk);put(38,n-2,mix(h,[255,255,255],.45));put(39,n-2,h)}}
  ph('mouth');/* mouth */
  const m=C.my,l=r.lip?rgb(r.lip):null,l2=l&&mix(l,[255,255,255],.35),T=[238,232,218],T2=[206,199,188],red=[122,28,34],tg=[214,86,96],R=(a,b,j,c)=>{for(let i=a;i<=b;i++)put(i,j,c)},D=(...p)=>p.forEach(([i,j])=>put(i,m+j,INKc));
  if(pk==='skull'&&!OPEN.includes(e)){const c=rgb(r.paint.c);for(let i=32;i<=47;i++){put(i,m,INKc);for(const j of[m-2,m-1,m+1,m+2])put(i,j,i%3===(e==='smirk'?1:0)?INKc:c)}if(['smirk','wink','smile'].includes(e))D([48,-1],[49,-2]);if(e==='smile')D([31,-1],[30,-2]);if(e==='scowl'||e==='sad')D([31,1],[48,1])}
  else if(e==='grin'||e==='crazy'){const a=e==='crazy'?32:34,b=79-a+(e==='crazy'?0:1);/* a crazy grin runs wider */
   if(l)R(a+2,b-2,m-2,l);R(a,b,m-1,INKc);D([a-1,-2],[b+1,-2]);R(a+1,b-1,m,T);for(let i=a+2;i<b-1;i++)put(i,m+1,i%3?T:T2);D([a,0],[b,0],[a+1,1],[b-1,1]);if(e==='crazy'){for(let i=a+3;i<b-2;i++)put(i,m+2,i%3?T:T2);D([a+2,2],[b-2,2],[a-2,-3],[b+2,-3]);R(a+3,b-3,m+3,INKc)}else{R(a+2,b-2,m+2,INKc);if(l)R(a+4,b-4,m+3,l)}}
  else if(e==='stitched'){const t=[52,30,22];R(32,47,m,t);D([31,-1],[48,-1]);for(const i of[33,36,39,42,45]){put(i,m-2,t);put(i,m-1,t);put(i,m+1,t);put(i,m+2,t);put(i+1,m-2,HI)}}
  else if(e==='fangs'){R(33,46,m-1,INKc);D([32,-2],[47,-2]);R(34,45,m,red);R(35,44,m+1,red);R(35,44,m+2,INKc);D([33,0],[46,0],[34,1],[45,1]);for(const i of[35,43]){for(let j=0;j<=3;j++){put(i,m+j,j===3?SH:T);put(i+1,m+j,j>1?j===3?INKc:T2:T)}}for(let i=38;i<=41;i++)put(i,m,T2);if(l){R(36,43,m-2,l);R(37,42,m+3,l)}}
  else if(e==='fork'){const t=[232,56,96],t2=mix(t,[255,255,255],.35),t3=mix(t,INKc,.65);R(35,44,m,INKc);D([45,-1],[46,-2]);if(l)R(37,42,m-1,l);/* thin, and the two tips part at the end */for(const q of['.kabk.','.kabk.','.kabk.','.kabk.','.kabk.','.kabk.','kaabbk','kakkbk','akk.kb','ak...k'].entries())[...q[1]].forEach((v,i)=>{if(v!=='.')put(37+i-(q[0]>7&&i<2?1:0)+(q[0]>7&&i>3?1:0),m+1+q[0],v==='k'?t3:v==='a'?t2:t)})}
  else if(e==='foam'){/* a mouth wide open and full of froth, which spills over one corner and drips from the other; the chin stays clear, or it reads as a beard */
   const c={k:INKc,t:T,r:red,w:[250,253,255],b:[196,216,230],d:[122,146,170]};
   ['..kkkkkkkkkk....','.kttttttttttk...','.krrrrrrrrrrk...','.krwwrrwwrrwkw..','kwwbwwwwbwwwwwb.','kwbwwwbwwwwbwwwb','.dwwbwwwwbwwwwbd','.wdddwwdddkbwwd.','.b.kkkkkk..wwb..','.w.........bwd..','............w...','.d..........w...','............b...','............d...'].forEach((q,j)=>[...q].forEach((v,i)=>{if(c[v])put(32+i,m-3+j,c[v])}));
   if(l)R(35,42,m-4,l);for(const [i,j,v] of[[28,1,'w'],[29,1,'b'],[28,2,'b'],[29,2,'d'],[51,-1,'w'],[51,5,'w'],[52,5,'b'],[51,6,'b'],[52,6,'d'],[29,7,'w']])put(i,m+j,c[v])}
  else if(e==='laugh'){if(l)R(36,43,m-3,l);R(34,45,m-2,INKc);D([33,-3],[46,-3]);R(35,44,m-1,T);R(35,44,m,red);R(36,43,m+1,red);R(37,42,m+2,tg);R(38,41,m+1,tg);D([34,-1],[34,0],[45,-1],[45,0],[35,1],[44,1],[36,2],[43,2]);R(37,42,m+3,INKc);if(l)R(38,41,m+4,l)}
  else if(e==='shout'){R(35,44,m-3,INKc);if(l)R(36,43,m-4,l);for(let j=-2;j<=3;j++){D([34,j],[45,j]);R(35,44,m+j,j===-2?T:j===3?T2:red)}R(37,42,m+2,tg);R(38,41,m+1,tg);put(35,m-1,T);put(44,m-1,T);R(35,44,m+4,INKc);on(32,m-3,SH);on(47,m-3,SH);on(31,m-2,SH);on(48,m-2,SH)}
  else if(e==='shock'){R(37,42,m-2,l||INKc);for(let j=-1;j<=3;j++){D([36,j],[43,j]);R(37,42,m+j,j<0?T:red)}R(38,41,m+3,tg);R(37,42,m+4,INKc);if(l)R(38,41,m+5,l)}
  else if(e==='tongue'){R(34,45,m-1,INKc);D([33,-2],[46,-2]);R(35,44,m,T);D([34,0],[45,0]);R(35,44,m+1,INKc);for(let j=0;j<=5;j++){R(38,42,m+j,j===5?mix(tg,[13,11,17],.2):tg);D([37,j||1],[43,j||1])}put(40,m+1,red);put(40,m+2,red);put(40,m+3,red);put(38,m+1,mix(tg,[255,255,255],.35));put(38,m+2,mix(tg,[255,255,255],.35));R(38,42,m+6,INKc)}
  else if(e==='snarl'){R(34,45,m-1,INKc);R(34,45,m+2,INKc);R(34,45,m,T);for(let i=34;i<=45;i++)put(i,m+1,i%2?T:[190,184,176]);D([33,0],[33,1],[33,2],[46,0],[46,1],[46,2],[35,1],[44,1]);if(l){R(36,43,m-2,l);R(37,42,m+3,l)}}
  else if(e==='frown'){R(37,42,m-1,INKc);D([36,0],[35,0],[43,0],[44,0],[34,1],[45,1],[33,2],[46,2],[33,3],[46,3]);R(37,42,m+1,l||mix(S,HI,.4));R(37,42,m+2,SH);R(38,41,m+3,mix(S,SH,.5));on(32,m+1,SH);on(47,m+1,SH)}
  else if(e==='cheeky'){/* the top lip climbs to the right, the bottom one hangs under it */
   const U=F?[0,0,0,0,-1,-1,-1,-1,-2,-2,-3]:[0,0,0,0,-1,-1,-1,-1,-1,-2,-2,-2,-3],L=F?[0,1,2,2,2,2,2,1,0,-1,-3]:[0,1,2,3,3,3,3,3,2,1,0,-1,-3],a=F?36:35,z=a+U.length-1;
   U.forEach((u,k)=>{const i=a+k;for(let j=u+1;j<L[k];j++)put(i,m+j,j===u+1||j===u+2&&L[k]-u>3?(i%3?T:T2):k>3&&k<U.length-3&&j===L[k]-1?tg:red);put(i,m+u,INKc);put(i,m+L[k],l&&k>2&&k<U.length-3?l:INKc)});
   D([a-1,-1],[z+1,-4]);on(z+2,m-5,SH);on(z+3,m-4,SH);on(z+3,m-3,SH);if(!l)R(a+4,a+7,m+5,SH)}
  else if(e==='pout'){const c=l||mix(SH,[190,70,70],.45),c2=mix(c,[255,255,255],.35);R(37,42,m-1,c);R(37,42,m+1,c);R(38,41,m+2,c);R(38,41,m,INKc);put(37,m,c);put(42,m,c);put(38,m+1,c2);put(39,m+1,c2);on(36,m,SH);on(43,m,SH);R(38,41,m+3,SH)}
  else{/* closed: the line, its corners, then the lips */
   const wide=F?[36,43]:[35,44];if(l){R(37,42,m-1,l);put(39,m-1,mix(l,[0,0,0],.2))}R(...wide,m,INKc);
   if(e==='smirk'||e==='wink'){if(F)D([44,-1],[45,-2],[46,-2]);else D([45,-1],[46,-2],[47,-2])}
   else if(e==='smile'){D([wide[0]-1,-1],[wide[1]+1,-1],[wide[0]-2,-2],[wide[1]+2,-2]);on(wide[0]-3,m-3,SH);on(wide[1]+3,m-3,SH)}
   else if(e==='scowl'){if(F)D([35,1],[34,2],[44,1],[45,2]);else D([34,1],[33,2],[45,1],[46,2])}
   else if(e==='sad'){D([wide[0]-1,1],[wide[1]+1,1],[wide[0]-1,2],[wide[1]+1,2]);if(!l)R(38,41,m+1,mix(S,SH,.5))}
   else if(!F)D([34,1],[45,1]);
   if(l){R(37,42,m+1,l);put(38,m+1,l2);put(39,m+1,l2);R(38,41,m+2,SH)}else R(37,42,m+2,SH)}
  ph('stubble');if(r.beard&&['stubble','heavy'].includes(r.beard.k)){const hv=r.beard.k==='heavy',sb=rgb(r.beard.sh),ok=[S,SH,HI].map(String);for(let y=35;y<=48;y++)for(let i=28;i<=51;i++){const j=y+C.up,v=get(i,j),x=Math.abs(i-39.5);if(!hv&&(i+j)%2||!v||!ok.includes(String(v))||y<37&&x<4||x<9-(y-35)*.9&&y<40&&x>5&&y<37)continue;put(i,j,mix(v,sb,hv?(i+j)%2?.34:.58:.42))}}
  ph('details');/* over bare skin only */
  const n=C.ny,dt=r.dt;
  if(dt==='freckles')for(const [a,j] of[[4,4],[6,3],[8,4],[5,6],[7,6],[9,6],[3,6]])for(const s of[-1,1])on(s<0?39-a:40+a,ey+j,mix(SH,DK,.25),s<0?.75:.9);
  if(dt==='lines'){for(let i=34;i<=45;i++){on(i,ey-9,SH,.9);if(i>35&&i<44)on(i,ey-11,SH,.8)}for(const s of[-1,1]){const q=(a,j,t)=>on(s<0?39-a:40+a,j,mix(SH,DK,.3),t);q(5,n,.8);q(6,n+1,.9);q(7,n+2,.9);q(7,n+3,.8);q(10,ey+1,.8);q(11,ey+2,.8);q(4,ey+4,.7);q(5,ey+4,.7);q(6,ey+4,.7)}}
  if(dt==='gaunt')for(const s of[-1,1]){const q=(a,j,c)=>on(s<0?39-a:40+a,j,c);for(let k=0;k<6;k++){q(11-k,n-2+k,DK);q(12-k,n-2+k,SH);q(11-k,n-1+k,SH);q(12-k,n-1+k,SH)}}
  if(dt==='rosy')for(const s of[-1,1])for(let j=0;j<4;j++)for(let a=6;a<=11;a++)if(!((j===0||j===3)&&(a===6||a===11)))on(s<0?39-a:40+a,n-1+j,[214,74,66],s<0?.42:.5);
  if(dt==='folds')for(const s of[-1,1]){const q=(a,j,t)=>on(s<0?39-a:40+a,j,mix(SH,DK,.35),t);q(5,n,.8);q(6,n+1,.9);q(7,n+2,.9);q(8,n+3,.9);q(8,n+4,.8);q(3,ey+4,.7);q(4,ey+5,.7);q(5,ey+5,.7);q(6,ey+5,.6)}
  if(dt==='grease'){const g=[255,250,226],q=(i,j,t)=>on(i,j,g,t);for(const [i,j,t] of[[33,ey-9,.85],[34,ey-10,.9],[35,ey-10,.9],[36,ey-11,.8],[33,ey-8,.7],[44,ey-10,.7],[45,ey-9,.7],[39,ey+4,.9],[39,ey+5,.9],[30,n-1,.9],[31,n-2,.9],[32,n-2,.8],[30,n,.8],[30,n+1,.6],[47,n-1,.8],[48,n-2,.8],[48,n-1,.6],[37,C.my+5,.8],[38,C.my+5,.8]])q(i,j,t);/* a bead running down each side */for(const [i,j,k] of[[29,ey+5,5],[50,ey+3,4]]){for(let a=0;a<k;a++)on(i,j+a,mix(SH,g,.45),.8);on(i,j+k,g,.95)}}
  if(dt==='spot'){put(46,m-3,DK);put(47,m-3,mix(SH,DK,.6))}
  if(dt==='plaster'){const c=[232,196,150],c2=[176,132,92];for(let i=34;i<=45;i++)for(let j=ey+3;j<=ey+5;j++)put(i,j,i>37&&i<42?[246,226,196]:j===ey+5?c2:c);put(35,ey+4,c2);put(44,ey+4,c2);for(let i=34;i<=45;i++)put(i,ey+6,SH)}
  if(dt==='shiner'){const dkS=S[0]+S[1]+S[2]<400,c=dkS?[104,44,132]:[86,44,104],c2=mix(c,dkS?[170,70,110]:[120,60,60],.5),lo=dkS?100:190;/* round the eye, never on it */
   for(let j=ey-3;j<=ey+4;j++)for(let a=2;a<=10;a++){const d=((a-6)/5)**2+((j-ey-.5)/4)**2,v=get(40+a,j),b=v&&v[0]+v[1]+v[2];if(d<1.1&&b>lo&&!(a>2&&a<9&&j>=ey-2&&j<=ey+1&&!skin(40+a,j)))put(40+a,j,mix(v,d<.7?c:c2,d<.7?.7:dkS?.6:.45))}}
  if(dt==='nosering'){const g=[250,216,110];put(38,n+1,g);put(42,n+1,g);put(39,n+2,g);put(40,n+2,g);put(41,n+2,[190,140,50])}
  if(dt==='studs'){const g=[238,242,250];put(43,n-1,g);const h=C.my+3;put(37,h,g);put(42,h,g)}
  /* sore, flaky patches, scratched at */
  if(dt==='patches'){const c=[206,52,44],q=(i,j,t)=>on(i,j,c,t),f=[255,226,206];for(const [x,y,a,b] of[[32,n+1,4,3],[47,ey-8,4,3],[46,C.my+2,3,3],[34,ey-10,3,2]]){for(let j=-b;j<=b;j++)for(let i=-a;i<=a;i++){const d=(i/a)**2+(j/b)**2;if(d<1.15)q(x+i,y+j,d<.55?.62:(i+j)&1?.5:.3)}on(x-1,y-1,f,.9);on(x+1,y,f,.8);on(x,y+1,f,.8)}}
  /* running like a candle: beads down the cheeks and off the chin, whatever is in the way */
  if(dt==='melt'){const g=HI,d=mix(SH,DK,.35),dr=(i,a,k)=>{for(let j=a;j<a+k;j++){put(i,j,g);put(i+1,j,S);put(i+2,j,d)}put(i-1,a+k-1,S);put(i-1,a+k,g);put(i,a+k,[255,252,232]);put(i+1,a+k,S);put(i+2,a+k,d);put(i+3,a+k,d);put(i,a+k+1,S);put(i+1,a+k+1,S);put(i+2,a+k+1,d);for(let q=0;q<3;q++)put(i+q,a+k+2,INKc)};dr(29,ey+4,7);dr(48,ey+3,10);dr(33,n+4,12);dr(44,C.my+4,9);dr(38,C.my+6,11);dr(36,ey-12,4);dr(45,ey-12,3)}
  /* from the corner of the mouth */
  if(dt==='cigar'){const m=C.my,br=[122,74,42],b2=[164,108,66],b3=[78,44,24];for(let i=43;i<=55;i++){const y=m+Math.round((i-43)*.18);put(i,y-2,INKc);put(i,y+2,INKc);const a=i>=53,bn=i===46||i===47;put(i,y-1,a?[196,198,206]:bn?[255,222,120]:b2);put(i,y,a?[255,126,40]:bn?[242,182,50]:br);put(i,y+1,a?[214,60,24]:bn?[176,122,30]:b3)}for(let j=-1;j<=1;j++)put(56,m+2+j,INKc);[[57,-3],[57,-4],[58,-5],[58,-6],[57,-7],[57,-8],[58,-9],[59,-10],[59,-11],[58,-12],[58,-13]].forEach(([i,j])=>{put(i,m+j,[214,216,226]);put(i+1,m+j,[164,168,184])})}
  if(dt==='wheat'){const m=C.my,g=[226,180,74],g2=[255,226,140],g3=[166,116,34];for(let i=43;i<=52;i++){const y=m+1-Math.round((i-43)*.3);put(i,y,g);put(i,y+1,INKc)}for(const [i,j] of[[52,-2],[54,-3],[56,-4],[58,-5]]){for(const [a,b,c] of[[0,-2,g2],[1,-2,g],[0,-1,g],[1,-1,g3],[1,0,g],[0,0,g2],[1,1,g3],[2,1,g3],[0,1,g],[2,-3,INKc],[3,2,INKc],[-1,-2,INKc]])put(i+a,m+j+b,c)}put(60,m-7,g2);put(61,m-8,g)}
  ph('scar');if(r.scar){const a=mix(SH,[120,20,30],.55),b=mix(HI,[255,205,195],.6);for(let j=ey-8;j<ey+9;j++)if(j<ey-1||j>ey+1){const i=j<ey-4?34:j<ey?33:j<ey+5?32:31;put(i,j,b);put(i+1,j,a)}}}
 ph('eyewear');const E0=r.eyes,cl=[250,248,240];
 if(E0==='shades'||E0==='up'){const o=E0==='up'?-10:0;for(const s of[-1,1])for(let j=ey-2;j<=ey+3;j++)for(let n=2;n<=11;n++){if(j===ey+3&&(n<4||n>9))continue;put(s<0?39-n:40+n,j+o,j===ey-1&&n>3&&n<7?[120,128,150]:INKc)}for(let n=38;n<=41;n++)put(n,ey-1+o,INKc)}
 if(E0==='gold'){const g=[240,190,60],g2=[176,122,30],k=[34,26,30];for(const s of[-1,1]){const q=(n,j,v)=>put(s<0?39-n:40+n,j,v);for(let j=ey-3;j<=ey+3;j++)for(let n=1;n<=10;n++){const e=j===ey-3||j===ey+3||n===1||n===10;if((j===ey+3)&&(n<3||n>8)||j===ey+2&&(n===1||n===10))continue;q(n,j,e||j===ey+2&&(n===2||n===9)?j>ey+1||s>0&&n===10?g2:g:k)}q(4,ey,[130,120,130]);q(5,ey-1,[130,120,130]);q(3,ey+1,[90,82,96]);q(11,ey-2,g2);q(12,ey-2,g2)}put(39,ey-2,g);put(40,ey-2,g)}
 if(E0==='glasses'){for(const s of[-1,1]){const q=(n,j,v)=>put(s<0?39-n:40+n,j,v);for(let n=2;n<=10;n++){q(n,ey-2,INKc);q(n,ey+3,INKc)}for(let j=ey-1;j<=ey+2;j++){q(1,j,INKc);q(10,j,INKc)}q(11,ey-1,INKc);q(12,ey-1,INKc);q(3,ey+2,cl);q(9,ey-1,cl)}for(let n=39;n<=40;n++)put(n,ey-1,INKc)}
 if(E0==='goggles'){for(let j=ey-4;j<=ey+4;j++)for(let i=26;i<=53;i++){const x=Math.abs(i-39.5),ed=j===ey-4||j===ey+4;if(x>12.5&&(j<ey-1||j>ey+1))continue;if(ed&&x>10.5)continue;if(j>ey+2&&x<2)continue;put(i,j,ed||x>11.5||j>ey+2&&x<3?INKc:(i-j+60)%9<2?[255,240,190]:j<ey?[255,176,52]:[222,110,34])}}
 if(E0==='vision'){/* one curved pane of dark glass in a pale frame on a knitted strap, the wearer's eyes glowing on the front */
  for(let j=ey-3;j<=ey+3;j++)for(let i=19;i<=60;i++){const x=Math.abs(i-39.5);if(x>14&&get(i,j))put(i,j,Math.abs(j-ey)===3?INKc:(i+j)%3?[176,180,192]:[138,142,156])}
  for(let j=ey-7;j<=ey+6;j++)for(let i=23;i<=56;i++){const x=Math.abs(i-39.5),y=j-ey+.5,a=Math.abs(y),lim=a>6?11.6:a>5?13.6:a>4?14.6:15.6;if(x>lim||j===ey+6&&x<3)continue;const rim=x>lim-1||a>6||j===ey+5&&x<3,fr=!rim&&(x>lim-2.1||a>5||j===ey+4&&x<3);
   put(i,j,rim?INKc:fr?(y<0?[236,239,246]:[158,163,178]):j<ey-2?(i>27&&i<36?[120,132,170]:[40,42,66]):mix([26,28,48],[78,48,120],(j-ey+3)/8))}
  for(const s of[-1,1])for(const [d,j,c] of[[4,0,0],[5,-1,0],[6,-1,0],[7,-1,0],[8,-1,0],[9,0,0],[5,0,1],[6,0,2],[7,0,2],[8,0,1],[5,1,0],[6,1,0],[7,1,0],[8,1,0]])put(s<0?39-d:40+d,ey+j,[[84,170,226],[200,240,255],[255,255,255]][c])}
 if(E0==='patch'){for(let j=ey-3;j<=ey+3;j++)for(let i=42;i<=50;i++)if(!((j===ey+3||j===ey-3)&&(i<44||i>48)))put(i,j,INKc);put(45,ey-1,[90,94,112]);put(46,ey-1,[90,94,112]);for(let n=1;n<=14;n++){const i=42-n;if(get(i,ey-3-(n>>1)))put(i,ey-3-(n>>1),INKc)}put(51,ey-2,INKc);put(52,ey-2,INKc)}
 if(E0==='binos'){for(const s of[-1,1])for(let j=ey-5;j<=ey+5;j++)for(let n=1;n<=12;n++){const dx=n-6.5,dy=j-ey,d2=dx*dx+dy*dy;if(d2>33)continue;put(s<0?39-n:40+n,j,d2>22?INKc:d2>12?[74,76,92]:d2>8?INKc:dx*s+dy<-2?[214,240,255]:[62,120,176])}for(let j=ey-3;j<=ey+1;j++)for(let i=38;i<=41;i++)put(i,j,j===ey-2?[74,76,92]:INKc)}
}
/* ---------- pictures, made once ---------- */
const PIC=new Map(),BUSY=new Set(),LAST={};
const BLANK='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
/* ---------- wrestlers who come with a look: everyone who can turn up on a scouting board, on a tape or on ROH ----------
   lookOf: the look they were given (w.look) first, then their own from NAMED (known wrestlers) or ACTS (gimmick acts),
   then one drawn from their name. It's worked out, never saved, so every device sees the same one; rebrand.js saves it
   on the wrestler when their name changes, so a new name never changes the person.
   A line: name|build|skin|hairstyle|hair colour|facial hair|outfit|main colour|second colour|anything else, key:choice (OPTS),
   or key:face/heel when the two looks differ. Give a new line a face of its own: x es eb ns j, and dt mk lc where they suit */
const NAMED=`Leon Slater|lean|brown|twists|black|none|track|teal|gold|x:smile/smirk es:big ns:broad o:peace/crossed
Nic Nemeth|athletic|fair|curtains|blond|stubble|vest|black|pink|x:grin/smirk j:lantern eb:arch dt:folds pt:sequins o:hips/ear
Frankie Kazarian|athletic|tan|wet|black|vandyke|vest|navy|white|x:smirk/scowl es:squint eb:thick dt:folds o:turned/crossed t:right
Mance Warner|stocky|fair|curtains|brown|bushy|cutoff|blue|white|pt:check x:grin/shout es:sleepy eb:bushy ns:broken j:square o:fist/chair
Mustafa Ali|athletic|olive|part|black|boxed|general|white|black|x:stern/smirk es:deep eb:thick ns:wedge j:narrow o:pray/point
Anthony Bowens|athletic|brown|flat|black|boxed|varsity|pink|black|x:grin/smirk es:side eb:thick ns:broad j:square o:peace/hips
Grayson Waller|athletic|fair|undercut|brown|stubble|vest|gold|black|x:cheeky/smirk es:side eb:cock ns:wedge j:lantern o:phone/mic
Zilla Fatu|stocky|brown|longcurl|black|boxed|bare|red|black|x:stern/snarl es:deep eb:thick ns:broad j:heavy o:thumb/fists
Noam Dar|lean|olive|slick|black|boxed|waist|purple|gold|x:smile/smirk es:heavy eb:arch ns:hook j:long o:point/chin
Romeo Moreno|skinny|olive|curtains|black|none|vest|purple|white|x:smirk/pout es:sleepy eb:thin ns:long j:narrow o:rose/lean
Shiloh Hill|big|fair|mullet|blond|stache|cutoff|teal|gold|x:tongue/crazy es:wide eb:arch ns:big j:lantern o:rock/turned
Kelani Jordan|fit|deep|braids|black|none|oneshoulder|teal|gold|x:laugh/smirk es:big eb:arch ns:button j:heart lc:pink o:flex1/hips
Kendal Grey|strong|fair|sidebraid|blond|none|singlet|blue|white|x:smile/stern es:big eb:thick ns:wedge j:square o:thumb/fists w:yes
Wren Sinclair|fit|fair|hightail|brown|none|singlet|purple|white|x:cheeky/scowl es:cat eb:arch ns:button j:round o:wave/crossed w:yes
Izzi Dame|amazon|fair|waves|black|none|corset|black|purple|x:smirk/scowl es:cat eb:slant ns:wedge j:angular mk:smoky lc:red o:hips/crossed
EFFY|athletic|fair|short|pink|stache|harness|pink|black|q:cap qc:black x:cheeky/pout es:side eb:arch j:square mk:liner o:hips/flex1 w:yes
Bear Bronson|giant|fair|crop|brown|bushy|fur|brown|gold|x:smile/shout es:squint eb:bushy ns:big j:round o:flex/fists
Moose|giant|deep|bald|black|boxed|robe|white|gold|x:stern/snarl es:deep eb:slant ns:broad j:heavy o:fist/crossed w:yes
Krule|giant|porcelain|wet|black|none|trench|black|red|fp:skull pc:white x:scowl/snarl es:sleepy eb:none j:heavy o:chin/crossed
1 Called Manders|stocky|fair|short|brown|bushy|vest|brown|white|q:cowboy qc:brown x:cheeky/scowl es:squint eb:bushy ns:broken j:square pt:cow o:thumb/fists
Matt Riddle|athletic|fair|wave|blond|goatee|bare|green|gold|n:lei x:laugh/smirk es:sleepy eb:arch j:square o:peace/turned
Joey Janela|athletic|fair|mullet|brown|none|biker|red|black|v:shades pt:leopard x:tongue/smirk eb:cock ns:wedge j:narrow o:rock/chair
Joshua Bishop|big|fair|wet|brown|beard|battle|black|red|x:stern/shout es:deep eb:slant j:lantern o:fists/crossed
Kerry Morton|athletic|fair|feathered|blond|none|feather|red|gold|x:smile/smirk es:big ns:button j:round o:hips/ear
Trevor Lee|athletic|fair|waves|brown|bushy|shirt|green|black|pt:check x:cheeky/crazy es:side eb:bushy ns:long j:long o:turned/lean
Eddie Edwards|athletic|fair|buzz|brown|boxed|oneshoulder|black|red|x:stern/shout es:deep eb:thick ns:broken j:square o:fist/kendo w:yes
Gringo Loco|stocky|fair|crop|brown|goatee|oneshoulder|red|white|pt:stars x:grin/snarl es:big eb:thick ns:broad j:round o:flex1/point
Alex Kane|big|deep|short|black|boxed|singlet|black|gold|pt:split x:shout/scowl es:squint eb:slant ns:broad j:heavy o:flex/crossed w:yes
Rich Swann|lean|deep|dreads|black|beard|vest|purple|gold|x:laugh/smirk es:big eb:arch ns:broad pt:zigzag o:wave/turned
Daga|athletic|olive|crop|black|boxed|bare|black|red|t:left x:smirk/scowl es:narrow eb:slant ns:hook j:narrow n:silver o:fists/crossed
Masha Slamovich|strong|porcelain|sidebraid|ginger|none|corset|black|red|x:stern/crazy es:big eb:slant ns:wedge j:angular mk:smoky mc:black lc:red o:fists/crossed
Steph De Lander|amazon|fair|hightail|blond|none|oneshoulder|pink|black|x:cheeky/smirk es:cat eb:arch j:lantern mk:liner lc:pink o:hips/flex
Jody Threat|strong|fair|undercut|pink|none|cutoff|black|red|x:tongue/shout es:big eb:slit dt:nosering mk:liner m:skull o:rock/bat
Man Like DeReiss|lean|deep|flat|black|goatee|varsity|red|white|x:grin/smirk es:side eb:cock ns:broad j:narrow o:point/lean
Michael Oku|lean|deep|twists|black|none|track|gold|black|x:smile/smirk es:big eb:arch ns:broad j:long n:gold o:fist/turned
Luke Jacobs|stocky|fair|crop|brown|stubble|singlet|black|white|x:stern/shout es:squint eb:thick ns:broken j:square o:fists/crossed w:yes
Robbie X|lean|fair|quiff|brown|boxed|rash|green|black|x:cheeky/scowl es:wide ns:wedge j:narrow pt:zigzag o:thumb/turned
Ricky Knight Jr.|stocky|fair|short|brown|goatee|biker|black|gold|x:smirk/shout es:heavy eb:slant ns:broken j:square o:crossed/fists
Kidd Bandit|slim|tan|pigtails|pink|none|jumpsuit|pink|teal|pt:stars x:laugh/tongue es:big ns:button j:heart dt:rosy mk:shadow mc:pink lc:pink o:peace/rock
Session Moth Martina|fit|fair|waves|blond|none|track|pink|lime|v:up x:laugh/tongue es:sleepy eb:arch j:round dt:rosy mk:tears lc:pink o:cup/cup
Yota Tsuji|big|tan|waves|black|goatee|furcoat|gold|black|x:cheeky/smirk es:side eb:thick ns:broad j:square o:flex1/crossed
Zack Sabre Jr.|skinny|porcelain|crop|brown|none|track|black|red|x:smirk/pout es:side eb:cock ns:long j:narrow o:mug/lean
Yoshiki Inamura|round|tan|buzz|black|none|bare|black|red|x:smile/shout es:narrow eb:bushy ns:broad j:round o:flex/fists w:yes
KENTA|athletic|tan|spiky|black|goatee|tee|black|white|x:smirk/scowl es:narrow eb:slant ns:wedge j:point o:turned/kendo
El Desperado|athletic|tan|short|black|none|trench|black|white|k:lucha md:split es:side o:rock/guitar
Shota Umino|athletic|fair|quiff|blond|none|biker|black|gold|x:smile/smirk es:cat eb:arch ns:wedge j:point o:fist/turned
Oleg Boltin|giant|fair|flat|brown|none|singlet|blue|gold|x:grin/scowl es:squint eb:thick ns:big j:heavy m:star o:flex/crossed w:yes
Yuya Uemura|athletic|tan|part|black|none|robe|red|white|x:smile/stern es:big eb:thick j:square o:fist/crossed
Shingo Takagi|stocky|tan|slick|black|goatee|studs|black|red|x:grin/shout es:squint eb:slant ns:broad j:heavy pt:flames o:fists/crossed
Kenoh|athletic|tan|mohawk|red|none|gi|red|black|pt:flames x:scowl/shout es:narrow eb:slant ns:wedge j:point o:pray/fists
Kaito Kiyomiya|athletic|fair|feathered|blond|none|feather|green|white|x:smile/smirk es:big eb:thin ns:wedge j:narrow o:point/hips
Saya Kamitani|fit|porcelain|longcurl|black|none|furcoat|black|red|hs:red x:smile/smirk es:cat eb:slant ns:button j:point mk:smoky mc:red lc:red o:crossed/hips
Sareee|fit|porcelain|hightail|brown|none|halter|red|gold|x:smile/scowl es:cat eb:thick ns:button lc:red o:fists/crossed w:yes
Momo Watanabe|strong|porcelain|bangs|black|none|corset|black|purple|x:stern/scowl es:narrow eb:slant ns:button j:round mk:shadow mc:purple o:bat/bat
Starlight Kid|slim|porcelain|wave|black|none|cape|black|purple|k:lucha md:star q:ears qc:black es:cat pt:stars o:hips/crossed
AZM|slim|porcelain|hightail|black|none|halter|purple|gold|x:cheeky/smirk es:big eb:arch ns:button j:heart pt:bolts o:flex1/hips
Miyu Yamashita|fit|porcelain|tail|brown|none|rash|black|red|x:stern/scowl es:narrow eb:thick ns:wedge j:angular o:fists/turned w:yes
Templario|stocky|tan|short|black|none|plate|white|gold|k:lucha md:cross es:deep o:salute/crossed
Laredo Kid|lean|tan|short|black|none|hero|blue|gold|k:lucha md:star es:big m:star o:fist/turned
Averno|stocky|olive|short|black|none|cape|black|red|k:lucha md:flame es:squint pt:flames o:fists/crossed
Atlantis Jr.|athletic|tan|short|black|none|cape|blue|white|k:lucha md:wings es:wide pt:scales o:hips/point
Titán|lean|tan|short|black|none|hero|red|gold|k:lucha md:sun es:big m:sun o:flex/turned
Volador Jr.|athletic|olive|part|black|circle|feather|teal|black|x:smirk/scowl es:cat eb:thick ns:hook j:narrow o:ear/hips
Galeno del Mal|giant|olive|short|black|none|oneshoulder|black|green|k:lucha md:plain es:squint o:fists/crossed w:yes
Bárbaro Cavernario|stocky|olive|waves|black|bushy|fur|gold|brown|x:tongue/snarl es:big eb:bushy ns:broad j:heavy o:flex/fists
Lady Flammer|fit|tan|wave|black|none|corset|black|orange|k:lucha md:flame pt:flames es:cat o:rock/hips
Zeuxis|strong|olive|longcurl|black|none|oneshoulder|gold|black|x:smirk/scowl es:cat eb:arch ns:wedge j:angular mk:smoky mc:gold lc:red pt:scales o:flex1/crossed
Dalys|amazon|olive|sidebraid|brown|none|oneshoulder|red|black|x:stern/snarl es:deep eb:thick ns:broad j:heavy lc:red o:flex/fists w:yes
Dalton Castle|athletic|fair|part|blond|handlebar|feather|teal|gold|n:boa x:cheeky/pout es:sleepy eb:arch ns:wedge j:square o:flex/hips
QT Marshall|athletic|fair|crop|black|circle|waist|black|red|x:grin/smirk es:heavy eb:cock ns:big j:square o:point/phone
Adam Priest|athletic|fair|part|brown|handlebar|singlet|red|white|x:stern/smirk es:squint eb:slant ns:hook j:point pt:stripes o:hips/crossed w:yes
Big Boom! A.J.|round|fair|short|brown|bushy|cutoff|red|gold|x:laugh/shout es:squint eb:thick ns:big j:round m:bolt o:thumb/flex
Jacked Jameson|giant|tan|flat|brown|none|cutoff|blue|white|x:grin/shout es:big eb:arch j:lantern o:flex/flex1
JD Drake|round|fair|bald|brown|bushy|braces|black|blue|x:stern/shout es:squint eb:bushy ns:big j:round o:thumb/crossed
Myles Hawkins|lean|brown|hightop|black|none|rash|green|white|x:smile/smirk es:big ns:broad j:long pt:bolts o:wave/turned
Isiah Kassidy|skinny|brown|twists|black|none|puffer|purple|gold|x:tongue/smirk es:side eb:slit ns:broad j:narrow o:rock/lean
Marq Quen|lean|deep|boxbraids|black|goatee|puffer|gold|purple|x:laugh/smirk es:cat eb:arch ns:broad j:long o:point/crossed
Lacey Lane|fit|brown|longcurl|black|none|track|red|black|hs:red x:smile/smirk es:cat eb:arch ns:button j:heart lc:red o:wave/hips
VertVixen|strong|fair|waves|red|none|halter|green|black|x:cheeky/smirk es:cat eb:arch ns:wedge j:point mk:liner lc:red pt:snake o:phone/hips
Viva Van|fit|fair|bangs|black|none|corset|black|red|x:smirk/scowl es:cat eb:thin ns:button dt:nosering mk:smoky mc:red lc:black o:rose/crossed
Christyan XO|amazon|brown|waves|black|none|furcoat|pink|black|x:grin/pout es:big eb:arch ns:broad j:lantern mk:shadow mc:pink lc:pink o:hips/crossed
Trish Adora|strong|deep|cornrows|black|none|battle|red|black|x:stern/scowl es:deep eb:thick ns:broad j:angular o:salute/fists
Isla Dawn|slim|porcelain|bangs|black|none|robe|black|purple|x:smirk/crazy es:big eb:arch ns:wedge j:heart mk:smoky mc:purple lc:black pt:galaxy o:pray/chin
Bryan Keith|athletic|olive|wet|black|horse|poncho|brown|black|q:cowboy qc:black x:smirk/scowl es:squint eb:bushy ns:broken j:square dt:lines o:turned/crossed
Zayda Steel|slim|fair|curtains|blond|none|varsity|pink|black|x:cheeky/pout es:cat eb:arch ns:button j:heart mk:liner lc:pink o:peace/phone
Billie Starkz|slim|porcelain|buns|brown|none|jumpsuit|purple|teal|pt:galaxy x:tongue/smirk es:big eb:thick ns:button j:round o:thumb/rock
Jay Lethal|athletic|deep|short|black|goatee|robe|gold|black|x:grin/smirk es:wide eb:cock ns:broad pt:sequins o:point/ear
Tony Nese|athletic|tan|crop|black|boxed|bare|blue|black|x:smirk/scowl es:narrow eb:slant ns:big j:lantern o:flex/hips
Angelico|lean|fair|curtains|blond|beard|waist|white|gold|x:cheeky/smirk es:sleepy eb:thin ns:long j:long o:peace/lean
Evil Uno|round|fair|short|black|none|cape|black|purple|k:lucha md:split es:big o:wave/crossed
Alex Reynolds|athletic|fair|slick|black|boxed|rash|black|purple|x:smile/smirk es:side eb:thick ns:wedge j:narrow o:thumb/crossed
Matt Sydal|lean|fair|short|brown|beard|gi|orange|gold|x:smile/stern es:sleepy ns:wedge j:narrow dt:folds o:pray/turned
Dante Martin|skinny|brown|afro|black|none|track|teal|white|x:smile/stern es:big ns:broad j:narrow o:wave/turned
Darius Martin|lean|brown|twists|black|none|varsity|teal|white|x:smirk/scowl es:heavy eb:slit ns:broad o:fist/lean
Griff Garrison|athletic|fair|feathered|blond|none|varsity|gold|black|x:laugh/smirk es:big eb:arch j:long o:thumb/hips
Cole Karter|athletic|fair|quiff|brown|none|vest|black|teal|x:smirk/pout es:side eb:cock ns:wedge j:point pt:bolts o:turned/flex1
Zack Gibson|stocky|fair|buzz|brown|heavy|turtle|black|green|x:shout/scowl es:narrow eb:slant ns:broken j:heavy o:mic/mic
James Drake|athletic|fair|slick|black|goatee|tee|black|green|x:smirk/scowl es:deep eb:thick ns:hook j:long m:skull o:fists/lean
Aaron Solo|athletic|tan|topknot|black|goatee|vest|red|black|x:cheeky/smirk es:narrow eb:slit ns:broad j:square pt:tiger o:fist/crossed
Alec Price|skinny|fair|spiky|blond|none|cutoff|green|white|x:tongue/crazy es:big eb:cock ns:wedge j:narrow o:rock/point
Anthony Henry|athletic|fair|buzz|brown|boxed|rash|black|blue|x:stern/snarl es:squint eb:slant ns:broken j:square o:fists/crossed w:yes
Ariya Daivari|athletic|olive|part|black|boxed|furcoat|gold|black|n:gold x:smirk/pout es:heavy eb:arch ns:hook o:cash/cash
Carlie Bravo|athletic|brown|flat|black|boxed|battle|green|black|x:grin/scowl es:cat eb:thick ns:broad j:square pt:camo o:salute/crossed
Jordan Oliver|skinny|fair|curtains|brown|none|hoodie|red|white|x:cheeky/smirk es:sleepy ns:button j:narrow o:lean/turned
Josh Woods|stocky|fair|crop|brown|boxed|oneshoulder|navy|white|x:stern/scowl es:deep eb:thick ns:broken j:lantern o:fists/crossed w:yes
Marshall Von Erich|big|fair|wave|brown|bushy|vest|brown|gold|q:headband qc:gold x:smile/shout es:squint eb:bushy ns:big j:heavy o:wave/fists
Ross Von Erich|athletic|fair|wave|blond|boxed|vest|green|gold|x:grin/stern es:droop eb:thick j:long o:wave/crossed
Matt Menard|stocky|fair|part|brown|stache|tux|pink|white|n:scarf x:cheeky/pout es:sleepy eb:cock ns:wedge j:square o:mic/hips
Mike Bennett|athletic|fair|crop|brown|boxed|battle|black|red|x:stern/scowl es:deep eb:slant ns:wedge j:lantern o:fist/turned
Nick Comoroto|giant|fair|waves|black|bushy|fur|brown|red|x:stern/snarl es:deep eb:bushy ns:big j:heavy o:flex/crossed
Ortiz|stocky|olive|cornrows|black|boxed|jersey|black|gold|x:tongue/crazy es:big eb:slit ns:broad j:round o:wave/bat
Satnam Singh|giant|brown|short|black|boxed|suit|black|gold|x:stern/scowl es:heavy eb:bushy ns:big j:long o:down/crossed ht:tall
Scorpio Sky|athletic|brown|crop|black|boxed|track|white|gold|x:smile/smirk es:narrow eb:arch ns:broad j:square o:point/lean
Serpentico|skinny|tan|short|black|none|rash|black|lime|k:lucha md:plain pt:snake es:side o:rock/crossed
Shawn Dean|athletic|brown|buzz|black|goatee|general|navy|white|x:grin/scowl es:wide eb:thick ns:broad j:square o:salute/crossed
Diamanté|strong|tan|boxbraids|black|none|hoodie|black|red|x:smirk/scowl es:cat eb:slit ns:button j:angular dt:nosering mk:liner lc:berry o:fists/kendo
Rachel Ellering|strong|fair|sidebraid|blond|none|singlet|blue|white|x:smile/smirk es:droop eb:thick j:lantern dt:freckles o:flex1/crossed w:yes`;
/* gimmick acts (gimmicks.js), by key */
const ACTS=`mime|skinny|porcelain|slick|black|none|tee|white|black|fp:mime pc:white pt:stripes q:beret qc:black x:sad/stern es:big eb:arch ns:wedge j:long o:wave/down
timeshare|round|fair|part|blond|horse|shirt|teal|white|n:lei pt:floral x:grin/cheeky es:big eb:arch ns:wedge j:lantern o:book/cash
dblmeat|round|fair|bald|brown|bushy|apron|red|white|o:pan x:grin/laugh es:squint eb:bushy ns:red j:jowly dt:rosy
seger1|athletic|fair|feathered|brown|boxed|vest|brown|white|q:headband qc:red x:stern/scowl es:squint eb:bushy ns:broken j:square dt:lines o:turned/fists
seger2|athletic|tan|feathered|blond|horse|tux|pink|gold|v:shades x:grin/smirk eb:cock ns:wedge j:lantern pt:sequins o:point/hips
predator|stocky|green|dreads|black|none|armor|grey|lime|e:gold fp:scaly pc:black x:fangs/snarl es:reptile eb:none ns:slits j:heavy o:fists/hips
minotaur|giant|brown|ruff|brown|none|fur|brown|gold|e:red q:horns qc:white x:snarl es:deep eb:bushy ns:snout j:heavy dt:nosering o:flex/fists
priest|lean|fair|part|silver|boxed|suit|black|white|n:clergy x:stern/frown es:deep eb:bushy ns:hook j:long dt:folds o:pray/book
deppcuz|lean|tan|dreads|brown|goatbraid|vest|black|red|q:bandana qc:red n:scarf x:smirk/pout es:sleepy eb:cock ns:wedge j:narrow mk:liner o:ear/rose
bakula|athletic|fair|part|brown|none|suit|navy|red|n:tie x:stern/frown es:droop eb:thick ns:wedge j:lantern dt:folds o:salute/turned
butternuts|skinny|fair|curly|ginger|none|overalls|orange|green|x:cheeky/tongue es:big eb:arch ns:red j:round dt:freckles o:thumb/flex1
asapgreg|skinny|tan|spiky|black|none|suit|grey|red|v:up n:tie x:shout/scowl es:big eb:slant ns:red j:narrow o:phone/phone
beefsteak|round|olive|slick|black|handlebar|apron|white|red|x:grin/shout es:sleepy eb:bushy ns:big j:jowly dt:rosy o:ribs/knife
wingspan|lean|fair|tuft|brown|none|biker|brown|white|v:goggles n:angel x:shock/stern eb:worry ns:hook j:long o:wave/hips
bubbler|round|fair|buzz|blond|bushy|hoodie|blue|white|q:beanie qc:green x:laugh/tongue es:sleepy eb:thick ns:red j:jowly dt:rosy o:tallglass/crossed
finewine|fit|fair|lob|silver|none|gown|purple|gold|v:glasses n:silver x:smirk/pout es:sleepy eb:arch ns:wedge j:long dt:spot mk:shadow mc:purple lc:berry o:cup/rose
apollo|athletic|fair|flat|brown|none|space|white|blue|m:star x:smile/stern es:wide eb:arch j:lantern o:salute/thumb
tiger|stocky|orange|mohawk|black|none|fursuit|orange|white|e:gold fp:catface pc:black q:ears qc:orange pt:tiger x:grin/fangs es:reptile eb:slant ns:button j:square o:fists/crossed
turbo|skinny|fair|mullet|blond|none|cutoff|black|gold|m:bolt q:headband qc:gold x:laugh/crazy es:big eb:cock ns:wedge j:lantern o:guitar/rock
hughandshake|skinny|porcelain|crop|brown|none|waist|blue|red|v:glasses n:bow x:sad/frown es:big eb:worry ns:big j:round dt:freckles o:wave/pray
binoculars|athletic|fair|thin|black|goatee|trench|green|brown|v:binos pt:camo q:cap qc:green x:smirk/scowl eb:cock ns:long j:narrow o:glass/lean
kraken|giant|blue|bald|green|tentacles|singlet|teal|purple|m:skull q:squid qc:teal e:gold x:snarl/shout es:glow eb:none ns:slits j:jowly o:flex/crossed
samurai|athletic|fair|topknot|brown|goatee|armor|red|gold|q:kabuto qc:red x:stern/scowl es:squint eb:slant ns:wedge j:square o:katana/katana
cuba3|athletic|deep|flat|black|pencil|tux|black|gold|n:bow x:laugh/smirk es:big eb:arch ns:broad j:lantern o:point/trophy
cooldad|round|fair|thin|brown|stache|apron|white|blue|v:up x:cheeky/frown es:sleepy eb:bushy ns:big j:round dt:rosy o:mug/thumb
volkoff|stocky|fair|mullet|blond|horse|singlet|red|gold|m:star x:shout/frown es:squint eb:bushy ns:red j:heavy o:mic/salute
boomer|skinny|porcelain|part|brown|none|suit|brown|navy|v:glasses n:tie x:frown/scowl es:squint eb:bushy ns:long j:jowly dt:folds o:briefcase/briefcase
keides|lean|tan|wet|brown|stache|bare|red|white|t:left q:beanie qc:red x:tongue/crazy es:wide eb:thick ns:wedge j:lantern o:mic/rock
mahogony|athletic|tan|part|brown|handlebar|waist|brown|gold|n:bow x:smirk/pout es:sleepy eb:cock ns:wedge j:lantern dt:folds pt:argyle o:glass/book
scoot|skinny|brown|undercut|pink|none|puffer|lime|purple|v:goggles q:backcap qc:pink x:laugh/tongue es:big eb:slit ns:button j:narrow o:peace/rock`;
const table=(t,key)=>new Map(t.split('\n').map(l=>{const f=l.split('|'),k={o:'down',w:'yes'};['b','s','h','hc','f','g','c1','c2'].forEach((x,i)=>k[x]=f[i+1]);
 (f[9]||'').split(' ').filter(Boolean).forEach(x=>{const [a,v]=x.split(':');k[a]=v});k.l=['black','brown','grey','navy'].includes(k.c2)?(['black','brown','grey','navy'].includes(k.c1)?'grey':k.c1):k.c2;return [key(f[0]),k]}));
let NM=null,AC=null;const named=w=>(NM=NM||table(NAMED,slug)).get(w.rid||w.id),act=w=>w.gim&&(AC=AC||table(ACTS,x=>x)).get(w.gim);
/* rookies' ids: rk12 (signed or on a board), tp12 (a tape), rh3-ab12 (ROH's own roster), lt-mime (local talent, squash.js) */
const fresh=w=>/^(rk|tp)\d|^rh\d+-|^lt-/.test(w.id||'');
/* the masked names from Mexico wear their name's colour */
const LUCHA=[[/solar/i,'gold','red','sun'],[/estrella/i,'gold','black','star'],[/gata/i,'grey','pink','plain','ears'],[/halc[oó]n/i,'grey','white','wings'],[/cuervo/i,'red','black','wings'],[/luna/i,'red','black','moon'],[/dorad/i,'gold','black','bolt'],[/tormenta|azul/i,'blue','white','bolt'],[/roj|escarlata/i,'red','black','flame'],[/platead/i,'grey','white','plain'],[/negr/i,'black','teal','split'],[/jade/i,'green','gold','plain','crown'],[/rel[aá]mpago/i,'teal','gold','bolt'],[/tit[aá]n/i,'purple','gold','cross']];
const OWN=new Map();
function ownLook(w){if(!w||w.cw)return null;const n=named(w);if(!n&&!fresh(w))return null;
 const who=w.aka||(w.so&&w.so.old)||w.name||'',id=[n?w.id:who,n?'':w.gim||'',sexOf(w),w.st,w.from||''].join('|');let o=OWN.get(id);if(!o){if(OWN.size>600)OWN.clear();OWN.set(id,o=drawUp(w,n||act(w),who))}return o}
function drawUp(w,set,who){
 if(set){const side=(x,i)=>clean(Object.fromEntries(Object.entries(Object.assign({x},set)).map(([k,v])=>[k,v.split('/')[i]||v.split('/')[0]])),w);return {f:side('stern',0),h:side('scowl',1)}}
 let a=2166136261;for(const c of who+sexOf(w)){a^=c.codePointAt(0);a=Math.imul(a,16777619)}
 RND=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296};
 try{const G={fl:'flip',te:'tech',br:'blood',sh:'chaos',pw:'beef'}[w.st]||'beef',F={g:sexOf(w),al:'f',fgc:G},E={g:sexOf(w),al:'h',fgc:G},f=clean(basics(F),F),h=clean(basics(E),E);let lu=null;
  if(w.from==='jp'){f.s=any(['porcelain','fair','fair','tan']);f.hc=odds(.6)?'black':any(['brown','blond','red','silver','purple']);f.e='brown'}
  if(w.from==='mx'){f.s=any(['tan','olive','brown']);f.hc='black';f.e='brown';const c=lu=LUCHA.find(x=>x[0].test(who));if(c||odds(.7))f.k=h.k='lucha';if(c){f.c1=h.c1=c[1];f.c2=h.c2=c[2];f.l=h.l=c[2]==='black'?c[1]:c[2]}}
  else h.k=f.k;
  extras(f,F);extras(h,E);if(lu){f.md=lu[3];f.q=h.q=lu[4]||'none';f.qc=h.qc=lu[1]}
  /* a heel turn changes their gear and their face, not who they are */
  ['b','s','j','e','f','h','hc','hs','t','z','md'].forEach(k=>h[k]=f[k]);finish(f,F);finish(h,E);h.t=f.t;h.z=f.z;delete f.sk;delete h.sk;ownFace(f,h,F);if(!lu)f.b=h.b=any((M(F)?{athletic:['athletic','athletic','stocky'],lean:['lean','lean','skinny'],big:['big','giant','round','stocky']}:{fit:['fit','fit','slim'],strong:['strong','amazon'],big:['big','round']})[f.b]);ownStyle(f,h,F,E,lu);return {f:clean(f,w),h:clean(h,w)}}finally{RND=Math.random}}
/* a rookie's face, rolled last so the rest of them stays as it was: half start from a premade face that suits their fans, the
   others are put together part by part. The face is the same person's on both sides; the expression (and, often, the brows) isn't */
const FACEFIT={beef:['grump','oldhand','bruiser','goofball'],tech:['snob','schemer','star','worrier','oldhand'],blood:['bruiser','hothead','oldhand','grump'],flip:['star','charmer','sweetheart','livewire'],chaos:['livewire','goofball','schemer','hothead']};
function ownFace(f,h,w){const m=M(w),ch=w.fgc==='chaos',roll=(o,p,no)=>{if(odds(p))f[o]=any(Object.keys(choices(OPTS.find(q=>q[0]===o),w)).filter(v=>v!=='none'&&!no.includes(v)&&!BEAST.includes(v)))};
 if(odds(.5)){const x=faceSet(any(FACEFIT[w.fgc]),w);['j','es','eb','ns','dt'].forEach(k=>f[k]=x[k])}
 else{f.j='normal';roll('j',.75,[]);roll('es',.75,[]);roll('eb',.55,['mono']);roll('ns',.75,['red']);roll('dt',.2,['shiner','lines','gaunt'])}
 if(f.fp!=='none'||h.fp!=='none')f.dt='none';
 if(!m){roll('mk',.4,['tears']);roll('lc',.45,[]);f.mc=f.c1;h.mc=h.c1}else if(ch)roll('mk',.2,['shadow']);
 ['j','es','eb','ns','dt','mk','lc'].forEach(k=>h[k]=f[k]);if(odds(.4))h.eb='slant';
 if(odds(.75))f.x=any(ch?['crazy','tongue','laugh','cheeky','wink']:['smile','smile','grin','laugh','cheeky','smirk','wink']);
 if(odds(.75))h.x=any(ch?['crazy','tongue','smirk','snarl','shout']:['smirk','scowl','shout','pout','frown','snarl','cheeky'])}
/* then their hair, beard, gear and pose from everything Create a wrestler has (newer), rolled after the face so the face, skin and
   colours they were drawn with stay. What they put on their head stays too: the dice's odd hats suit a gimmick, not a prospect */
const KEEPS=['x','j','es','eb','ns','dt','mk','mc','lc','q','qc'],SAME=['b','h','sk','f','fc'];
function ownStyle(f,h,F,E,lu){[[f,F],[h,E]].forEach(([k,w])=>{const was=Object.fromEntries(KEEPS.concat(lu?['b']:[]).map(o=>[o,k[o]]));newer(k,w);Object.assign(k,was)});SAME.forEach(o=>{if(f[o]===undefined)delete h[o];else h[o]=f[o]})}
const bothOf=w=>w&&w.look&&typeof w.look==='object'?w.look:ownLook(w);
const lookOf=w=>{const l=bothOf(w);return l?l[w.lk||w.al]||l.f||l.h||null:null};
const keyOf=(w,k)=>{const c=clean(k,w);return (M(w)?'M':'F')+OPTS.map(o=>c[o[0]]||'').join('-')};
/* drawn one at a time, cards before the editor's option pictures. An option picture nobody is looking at any more is skipped */
const Q=[],QT=[];let RUN=false;
const shown=key=>[...document.querySelectorAll('img[data-lk]')].filter(i=>i.dataset.lk===key);
function make(w,k,key,thumb){if(BUSY.has(key)){if(!thumb){const i=QT.findIndex(q=>q.key===key);if(i>=0)Q.push(QT.splice(i,1)[0])}return}BUSY.add(key);(thumb?QT:Q).push({g:sexOf(w),k,key});if(!RUN){RUN=true;setTimeout(run,0)}}
async function run(){while(Q.length||QT.length){const t=!Q.length,q=t?QT.shift():Q.shift();
  if(!t||shown(q.key).length)try{const u=(!t&&await packed(q.key))||await lookDraw({g:q.g},q.k);PIC.set(q.key,u);shown(q.key).forEach(i=>{i.src=u})}catch(e){console.warn('look',e)}
  BUSY.delete(q.key);if(t)await new Promise(ok=>setTimeout(ok,0))}
 RUN=false;trim()}
/* the Meatopia cast's cards come ready drawn (cast.webp, cast.js: tools/cast-pics.py), so a whole draft board shows at once */
let SHEET=null;
async function packed(key){const i=(window.CAST_PICS||[]).indexOf(key);if(i<0)return null;try{SHEET=SHEET||new Promise((ok,no)=>{const m=new Image();m.onload=()=>ok(m);m.onerror=()=>{SHEET=null;no(new Error('cast.webp'))};m.src='cast.webp'});
 const m=await SHEET,c=document.createElement('canvas');c.width=480;c.height=640;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(m,i%16*96,(i>>4)*128,96,128,0,0,480,640);return await new Promise(ok=>c.toBlob(b=>ok(b&&URL.createObjectURL(b)),'image/png'))}catch(e){return null}}
window.lookPacked={key:w=>keyOf(w,lookOf(w)),keys:()=>window.CAST_PICS||[]};
/* trying looks on makes a lot of pictures: past 300, the oldest ones not on screen go (they're drawn again if needed) */
function trim(){if(PIC.size<=300)return;const on=new Set([...document.querySelectorAll('img[data-lk]')].map(i=>i.dataset.lk));for(const [key,u] of PIC){if(PIC.size<=200)break;if(on.has(key)||Object.values(LAST).includes(u))continue;PIC.delete(key);URL.revokeObjectURL(u)}}
window.lookHas=w=>!!lookOf(w);
/* a known wrestler in a look of their own could still use a photo (Photo Studio) */
window.lookOwn=w=>!!(w&&!w.look&&named(w));
/* the look they have on, filled in · both looks, to keep on the wrestler */
window.lookNow=w=>{const k=lookOf(w);return k?clean(k,w):null};window.lookBoth=w=>{const l=bothOf(w);return l?JSON.parse(JSON.stringify(l)):null};
/* in Meatopia a wrestler stands in their style's home city (city-*.webp, tools/city-cards.py; the CSS is in sbsmode.js) */
const CITY_OF={tech:'ct-tech',blood:'ct-blood',flip:'ct-flip',chaos:'ct-chaos',beef:'ct-beef'};
window.lookImg=function(w){const k=lookOf(w),key=keyOf(w,k),u=PIC.get(key);if(!u)make(w,k,key);else LAST[w.id]=u;return `<img src="${u||LAST[w.id]||BLANK}" data-lk="${key}"${sbsOn()&&CITY_OF[fgHome(w)]?` class="${CITY_OF[fgHome(w)]}"`:''} alt="">`};
/* ---------- a full look at random, from who they are ---------- */
const NEW=['ht','pt','q','qc','md','sk','fc','es','eb','ns','dt','mk','mc','lc'];
window.lookRandom=w=>clean(newer(finish(extras(basics(w),w),w),w),w);
/* the newer hair, faces, poses and hats, on top of the older dice: for a look drawn for the player, and for a prospect's (ownStyle, which keeps the face from ownFace) */
function newer(k,w){if(odds(.5))k.h=any(M(w)?['crop','part','peak','spiky','curly','flat','thin','curtains','wet','longcurl','waves','feathered','half','skullet','cornrows','viking','hightop','liberty']:['bangs','side','half','longcurl','waves','feathered','lob','curtains','hightail','buns','sidebraid','crownbraid','boxbraids','puffpair','cornrows','viking','spiky','liberty','potter']);
 if(!NOSTREAK.includes(k.h)&&odds(w.fgc==='chaos'?.4:.15)){k.sk=any(Object.keys(HAIR));if(k.sk===k.hc)k.sk='none'}
 if(M(w)&&k.f!=='none'&&odds(.6)){k.f=any(Object.keys(flat(BEARDS)).filter(f=>f!=='none'&&!BEAST.includes(f)));if(odds(w.fgc==='chaos'?.25:.05))k.fc=any(Object.keys(HAIR))}
 const hl=w.al==='h',ch=w.fgc==='chaos',pick=(o,p)=>{if(odds(p))k[o]=any(Object.keys(choices(OPTS.find(q=>q[0]===o),w)).filter(v=>v!=='none'&&!BEAST.includes(v)))};
 k.j='normal';pick('j',.6);pick('es',.65);pick('eb',.4);if(k.eb==='mono'&&odds(.7))k.eb='thick';pick('ns',.6);pick('dt',.22);
 if(odds(.45))k.x=any(ch?['crazy','tongue','laugh','shout','cheeky']:hl?['smirk','shout','pout','scowl','snarl','frown','cheeky']:['smile','laugh','wink','tongue','shout','cheeky']);
 if(!M(w)){pick('mk',.45);pick('lc',.5)}else if(ch)pick('mk',.25);k.mc=k.c1;
 if(odds(.45))k.o=any((hl?['hips','flex1','flex','salute','ear','cash','kendo','bat','chair','fists']:['hips','flex1','flex','fist','rock','peace','wave','thumb','ear','salute','fists','pray','rose','cup','guitar']));
 if(odds(.6))k.b=any(M(w)?{flip:['lean','skinny'],tech:['athletic','lean'],blood:['athletic','stocky','big'],beef:['giant','stocky','round','big']}[w.fgc]||['skinny','round','lean','stocky']:{flip:['slim','fit'],tech:['fit','slim'],blood:['strong','amazon'],beef:['amazon','round','big']}[w.fgc]||['slim','round','fit','strong']);
 if(k.q!=='none')pick('q',.6);
 if(odds(.6)){k.g=any(NEWG[w.fgc]||NEWG.tech);if(k.g==='halter'&&M(w))k.g='rash';if(k.g==='corset'&&M(w))k.g='harness'}if(k.pt!=='none')pick('pt',.5);if(k.m!=='none')pick('m',.5);return k}
const NEWG={beef:['oneshoulder','overalls','plate','cutoff','braces','puffer','furcoat','toga','general','jersey'],tech:['rash','gi','waist','oneshoulder','track','turtle','tux','ref'],blood:['battle','biker','cutoff','harness','hoodie','trench','skeleton','corset'],flip:['hero','track','varsity','jersey','cape','rash','net','halter'],chaos:['strait','vampire','mummy','net','skeleton','furcoat','feather','knit','hero','corset']};
/* the last touches, on top of who they already are: someone with nothing to remember them by gets one signature item that suits
   their fans, a bare chest never comes with nothing on it, and some strike a pose */
const SIG={flip:[['q','headband'],['q','backcap'],['v','up'],['fp','star'],['q','bandana'],['g','jacket']],tech:[['q','headband'],['g','robe'],['v','glasses'],['n','silver'],['g','vest']],blood:[['q','bandana'],['g','studs'],['fp','band'],['z','yes'],['n','silver']],chaos:[['fp','half'],['fp','band'],['q','horns'],['g','fur'],['v','goggles']],beef:[['n','gold'],['q','bandana'],['g','vest'],['v','shades'],['q','cowboy']]};
function finish(k,w){const m=M(w),hl=w.al==='h',G=SIG[w.fgc]?w.fgc:'beef';
 const plain=k.k!=='lucha'&&k.q==='none'&&k.v==='none'&&k.n==='none'&&k.fp==='none'&&(k.pt==='none'||k.g==='bare')&&['singlet','tank','top','bare','straps','tee'].includes(k.g);
 if(plain){const [a,v]=any(SIG[G]);k[a]=v;if(a==='q'&&k.qc===k.hc)k.qc=k.c2;if(a==='g'&&v==='fur')k.c1='brown';if(k.c1===k.c2)k.c2='black'}
 if(k.g==='bare'&&k.n==='none'&&k.t==='none'&&k.k!=='lucha')if(odds(.5))k.t=any(['left','right']);else k.n=any(['gold','silver']);
 if(k.o==='down'&&odds(.6))k.o=any(hl?['turned','chin','chin','mic']:['turned','turned','point','mic']);else if(k.o==='crossed'&&odds(.25))k.o=hl?'chin':'turned';
 return k}
function basics(w){const m=M(w),hl=w.al==='h',G=w.fgc||'',k={};
 /* one roll per older choice, from the values it had then: adding options must not reshuffle who a prospect is */
 const OLD={b:m?['athletic','lean','big']:['fit','strong','big'],x:Object.keys(choices(OPTS.find(o=>o[0]==='x'),w)).filter(x=>x!=='sweet'),j:['normal','square'],s:PEOPLE,o:['down','crossed'],n:['none','gold','silver'],m:['none','bolt','star','skull','hammer']};OPTS.forEach(o=>{if(!NEW.includes(o[0]))k[o[0]]=any(OLD[o[0]]||Object.keys(choices(o,w)))});
 k.b=G==='beef'?'big':G==='flip'?(m?'lean':'fit'):G==='blood'?(m?any(['athletic','big']):'strong'):k.b;
 k.x=hl?any(['scowl','scowl','smirk','stern']):any(['grin','grin','smirk','stern']);k.e=any(['brown','brown','hazel','green','blue','grey']);
 k.hc=G==='chaos'||odds(.22)?any(Object.keys(HAIR)):any(['black','black','brown','brown','blond','ginger','silver']);
 k.h=any(m?['short','short','buzz','slick','wave','topknot','twists','afro','mohawk','bald','undercut']:['wave','wave','tail','tail','braids','undercut','undercut','afro','short','slick','topknot']);
 k.hs=odds(.3)?k.hs:'none';k.f=m&&odds(G==='beef'?.8:.45)?any(['stache','goatee','beard','beard','long']):'none';
 k.fp=odds(G==='chaos'?.6:G==='blood'?.4:.1)?any(['star','band','half','under']):'none';k.k=odds(G==='flip'?.3:.05)?'lucha':'none';
 k.g=any(m?{beef:['singlet','singlet','tank'],tech:['singlet','robe','bare'],blood:['studs','tank','bare'],flip:['bare','jacket','straps'],chaos:['jacket','studs','tank']}[G]||['singlet','tank','jacket']:{blood:['studs','tank'],tech:['robe','top','tank'],chaos:['studs','top','jacket'],beef:['tank','jacket']}[G]||['top','tank','jacket']);
 k.c1=any(hl?['black','black','red','purple','navy','green','grey']:['blue','teal','gold','pink','orange','lime','purple','white','red']);do{k.c2=any(Object.keys(COL))}while(k.c2===k.c1||k.c2==='brown');
 k.l=any(['black','brown','grey','navy'].includes(k.c2)?['gold','teal','red','pink','lime']:[k.c2]);k.pc=any(hl?['black','red','white','green']:['gold','teal','pink','white','blue']);
 k.o=odds(G==='beef'||hl?.55:.25)?'crossed':'down';k.v=odds(.08)?'shades':'none';k.n=odds(.2)?k.n:'none';k.t=odds(G==='blood'||G==='beef'?.5:.2)?k.t:'none';k.z=odds(hl?.15:.04)?'yes':'no';k.w=odds(.5)?'yes':'no';
 return k}
/* then the extras on top (a step of their own, so the person underneath stays the same) */
function extras(k,w){const m=M(w),hl=w.al==='h',G=w.fgc||'';
 if(odds(.24))k.g=any({beef:['vest','fur','tee','armor'],tech:['suit','vest','jumpsuit'],blood:['vest','fur','tee'],flip:['tee','vest','jumpsuit'],chaos:['tee','vest','suit','fur']}[G]||['tee','vest','suit']);
 if(odds(.22))k.h=any(m?['mullet','dreads','quiff']:['bob','pigtails','dreads','bob','quiff']);
 if(m&&odds(.16))k.f=any(['stubble','horse','chops']);
 k.pt=odds(.34)?any({beef:['camo','flames','check'],tech:['pin','split','stripes'],blood:['leopard','flames','camo','check'],flip:['stars','split','flames','stripes'],chaos:['tiger','leopard','floral','check','stars']}[G]||['stripes','split','stars','flames']):'none';
 k.q=odds(.24)?any({beef:['bandana','cowboy','horns','headband'],tech:['headband','fedora','beanie'],blood:['bandana','backcap','beanie'],flip:['headband','backcap','bandana'],chaos:['horns','ears','crown','fedora','cap']}[G]||['cap','headband','bandana']):'none';k.qc=odds(.6)?k.c1:k.c2;
 k.md=any(['bolt','plain','star','flame','cross','moon','sun','wings','split']);
 if(k.g==='suit')k.n=any(['tie','tie','bow','none']);else if(odds(.07))k.n=any(['scarf','boa','lei']);
 if(k.v==='none'&&odds(.07))k.v=any(['up','glasses','goggles','patch']);if(k.fp!=='none'&&odds(.3)){k.fp=any(['stripes','skull','mime']);k.pc=k.fp==='stripes'?'black':'white'}
 if(k.g==='fur')k.c1=any(['brown','brown','gold','grey','white']);if(k.c1===k.c2)k.c2='black';if(hl&&odds(.2))k.x='snarl';
 return k}
window.lookClean=clean;window.lookOpts=(o,w)=>choices(OPTS.find(q=>q[0]===o),w);window.lookGroups=GROUPS;window.lookSw=o=>OPTS.find(q=>q[0]===o)[4];
/* ---------- the editor ---------- */
/* each option is a picture of this wrestler wearing it, cropped to the part it changes */
const CROP={face:'hd',o:'ps',q:'hd',md:'hd',x:'cl',es:'ey',eb:'ey',ns:'cl',dt:'cl',mk:'ey',j:'hd',f:'fh',fp:'cl',h:'hr',k:'hd',v:'hd',z:'hd',m:'ch',n:'ch',pt:'ch'},WAS={};
function thumb(w,k,o,v){const l=Object.assign({},k,o==='face'?faceSet(v,w):{[o]:v});if(o==='pt')l.m='none';if(['z','fp','f','es','eb','ns','dt','mk','face'].includes(o))l.v='none';if(['x','es','eb','ns','dt','mk','fp','j','face','z','v','k','md'].includes(o))l.o='down';/* nothing they hold gets into a close-up */if(o==='es'&&['shock','crazy','laugh','wink'].includes(l.x)||o==='mk'&&l.x==='laugh')l.x='stern';if(o==='h'||o==='md')l.q='none';if(o==='x'||o==='h')l.v='none';if(['n','m','pt','g','f','q','h'].includes(o))l.o='down';if(o==='w'||o==='m'||o==='pt'||o==='g'&&v!=='suit')l.n='none';
 const key=keyOf(w,l),slot=o+v,u=PIC.get(key);if(!u)make(w,l,key,true);else WAS[slot]=u;return `<span class="lkth ${CROP[o]||''}"><img src="${u||WAS[slot]||BLANK}" data-lk="${key}" alt=""></span>`}
/* st: {look, tab} · w: who it's for ({g, al, fgc}) · set: the global the buttons call as set('key','choice') */
const tabSeen=()=>requestAnimationFrame(()=>document.querySelectorAll('.lktabs .on').forEach(t=>{const r=t.parentNode;r.scrollLeft=t.offsetLeft-r.offsetLeft-(r.clientWidth-t.offsetWidth)/2}));/* the tabs scroll sideways on a phone: keep the open one in view */
window.lookTabs=(tab,set,first)=>{tabSeen();return `<div class="lktabs" role="tablist">${(first?[first]:[]).concat(TABS).map(([k,n])=>`<button type="button" role="tab" aria-selected="${k===tab}" class="${k===tab?'on':''}" onclick="${set}('${k}')">${n}</button>`).join('')}</div>`};
window.lookBody=function(w,look,tab,set){const k=clean(look,w);if(['hair','beard','paint'].includes(tab)&&k.k==='lucha')return `<p class="muted tiny">The mask covers their ${tab==='hair'?'hair':'face'}. Take it off under Head to change it.</p>`;
 const whole=tab==='face'&&k.k!=='lucha'?`<label>Premade faces</label><div class="lkop">${Object.keys(FACES).map(v=>{const f=faceSet(v,w),on=Object.keys(f).every(q=>k[q]===f[q]);return `<button type="button" aria-pressed="${on}" class="${on?'on':''}" onclick="${set}('face','${v}')">${thumb(w,k,'face',v)}<b>${FACES[v][0]}</b></button>`}).join('')}</div>`:'';
 return whole+OPTS.filter(o=>o[1]===tab&&(!o[5]||o[5](w,k))).map(o=>{const c=choices(o,w),cur=k[o[0]]||'none',sw=o[4];
  const row=c=>`<div class="${sw?'lksw':'lkop'}">${Object.entries(c).map(([v,n])=>{const col=sw&&sw(v);const a=`type="button" aria-pressed="${v===cur}" onclick="${set}('${o[0]}','${v}')"`;
   return sw?`<button ${a} class="${v===cur?'on':''}" aria-label="${n}" title="${n}" style="${col?`background:${col}`:''}">${col?'':v==='same'?'Hair':'✕'}</button>`:`<button ${a} class="${v===cur?'on':''}">${thumb(w,k,o[0],v)}<b>${n}</b></button>`}).join('')}</div>`;
  return `<label>${o[2]}${sw?` <span class="lkn">${c[cur]}</span>`:''}</label>`+(GROUPS[o[0]]?GROUPS[o[0]].map(([g,s])=>`<div class="lkgp">${g}</div>${row(Object.fromEntries(Object.keys(s).filter(v=>has(c,v)&&(o[0]!=='h'||v===cur||!RETIRED.includes(v))).map(v=>[v,c[v]])))}`).join(''):row(c))}).join('')};
/* the live card: the wrestler wearing the look being made */
window.lookCard=function(w,look,name){const t=Object.assign({ring:60,mic:60,pop:20,fat:0,inj:0,mor:80,con:0,tr:[]},w,{id:'lkprev',pid:null,own:null,inj:0,name:name||'Ring name',look:{[w.al]:look}});
 try{return typeof tcCard==='function'?`<div class="lkcard">${tcCard(t,{noWear:true,nofg:true})}</div>`:`<div class="lkcard">${face(t)}</div>`}catch(e){console.warn('look card',e);return ''}};
/* changing the look of someone on your roster */
let ED=null;
window.openLook=function(id){if(mpLocked())return;const w=S.w[id];if(!w||w.own!=='p'||!(w.cw||lookHas(w)))return;const k=lookOf(w);ED={id,tab:'body',look:k?clean(k,w):lookRandom(w)};edit()};
window.lookSet=(k,v)=>{if(ED){lookPut(ED.look,k,v,S.w[ED.id]);edit(1)}};window.lookTab=t=>{if(ED){ED.tab=t;edit(1)}};
window.lookDice=()=>{const w=ED&&S.w[ED.id];if(w){ED.look=lookRandom(w);edit(1)}};
window.lookSave=function(){if(mpLocked())return;const e=ED,w=e&&S.w[e.id];if(!w||w.own!=='p')return;
 /* the look they had on for the other side stays with them, to go back to after another turn */
 w.look=Object.assign({},w.look||(w.lk&&lookOf(w)?{[w.lk]:lookNow(w)}:{}),{[w.al]:clean(e.look,w)});delete w.lk;delete w.lkA;ED=null;save();render();e.ask?turnDone(w):showW(w.id);toast(`${w.name} has a new look.`)};
function edit(keep){const w=S.w[ED.id];if(!w)return closeModal();const o=w.al==='h'?'f':'h',nm=x=>x==='h'?'heel':'face';
 openModal(`<div class="lkhd">${lookCard(w,ED.look,w.name)}<div class="lkside"><div class="h mhd">${w.al==='h'?'Heel':'Face'} look</div><p class="muted tiny">${w.look&&w.look[o]?`Their ${nm(o)} look is saved too. If they turn, you choose whether they change into it.`:`If they turn, they keep this on until you make them a ${nm(o)} look.`}${phKey(w)?' <b>Their photo shows on the card</b>; remove it from their page to see this.':''}</p><button type="button" class="btn sec" onclick="lookDice()">🎲 Surprise me</button></div></div>
 ${lookTabs(ED.tab,'lookTab')}${lookBody(w,ED.look,ED.tab,'lookSet')}
 <button class="btn mt" onclick="lookSave()">Save look</button><button class="btn ghost" onclick="${ED.ask?`lookTurnBack('${w.id}')`:`showW('${w.id}')`}">Cancel</button>`,keep)}
/* ===================== LOOK AFTER A TURN =====================
   Every turn goes through alTurn(w, side). w.lk: the side whose look they still wear, while it isn't their own side (gone once
   they change, or turn back). w.lkA: the week they turned, until the GM has answered. The visit is for looks that show: a photo
   covers it, and after LK_ASK weeks (a wrestler picked up from another show) nobody asks. */
const LK_ASK=4;
window.alTurn=function(w,al){if(!w||w.al===al)return;const on=w.lk||w.al;w.al=al;if(on===al){delete w.lk;delete w.lkA}else{w.lk=on;w.lkA=AW()}};
const asks=w=>!!(w&&w.own==='p'&&w.lkA!=null&&AW()-w.lkA<=LK_ASK&&lookHas(w)&&!phKey(w)&&!repoPhoto(w));
window.lookAsks=asks;
window.lookAskList=()=>S.camp&&S.camp.st==='on'?[]:ownList('p').filter(asks);
window.lookAskLine=w=>{const l=w.al==='h'?["I'm done smiling for these people. So why am I still dressed like their hero?","They boo me now, and I love it. I should look like I deserve it."]
 :["The fans are on my side now. I can't greet them dressed like the villain.","New start, boss. I'd like to look the part."];return l[(w.name.length+(w.lkA||0))%l.length]};
window.openLookTurn=function(id){const w=S.w[id];if(!asks(w))return closeModal();const n=w.al==='h'?'heel':'face',was=w.al==='h'?'face':'heel',old=w.look&&w.look[w.al];let i=0;
 const ch=(f,t,d)=>`<button class="choice" onclick="${f}('${w.id}')"><span class="key"><span>${'ABC'[i++]}</span></span><div>${t}</div><div class="muted tiny">${d}</div></button>`;
 openModal(`<div class="h mhd mt">🎨 ${esc(w.name)} is a ${n} now</div>${old?`<div class="duo ibx-pics">${window.face(w)}${window.face(Object.assign({},w,{id:w.id+'-old',lk:null}))}</div>`:picRow(w.id)}<div class="scene brief ibx">${voiceH(w.id,lookAskLine(w))}</div>
 ${ch('lookTurnNew',`🎨 Create their ${n} look`,'Open the look editor, starting from what they have on.')}
 ${old?ch('lookTurnOld',`👕 Put their ${n} look back on`,'The one you made for them before, on the right.'):''}
 ${ch('lookTurnKeep','👍 Keep this look',`They stay in their ${was} look. Change it any week from their page.`)}`)};
const turnDone=w=>typeof inboxCur==='function'&&inboxCur()?closeModal():showW(w.id);
const answer=fn=>id=>{if(mpLocked())return;const w=S.w[id];if(!asks(w))return closeModal();fn(w)};
window.lookTurnNew=answer(w=>{openLook(w.id);if(ED){ED.ask=1;edit()}});
window.lookTurnOld=answer(w=>{delete w.lk;delete w.lkA;save();render();turnDone(w)});
window.lookTurnKeep=answer(w=>{delete w.lkA;save();render();turnDone(w)});
window.lookTurnBack=id=>{ED=null;typeof inboxCur==='function'&&inboxCur()?openInbox():openLookTurn(id)};
})();
