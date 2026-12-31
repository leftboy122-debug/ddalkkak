# Puts repainted battlefield sprites back behind their old cut-out mask, makes ground swatches tile, cuts film stills.
# usage: cut-more.py nature <sheet> <asset> [height share] | ground <sheet> <asset|-> x4 | film <sheet> <old dir> <name> x9
import sys
import numpy as np
from PIL import Image,ImageFilter
kind,sheet,*rest=sys.argv[1:];a=Image.open(sheet).convert('RGB')
if kind=='nature':
    old=Image.open(rest[2]).convert('RGBA');share=float(rest[1]);w,h=old.size
    new=np.asarray(a.crop((0,0,a.width,round(a.height*share))).resize((w,h),Image.LANCZOS),dtype=np.float32);o=np.asarray(old,dtype=np.float32);al=o[...,3:]/255
    # The sheet was laid on grey: take that grey out again where a sprite is half transparent, and keep shadows black.
    c=(new-150*(1-al))/np.maximum(al,.08);solid=np.clip((al-.55)/.35,0,1);c=np.where(al>.02,c*solid+np.minimum(o[...,:3],c.clip(0,255))*(1-solid),o[...,:3])
    Image.fromarray(np.dstack((c.clip(0,255),o[...,3])).astype(np.uint8),'RGBA').save(rest[0],quality=84,method=5)
elif kind=='ground':
    for i,n in enumerate(rest):
        if n=='-':continue
        s=a.width//2;t=np.asarray(a.crop((i%2*s+8,i//2*s+8,i%2*s+s-8,i//2*s+s-8)).resize((640,640),Image.LANCZOS),dtype=np.float32)
        low=np.asarray(Image.fromarray(t.astype(np.uint8)).filter(ImageFilter.GaussianBlur(90)),dtype=np.float32);t=t-(low-low.mean((0,1)))*.85
        # Fold the outer 128 pixels over the opposite side.
        k=(np.arange(128)/127)[:,None,None];k=k*k*(3-2*k);u=t[:512].copy();u[:128]=t[:128]*k+t[512:]*(1-k);k=k.transpose(1,0,2);v=u[:,:512].copy();v[:,:128]=u[:,:128]*k+u[:,512:]*(1-k)
        Image.fromarray(v.clip(0,255).astype(np.uint8)).save(n,quality=86,method=6)
else:
    cw,ch=a.width/3,a.height/3
    def grad(x):
        e=np.asarray(x.convert('L').resize((480,270),Image.LANCZOS).filter(ImageFilter.GaussianBlur(2)),dtype=np.float32);y,z=np.gradient(e);n=np.hypot(y,z)+2;return np.dstack((y/n,z/n))
    for i,n in enumerate(rest[1:]):
        if n=='-':continue
        old=Image.open(f'{rest[0]}/{n}.webp').convert('RGB');x,y=i%3*cw,i//3*ch;p=a.crop((round(x+4),round(y+3),round(x+cw-4),round(y+ch-3))).resize(old.size,Image.LANCZOS)
        A,B=grad(old),grad(p);fit=(A*B).sum()/np.sqrt((A*A).sum()*(B*B).sum());p.save(f'assets/film/{n}.webp',quality=82,method=6);print(n,round(float(fit),2),end='  ')
        try:
            m=Image.open(f'{rest[0]}/{n}-m.webp').convert('RGB')
            # A still that moved away from its old outlines keeps only the broad sway of the camera.
            if fit<.35:m=m.filter(ImageFilter.GaussianBlur(45));print('(soft)',end=' ')
            m.save(f'assets/film/{n}-m.webp',quality=90,method=6)
        except FileNotFoundError:pass
    print()
