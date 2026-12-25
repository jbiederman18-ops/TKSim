FIST=dict(curl=(48,116,64),thumb=[(.62,-.05,.75),(.34,.85,.50),(-.10,1,.0)],gather=0,palmk=.80,fat=1.45)
FLAT=dict(curl=(3,4,3),thumb=[(.85,-.4,.25),(.97,-.12,.2),(.98,.05,.1)],gather=0)
EASY=dict(curl=(8,16,14),thumb=[(.8,-.4,.45),(.9,-.15,.35),(.95,0,.25)],splay=3)
def D(d,**k): d=dict(d); d.update(k); return d
DOWN=D(EASY,up=(.20,-.97,.04),fore=(.12,-.98,.18),hand=(.02,-.99,.12),palm=(-.35,-.1,-.93),athletic={'fl':.56,'ul':.70,'hs':1.45},woman={'fl':.62,'hs':1.36})
FLEX=D(FIST,up=(.97,.14,.12),fore=(.03,.99,.1),hand=(-.06,.99,.06),palm=(-.2,0,.97),clav=12,peak=.26,sm=16,athletic={'in':8.5,'ul':.56,'hs':1.9},woman={'in':3,'ul':.70,'hs':1.75})
SAL=D(FLAT,up=(.95,-.14,.18),fore=0,hand=0,palm=(-.05,-.15,-.98),clav=8,tip=(8,33),over=1.02,athletic={'in':3.5,'ul':.72,'hs':1.22},woman={'in':1,'hs':1.2})
HIPS=D(FLAT,up=(.60,-.78,-.12),fore=0,hand=(-.72,-.48,.50),palm=(-.40,.25,-.88),curl=(14,12,8),splay=3,zb=16,athletic={'wrist':(35,97),'hs':1.4},woman={'wrist':(26,98),'hs':1.25})
OVER=D(FLAT,up=(.10,-.95,.22),fore=(-.96,.18,.30),hand=(-.98,.12,.05),palm=(-.05,.05,-1),fwd=6,curl=(5,10,8),fl=1.12,zb=8,athletic={'fl':1.18,'hs':1.5},woman={'fl':1.0})
UND=D(FLAT,up=(.10,-.98,.10),fore=(-.97,.10,.05),hand=(-.95,.2,-.1),palm=(0,0,-1),fwd=6,fl=.8)
POSE={'down':(DOWN,DOWN),'flex':(FLEX,FLEX),'salute':(SAL,DOWN),'hips':(HIPS,HIPS),'crossed':(UND,OVER)}
