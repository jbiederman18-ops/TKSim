from PIL import Image, ImageDraw, ImageFont
import json
f=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
def cell(im,p,x,y,S):
    i=Image.open(p).convert('RGBA').resize((96*S,128*S),0); b=Image.new('RGBA',i.size,(112,120,138,255)); b.alpha_composite(i); im.paste(b.convert('RGB'),(x,y))
# body types: men then women, standing and hands on hips
N=[('skinny','Skinny',12),('lean','Lean',23),('athletic','Athletic',39),('stocky','Stocky',11),('big','Big',9),('giant','Giant',8),('round','Round',8),('slimwoman','Slim',6),('woman','Fit',12),('strongwoman','Strong',3),('amazon','Amazon',5),('bigwoman','Big',1),('roundwoman','Round',3)]
S=3;w,h=288,384;g=10;C=4; blocks=[('Men',N[:7]),('Women',N[7:])]
rows=sum(-(-len(b)//C) for _,b in blocks); W=20*2+C*w+(C-1)*g; H=20+len(blocks)*50+rows*(h+44)+10
im=Image.new('RGB',(W,H),(24,22,34)); d=ImageDraw.Draw(im); y=20
for t,b in blocks:
    d.text((20,y+24),t,font=f(30),fill=(255,208,70),anchor='lm'); y+=50
    for i,(k,n,c) in enumerate(b):
        x=20+i%C*(w+g); yy=y+i//C*(h+44); cell(im,f'ty/{k}_down.png',x,yy,S); d.text((x+w/2,yy+h+20),f'{n}: {c} wrestler'+('s' if c>1 else ''),font=f(20),fill=(255,255,255),anchor='mm')
    y+=-(-len(b)//C)*(h+44)
im.save('../body-types.png')
# roster: now and 3D
L=json.load(open('ro/list.json')); P=[0,1,8,9,10,11,12,15,20,22,24,25,30,32]; P=P[:14]
S=3; C=2; W=20*2+2*(2*w+4)+24; H=20+7*(h+44)+10; im=Image.new('RGB',(W,H),(24,22,34)); d=ImageDraw.Draw(im)
for j,i in enumerate(P):
    x=20+j%2*(2*w+28); y=20+j//2*(h+44); cell(im,f'ro/{i}a.png',x,y,S); cell(im,f'ro/{i}b.png',x+w+4,y,S); d.text((x+w+2,y+h+20),L[i][0]+'  (now, 3D)',font=f(18),fill=(255,255,255),anchor='mm')
im.save('../roster-3d.png')
