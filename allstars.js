/* ===================== ALL STARS ROSTER  =====================
   The biggest stars of WWE/WWF, WCW/NWA, ECW, TNA, AEW and Japan (v564: 27 swapped in from New Japan, All Japan, FMW
   and joshi) from the 1980s to the 2020s, each at their peak. Era promotion letter J = Japan.
   Same columns as RAW (index.html): name|gender|style|align|ring|mic|pop.
   Stats are on the base game's curve (same ring median, a touch more pop at the top) so growth, arcs and the cap still work.
   No BORN entries on purpose: peak versions don't age or retire. */
const AS_RAW=`Hulk Hogan|M|sh|f|65|94|99
Stone Cold Steve Austin|M|br|f|88|98|99
The Rock|M|sh|f|83|99|99
John Cena|M|pw|f|80|93|96
Roman Reigns|M|pw|h|83|85|95
Cody Rhodes|M|sh|f|83|93|95
The Undertaker|M|pw|f|83|78|95
Ric Flair|M|te|h|90|98|93
Brock Lesnar|M|pw|h|88|58|93
Sting|M|sh|f|80|78|92
Randy Savage|M|sh|f|88|94|92
Andre the Giant|M|pw|f|48|53|92
Goldberg|M|pw|f|65|65|92
Shawn Michaels|M|fl|f|95|88|91
CM Punk|M|te|f|85|98|91
MJF|M|te|h|83|98|86
Bret Hart|M|te|f|94|80|89
Triple H|M|te|h|88|88|89
Ultimate Warrior|M|pw|f|56|78|89
Becky Lynch|F|br|f|85|90|89
Seth Rollins|M|te|h|89|88|89
Randy Orton|M|te|h|86|85|91
Rhea Ripley|F|br|f|83|75|89
Will Ospreay|M|fl|f|96|75|85
Trish Stratus|F|fl|f|83|80|89
Kurt Angle|M|te|h|95|85|88
Chris Jericho|M|te|h|90|94|88
Jon Moxley|M|br|f|85|90|88
AJ Styles|M|fl|f|94|80|88
Kenny Omega|M|te|f|94|75|86
Bryan Danielson|M|te|f|95|83|89
Hangman Adam Page|M|br|f|85|82|86
Eddie Guerrero|M|te|f|93|88|85
Rey Mysterio|M|fl|f|92|65|86
Mick Foley|M|br|f|73|95|86
Edge|M|br|h|85|88|85
Batista|M|pw|f|75|68|85
Jeff Hardy|M|fl|f|78|63|85
Dusty Rhodes|M|br|f|73|96|86
Sami Zayn|M|fl|f|85|88|84
Kevin Nash|M|pw|h|68|83|84
Scott Hall|M|br|h|80|88|84
Roddy Piper|M|br|h|75|96|88
Rob Van Dam|M|fl|f|85|68|84
Bray Wyatt|M|br|h|73|95|84
Swerve Strickland|M|fl|h|85|83|81
Mercedes Moné|F|fl|h|88|85|86
Charlotte Flair|F|te|h|88|80|84
Bianca Belair|F|pw|f|83|73|81
Toni Storm|F|sh|f|84|90|86
Booker T|M|br|f|83|83|77
Stevie Ray|M|br|h|60|58|53
Diamond Dallas Page|M|br|f|75|83|81
Big Show|M|pw|h|68|73|79
Kane|M|pw|h|75|65|81
Lex Luger|M|pw|f|73|56|81
Ted DiBiase|M|te|h|85|88|79
Jake Roberts|M|br|f|75|95|81
Ricky Steamboat|M|te|f|93|68|81
Drew McIntyre|M|br|f|83|78|78
Kevin Owens|M|br|h|85|90|78
Samoa Joe|M|br|h|88|83|78
Big E|M|pw|f|78|83|72
Jey Uso|M|br|f|78|78|84
Gunther|M|te|h|90|80|85
Liv Morgan|F|sh|h|73|80|81
Shinsuke Nakamura|M|te|h|85|73|78
Finn Bálor|M|fl|f|85|58|75
AJ Lee|F|sh|h|73|85|81
Chyna|F|pw|h|65|63|84
Lita|F|fl|f|75|70|84
Owen Hart|M|te|h|90|75|75
Curt Hennig|M|te|h|89|82|78
Rick Rude|M|te|h|80|83|75
Vader|M|pw|h|85|68|78
Scott Steiner|M|pw|h|80|83|75
Rick Steiner|M|pw|f|73|53|64
Arn Anderson|M|te|h|83|92|72
Tully Blanchard|M|te|h|83|75|61
Barry Windham|M|te|f|85|63|67
Magnum T.A.|M|br|f|78|73|72
Ron Simmons|M|pw|f|73|73|70
Terry Funk|M|br|h|80|93|78
Davey Boy Smith|M|pw|f|80|50|75
Dynamite Kid|M|fl|f|85|38|61
Bam Bam Bigelow|M|pw|h|80|60|70
Junkyard Dog|M|br|f|53|73|78
Paul Orndorff|M|br|h|78|70|72
Bob Backlund|M|te|f|83|50|72
Harley Race|M|br|h|78|75|70
Greg Valentine|M|te|h|75|48|58
Tito Santana|M|te|f|75|53|61
Hacksaw Jim Duggan|M|br|f|53|73|67
Sgt. Slaughter|M|br|h|65|78|72
Iron Sheik|M|te|h|65|73|67
King Kong Bundy|M|pw|h|50|50|64
Honky Tonk Man|M|sh|h|48|82|70
Michael Hayes|M|br|h|65|83|64
Ricky Morton|M|fl|f|78|58|64
Robert Gibson|M|te|f|73|40|56
Bobby Eaton|M|te|h|83|30|56
Stan Lane|M|te|h|75|50|47
Road Warrior Hawk|M|pw|h|63|68|81
Road Warrior Animal|M|pw|h|65|50|78
Nikita Koloff|M|pw|h|68|63|67
Kerry Von Erich|M|pw|f|73|53|75
Jerry Lawler|M|br|h|75|93|75
Ax|M|pw|h|63|50|61
Smash|M|pw|h|65|48|61
Rick Martel|M|te|h|75|65|58
Jim Neidhart|M|pw|h|68|60|58
Marty Jannetty|M|fl|f|78|48|56
Sid|M|pw|h|58|70|75
Yokozuna|M|pw|h|70|30|78
Great Muta|M|fl|h|85|50|72
Brian Pillman|M|fl|h|80|83|67
X-Pac|M|fl|h|80|63|64
Goldust|M|sh|h|80|83|70
Ken Shamrock|M|te|f|78|58|75
Mark Henry|M|pw|h|68|68|72
Road Dogg|M|br|h|68|88|72
Billy Gunn|M|pw|h|73|58|67
Christian|M|te|h|83|88|78
Matt Hardy|M|fl|f|78|75|72
Bubba Ray Dudley|M|br|h|75|88|75
D-Von Dudley|M|br|h|70|60|61
Dean Malenko|M|te|h|93|44|61
Ultimo Dragon|M|fl|f|85|38|56
Konnan|M|br|h|63|83|64
Raven|M|br|h|75|90|72
Sabu|M|fl|h|75|30|75
Taz|M|te|h|80|83|72
Tommy Dreamer|M|br|f|68|70|70
The Sandman|M|br|f|48|68|72
Shane Douglas|M|te|h|75|83|64
Tajiri|M|te|h|83|38|58
Rhyno|M|pw|h|73|50|61
Masato Tanaka|M|br|f|80|30|53
JBL|M|br|h|73|85|70
William Regal|M|te|h|85|83|64
Umaga|M|pw|h|75|30|64
Bobby Lashley|M|pw|h|80|60|75
John Morrison|M|fl|f|83|58|61
The Miz|M|sh|h|73|88|75
Dolph Ziggler|M|te|h|83|70|67
Kofi Kingston|M|fl|f|80|70|75
Xavier Woods|M|fl|f|75|75|58
Sheamus|M|br|h|80|70|72
Claudio Castagnoli|M|pw|h|90|53|72
Rusev|M|pw|h|80|63|70
Braun Strowman|M|pw|f|70|63|78
Ricochet|M|fl|f|90|45|67
Johnny Gargano|M|fl|f|85|73|70
Tommaso Ciampa|M|br|h|83|78|67
Adam Cole|M|te|h|83|83|75
Jimmy Uso|M|br|h|78|70|72
Matt Jackson|M|fl|h|85|70|75
Nick Jackson|M|fl|h|88|58|72
Dax Harwood|M|te|f|88|73|72
Cash Wheeler|M|te|f|85|58|67
Darby Allin|M|fl|f|78|68|81
Orange Cassidy|M|sh|f|75|63|81
Eddie Kingston|M|br|f|75|93|72
Konosuke Takeshita|M|te|h|90|50|72
Kazuchika Okada|M|te|h|94|70|81
Jack Perry|M|fl|h|80|63|70
Malakai Black|M|te|h|83|75|72
Rey Fénix|M|fl|f|90|38|72
PAC|M|fl|h|90|75|70
Penta|M|fl|f|85|50|79
LA Knight|M|sh|f|73|90|82
Bron Breakker|M|pw|h|85|63|84
Jacob Fatu|M|pw|h|85|63|81
Logan Paul|M|sh|h|75|83|81
Dominik Mysterio|M|sh|h|75|75|81
Damian Priest|M|br|f|80|65|72
Christopher Daniels|M|te|h|85|83|67
Jeff Jarrett|M|br|h|78|80|72
Abyss|M|pw|h|68|30|64
Bobby Roode|M|te|h|83|75|70
James Storm|M|br|f|75|75|67
Alex Shelley|M|te|f|85|58|58
Chris Sabin|M|fl|f|83|45|56
Josh Alexander|M|te|f|88|58|67
Rikishi|M|pw|f|68|63|70
Wendi Richter|F|br|f|63|58|72
Sensational Sherri|F|br|h|70|80|70
Alundra Blayze|F|te|f|78|63|70
Bull Nakano|F|pw|h|80|30|61
Luna Vachon|F|br|h|68|70|58
Sable|F|sh|f|40|63|81
Ivory|F|te|h|65|70|56
Jacqueline|F|br|h|68|53|53
Jazz|F|br|h|70|65|53
Torrie Wilson|F|sh|f|45|58|72
Stacy Keibler|F|sh|f|43|58|75
Molly Holly|F|te|f|78|58|58
Victoria|F|br|h|75|63|64
Gail Kim|F|te|f|85|63|72
Awesome Kong|F|pw|h|80|68|70
Mickie James|F|fl|f|80|75|78
Melina|F|fl|h|75|70|64
Beth Phoenix|F|pw|h|80|68|72
Michelle McCool|F|te|h|68|65|64
Natalya|F|te|f|83|58|67
Candice Michelle|F|sh|f|53|58|64
Eve Torres|F|fl|f|63|58|61
Nikki Bella|F|pw|h|70|73|78
Brie Bella|F|te|f|65|58|70
Paige|F|br|h|73|78|78
Bayley|F|te|f|80|73|78
Asuka|F|te|h|88|63|78
Alexa Bliss|F|sh|h|68|83|81
Nia Jax|F|pw|h|68|58|64
Iyo Sky|F|fl|h|88|45|72
Kairi Sane|F|fl|f|78|45|58
Shayna Baszler|F|te|h|78|58|58
Ronda Rousey|F|te|h|75|53|81
Naomi|F|fl|f|75|63|67
Tiffany Stratton|F|fl|h|75|75|78
Jade Cargill|F|pw|f|68|63|78
Chelsea Green|F|sh|h|65|83|70
Roxanne Perez|F|fl|h|80|63|64
Stephanie Vaquer|F|fl|f|85|50|75
Giulia|F|br|h|83|50|67
Jordynne Grace|F|pw|f|80|65|67
Taya Valkyrie|F|br|h|75|65|58
Deonna Purrazzo|F|te|h|83|63|61
Britt Baker|F|te|h|75|85|78
Thunder Rosa|F|br|f|80|65|67
Hikaru Shida|F|br|f|80|45|64
Jamie Hayter|F|br|h|80|70|72
Kris Statlander|F|pw|f|80|58|70
Riho|F|fl|f|78|38|61
Nyla Rose|F|pw|h|68|53|56
Athena|F|fl|h|83|75|67
Willow Nightingale|F|pw|f|75|73|72
Julia Hart|F|fl|h|73|53|67
Ruby Soho|F|br|f|70|63|61
Kelly Kelly|F|sh|f|48|55|67
Dakota Kai|F|br|h|75|58|61
Zelina Vega|F|fl|h|65|75|64
Lyra Valkyria|F|fl|f|78|58|64
Carmella|F|sh|h|63|70|61
Antonio Inoki|M|sh|f|84|82|86
Jumbo Tsuruta|M|pw|f|92|55|76
Genichiro Tenryu|M|br|f|86|60|74
Riki Choshu|M|pw|f|82|68|76
Tatsumi Fujinami|M|te|f|88|50|72
Tiger Mask|M|fl|f|93|40|78
Mitsuharu Misawa|M|te|f|96|50|82
Kenta Kobashi|M|pw|f|96|62|82
Toshiaki Kawada|M|br|h|93|48|76
Akira Taue|M|pw|h|86|40|66
Jushin Thunder Liger|M|fl|f|93|60|80
Shinya Hashimoto|M|br|f|87|62|74
Masahiro Chono|M|sh|h|80|82|76
Atsushi Onita|M|br|f|70|86|72
Hiroshi Tanahashi|M|sh|f|92|80|82
Tetsuya Naito|M|sh|h|88|88|80
Kota Ibushi|M|fl|f|92|55|76
Jun Akiyama|M|te|h|92|55|70
Minoru Suzuki|M|br|h|88|85|76
Chigusa Nagayo|F|sh|f|86|70|74
Lioness Asuka|F|pw|f|84|55|68
Manami Toyota|F|fl|f|96|40|74
Aja Kong|F|pw|h|86|60|72
Akira Hokuto|F|br|h|92|65|70
Meiko Satomura|F|br|f|90|55|70
Mayu Iwatani|F|fl|f|88|45|66
Utami Hayashishita|F|pw|f|88|45|64
Kyoko Inoue|F|pw|f|92|50|66`;
/* fan group per wrestler (FG_RAW format) */
const AS_FG=`Hulk Hogan|cas
Stone Cold Steve Austin|blood
The Rock|cas
John Cena|cas
Roman Reigns|cas
Cody Rhodes|cas
The Undertaker|blood
Ric Flair|tech
Brock Lesnar|blood
Sting|cas
Randy Savage|chaos
Andre the Giant|cas
Goldberg|cas
Shawn Michaels|flip,tech
CM Punk|tech,chaos
MJF|chaos
Bret Hart|tech
Triple H|tech
Ultimate Warrior|cas
Becky Lynch|blood
Seth Rollins|tech
Randy Orton|tech
Rhea Ripley|blood
Will Ospreay|flip,tech
Trish Stratus|cas
Kurt Angle|tech
Chris Jericho|chaos
Jon Moxley|blood
AJ Styles|flip,tech
Kenny Omega|tech,flip
Bryan Danielson|tech
Hangman Adam Page|blood
Eddie Guerrero|chaos,tech
Rey Mysterio|flip
Mick Foley|blood
Edge|blood
Batista|cas
Jeff Hardy|flip
Dusty Rhodes|cas
Sami Zayn|tech
Kevin Nash|cas
Scott Hall|chaos
Roddy Piper|chaos
Rob Van Dam|flip
Bray Wyatt|chaos
Swerve Strickland|flip
Mercedes Moné|cas
Charlotte Flair|tech
Bianca Belair|tech
Toni Storm|chaos
Booker T|cas
Stevie Ray|blood
Diamond Dallas Page|cas
Big Show|blood
Kane|blood
Lex Luger|cas
Ted DiBiase|tech
Jake Roberts|chaos
Ricky Steamboat|tech
Drew McIntyre|blood
Kevin Owens|chaos
Samoa Joe|tech
Big E|cas
Jey Uso|cas
Gunther|tech
Liv Morgan|chaos
Shinsuke Nakamura|tech
Finn Bálor|tech
AJ Lee|chaos
Chyna|blood
Lita|flip
Owen Hart|tech
Curt Hennig|tech
Rick Rude|chaos
Vader|blood
Scott Steiner|blood
Rick Steiner|blood
Arn Anderson|tech
Tully Blanchard|tech
Barry Windham|tech
Magnum T.A.|blood
Ron Simmons|blood
Terry Funk|blood
Davey Boy Smith|blood
Dynamite Kid|flip
Bam Bam Bigelow|blood
Junkyard Dog|cas
Paul Orndorff|blood
Bob Backlund|tech
Harley Race|blood
Greg Valentine|tech
Tito Santana|tech
Hacksaw Jim Duggan|cas
Sgt. Slaughter|chaos
Iron Sheik|chaos
King Kong Bundy|blood
Honky Tonk Man|chaos
Michael Hayes|chaos
Ricky Morton|flip
Robert Gibson|tech
Bobby Eaton|tech
Stan Lane|tech
Road Warrior Hawk|blood
Road Warrior Animal|blood
Nikita Koloff|blood
Kerry Von Erich|cas
Jerry Lawler|chaos
Ax|blood
Smash|blood
Rick Martel|tech
Jim Neidhart|blood
Marty Jannetty|flip
Sid|blood
Yokozuna|blood
Great Muta|chaos
Brian Pillman|chaos
X-Pac|flip
Goldust|chaos
Ken Shamrock|blood
Mark Henry|blood
Road Dogg|chaos
Billy Gunn|chaos
Christian|chaos
Matt Hardy|flip
Bubba Ray Dudley|chaos
D-Von Dudley|blood
Dean Malenko|tech
Ultimo Dragon|flip
Konnan|chaos
Raven|chaos
Sabu|flip,blood
Taz|tech
Tommy Dreamer|blood
The Sandman|blood
Shane Douglas|chaos
Tajiri|chaos
Rhyno|blood
Masato Tanaka|blood
JBL|chaos
William Regal|tech
Umaga|blood
Bobby Lashley|cas
John Morrison|flip
The Miz|chaos
Dolph Ziggler|tech
Kofi Kingston|flip
Xavier Woods|chaos
Sheamus|blood
Claudio Castagnoli|tech
Rusev|blood
Braun Strowman|blood
Ricochet|flip
Johnny Gargano|tech
Tommaso Ciampa|blood
Adam Cole|chaos
Jimmy Uso|cas
Matt Jackson|flip
Nick Jackson|flip
Dax Harwood|tech
Cash Wheeler|tech
Darby Allin|flip,blood
Orange Cassidy|cas
Eddie Kingston|blood
Konosuke Takeshita|tech
Kazuchika Okada|tech
Jack Perry|flip
Malakai Black|chaos
Rey Fénix|flip
PAC|flip
Penta|flip
LA Knight|cas
Bron Breakker|chaos
Jacob Fatu|blood
Logan Paul|chaos
Dominik Mysterio|chaos
Damian Priest|blood
Christopher Daniels|chaos
Jeff Jarrett|chaos
Abyss|blood
Bobby Roode|tech
James Storm|blood
Alex Shelley|tech
Chris Sabin|flip
Josh Alexander|tech
Rikishi|cas
Wendi Richter|cas
Sensational Sherri|chaos
Alundra Blayze|tech
Bull Nakano|blood
Luna Vachon|chaos
Sable|cas
Ivory|chaos
Jacqueline|blood
Jazz|blood
Torrie Wilson|cas
Stacy Keibler|cas
Molly Holly|tech
Victoria|blood
Gail Kim|tech
Awesome Kong|blood
Mickie James|cas
Melina|chaos
Beth Phoenix|blood
Michelle McCool|chaos
Natalya|tech
Candice Michelle|cas
Eve Torres|cas
Nikki Bella|cas
Brie Bella|cas
Paige|chaos
Bayley|tech
Asuka|tech
Alexa Bliss|chaos
Nia Jax|cas
Iyo Sky|flip
Kairi Sane|flip
Shayna Baszler|tech
Ronda Rousey|tech
Naomi|flip
Tiffany Stratton|flip
Jade Cargill|cas
Chelsea Green|chaos
Roxanne Perez|tech
Stephanie Vaquer|flip
Giulia|blood
Jordynne Grace|blood
Taya Valkyrie|chaos
Deonna Purrazzo|tech
Britt Baker|cas
Thunder Rosa|blood
Hikaru Shida|tech
Jamie Hayter|blood
Kris Statlander|tech
Riho|flip
Nyla Rose|blood
Athena|blood
Willow Nightingale|cas
Julia Hart|chaos
Ruby Soho|blood
Kelly Kelly|cas
Dakota Kai|blood
Zelina Vega|chaos
Lyra Valkyria|tech
Carmella|chaos
Antonio Inoki|cas
Jumbo Tsuruta|tech
Genichiro Tenryu|tech
Riki Choshu|cas
Tatsumi Fujinami|tech
Tiger Mask|flip
Mitsuharu Misawa|tech
Kenta Kobashi|tech
Toshiaki Kawada|tech
Akira Taue|tech
Jushin Thunder Liger|flip,tech
Shinya Hashimoto|blood
Masahiro Chono|chaos
Atsushi Onita|blood
Hiroshi Tanahashi|cas
Tetsuya Naito|chaos
Kota Ibushi|flip
Jun Akiyama|tech
Minoru Suzuki|blood
Chigusa Nagayo|cas
Lioness Asuka|cas
Manami Toyota|flip,tech
Aja Kong|blood
Akira Hokuto|blood
Meiko Satomura|tech
Mayu Iwatani|flip
Utami Hayashishita|tech
Kyoko Inoue|tech`;
/* starting trait (TR_START_FIX format) */
const AS_TR=`Hulk Hogan|show
Stone Cold Steve Austin|hard
The Rock|show
John Cena|crowd
Roman Reigns|bigm
Cody Rhodes|show
The Undertaker|monster
Ric Flair|story
Brock Lesnar|monster
Sting|show
Randy Savage|show
Andre the Giant|monster
Goldberg|monster
Shawn Michaels|bigm
CM Punk|mouth
MJF|heatm
Bret Hart|subs
Triple H|heatm
Ultimate Warrior|crowd
Becky Lynch|show
Seth Rollins|show
Randy Orton|heatm
Rhea Ripley|monster
Will Ospreay|hilite
Trish Stratus|bigm
Kurt Angle|suplex
Chris Jericho|mouth
Jon Moxley|hard
AJ Styles|ringg
Kenny Omega|ringg
Bryan Danielson|subs
Hangman Adam Page|under
Eddie Guerrero|dirty
Rey Mysterio|hilite
Mick Foley|bleed
Edge|dare
Batista|monster
Jeff Hardy|dare
Dusty Rhodes|crowd
Sami Zayn|under
Kevin Nash|show
Scott Hall|heatm
Roddy Piper|mouth
Rob Van Dam|dare
Bray Wyatt|mouth
Swerve Strickland|dare
Mercedes Moné|bigm
Charlotte Flair|bigm
Bianca Belair|crowd
Toni Storm|show
Booker T|crowd
Stevie Ray|tag
Diamond Dallas Page|under
Big Show|monster
Kane|monster
Lex Luger|bigm
Ted DiBiase|heatm
Jake Roberts|mouth
Ricky Steamboat|story
Drew McIntyre|hard
Kevin Owens|hard
Samoa Joe|subs
Big E|crowd
Jey Uso|tag
Gunther|hard
Liv Morgan|heatm
Shinsuke Nakamura|hard
Finn Bálor|show
AJ Lee|heatm
Chyna|monster
Lita|dare
Owen Hart|dare
Curt Hennig|ringg
Rick Rude|heatm
Vader|monster
Scott Steiner|suplex
Rick Steiner|suplex
Arn Anderson|tag
Tully Blanchard|dirty
Barry Windham|ringg
Magnum T.A.|hard
Ron Simmons|hard
Terry Funk|bleed
Davey Boy Smith|hard
Dynamite Kid|dare
Bam Bam Bigelow|monster
Junkyard Dog|crowd
Paul Orndorff|hard
Bob Backlund|subs
Harley Race|hard
Greg Valentine|hard
Tito Santana|work
Hacksaw Jim Duggan|crowd
Sgt. Slaughter|heatm
Iron Sheik|heatm
King Kong Bundy|monster
Honky Tonk Man|heatm
Michael Hayes|mouth
Ricky Morton|under
Robert Gibson|tag
Bobby Eaton|tag
Stan Lane|tag
Road Warrior Hawk|monster
Road Warrior Animal|monster
Nikita Koloff|monster
Kerry Von Erich|crowd
Jerry Lawler|mouth
Ax|monster
Smash|monster
Rick Martel|work
Jim Neidhart|tag
Marty Jannetty|tag
Sid|monster
Yokozuna|monster
Great Muta|dirty
Brian Pillman|heatm
X-Pac|dare
Goldust|heatm
Ken Shamrock|subs
Mark Henry|hard
Road Dogg|mouth
Billy Gunn|tag
Christian|tag
Matt Hardy|tag
Bubba Ray Dudley|heatm
D-Von Dudley|tag
Dean Malenko|subs
Ultimo Dragon|dare
Konnan|mouth
Raven|mouth
Sabu|dare
Taz|suplex
Tommy Dreamer|bleed
The Sandman|bleed
Shane Douglas|mouth
Tajiri|dirty
Rhyno|hard
Masato Tanaka|hard
JBL|heatm
William Regal|dirty
Umaga|monster
Bobby Lashley|hard
John Morrison|dare
The Miz|heatm
Dolph Ziggler|story
Kofi Kingston|hilite
Xavier Woods|tag
Sheamus|hard
Claudio Castagnoli|suplex
Rusev|subs
Braun Strowman|monster
Ricochet|hilite
Johnny Gargano|under
Tommaso Ciampa|heatm
Adam Cole|mouth
Jimmy Uso|tag
Matt Jackson|tag
Nick Jackson|tag
Dax Harwood|tag
Cash Wheeler|tag
Darby Allin|dare
Orange Cassidy|crowd
Eddie Kingston|mouth
Konosuke Takeshita|work
Kazuchika Okada|bigm
Jack Perry|dare
Malakai Black|hard
Rey Fénix|hilite
PAC|dare
Penta|dare
LA Knight|mouth
Bron Breakker|monster
Jacob Fatu|monster
Logan Paul|heatm
Dominik Mysterio|heatm
Damian Priest|hard
Christopher Daniels|story
Jeff Jarrett|dirty
Abyss|bleed
Bobby Roode|story
James Storm|tag
Alex Shelley|tag
Chris Sabin|tag
Josh Alexander|subs
Rikishi|crowd
Wendi Richter|crowd
Sensational Sherri|heatm
Alundra Blayze|ringg
Bull Nakano|monster
Luna Vachon|dirty
Sable|crowd
Ivory|heatm
Jacqueline|hard
Jazz|hard
Torrie Wilson|crowd
Stacy Keibler|crowd
Molly Holly|ringg
Victoria|hard
Gail Kim|story
Awesome Kong|monster
Mickie James|crowd
Melina|heatm
Beth Phoenix|monster
Michelle McCool|heatm
Natalya|subs
Candice Michelle|crowd
Eve Torres|crowd
Nikki Bella|crowd
Brie Bella|crowd
Paige|heatm
Bayley|story
Asuka|hard
Alexa Bliss|mouth
Nia Jax|monster
Iyo Sky|hilite
Kairi Sane|dare
Shayna Baszler|subs
Ronda Rousey|subs
Naomi|hilite
Tiffany Stratton|show
Jade Cargill|monster
Chelsea Green|heatm
Roxanne Perez|dare
Stephanie Vaquer|dare
Giulia|hard
Jordynne Grace|hard
Taya Valkyrie|dirty
Deonna Purrazzo|subs
Britt Baker|mouth
Thunder Rosa|hard
Hikaru Shida|hard
Jamie Hayter|hard
Kris Statlander|dare
Riho|under
Nyla Rose|monster
Athena|heatm
Willow Nightingale|crowd
Julia Hart|dirty
Ruby Soho|hard
Kelly Kelly|crowd
Dakota Kai|hard
Zelina Vega|heatm
Lyra Valkyria|dare
Carmella|heatm
Antonio Inoki|crowd
Jumbo Tsuruta|bigm
Genichiro Tenryu|hard
Riki Choshu|crowd
Tatsumi Fujinami|ringg
Tiger Mask|hilite
Mitsuharu Misawa|ringg
Kenta Kobashi|hard
Toshiaki Kawada|story
Akira Taue|tag
Jushin Thunder Liger|work
Shinya Hashimoto|bigm
Masahiro Chono|mouth
Atsushi Onita|bleed
Hiroshi Tanahashi|show
Tetsuya Naito|heatm
Kota Ibushi|dare
Jun Akiyama|suplex
Minoru Suzuki|subs
Chigusa Nagayo|crowd
Lioness Asuka|tag
Manami Toyota|hilite
Aja Kong|monster
Akira Hokuto|bleed
Meiko Satomura|hard
Mayu Iwatani|hilite
Utami Hayashishita|suplex
Kyoko Inoue|hard`;
/* durability (DUR_RAW format): name|durability|note — from each wrestler's real injury history */
const AS_DUR=`Hulk Hogan|80|Main-evented for two decades with few long layoffs
Stone Cold Steve Austin|45|The 1997 neck injury shaped the rest of his career
The Rock|85|Rarely hurt; his schedule was cut by Hollywood, not his body
John Cena|88|Came back early from a torn pec; almost never missed time
Roman Reigns|80|Durable workhorse whose one long absence was illness, not injury
Cody Rhodes|82|Wrestled Hell in a Cell with a torn pec and kept going
The Undertaker|65|Thirty years of big-man bumps; hips and shoulders wore down late
Ric Flair|90|The original sixty-minute man; survived a 1975 plane crash and kept going
Brock Lesnar|78|Built like a tank; a few long breaks for UFC and illness
Sting|80|Four decades with only a couple of serious injuries
Randy Savage|78|Intense and athletic, with few long layoffs
Andre the Giant|35|Acromegaly made his back and knees fail through the 80s
Goldberg|55|Short prime, cut by a 2000 arm injury and later wear
Shawn Michaels|40|The 1998 back injury retired him for four years
CM Punk|60|Worked through years of nagging injuries; a torn triceps in 2024
MJF|75|Young, with a couple of nagging injuries so far
Bret Hart|70|Hardly ever hurt until the 1999 concussion that ended his career
Triple H|60|Tore both quads, the first in 2001, and came back each time
Ultimate Warrior|60|Short, all-out runs rather than a long grind
Becky Lynch|75|Took a broken face at Survivor Series 2018 in her stride
Seth Rollins|55|A torn ACL in 2015 and several knee and back scares
Randy Orton|55|Back fusion in 2022 cost him a year and a half
Rhea Ripley|70|A long run broken up by a 2024 shoulder injury
Will Ospreay|62|Takes huge risks every night; neck trouble in 2025
Trish Stratus|70|Retired young with a bad back, then returned for big matches
Kurt Angle|40|Won Olympic gold with a broken freakin' neck and needed neck surgeries after
Chris Jericho|85|Thirty-plus years and almost never on the shelf
Jon Moxley|92|Works hurt and keeps showing up
AJ Styles|78|Two decades of a demanding style with few long layoffs
Kenny Omega|50|Diverticulitis and a long list of injuries in 2022–24
Bryan Danielson|45|Neck and concussion problems forced a two-year retirement
Hangman Adam Page|75|Hard-hitting style with no long layoffs
Eddie Guerrero|45|Battled injury and addiction through his career
Rey Mysterio|45|Many knee surgeries from decades of flying
Mick Foley|60|Took the most frightening bumps in history and paid for it
Edge|40|Neck fusion retired him for nine years
Batista|55|Torn triceps and hamstrings kept interrupting his runs
Jeff Hardy|40|Swantons off everything took a toll
Dusty Rhodes|75|The American Dream was built for the long haul
Sami Zayn|72|A shoulder surgery in 2015, otherwise steady
Kevin Nash|35|Tore his quad and his triceps; injuries followed him everywhere
Scott Hall|55|Personal struggles more than injuries cost him time
Roddy Piper|78|A fighter who wrestled through it
Rob Van Dam|65|Spinning risks with a surprisingly durable body
Bray Wyatt|75|Steady until illness in 2023
Swerve Strickland|75|Young and athletic with no major injuries
Mercedes Moné|58|Broke her ankle in 2024 and returned
Charlotte Flair|55|Tore her ACL and MCL in 2023
Bianca Belair|72|A powerhouse who rarely misses time
Toni Storm|70|A few short absences
Booker T|70|A steady worker through his WCW and WWE runs
Stevie Ray|70|A big, steady tag brawler
Diamond Dallas Page|60|Hurt his back, then famously rebuilt it with yoga
Big Show|65|Knees and hips gave out over a long career
Kane|80|Remarkably durable for a big man over 25 years
Lex Luger|65|Mostly healthy until the later years
Ted DiBiase|60|A neck injury cut his in-ring career short
Jake Roberts|50|Personal struggles more than injuries
Ricky Steamboat|72|A back injury retired him in 1994
Drew McIntyre|65|A neck injury and a few knee problems
Kevin Owens|52|Neck surgery in 2025
Samoa Joe|65|A long career with knee and foot injuries
Big E|30|A 2022 broken neck ended his in-ring career
Jey Uso|78|Tough and steady
Gunther|88|Iron-bodied workhorse who rarely gets hurt
Liv Morgan|65|A 2025 shoulder injury
Shinsuke Nakamura|72|A few injuries over a long career
Finn Bálor|60|Shoulder injury in 2016, as Universal champion
AJ Lee|50|Neck damage pushed her into early retirement
Chyna|65|A big, strong body
Lita|45|Broke her neck in 2002 and later tore an ACL
Owen Hart|80|Rarely hurt
Curt Hennig|45|A back injury in 1991 cost him two years
Rick Rude|30|A neck injury ended his career in 1994
Vader|65|A heavy, punishing style
Scott Steiner|60|A powerhouse who wore down late
Rick Steiner|70|A tough amateur who stayed healthy
Arn Anderson|55|A neck injury retired him in 1997
Tully Blanchard|70|A tough, steady worker
Barry Windham|50|A string of injuries in the 90s
Magnum T.A.|40|A 1986 car accident ended his career at its height
Ron Simmons|75|A former football player who held up well
Terry Funk|80|The middle-aged and crazy legend who never stopped
Davey Boy Smith|40|Back problems later in his career
Dynamite Kid|25|His high-impact style left him badly injured young
Bam Bam Bigelow|60|A big man who did moonsaults
Junkyard Dog|60|Wore down in the late 80s
Paul Orndorff|50|A nerve injury in his arm in 1986
Bob Backlund|85|An amateur cardio machine
Harley Race|70|One of the toughest men ever
Greg Valentine|80|A tough, workmanlike veteran
Tito Santana|85|Hardly ever hurt
Hacksaw Jim Duggan|70|A tough, steady career
Sgt. Slaughter|70|A tough veteran
Iron Sheik|60|A powerful former amateur
King Kong Bundy|60|A big man in a big-man era
Honky Tonk Man|75|Kept his matches short
Michael Hayes|65|A brawler who mostly held up
Ricky Morton|70|Bled and bumped for years
Robert Gibson|60|Knee problems
Bobby Eaton|80|A smooth, reliable worker
Stan Lane|70|A steady tag specialist
Road Warrior Hawk|65|A power style that wore him down
Road Warrior Animal|60|A back injury in the early 90s
Nikita Koloff|65|A power style that wore on his neck
Kerry Von Erich|35|Lost his foot in a 1986 motorcycle crash
Jerry Lawler|80|Fought in Memphis for decades
Ax|60|Health problems ended his run in 1990
Smash|70|A steady big man
Rick Martel|75|A steady technician
Jim Neidhart|70|A former football player
Marty Jannetty|50|Hard-living years took their toll
Sid|35|Broke his leg in 2001
Yokozuna|40|His weight made it harder each year
Great Muta|60|Knee surgeries from decades of moonsaults
Brian Pillman|30|A 1996 car accident shattered his ankle
X-Pac|50|A neck injury in the late 90s
Goldust|72|A long career with few injuries
Ken Shamrock|65|An MMA fighter's body
Mark Henry|50|Leg and ankle injuries
Road Dogg|65|Some down years in the 2000s
Billy Gunn|70|Shoulder surgery in 1999
Christian|60|Some concussions in the 2010s
Matt Hardy|65|Takes chances but rarely gets hurt
Bubba Ray Dudley|70|Took the table bumps he gave
D-Von Dudley|75|A steady tag specialist
Dean Malenko|70|A steady, careful worker
Ultimo Dragon|40|Botched nerve surgery in 1998
Konnan|45|Knee and hip problems
Raven|65|Wrestled hurt for years
Sabu|30|Barbed wire and dives off everything
Taz|45|Neck problems cut his in-ring career
Tommy Dreamer|80|The innovator of violence, still going
The Sandman|70|Took cane shots and kept drinking
Shane Douglas|60|An elbow injury slowed him
Tajiri|70|Steady and safe
Rhyno|55|A neck injury in 2001
Masato Tanaka|80|An iron-headed brawler
JBL|50|A back injury ended his career
William Regal|60|Health problems in the 90s
Umaga|65|A hard-hitting big man
Bobby Lashley|75|An athlete who rarely gets hurt
John Morrison|60|A risky style
The Miz|90|Famously never injured
Dolph Ziggler|60|Concussions in the 2010s
Kofi Kingston|75|Rumble spots, rarely hurt
Xavier Woods|55|An Achilles tear in 2019
Sheamus|60|A few long absences
Claudio Castagnoli|92|Swiss strongman who has rarely been on the shelf
Rusev|70|A powerhouse who stays healthy
Braun Strowman|55|Some elbow and other injuries
Ricochet|60|Concussions from a risky style
Johnny Gargano|75|Steady
Tommaso Ciampa|45|A torn ACL and neck surgery
Adam Cole|40|A broken ankle and concussions
Jimmy Uso|65|An ankle injury in 2019
Matt Jackson|70|Superkicks for years
Nick Jackson|70|Superkicks for years
Dax Harwood|75|A tough tag specialist
Cash Wheeler|78|Steady
Darby Allin|95|Takes insane bumps and stunts, and almost never misses time
Orange Cassidy|60|Neck and shoulder trouble in 2024
Eddie Kingston|35|A 2024 leg injury
Konosuke Takeshita|86|Wrestles constantly without breaking down
Kazuchika Okada|75|A long, healthy run
Jack Perry|75|Young and healthy
Malakai Black|60|A few short absences
Rey Fénix|40|Several injuries from a risky style
PAC|50|Missed most of a year in 2023–24
Penta|65|Hard-hitting dives
LA Knight|75|Steady
Bron Breakker|85|A young powerhouse
Jacob Fatu|70|Moonsaults at his size
Logan Paul|60|A torn ACL in 2022
Dominik Mysterio|80|Young and steady
Damian Priest|75|Steady
Christopher Daniels|70|A long, steady career
Jeff Jarrett|70|A tough, long career
Abyss|65|The monster who took thumbtack bumps
Bobby Roode|70|Steady
James Storm|70|Steady
Alex Shelley|50|Injuries cost him time
Chris Sabin|25|Several ACL tears
Josh Alexander|60|A torn triceps in 2023
Rikishi|55|A big man in a big-man era
Wendi Richter|70|Steady
Sensational Sherri|65|Took big bumps for others
Alundra Blayze|70|Steady
Bull Nakano|60|A hard, heavy style
Luna Vachon|55|A tough brawler
Sable|70|Kept her matches short
Ivory|70|Steady
Jacqueline|70|Steady
Jazz|60|A few injuries
Torrie Wilson|65|Back problems late in her run
Stacy Keibler|65|Kept her matches short
Molly Holly|75|Steady
Victoria|65|Steady
Gail Kim|70|Steady
Awesome Kong|50|Neck and shoulder problems
Mickie James|72|A long, steady career
Melina|55|A few injuries
Beth Phoenix|65|A broken jaw and a torn ACL
Michelle McCool|60|Retired with a toe injury
Natalya|88|Almost never misses time
Candice Michelle|35|Collarbone breaks derailed her title run
Eve Torres|70|Steady
Nikki Bella|35|Neck surgery in 2016
Brie Bella|60|Steady
Paige|25|A 2017 neck injury retired her; she came back four years later
Bayley|60|A torn ACL in 2021
Asuka|60|A 2024 knee injury
Alexa Bliss|55|A few concussions
Nia Jax|60|Knee surgery in 2019
Iyo Sky|70|Steady
Kairi Sane|45|Concussions
Shayna Baszler|80|An MMA-tough body
Ronda Rousey|60|A broken hand in 2019
Naomi|70|Steady
Tiffany Stratton|80|Young and healthy
Jade Cargill|75|Steady
Chelsea Green|45|A broken wrist and other breaks
Roxanne Perez|75|Young and healthy
Stephanie Vaquer|78|Steady
Giulia|60|A few injuries
Jordynne Grace|80|A powerhouse who rarely gets hurt
Taya Valkyrie|70|Steady
Deonna Purrazzo|75|Steady
Britt Baker|50|Time away in 2023–24
Thunder Rosa|40|A back injury kept her out for a year
Hikaru Shida|88|Rarely injured over her whole AEW run
Jamie Hayter|40|A shoulder injury in 2023
Kris Statlander|50|A torn ACL in 2020
Riho|55|A few injuries
Nyla Rose|70|Steady
Athena|70|Steady
Willow Nightingale|70|Steady
Julia Hart|60|A 2024 shoulder injury
Ruby Soho|55|A broken nose and a few injuries
Kelly Kelly|65|Steady
Dakota Kai|45|A torn ACL
Zelina Vega|65|Steady
Lyra Valkyria|75|Steady
Carmella|65|Steady
Antonio Inoki|85|Wrestled into his fifties
Jumbo Tsuruta|55|Hepatitis B ended his top run in 1992
Genichiro Tenryu|88|Kept wrestling until 65
Riki Choshu|78|Steady over a very long career
Tatsumi Fujinami|55|A serious back injury in 1989
Tiger Mask|60|Walked away at his peak
Mitsuharu Misawa|55|Years of dangerous bumps took their toll
Kenta Kobashi|35|Wrecked knees, then cancer in 2006
Toshiaki Kawada|62|A hard-hitting style with its share of injuries
Akira Taue|70|Steady
Jushin Thunder Liger|78|Wrestled for over three decades
Shinya Hashimoto|45|Shoulder trouble cut his peak short
Masahiro Chono|40|Chronic neck trouble
Atsushi Onita|45|A bad knee, then years of exploding barbed wire
Hiroshi Tanahashi|55|His knees caught up with him
Tetsuya Naito|50|Knee trouble and an eye injury
Kota Ibushi|45|A dislocated shoulder in 2021 and long absences
Jun Akiyama|75|Steady over a long career
Minoru Suzuki|86|Still wrestling in his fifties
Chigusa Nagayo|70|Steady
Lioness Asuka|70|Steady
Manami Toyota|70|Wrestled a punishing schedule for decades
Aja Kong|82|Still going decades later
Akira Hokuto|30|Broke her neck in 1987
Meiko Satomura|85|Wrestled at the top for three decades
Mayu Iwatani|55|A few injuries
Utami Hayashishita|70|Steady
Kyoko Inoue|82|Wrestled for decades`;
/* eras (8 80s · 9 90s · 0 00s · 1 10s · 2 20s) and promotions (W WWF/WWE · C WCW/NWA · E ECW · T TNA · A AEW), for filters */
const AS_ERA={'hulk-hogan':['890','WCT'],'stone-cold-steve-austin':['90','WCE'],'the-rock':['901','W'],'john-cena':['012','W'],'roman-reigns':['12','W'],'cody-rhodes':['012','WA'],'the-undertaker':['9012','W'],'ric-flair':['89','CW'],'brock-lesnar':['0112','W'],'sting':['89012','CTWA'],'randy-savage':['89','WC'],'andre-the-giant':['8','W'],'goldberg':['90','WC'],'shawn-michaels':['8901','W'],'cm-punk':['0122','WA'],'mjf':['2','A'],'bret-hart':['89','WC'],'triple-h':['9012','W'],'ultimate-warrior':['89','W'],'becky-lynch':['12','W'],'seth-rollins':['12','W'],'randy-orton':['012','W'],'rhea-ripley':['12','W'],'will-ospreay':['12','A'],'trish-stratus':['01','W'],'kurt-angle':['01','WT'],'chris-jericho':['9012','CWA'],'jon-moxley':['12','WA'],'aj-styles':['012','TWA'],'kenny-omega':['12','A'],'bryan-danielson':['0122','WA'],'hangman-adam-page':['2','A'],'eddie-guerrero':['90','CEW'],'rey-mysterio':['9012','CEW'],'mick-foley':['90','CEW'],'edge':['9012','WA'],'batista':['01','W'],'jeff-hardy':['9012','WT'],'dusty-rhodes':['8','C'],'sami-zayn':['12','W'],'kevin-nash':['90','WC'],'scott-hall':['90','WC'],'roddy-piper':['89','WC'],'rob-van-dam':['9012','EWT'],'bray-wyatt':['12','W'],'swerve-strickland':['2','A'],'mercedes-mone':['12','WA'],'charlotte-flair':['12','W'],'bianca-belair':['12','W'],'toni-storm':['12','WA'],'booker-t':['90','CW'],'stevie-ray':['9','C'],'diamond-dallas-page':['90','CW'],'big-show':['9012','CWA'],'kane':['9012','W'],'lex-luger':['89','CW'],'ted-dibiase':['8','W'],'jake-roberts':['89','W'],'ricky-steamboat':['89','CW'],'drew-mcintyre':['0122','WT'],'kevin-owens':['12','W'],'samoa-joe':['0122','TWA'],'big-e':['12','W'],'jey-uso':['12','W'],'gunther':['2','W'],'liv-morgan':['12','W'],'shinsuke-nakamura':['12','W'],'finn-balor':['12','W'],'aj-lee':['1','W'],'chyna':['90','W'],'lita':['01','W'],'owen-hart':['89','W'],'curt-hennig':['89','WC'],'rick-rude':['89','WC'],'vader':['9','CW'],'scott-steiner':['90','CWT'],'rick-steiner':['89','CW'],'arn-anderson':['89','CW'],'tully-blanchard':['8','CW'],'barry-windham':['89','CW'],'magnum-t-a':['8','C'],'ron-simmons':['90','CWE'],'terry-funk':['89','CEW'],'davey-boy-smith':['89','W'],'dynamite-kid':['8','W'],'bam-bam-bigelow':['89','WEC'],'junkyard-dog':['8','W'],'paul-orndorff':['89','WC'],'bob-backlund':['8','W'],'harley-race':['8','CW'],'greg-valentine':['8','W'],'tito-santana':['8','W'],'hacksaw-jim-duggan':['89','WC'],'sgt-slaughter':['89','W'],'iron-sheik':['8','W'],'king-kong-bundy':['8','W'],'honky-tonk-man':['8','W'],'michael-hayes':['8','C'],'ricky-morton':['8','C'],'robert-gibson':['8','C'],'bobby-eaton':['89','C'],'stan-lane':['8','C'],'road-warrior-hawk':['89','CW'],'road-warrior-animal':['89','CW'],'nikita-koloff':['8','C'],'kerry-von-erich':['8','W'],'jerry-lawler':['89','W'],'ax':['8','W'],'smash':['89','W'],'rick-martel':['89','W'],'jim-neidhart':['89','W'],'marty-jannetty':['89','W'],'sid':['9','WC'],'yokozuna':['9','W'],'great-muta':['89','C'],'brian-pillman':['9','CEW'],'x-pac':['90','WC'],'goldust':['9012','WCA'],'ken-shamrock':['9','W'],'mark-henry':['9012','W'],'road-dogg':['90','WT'],'billy-gunn':['9012','WTA'],'christian':['9012','WTA'],'matt-hardy':['9012','WTA'],'bubba-ray-dudley':['9012','EWT'],'d-von-dudley':['901','EWT'],'dean-malenko':['9','ECW'],'ultimo-dragon':['90','CW'],'konnan':['9','CEW'],'raven':['90','ECWT'],'sabu':['90','ECWT'],'taz':['90','EW'],'tommy-dreamer':['9012','EWT'],'the-sandman':['90','ECW'],'shane-douglas':['90','ECWT'],'tajiri':['0','EW'],'rhyno':['901','EWT'],'masato-tanaka':['90','E'],'jbl':['90','W'],'william-regal':['9012','CW'],'umaga':['0','W'],'bobby-lashley':['0122','WTA'],'john-morrison':['012','WA'],'the-miz':['012','W'],'dolph-ziggler':['0122','WT'],'kofi-kingston':['012','W'],'xavier-woods':['12','W'],'sheamus':['012','W'],'claudio-castagnoli':['122','WA'],'rusev':['12','WA'],'braun-strowman':['12','W'],'ricochet':['12','WA'],'johnny-gargano':['12','W'],'tommaso-ciampa':['12','W'],'adam-cole':['122','WA'],'jimmy-uso':['12','W'],'matt-jackson':['12','A'],'nick-jackson':['12','A'],'dax-harwood':['12','WA'],'cash-wheeler':['12','WA'],'darby-allin':['2','A'],'orange-cassidy':['2','A'],'eddie-kingston':['2','A'],'konosuke-takeshita':['2','A'],'kazuchika-okada':['2','A'],'jack-perry':['2','A'],'malakai-black':['12','WA'],'rey-fenix':['12','AW'],'pac':['12','WA'],'penta':['12','AW'],'la-knight':['12','TW'],'bron-breakker':['2','W'],'jacob-fatu':['2','W'],'logan-paul':['2','W'],'dominik-mysterio':['2','W'],'damian-priest':['2','W'],'christopher-daniels':['0122','TA'],'jeff-jarrett':['90122','WCTA'],'abyss':['01','T'],'bobby-roode':['01','TW'],'james-storm':['01','T'],'alex-shelley':['012','TWA'],'chris-sabin':['012','TA'],'josh-alexander':['2','TA'],'rikishi':['90','W'],'wendi-richter':['8','W'],'sensational-sherri':['89','WC'],'alundra-blayze':['9','WC'],'bull-nakano':['9','WC'],'luna-vachon':['9','WE'],'sable':['9','W'],'ivory':['90','W'],'jacqueline':['90','WC'],'jazz':['90','EW'],'torrie-wilson':['0','CW'],'stacy-keibler':['0','CW'],'molly-holly':['90','CW'],'victoria':['01','WT'],'gail-kim':['01','WT'],'awesome-kong':['01','TW'],'mickie-james':['0122','WT'],'melina':['0','W'],'beth-phoenix':['01','W'],'michelle-mccool':['01','W'],'natalya':['012','W'],'candice-michelle':['0','W'],'eve-torres':['1','W'],'nikki-bella':['012','W'],'brie-bella':['012','W'],'paige':['12','WA'],'bayley':['12','W'],'asuka':['12','W'],'alexa-bliss':['12','W'],'nia-jax':['12','W'],'iyo-sky':['12','W'],'kairi-sane':['12','W'],'shayna-baszler':['12','W'],'ronda-rousey':['12','W'],'naomi':['12','WT'],'tiffany-stratton':['2','W'],'jade-cargill':['2','AW'],'chelsea-green':['122','TW'],'roxanne-perez':['2','W'],'stephanie-vaquer':['2','W'],'giulia':['2','W'],'jordynne-grace':['2','TW'],'taya-valkyrie':['12','TA'],'deonna-purrazzo':['2','TA'],'britt-baker':['2','A'],'thunder-rosa':['2','A'],'hikaru-shida':['2','A'],'jamie-hayter':['2','A'],'kris-statlander':['2','A'],'riho':['2','A'],'nyla-rose':['2','A'],'athena':['12','WA'],'willow-nightingale':['2','A'],'julia-hart':['2','A'],'ruby-soho':['12','WA'],'kelly-kelly':['01','W'],'dakota-kai':['12','W'],'zelina-vega':['12','W'],'lyra-valkyria':['2','W'],'carmella':['12','W'],'antonio-inoki':['8','J'],'jumbo-tsuruta':['8','J'],'genichiro-tenryu':['89','J'],'riki-choshu':['89','J'],'tatsumi-fujinami':['89','J'],'tiger-mask':['8','J'],'mitsuharu-misawa':['90','J'],'kenta-kobashi':['90','J'],'toshiaki-kawada':['90','J'],'akira-taue':['90','J'],'jushin-thunder-liger':['890','JC'],'shinya-hashimoto':['90','J'],'masahiro-chono':['90','JC'],'atsushi-onita':['9','J'],'hiroshi-tanahashi':['012','J'],'tetsuya-naito':['12','J'],'kota-ibushi':['12','J'],'jun-akiyama':['901','J'],'minoru-suzuki':['12','J'],'chigusa-nagayo':['8','J'],'lioness-asuka':['8','J'],'manami-toyota':['9','J'],'aja-kong':['9','J'],'akira-hokuto':['9','JC'],'meiko-satomura':['0123','J'],'mayu-iwatani':['12','J'],'utami-hayashishita':['2','J'],'kyoko-inoue':['9','J']};
/* classic teams and factions (TEAMS format) */
const AS_TEAMS=[
['The Four Horsemen','faction',['ric-flair','arn-anderson','tully-blanchard','barry-windham']],
['nWo','faction',['hulk-hogan','kevin-nash','scott-hall','x-pac']],
['D-Generation X','faction',['shawn-michaels','triple-h','x-pac','road-dogg','billy-gunn','chyna']],
['Evolution','faction',['triple-h','ric-flair','randy-orton','batista']],
['The Shield','faction',['roman-reigns','seth-rollins','jon-moxley']],
['The Bloodline','faction',['roman-reigns','jey-uso','jimmy-uso','jacob-fatu','sami-zayn']],
['The New Day','faction',['kofi-kingston','xavier-woods','big-e']],
['The Elite','faction',['kenny-omega','matt-jackson','nick-jackson','hangman-adam-page']],
['Harlem Heat','team',['booker-t','stevie-ray']],
['Road Warriors','team',['road-warrior-hawk','road-warrior-animal']],
['Hart Foundation','team',['bret-hart','jim-neidhart']],
['British Bulldogs','team',['davey-boy-smith','dynamite-kid']],
['The Rockers','team',['shawn-michaels','marty-jannetty']],
['Demolition','team',['ax','smash']],
['Steiner Brothers','team',['rick-steiner','scott-steiner']],
['Midnight Express','team',['bobby-eaton','stan-lane']],
['Rock \'n\' Roll Express','team',['ricky-morton','robert-gibson']],
['The Outsiders','team',['kevin-nash','scott-hall']],
['New Age Outlaws','team',['road-dogg','billy-gunn']],
['Brothers of Destruction','team',['the-undertaker','kane']],
['Hardy Boyz','team',['matt-hardy','jeff-hardy']],
['Dudley Boyz','team',['bubba-ray-dudley','d-von-dudley']],
['Edge & Christian','team',['edge','christian']],
['Beer Money','team',['bobby-roode','james-storm']],
['Motor City Machine Guns','team',['alex-shelley','chris-sabin']],
['The Usos','team',['jey-uso','jimmy-uso']],
['Young Bucks','team',['matt-jackson','nick-jackson']],
['FTR','team',['dax-harwood','cash-wheeler']],
['Lucha Bros','team',['penta','rey-fenix']],
['The Bella Twins','team',['nikki-bella','brie-bella']],
['Kabuki Warriors','team',['asuka','kairi-sane']],
['Crush Gals','team',['chigusa-nagayo','lioness-asuka']],
['Golden☆Lovers','team',['kota-ibushi','kenny-omega']],
['Holy Demon Army','team',['toshiaki-kawada','akira-taue']],
['Three Musketeers','faction',['great-muta','masahiro-chono','shinya-hashimoto']],
['Four Pillars','faction',['mitsuharu-misawa','kenta-kobashi','toshiaki-kawada','akira-taue']]];
window.AS_RAW=AS_RAW;window.AS_FG=AS_FG;window.AS_TR=AS_TR;window.AS_DUR=AS_DUR;window.AS_ERA=AS_ERA;window.AS_TEAMS=AS_TEAMS;

/* ===================== ALL STARS MODE =====================
   A new game picks its roster on the New game screen: 2026 (today's AEW + WWE) or All Stars (AS_RAW above). The choice
   is saved on the game as S.as, so every save keeps the roster it started with. In an All Stars game:
   · everyone is one draft pool — nobody counts as a WWE wrestler, so the cap is worked out from the whole roster;
   · fan groups, starting traits and durability come from the AS_ tables, and nobody has an age (no Father Time, no retirements);
   · teams and factions come from AS_TEAMS;
   · the ROH board's real-talent slots (and some prospect tapes) are today's AEW and WWE wrestlers who didn't make the
     All Stars cut, as younger, rawer versions of themselves (asProspect);
   · roster data updates for the 2026 roster never touch the save.
   Photos are keyed by wrestler id; AS_PID lets a legend share a photo uploaded under today's name (Edge ← Adam Copeland). */
const AS_PID={'edge':'adam-copeland','christian':'christian-cage','goldust':'dustin-rhodes','xavier-woods':'austin-creed','paige':'saraya'};
let SROS='2026';
const ROSTERS={'2026':['2026','Today’s AEW and WWE stars.'],
 as:['All Stars','The biggest names from WWE, WCW, ECW, TNA and AEW, the 80s to today, each at their peak.']};
const asOn=st=>!!((st||(typeof S!=='undefined'?S:null))||{}).as;
let ASM=null;
function asMaps(){if(ASM)return ASM;const fg={},tr={},dur={},line=s=>s.trim().split('\n').map(l=>l.split('|'));
 line(AS_FG).forEach(([n,g])=>fg[slug(n)]=g.split(','));line(AS_TR).forEach(([n,t])=>tr[slug(n)]=t);
 line(AS_DUR).forEach(([n,d,t])=>dur[slug(n)]={d:+d,t});const ids=new Set(line(AS_RAW).map(x=>slug(x[0])));
 return ASM={fg,tr,dur,ids}}
function asFg(id){return asMaps().fg[id]||null}
function asTr(id){return asMaps().tr[id]||null}
function asDur(id){return asMaps().dur[id]||null}
/* the All Stars roster for a new game */
function asRoster(st){AS_RAW.trim().split('\n').forEach(l=>{const x=mkW(l.trim());if(AS_PID[x.id])x.pid=AS_PID[x.id];st.w[x.id]=x})}
/* today's AEW + WWE wrestlers who aren't in All Stars (Adam Copeland is Edge there, and so on) */
/* v566: today's AEW and WWE rosters (WWE was left out before, though the README promised both) */
function asLeftovers(){const m=asMaps(),alias=new Set(Object.values(AS_PID));const ww=typeof WWE_RAW==='string'?WWE_RAW.trim().split('\n'):[];
 return RAW.trim().split('\n').concat(ww).map(l=>l.trim()).filter(Boolean).filter(l=>{const id=slug(l.split('|')[0]);return !m.ids.has(id)&&!alias.has(id)})}
/* one of them as an ROH prospect: the same wrestler earlier in their career — a little greener, and not famous yet */
function asProspect(ex){const used=new Set(ex||[]);const t=typeof FARM!=='undefined'&&FARM.taken||(id=>!!S.w[id]);
 const l=asLeftovers().map(x=>mkW(x)).filter(w=>!t(w.id)&&!used.has(w.id));if(!l.length)return null;const w=pick(l);
 w.ring=clamp(Math.round(w.ring-RI(5,9)),40,99);w.mic=clamp(Math.round(w.mic-RI(5,9)),25,99);w.pop=clamp(Math.round(14+w.pop*.3),15,45);w.pop0=w.pop;
 w.reg='roh';w.real=1;w.tier=w.ring>=74?'gen':w.ring>=66?'bluechip':'prospect';w.fee=mkt(w)*2+({prospect:5,bluechip:15,gen:30}[w.tier]||5);
 w.con=0;w.mor=80;w.tr=autoTraits(w);return w}
/* the draft cap and the economy it anchors: the same as a 2026 game's (today's AEW roster), so money is as tight as ever
   even though the All Stars pool is full of bigger names */
function asCapPool(){return RAW.trim().split('\n').map(l=>mkW(l.trim())).filter(w=>!wweIds().has(w.id))}
window.asCapPool=asCapPool;
window.asOn=asOn;window.asProspect=asProspect;window.asLeftovers=asLeftovers;window.asRoster=asRoster;window.asFg=asFg;window.asTr=asTr;window.asDur=asDur;
/* New game screen: the roster choice */
function rosterDD(){const keepIn=()=>{const g=$('#gmName'),r=$('#rvName');const gv=g&&g.value,rv=r&&r.value;render();const g2=$('#gmName'),r2=$('#rvName');if(g2&&gv!=null)g2.value=gv;if(r2&&rv!=null)r2.value=rv};
 return dd('roster',{title:ROSTERS[SROS][0],sub:ROSTERS[SROS][1],rerender:keepIn,opts:Object.entries(ROSTERS).map(([k,[n,d]])=>({t:n,sub:d,on:k===SROS,pick:()=>{SROS=k;keepIn()}}))})}
window.rosterDD=rosterDD;
