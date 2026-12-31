# Cuts a repainted costume sheet into one picture per suit (front on the left half, back on the right) and lets the
# colours run a little past the outline, so that no grey background shows at the seams.
# usage: cut-suits.py <repainted sheet> <reference sheet> <suit> <suit> ...
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageOps
new=Image.open(sys.argv[1]).convert('RGB').resize((2048,2048),Image.LANCZOS)
old=Image.open(sys.argv[2]).convert('RGB').resize((2048,2048),Image.LANCZOS)
for i,suit in enumerate(sys.argv[3:]):
    x,y=i%2*1024,i//2*1024
    a=np.asarray(new.crop((x,y,x+1024,y+1024)),dtype=np.float32);o=np.asarray(old.crop((x,y,x+1024,y+1024)),dtype=np.float32)
    grey=np.array([138,138,134]);near=Image.fromarray(((np.abs(o-grey).max(2)<=6)*255).astype(np.uint8)).convert('L')
    # Background is the grey that can be reached from the rim; grey cloth inside the outline stays.
    near=ImageOps.expand(near,1,255);ImageDraw.floodfill(near,(0,0),128);body=np.asarray(near)[1:-1,1:-1]!=128
    # Step in from the outline, where the background has mixed with the paint, and grow outward again.
    k=body.copy()
    for _ in range(2):k[1:-1,1:-1]=k[1:-1,1:-1]&k[:-2,1:-1]&k[2:,1:-1]&k[1:-1,:-2]&k[1:-1,2:]
    w=k.astype(np.float32);c=a*w[...,None]
    for _ in range(22):
        s=np.zeros_like(c);n=np.zeros_like(w)
        for dy,dx in ((0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)):s+=np.roll(c,(dy,dx),(0,1));n+=np.roll(w,(dy,dx),(0,1))
        put=(w==0)&(n>0);c[put]=s[put]/n[put][:,None];w[put]=1
    c[w==0]=c[k].mean(0) if k.any() else grey
    Image.fromarray(c.clip(0,255).astype(np.uint8)).resize((896,896),Image.LANCZOS).save(f'assets/suit/{suit}.webp',quality=84,method=6)
