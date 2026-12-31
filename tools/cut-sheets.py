# Cuts a repainted 2x2 scenery sheet (3:2, black bar at the foot) back into its four pictures, nudging each by a few
# pixels to where it fits the old picture best. usage: cut-sheets.py <sheet> <w> <h> <quality> <old>=<new> ...
import sys
import numpy as np
from PIL import Image,ImageFilter
a=Image.open(sys.argv[1]).convert('RGB');w,h,q=map(int,sys.argv[2:5]);cw,ch=a.width/2,a.height*.45
def edge(x):
    e=np.asarray(x.convert('L').resize((800,480),Image.LANCZOS).filter(ImageFilter.GaussianBlur(3)),dtype=np.float32);gy,gx=np.gradient(e);n=np.hypot(gx,gy)+2
    return np.dstack((gx/n,gy/n))[4:-4,4:-4]
for i,p in enumerate(sys.argv[5:]):
    if p=='-':continue
    old,new=p.split('=');x,y=i%2*cw,i//2*ch
    cut=lambda dx,dy:a.crop((round(max(0,x+3)+0),round(y+3),round(x+cw-3),round(y+ch-3))).resize((w,h),Image.LANCZOS,box=(max(0,3+dx),max(0,3+dy),cw-9+min(0,dx),ch-9+min(0,dy)))
    A=edge(Image.open(old).convert('RGB'));E=edge(cut(0,0));best=max(((float((A[8:-8,8:-8]*np.roll(E,(dy,dx),(0,1))[8:-8,8:-8]).sum()),dx,dy) for dx in range(-5,6) for dy in range(-5,6)))
    fit=best[0]/float(np.sqrt((A[8:-8,8:-8]**2).sum()*(E[8:-8,8:-8]**2).sum()))
    out=cut(0,0)
    if best[1] or best[2]:
        k=w/800;out=out.transform((w,h),Image.AFFINE,(1,0,-best[1]*k,0,1,-best[2]*k),Image.BICUBIC);b=int(6*k);out=out.resize((w,h),Image.LANCZOS,box=(max(0,best[1]*k),max(0,best[2]*k),w+min(0,best[1]*k),h+min(0,best[2]*k)))
    out.save(new,quality=q,method=5);print(new.split('/')[-1],best[1:],round(fit,2),end='  ')
print()
