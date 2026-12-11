import os,re,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
ROOT="/home/user/SistemaKA"; HERE=os.path.dirname(__file__)
FD=ROOT+"/conecta/midia/videos_finais/retrospectiva_2026_fontes/fonts"
LOGO=ROOT+"/conecta/midia/logos/Logo Conecta (branco).png"
PHOTO=HERE+"/fefa_avatar.png"; BRAND=HERE+"/fefa_logo.png"
OUT=HERE+"/out"; os.makedirs(OUT,exist_ok=True)
W,H=1080,1350
TEAL=(0,206,201); WHITE=(245,248,252); LIGHT=(200,211,230); MUTED=(126,144,174)
def F(s,w): return ImageFont.truetype(os.path.join(FD,{"eb":"Sora-ExtraBold.ttf","b":"Sora-Bold.ttf","sb":"Sora-SemiBold.ttf","rg":"Sora-Regular.ttf","lt":"Sora-Light.ttf"}[w]),int(s))
logo=Image.open(LOGO).convert("RGBA")

def bg():
    a=np.zeros((H,W,3),np.float32); top=np.array([9,16,32]); bot=np.array([18,33,61])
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
def pcirc(im,ph,cx,cy,rw=7):
    d=ph.width; im.alpha_composite(ph,(int(cx-d/2),int(cy-d/2)))
    if rw: ImageDraw.Draw(im).ellipse((cx-d/2-rw/2,cy-d/2-rw/2,cx+d/2+rw/2,cy+d/2+rw/2),outline=TEAL,width=rw)
def ctext(d,cx,y,t,f,fill,ls=0):
    if ls:
        ws=[d.textlength(ch,font=f) for ch in t]; tot=sum(ws)+ls*(len(t)-1); x=cx-tot/2
        for ch,wv in zip(t,ws): d.text((x,y),ch,font=f,fill=fill); x+=wv+ls
        return tot
    b=d.textbbox((0,0),t,font=f); d.text((cx-(b[2]-b[0])/2,y),t,font=f,fill=fill); return b[2]-b[0]
def brand_chip(im,cx,cy):
    lg=Image.open(BRAND).convert("RGBA"); ih=66; s=ih/lg.height; lw=int(lg.width*s)
    lg=lg.resize((lw,ih),Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.5,percent=110,threshold=2))
    padx,pady=30,16; cw,ch=lw+2*padx,ih+2*pady
    d=ImageDraw.Draw(im); d.rounded_rectangle([cx-cw/2,cy-ch/2,cx+cw/2,cy+ch/2],18,fill=(255,255,255))
    im.alpha_composite(lg,(int(cx-lw/2),int(cy-ih/2)))

def parse_words(text):
    chars=[]; teal=False
    for ch in text:
        if ch=="*": teal=not teal; continue
        chars.append((ch,teal))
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
def word_w(d,word,font): return sum(d.textlength(r,font=font) for r,_ in word)
def wrap_words(d,words,font,maxw):
    sp=d.textlength(" ",font=font); lines=[]; cur=[]; wd=0
    for w in words:
        ww=word_w(d,w,font)
        if cur and wd+sp+ww>maxw: lines.append(cur); cur=[w]; wd=ww
        else: wd=(wd+sp+ww) if cur else ww; cur.append(w)
    if cur: lines.append(cur)
    return lines,sp
def draw_rich(d,x,y,text,font,maxw,lh,base=WHITE,center=False):
    words=parse_words(text); lines,sp=wrap_words(d,words,font,maxw)
    for ln in lines:
        lw=sum(word_w(d,w,font) for w in ln)+sp*(len(ln)-1)
        xx=(W-lw)/2 if center else x
        for w in ln:
            for r,c in w:
                d.text((xx,y),r,font=font,fill=TEAL if c else base); xx+=d.textlength(r,font=font)
            xx+=sp
        y+=lh
    return y
def rich_h(d,text,font,maxw,lh):
    words=parse_words(text); lines,_=wrap_words(d,words,font,maxw); return len(lines)*lh

def progress(im,idx,total):
    d=ImageDraw.Draw(im); x0,x1,yy=80,W-80,H-66
    d.rounded_rectangle([x0,yy,x1,yy+6],3,fill=(44,58,86))
    d.rounded_rectangle([x0,yy,x0+(x1-x0)*(idx+1)/total,yy+6],3,fill=TEAL)
def logo_ft(im,handle=False):
    d=ImageDraw.Draw(im); lw=80; lg=logo.resize((lw,int(logo.height*lw/logo.width)),Image.LANCZOS)
    im.alpha_composite(lg,(80,H-132))
    if handle:
        h="@conecta.acigra"; f=F(25,"sb"); d.text((W-80-d.textlength(h,font=f),H-112),h,font=f,fill=LIGHT)
def topline(im):
    ImageDraw.Draw(im).text((80,92),"CONECTA 2027 · VISÃO DE QUEM EMPREENDE",font=F(19,"eb"),fill=TEAL)
def arrow(d,x,y,w,color,th=5):
    d.line((x,y,x+w,y),fill=color,width=th); d.polygon([(x+w-2,y-8),(x+w-2,y+8),(x+w+12,y)],fill=color)

NAME="Fernanda Pereira"; NICK="Fefa"; HANDLE="@pereirafefa"; ROLE="Promotora de feiras e eventos"
COVERQ="Como quem empreende está se preparando para *2027*?"
Q=["Como você está preparando sua empresa para *2027*?",
   "Quais serão suas principais prioridades para *2027*?",
   "Que ações você já coloca em prática a partir de *janeiro*?"]
A=[
 ["Sou promotora de feiras e eventos e idealizadora do *Open Closet Experience*, um projeto que conecta empreendedoras, marcas, clientes e oportunidades de negócios.",
  "Também administro o *Grupo VIP Open Closet*: um espaço digital que reúne expositoras de vários segmentos, gerando divulgação, relacionamento e vendas.",
  "Para *2027*, quero fortalecer o projeto, ampliar a presença digital e torná-lo uma plataforma cada vez mais estruturada de conexões e negócios."],
 ["Ampliar a visibilidade do *Open Closet*, fortalecer o relacionamento com as expositoras e atrair novos clientes e parceiros.",
  "Criar oportunidades reais de negócios e novas formas de *monetização no digital*, para o projeto crescer com sustentabilidade.",
  "Acredito na força do *empreendedorismo colaborativo* e nas conexões que geram resultados."],
 ["Já estou organizando o Grupo VIP, divulgando as expositoras e criando estratégias para atrair novos públicos.",
  "A partir de *janeiro*, vou ampliar as ações digitais, estruturar novos produtos e parcerias e planejar novas experiências presenciais.",
  "Quero fazer do *Open Closet* um ambiente onde empreendedoras mostrem seu trabalho, conquistem clientes e cresçam com propósito."],
]
CLOSING="Empreender é criar oportunidades, *conectar pessoas* e transformar ideias em negócios."

slides=[("cover",None,None)]
for qi in range(3):
    slides.append(("q",qi,None))
    for pi in range(len(A[qi])): slides.append(("a",qi,pi))
slides.append(("close",None,None))
TOTAL=len(slides)
def save(im,i): im.convert("RGB").save(OUT+f"/slide{i+1:02d}.png",quality=94)

for i,(kind,qi,pi) in enumerate(slides):
    im=bg(); d=ImageDraw.Draw(im)
    if kind=="cover":
        ctext(d,W/2,96,"CONECTA 2027",F(30,"eb"),TEAL,ls=6)
        ctext(d,W/2,140,"VISÃO DE QUEM EMPREENDE",F(21,"sb"),WHITE,ls=5)
        d.rounded_rectangle([W/2-30,182,W/2+30,187],3,fill=TEAL)
        pcirc(im,circ(330),W/2,400,rw=8)
        ctext(d,W/2,600,NAME,F(54,"eb"),WHITE)
        ctext(d,W/2,668,f"“{NICK}” · {ROLE}",F(28,"sb"),LIGHT)
        brand_chip(im,W/2,758)
        # hero question
        f=F(42,"eb")
        d.text((88,860),"“",font=F(90,"eb"),fill=(0,206,201))
        draw_rich(d,0,880,COVERQ,f,W-200,54,center=True)
        ax=W/2-(d.textlength("arraste",font=F(26,"sb"))+40)/2
        d.text((ax,1110),"arraste",font=F(26,"sb"),fill=MUTED); arrow(d,ax+d.textlength("arraste",font=F(26,"sb"))+14,1125,24,TEAL)
        logo_ft(im,handle=True); progress(im,i,TOTAL); save(im,i); continue
    if kind=="close":
        topline(im)
        d.text((80,186),"“",font=F(170,"eb"),fill=TEAL)
        f=F(54,"eb"); hh=rich_h(d,CLOSING,f,W-200,72); y=340
        draw_rich(d,0,y,CLOSING,f,W-200,72,center=True); y+=hh+26
        pcirc(im,circ(132),W/2,y+78,rw=6)
        ctext(d,W/2,y+166,f"{NAME} · “{NICK}”",F(32,"eb"),WHITE)
        ctext(d,W/2,y+212,HANDLE,F(27,"sb"),TEAL)
        # convite à interação
        iy=1070
        ctext(d,W/2,iy,"E VOCÊ, COMO SE PREPARA PARA 2027?",F(26,"eb"),WHITE,ls=1)
        ctext(d,W/2,iy+46,"Conte pra gente nos comentários.",F(27,"sb"),TEAL)
        logo_ft(im,handle=True); progress(im,i,TOTAL); save(im,i); continue
    topline(im)
    if kind=="q":
        d.text((80,250),f"PERGUNTA 0{qi+1}",font=F(28,"eb"),fill=TEAL)
        d.rounded_rectangle([80,300,150,306],3,fill=TEAL)
        f=F(62,"eb"); hh=rich_h(d,Q[qi],f,W-180,76)
        y=max(360,(H-hh)//2-50); draw_rich(d,90,y,Q[qi],f,W-180,76,base=WHITE)
    else:
        d.text((80,250),f"RESPOSTA 0{qi+1}",font=F(26,"eb"),fill=TEAL)
        d.text((80,290),f"parte {pi+1} de {len(A[qi])}",font=F(24,"sb"),fill=MUTED)
        f=F(50,"sb"); hh=rich_h(d,A[qi][pi],f,W-180,66)
        y=max(380,(H-hh)//2-30); draw_rich(d,90,y,A[qi][pi],f,W-180,66,base=WHITE)
    logo_ft(im,handle=False); progress(im,i,TOTAL); save(im,i)
print("slides:",TOTAL)
