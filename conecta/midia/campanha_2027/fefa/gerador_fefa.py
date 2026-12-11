import os,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
ROOT="/home/user/SistemaKA"; HERE=os.path.dirname(__file__)
FD=ROOT+"/conecta/midia/videos_finais/retrospectiva_2026_fontes/fonts"
LOGO_W=ROOT+"/conecta/midia/logos/Logo Conecta (branco).png"
LOGO_B=ROOT+"/conecta/midia/logos/Logo Conecta (azul).png"
PHOTO=HERE+"/fefa_avatar.png"
OUT=HERE+"/out"; os.makedirs(OUT,exist_ok=True)
W,H=1080,1350
TEAL=(0,206,201); TEALW=(11,140,128)
N_BG0=(9,16,32); N_BG1=(18,33,61); N_TX=(245,248,252); N_SUB=(188,201,224); N_MUT=(120,138,170)
B_TX=(18,33,61); B_SUB=(74,92,120); B_MUT=(150,165,192)
def F(s,w): return ImageFont.truetype(os.path.join(FD,{"eb":"Sora-ExtraBold.ttf","b":"Sora-Bold.ttf","sb":"Sora-SemiBold.ttf","rg":"Sora-Regular.ttf","lt":"Sora-Light.ttf"}[w]),int(s))
logoW=Image.open(LOGO_W).convert("RGBA"); logoB=Image.open(LOGO_B).convert("RGBA")

def bg(white):
    if white:
        a=np.full((H,W,3),250,np.float32); yy,xx=np.mgrid[0:H,0:W]; cx,cy=W*0.88,H*0.06; r=np.sqrt((xx-cx)**2+(yy-cy)**2)/(W*1.0)
        g=np.clip(1-r,0,1)**2.6
        for i,c in enumerate((214,244,242)): a[:,:,i]=a[:,:,i]*(1-g*0.5)+c*g*0.5
        return Image.fromarray(np.clip(a,0,255).astype(np.uint8),"RGB").convert("RGBA")
    a=np.zeros((H,W,3),np.float32); top=np.array(N_BG0); bot=np.array(N_BG1)
    for y in range(H): a[y,:,:]=top+(bot-top)*(y/H)
    yy,xx=np.mgrid[0:H,0:W]; cx,cy=W*0.80,H*0.06; r=np.sqrt((xx-cx)**2+(yy-cy)**2)/(W*1.05)
    g=np.clip(1-r,0,1)**2.6
    for i,c in enumerate(TEAL): a[:,:,i]=a[:,:,i]*(1-g*0.4)+c*g*0.4
    return Image.fromarray(np.clip(a,0,255).astype(np.uint8),"RGB").convert("RGBA")
def circ(diam):
    src=Image.open(PHOTO).convert("RGB"); s=min(src.size); R=int(s/2-11)
    cx,cy=src.width//2,src.height//2; c=src.crop((cx-R,cy-R,cx+R,cy+R)).resize((diam,diam),Image.LANCZOS)
    c=c.filter(ImageFilter.UnsharpMask(radius=2.2,percent=120,threshold=2))
    m=Image.new("L",(diam,diam),0); ImageDraw.Draw(m).ellipse((0,0,diam,diam),fill=255)
    o=Image.new("RGBA",(diam,diam),(0,0,0,0)); o.paste(c,(0,0),m); return o
def pcirc(im,diam,cx,cy,rw=8):
    ph=circ(diam); im.alpha_composite(ph,(int(cx-diam/2),int(cy-diam/2)))
    if rw: ImageDraw.Draw(im).ellipse((cx-diam/2-rw/2,cy-diam/2-rw/2,cx+diam/2+rw/2,cy+diam/2+rw/2),outline=TEAL,width=rw)
def parse_words(text):
    chars=[]; t=False
    for ch in text:
        if ch=="*": t=not t; continue
        chars.append((ch,t))
    words=[]; cur=[]
    for ch,c in chars:
        if ch==" ":
            if cur: words.append(cur); cur=[]
        else: cur.append((ch,c))
    if cur: words.append(cur)
    def runs(w):
        rs=[]
        for ch,c in w:
            if rs and rs[-1][1]==c: rs[-1][0]+=ch
            else: rs.append([ch,c])
        return rs
    return [runs(w) for w in words]
def wword(d,word,f): return sum(d.textlength(r,font=f) for r,_ in word)
def wrapw(d,words,f,maxw):
    sp=d.textlength(" ",font=f); L=[]; cur=[]; wd=0
    for w in words:
        ww=wword(d,w,f)
        if cur and wd+sp+ww>maxw: L.append(cur); cur=[w]; wd=ww
        else: wd=(wd+sp+ww) if cur else ww; cur.append(w)
    if cur: L.append(cur)
    return L,sp
def rich_h(d,text,f,maxw,lh):
    L,_=wrapw(d,parse_words(text),f,maxw); return len(L)*lh
def draw_rich(d,x,y,text,f,maxw,lh,base,teal,center=False):
    L,sp=wrapw(d,parse_words(text),f,maxw)
    for ln in L:
        lw=sum(wword(d,w,f) for w in ln)+sp*(len(ln)-1); xx=(W-lw)/2 if center else x
        for w in ln:
            for r,c in w: d.text((xx,y),r,font=f,fill=teal if c else base); xx+=d.textlength(r,font=f)
            xx+=sp
        y+=lh
    return y
def paras_h(d,text,f,maxw,lh,pgap):
    ps=text.split("\n"); return sum(rich_h(d,p,f,maxw,lh) for p in ps)+(len(ps)-1)*pgap
def draw_paras(d,x,y,text,f,maxw,lh,base,teal,pgap):
    for p in text.split("\n"): y=draw_rich(d,x,y,p,f,maxw,lh,base,teal); y+=pgap
    return y
def ctext(d,cx,y,t,f,fill,ls=0):
    if ls:
        ws=[d.textlength(ch,font=f) for ch in t]; tot=sum(ws)+ls*(len(t)-1); x=cx-tot/2
        for ch,wv in zip(t,ws): d.text((x,y),ch,font=f,fill=fill); x+=wv+ls
        return
    b=d.textbbox((0,0),t,font=f); d.text((cx-(b[2]-b[0])/2,y),t,font=f,fill=fill)
def arrow(d,x,y,w,color,th=5):
    d.line((x,y,x+w,y),fill=color,width=th); d.polygon([(x+w-2,y-8),(x+w-2,y+8),(x+w+12,y)],fill=color)
def swipe(d,cx,y,color):
    t="arraste"; f=F(26,"sb"); tw=d.textlength(t,font=f); x=cx-(tw+40)/2
    d.text((x,y),t,font=f,fill=color); arrow(d,x+tw+14,y+15,24,TEAL)
def foot(im,white,handle=False):
    d=ImageDraw.Draw(im); lg=(logoB if white else logoW); lw=78; lg=lg.resize((lw,int(lg.height*lw/lg.width)),Image.LANCZOS)
    im.alpha_composite(lg,(80,H-116))
    if handle:
        h="@conecta.acigra"; f=F(25,"sb"); d.text((W-80-d.textlength(h,font=f),H-102),h,font=f,fill=(TEALW if white else N_SUB))

NAME="Fernanda Pereira"; SUBROLE="Nucleada do Conecta"
Q=["Como você está preparando sua empresa para *2027?*",
   "Quais serão suas principais prioridades para *2027?*",
   "Que ações você já coloca em prática a partir de *janeiro?*"]
A=[
 "Sou promotora de feiras e eventos e idealizadora do *Open Closet Experience*, um projeto que conecta empreendedoras, marcas, clientes e oportunidades de negócios.\nTambém administro o *Grupo VIP Open Closet*: um espaço digital que reúne expositoras de vários segmentos, gerando divulgação, relacionamento e vendas.\nPara *2027*, quero fortalecer o projeto, ampliar a presença digital e torná-lo uma plataforma cada vez mais estruturada de conexões e negócios.",
 "Ampliar a visibilidade do *Open Closet*, fortalecer o relacionamento com as expositoras e atrair novos clientes e parceiros.\nCriar oportunidades reais de negócios e novas formas de *monetização no digital*, para o projeto crescer com sustentabilidade.\nAcredito na força do *empreendedorismo colaborativo* e nas conexões que geram resultados.",
 "Já estou organizando o Grupo VIP, divulgando as expositoras e criando estratégias para atrair novos públicos.\nA partir de *janeiro*, vou ampliar as ações digitais, estruturar novos produtos e parcerias e planejar novas experiências presenciais.\nQuero fazer do *Open Closet* um ambiente onde empreendedoras mostrem seu trabalho, conquistem clientes e cresçam com propósito.",
]
CLOSE="Empreender é criar oportunidades, *conectar pessoas* e transformar ideias em negócios."

slides=[("q",0,True)]
for qi in range(3):
    if qi>0: slides.append(("q",qi,False))
    slides.append(("a",qi))
slides.append(("close",))
def save(im,i): im.convert("RGB").save(OUT+f"/slide{i+1:02d}.png",quality=94)

for i,s in enumerate(slides):
    white=(i%2==1)
    TX=B_TX if white else N_TX; SUB=B_SUB if white else N_SUB; MUT=B_MUT if white else N_MUT; TL=TEALW if white else TEAL
    im=bg(white); d=ImageDraw.Draw(im)
    if s[0]=="q":
        qi=s[1]; cover=s[2]
        ctext(d,W/2,92,"CONECTA 2027  ·  VISÃO DE QUEM EMPREENDE",F(19,"eb"),TL,ls=2)
        qf=F(58,"eb"); hh=rich_h(d,Q[qi],qf,W-180,74)
        qy=190 if cover else max(300,(H-hh)//2-110)
        draw_rich(d,90,qy,Q[qi],qf,W-180,74,TX,TL)
        if cover:
            pcirc(im,300,W/2,qy+hh+230)
            ctext(d,W/2,qy+hh+405,NAME,F(46,"eb"),TX)
            ctext(d,W/2,qy+hh+465,SUBROLE,F(28,"sb"),TL)
            swipe(d,W/2,H-180,MUT)
        else:
            yy=qy+hh+50; d.rounded_rectangle([90,yy,150,yy+6],3,fill=TL)
            d.text((90,yy+28),NAME,font=F(32,"eb"),fill=TX)
            d.text((90,yy+74),"nucleada do Conecta, responde.",font=F(27,"sb"),fill=SUB)
            swipe(d,W/2,H-180,MUT)
        foot(im,white,handle=False); save(im,i); continue
    if s[0]=="a":
        qi=s[1]
        for fs in range(44,33,-1):
            af=F(fs,"sb"); lh=int(fs*1.32); pgap=int(fs*0.6)
            htot=paras_h(d,A[qi],af,W-160,lh,pgap)
            if htot<=H-320: break
        y=max(220,(H-htot)//2-20)
        d.text((80,y-86),"“",font=F(96,"eb"),fill=TL)
        draw_paras(d,80,y,A[qi],af,W-160,lh,TX,TL,pgap)
        foot(im,white,handle=False); save(im,i); continue
    # close
    d.text((80,220),"“",font=F(150,"eb"),fill=TL)
    f=F(56,"eb"); hh=rich_h(d,CLOSE,f,W-200,74); y=370
    draw_rich(d,0,y,CLOSE,f,W-200,74,TX,TL,center=True); y+=hh+34
    pcirc(im,130,W/2,y+78,rw=6)
    ctext(d,W/2,y+166,NAME,F(32,"eb"),TX); ctext(d,W/2,y+212,SUBROLE,F(27,"sb"),TL)
    ctext(d,W/2,1085,"E VOCÊ, COMO SE PREPARA PARA 2027?",F(26,"eb"),TX,ls=1)
    ctext(d,W/2,1130,"Conte pra gente nos comentários.",F(27,"sb"),TL)
    foot(im,white,handle=True); save(im,i)
print("slides:",len(slides))
