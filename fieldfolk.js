// People and animals of the 3D field, seen from close by: rounded bodies lofted ring by ring, limbs that swing at
// hip, knee and shoulder, robes with folds, faces, hats and loads. One figure is one unit tall and faces +x.
const fieldFolk=(()=>{
  const rgb=h=>[(h>>16)/255,(h>>8&255)/255,(h&255)/255],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(k=>k/l)}
  const SKIN=0xd6a980,HAIR=0x1e1713,WOOD=0x6b4726,IRON=0xb9bfc4,STRAW=0xc6a55f,LAMELLAR=12,THATCH=8,PLANK=3
  // Fewer sides to every limb for people seen from the middle distance.
  let fine=1
  const atDetail=(q,fn)=>{fine=q;try{return fn()}finally{fine=1}}
  function make(scale){
    const pos=[],nor=[],col=[],uvs=[],stuff=[],dim=[],joint=[],idx=[]
    let J=[0,0,0,0]
    const vert=(p,n,c,own,uv,kind,d)=>{pos.push(p[0]*scale,p[1]*scale,p[2]*scale);nor.push(...n);col.push(...c,own);uvs.push(...uv);stuff.push(kind);dim.push(d);joint.push(J[0],J[1]*scale,J[2]*scale,J[3]*scale);return pos.length/3-1}
    const o={
      // Everything drawn inside swings about a pivot: amount, x, y, and the height of a knee if there is one.
      swing(amount,x,y,fn,knee=0){const was=J;J=[amount,x,y,knee];fn();J=was;return o},
      // A smooth skin over rings [x,y,z,depth,width]; folds pinch the cloth, own is how much takes the owner's colour.
      skin(rings,c,{own=0,n=9,kind=0,folds=0,dark=0,side=[0,0,1],uv=1,close=true}={}){
        n=Math.max(4,Math.round(n*fine));if(fine<1&&folds)folds=0;const C=rgb(c),R=rings.map((r,j)=>{const p=r.slice(0,3),d=unit(sub(rings[Math.min(j+1,rings.length-1)].slice(0,3),rings[Math.max(j-1,0)].slice(0,3))),s=unit(sub(side,d.map(k=>k*dot(side,d)))),f=cross(s,d);return Array.from({length:n+1},(_,i)=>{const a=i/n*6.2832,w=folds?1+folds*Math.cos(a*7)*(j/(rings.length-1)):1;return {p:add(add(p,s,Math.cos(a)*r[4]*w),f,Math.sin(a)*r[3]*w),o:add(s.map(k=>k*Math.cos(a)/Math.max(r[4],.004)),f,Math.sin(a)/Math.max(r[3],.004)),dk:folds?.22*(.5-.5*Math.cos(a*7))*(j/(rings.length-1)):0}})})
        const at=R.map((row,j)=>row.map((v,i)=>{const L=row[(i+n-1)%n].p,Q=row[(i+1)%n].p,A=R[Math.max(0,j-1)][i].p,B=R[Math.min(R.length-1,j+1)][i].p;let m=cross(sub(Q,L),sub(B,A));if(Math.hypot(...m)<1e-7)m=v.o;m=unit(m);if(dot(m,v.o)<0)m=m.map(k=>-k);let run=0;for(let k=1;k<=j;k++)run+=Math.hypot(...sub(rings[k].slice(0,3),rings[k-1].slice(0,3)));return vert(v.p,m,C,own,[i/n*uv,run*uv],kind,Math.min(.7,dark+v.dk))}))
        for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++)idx.push(at[j][i],at[j][i+1],at[j+1][i+1],at[j][i],at[j+1][i+1],at[j+1][i])
        if(close)for(const j of [0,R.length-1]){const p=rings[j].slice(0,3),m=unit(sub(p,rings[j?j-1:1].slice(0,3))),k=vert(p,m,C,own,[0,0],kind,dark);for(let i=0;i<n;i++)idx.push(at[j][i],at[j][i+1],k)}
        return o},
      ball:(x,y,z,a,h,b,c,opt={})=>o.skin((fine<1?[-1,-.4,.4,1]:[-1,-.8,-.35,.2,.65,.93,1]).map(t=>[x,y+t*h,z,a*Math.sqrt(Math.max(.0004,1-t*t)),b*Math.sqrt(Math.max(.0004,1-t*t))]),c,{close:false,n:8,...opt}),
      rod:(a,b,r,c,opt={})=>{const flat=Math.abs(unit(sub(b,a))[2])>.8;return o.skin([[...a,r,r],[...b,opt.tip??r,opt.tip??r]],c,{n:6,side:flat?[1,0,0]:[0,0,1],...opt})},
      plate(a,b,c,d,color,own=0,kind=0,dark=0){const m=unit(cross(sub(b,a),sub(d,a))),C=rgb(color),w=Math.hypot(...sub(b,a)),h=Math.hypot(...sub(d,a)),i=vert(a,m,C,own,[0,0],kind,dark);vert(b,m,C,own,[w,0],kind,dark);vert(c,m,C,own,[w,h],kind,dark);vert(d,m,C,own,[0,h],kind,dark);idx.push(i,i+1,i+2,i,i+2,i+3);return o},
      done(){const g=new T.BufferGeometry(),F=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));F('position',pos,3);F('normal',nor,3);F('paint',col,4);F('grain',uvs,2);F('stuff',stuff,1);F('dim',dim,1);F('joint',joint,4);g.setIndex(idx);return g}
    }
    return o
  }
  // ---------- a body ----------
  function head(b,{beard=0,hair='knot',tone=SKIN}={}){
    b.skin([[.005,.83,0,.034,.036],[.008,.875,0,.032,.034]],tone,{n:7,dark:.2})
    b.skin([[.02,.862,0,.022,.024],[.022,.877,0,.047,.043],[.017,.905,0,.061,.052],[.012,.94,0,.064,.056],[.006,.972,0,.055,.05],[.0,.994,0,.018,.018]],tone,{n:10})
    b.skin([[.07,.925,0,.004,.008],[.087,.911,0,.007,.01],[.075,.902,0,.004,.007]],tone,{n:5})
    for(const z of [-.021,.021]){b.plate([.076,.927,z-.009],[.076,.927,z+.009],[.0745,.934,z+.008],[.0745,.934,z-.008],0x18110d);b.plate([.0755,.943,z-.013],[.0755,.943,z+.013],[.074,.948,z+.012],[.074,.948,z-.012],HAIR)}
    b.plate([.074,.888,-.012],[.074,.888,.012],[.0755,.893,.011],[.0755,.893,-.011],0x8c4a3c)
    if(hair!=='none')b.skin([[-.026,.885,0,.045,.05],[-.02,.93,0,.058,.0605],[-.008,.972,0,.064,.058],[-.002,1.0,0,.04,.038],[0,1.008,0,.005,.005]],HAIR,{n:9})
    if(hair==='knot')b.ball(-.012,1.026,0,.02,.026,.02,HAIR,{n:6});if(hair==='bun'){b.ball(-.058,.965,0,.036,.036,.042,HAIR,{n:7});b.rod([-.06,.975,-.066],[-.06,.975,.066],.004,0xd8b14f)}
    if(beard){b.skin([[.062,.882,0,.01,.026],[.066,.862,0,.015,.022],[.064,.838-beard,0,.004,.006]],beard>.05?0xa49c90:HAIR,{n:6})}
    for(const z of [-1,1])b.ball(.006,.919,z*.057,.011,.016,.006,tone,{n:5})
  }
  const leg=(b,z,amount,c,boot=0x2a1f17,wide=1)=>b.swing(amount,0,.5,()=>{b.skin([[0,.52,z,.052*wide,.05*wide],[.003,.4,z,.05*wide,.047*wide],[.008,.285,z,.041*wide,.039*wide],[-.004,.2,z,.04*wide,.036*wide],[-.004,.1,z,.03,.028]],c,{n:8});b.skin([[-.004,.16,z,.034,.032],[-.002,.07,z,.03,.028],[.006,.035,z,.036,.03]],boot,{n:8});b.skin([[-.032,.018,z,.016,.022],[.0,.022,z,.022,.028],[.045,.017,z,.016,.026],[.078,.011,z,.007,.015]],boot,{n:7,side:[0,0,1]})},.285)
  // Arms hang and swing, or are held where the hands are told to be.
  function arm(b,z,c,{own=.9,hand,amount=0,wide=1,cuff=0}={}){
    const s=[0,.795,z*.128],h=hand||[.03,.475,z*.175],mid=[(s[0]+h[0])/2-.035,(s[1]+h[1])/2-.028,(s[2]+h[2])/2+z*.022]
    b.swing(amount,0,.79,()=>{b.skin([[...add(s,[0,.018,-z*.02]),.03,.03],[...s,.048*wide,.045*wide],[...mid,.042*wide,.04*wide],[...add(mid,sub(h,mid),.82),(cuff?.058:.033)*wide,(cuff?.05:.03)*wide]],c,{own,n:8,close:true});b.skin([[...add(mid,sub(h,mid),.78),.02,.019],[...add(mid,sub(h,mid),.98),.022,.018],[...add(mid,sub(h,mid),1.14),.012,.011]],SKIN,{n:6})})
  }
  const torso=(b,c,{own=.9,hem=.36,flare=1,belt=0x4a2f1c,folds=.05,back=0}={})=>{
    b.skin([[.0,.835,0,.036,.045],[.0,.815,0,.056,.1],[.002,.785,0,.074,.13],[.006,.72,0,.084,.128],[.004,.645,0,.077,.115],[.002,.585,0,.074,.11]],c,{own,n:11})
    b.skin([[.002,.59,0,.077,.113],[.002,.52,0,.09*flare,.122*flare],[.002,(hem+.5)/2,0,.1*flare,.13*flare],[.0,hem,0,.112*flare,.14*flare]],c,{own,n:15,folds,dark:.04})
    b.skin([[.003,.605,0,.081,.117],[.002,.572,0,.082,.118]],belt,{n:11});
    // The crossed collar.
    b.plate([.052,.83,-.05],[.05,.83,-.028],[.094,.665,.052],[.092,.655,.03],0xe6dcc4).plate([.05,.83,.05],[.052,.83,.028],[.09,.72,-.01],[.088,.735,.012],0xe6dcc4);void back
  }
  // ---------- people of the road ----------
  const H=.128
  const folk={
    // A farmer under a wide straw hat, two baskets swaying from a shoulder pole.
    농부(){const b=make(H);leg(b,.055,.5,0x857552,0x8a7146);leg(b,-.055,-.5,0x857552,0x8a7146);torso(b,0x888888,{hem:.4,own:.9});head(b,{beard:.004,hair:'none'});b.skin([[0,.955,0,.17,.17],[0,.975,0,.165,.165],[0,1.03,0,.085,.085],[0,1.085,0,.006,.006]],STRAW,{n:14,kind:THATCH,uv:.5,close:false}).skin([[0,.957,0,.165,.165],[0,.97,0,.05,.05]],0x7c6334,{n:14,dark:.4});arm(b,1,0x888888,{hand:[.13,.83,.13]});arm(b,-1,0x888888,{amount:.45})
      b.rod([.36,.838,.105],[-.36,.838,.105],.011,WOOD,{side:[0,0,1]});for(const x of [.33,-.33]){for(const [a,c] of [[.05,0],[-.05,0],[0,.05],[0,-.05]])b.rod([x,.835,.105],[x+a,.42,.105+c],.0035,0x8a7146);b.skin([[x,.27,.105,.055,.055],[x,.31,.105,.078,.078],[x,.41,.105,.092,.092],[x,.42,.105,.086,.086]],0xa27d45,{n:10,kind:THATCH,uv:.4});b.ball(x,.42,.105,.075,.045,.075,x>0?0x6f8b3d:0xc48a3a,{n:9})}return b.done()},
    // A merchant with a bundle on his back and a staff.
    상인(){const b=make(H);leg(b,.05,.34,0x4e463a);leg(b,-.05,-.34,0x4e463a);torso(b,0x888888,{hem:.17,flare:1.05,own:1,belt:0x2e2620,folds:.07});head(b,{beard:.02});b.skin([[-.004,.955,0,.071,.064],[-.006,1.0,0,.072,.066],[-.012,1.05,0,.056,.055],[-.016,1.062,0,.01,.01]],0x24211f,{n:10}).skin([[-.004,.952,0,.077,.07],[-.004,.968,0,.077,.07]],0x3a3430,{n:10});arm(b,1,0x888888,{hand:[.17,.6,.17],own:1,cuff:1});arm(b,-1,0x888888,{amount:.34,own:1,cuff:1});b.swing(.12,.17,.6,()=>b.rod([.17,.0,.18],[.175,1.02,.18],.011,WOOD))
      b.skin([[-.13,.5,0,.045,.075],[-.15,.56,0,.09,.14],[-.155,.67,0,.1,.155],[-.14,.77,0,.075,.125],[-.12,.81,0,.02,.04]],0xb99a68,{n:10,folds:.03});b.rod([-.2,.84,-.13],[-.2,.84,.13],.028,0x7a5b48);for(const z of [-.06,.06])b.skin([[.082,.66,z,.006,.012],[.07,.79,z,.006,.012],[-.02,.842,z,.006,.012],[-.11,.76,z,.006,.012]],0x5d4126,{n:5});return b.done()},
    // A woman in a long skirt, a basket on her arm.
    여인(){const b=make(H*.95);leg(b,.04,.24,0xe0d6c0,0x7c3f45);leg(b,-.04,-.24,0xe0d6c0,0x7c3f45);b.skin([[0,.83,0,.034,.04],[0,.81,0,.05,.088],[.004,.76,0,.066,.105],[.012,.71,0,.075,.1],[.004,.64,0,.058,.085]],0xd8c9a8,{n:11,own:.15});b.skin([[.004,.665,0,.062,.09],[.0,.6,0,.08,.105],[-.006,.4,0,.115,.135],[-.012,.2,0,.145,.16],[-.016,.055,0,.165,.178]],0x888888,{own:1,n:18,folds:.075});b.skin([[.004,.675,0,.066,.094],[.004,.645,0,.067,.095]],0xb5483a,{n:11});b.plate([.066,.65,.0],[.066,.65,.03],[.115,.36,.035],[.115,.36,.01],0xb5483a)
      head(b,{hair:'bun',tone:0xe3bb95});b.plate([.05,.828,-.04],[.05,.828,-.022],[.083,.7,.03],[.08,.7,.012],0xb5483a);arm(b,1,0xd8c9a8,{hand:[.12,.6,.12],own:.15,cuff:1});arm(b,-1,0xd8c9a8,{amount:.24,own:.15,cuff:1});b.skin([[.12,.47,.16,.05,.06],[.12,.51,.16,.075,.09],[.12,.57,.16,.082,.1]],0xa27d45,{n:10,kind:THATCH,uv:.4});for(const [x,z,c] of [[.09,.13,0xb8452e],[.14,.18,0x7c9440],[.15,.12,0xd19a3c],[.09,.2,0x7c9440]])b.ball(x,.585,z,.035,.03,.035,c,{n:6});b.skin([[.12,.57,.068,.006,.006],[.12,.68,.1,.006,.006],[.12,.71,.16,.006,.006],[.12,.68,.22,.006,.006],[.12,.57,.252,.006,.006]],WOOD,{n:5,side:[1,0,0]});return b.done()},
    // An old scholar, white-bearded, leaning on a cane.
    선비(){const b=make(H*.97);leg(b,.045,.2,0xd9d0bc);leg(b,-.045,-.2,0xd9d0bc);torso(b,0xcfc6b2,{hem:.1,flare:1.12,own:.55,belt:0x3a4a5a,folds:.08});head(b,{beard:.09,hair:'knot'});b.skin([[-.006,.965,0,.069,.063],[-.01,1.03,0,.063,.054],[-.03,1.1,0,.05,.05],[-.034,1.105,0,.01,.01]],0x2b2a2c,{n:8});arm(b,1,0xcfc6b2,{hand:[.16,.53,.14],own:.55,cuff:1,wide:1.15});arm(b,-1,0xcfc6b2,{hand:[-.06,.56,-.09],own:.55,cuff:1,wide:1.15});b.swing(.14,.16,.53,()=>b.skin([[.165,.0,.15,.009,.009],[.165,.54,.15,.011,.011],[.15,.6,.15,.013,.013],[.12,.61,.15,.01,.01]],WOOD,{n:6}));return b.done()}
  }
  // ---------- soldiers ----------
  const SH=.152
  function warrior(b,{shield=false,plume=0xb5321f,ride=false,hands=[[.13,.62,.14],[.1,.6,-.15]]}={}){
    if(!ride){leg(b,.062,.55,0x4d4334,0x231a14,1.1);leg(b,-.062,-.55,0x4d4334,0x231a14,1.1);for(const [z,k] of [[.062,.55],[-.062,-.55]])b.swing(k,0,.5,()=>b.skin([[.02,.27,z,.035,.036],[.014,.19,z,.036,.036],[.008,.12,z,.03,.031]],0x6b6257,{n:7,kind:LAMELLAR}),.285)}
    // Tunic beneath, scales above, tassets that fall over the thighs.
    b.skin([[0,.6,0,.085,.12],[0,.5,0,.105,.138],[0,.395,0,.118,.15]],0x888888,{own:1,n:14,folds:.06});b.skin([[0,.832,0,.044,.055],[0,.812,0,.064,.112],[.003,.77,0,.088,.142],[.008,.7,0,.098,.142],[.005,.63,0,.09,.127],[.003,.575,0,.088,.124]],0x6d6a66,{own:.3,n:12,kind:LAMELLAR,uv:1})
    b.skin([[.003,.6,0,.094,.13],[.003,.57,0,.095,.131]],0x4a2f1c,{n:12});for(const z of [-1,1]){b.skin([[.0,.575,z*.1,.075,.03],[.0,.5,z*.122,.085,.027],[.0,.425,z*.135,.088,.022]],0x6d6a66,{own:.3,n:8,kind:LAMELLAR});b.skin([[0,.845,z*.105,.035,.025],[0,.82,z*.15,.062,.036],[0,.755,z*.176,.064,.026],[0,.715,z*.182,.058,.018]],0x6d6a66,{own:.45,n:8,kind:LAMELLAR})}
    head(b,{hair:'none',beard:.006});b.skin([[-.03,.862,0,.052,.068],[-.022,.9,0,.063,.069],[-.008,.945,0,.077,.069]],0x5c5a58,{n:10,own:.2,kind:LAMELLAR,close:false}).skin([[.0,.944,0,.083,.074],[.0,.96,0,.083,.074],[-.003,1.0,0,.07,.063],[-.005,1.035,0,.035,.032],[-.005,1.05,0,.008,.008]],0x77736d,{n:11,own:.18});b.rod([-.005,1.045,0],[-.005,1.085,0],.007,0xd8b14f).skin([[-.005,1.08,0,.006,.006],[-.02,1.115,0,.02,.02],[-.055,1.11,0,.02,.018],[-.085,1.06,0,.005,.005]],plume,{n:6,own:.6})
    arm(b,1,0x888888,{own:1,hand:hands[0],wide:1.05});arm(b,-1,0x888888,{own:1,hand:hands[1],wide:1.05});for(const [z,h] of [[1,hands[0]],[-1,hands[1]]]){const s=[0,.795,z*.128],m=[(s[0]+h[0])/2-.035,(s[1]+h[1])/2-.028,(s[2]+h[2])/2+z*.022];b.skin([[...add(m,sub(h,m),.3),.041,.039],[...add(m,sub(h,m),.86),.034,.031]],0x5a4632,{n:7})}void shield
  }
  const blade=(b,x,y,z,s,wide=.02)=>b.skin([[x,y,z,.009,.009],[x+.01*s,y+.03*s,z,.022,.006],[x+.015*s,y+.075*s,z,wide,.005],[x+.02*s,y+.15*s,z,.002,.001]],IRON,{n:6})
  const army={
    창(){const b=make(SH);warrior(b);b.rod([.02,.1,.15],[.3,1.45,.13],.0115,WOOD);blade(b,.3,1.45,.13,1,.018);b.skin([[.29,1.4,.13,.02,.02],[.3,1.445,.13,.012,.012]],0xb5321f,{n:7,own:.5});return b.done()},
    극(){const b=make(SH);warrior(b,{hands:[[.15,.6,.12],[.165,.63,-.185]]});b.rod([.17,.08,-.2],[.19,1.28,-.19],.0115,WOOD);blade(b,.19,1.28,-.19,1,.018);b.plate([.2,1.2,-.19],[.29,1.165,-.19],[.3,1.265,-.19],[.2,1.245,-.19],IRON).plate([.18,1.215,-.19],[.1,1.2,-.19],[.12,1.235,-.19],[.18,1.24,-.19],IRON)
      // A tall shield on the other arm.
      const P=(u,v)=>[.2-.045*u*u,.34+v*.44+.03*(1-u*u)*(v>.5?1:-1),.13+u*.135];for(let i=0;i<4;i++)for(let j=0;j<3;j++){const u=-1+i/2,w=u+.5,v=j/3,q=v+1/3;b.plate(P(u,v),P(w,v),P(w,q),P(u,q),0x7a3a26,.75,PLANK)}b.ball(.212,.56,.13,.02,.035,.035,0xc49a48,{n:7});return b.done()},
    노(){const b=make(SH);warrior(b,{hands:[[.2,.67,.06],[.13,.65,-.07]],plume:0x3a3a3a});b.rod([.04,.685,0],[.34,.7,0],.016,WOOD,{side:[0,1,0]});b.skin([[.24,.7,-.2,.008,.008],[.31,.702,-.1,.012,.012],[.325,.703,0,.013,.013],[.31,.702,.1,.012,.012],[.24,.7,.2,.008,.008]],0x3b2814,{n:6,side:[1,0,0]});for(const z of [-.2,.2])b.rod([.24,.7,z],[.12,.7,0],.0025,0xe8dfc8);b.rod([.1,.712,0],[.38,.716,0],.004,0xd9cba4,{side:[0,1,0]});b.rod([-.11,.52,-.05],[-.14,.86,-.09],.036,0x6b4726,{side:[0,0,1]});for(let i=0;i<5;i++)b.rod([-.14,.86,-.09+(i-2)*.012],[-.15,.93,-.092+(i-2)*.014],.005,0xe3dac4);return b.done()}
  }
  // ---------- beasts ----------
  const paw=(b,x,z,top,amount,c,hoof,s=1)=>b.swing(amount,x,top,()=>{b.skin([[x,top+.06,z,.075*s,.05*s],[x-.004,top-.06,z,.058*s,.04*s],[x+.006,top*.52,z,.033*s,.028*s],[x-.004,top*.47,z,.032*s,.027*s],[x-.008,.1,z,.022*s,.02*s],[x,.05,z,.027*s,.024*s]],c,{n:7});b.skin([[x,.06,z,.026*s,.024*s],[x+.012,.0,z,.038*s,.032*s]],hoof,{n:7})},top*.5)
  function horse(b,c,{mane=0x17100b,cloth=true}={}){
    b.skin([[-.46,.77,0,.03,.03],[-.43,.76,0,.125,.1],[-.33,.76,0,.165,.135],[-.18,.75,0,.158,.135],[0,.735,0,.152,.135],[.17,.745,0,.165,.128],[.31,.775,0,.155,.11],[.39,.79,0,.08,.06]],c,{n:12})
    b.skin([[.27,.82,0,.135,.075],[.37,.95,0,.105,.06],[.46,1.09,0,.08,.048],[.52,1.18,0,.065,.044]],c,{n:9});b.skin([[.46,1.2,0,.045,.04],[.53,1.2,0,.07,.05],[.62,1.13,0,.055,.041],[.71,1.05,0,.038,.032],[.75,1.015,0,.034,.029],[.765,1.0,0,.012,.012]],c,{n:9})
    for(const z of [-.03,.03])b.skin([[.475,1.25,z,.018,.012],[.48,1.31,z*1.15,.002,.002]],c,{n:5}),b.ball(.585,1.175,z*1.42,.011,.011,.005,0x0c0806,{n:5})
    b.skin([[.49,1.27,0,.03,.014],[.41,1.18,0,.045,.016],[.32,1.04,0,.05,.016],[.23,.92,0,.02,.01]],mane,{n:6});b.swing(.1,-.45,.82,()=>b.skin([[-.44,.83,0,.03,.03],[-.52,.78,0,.045,.04],[-.56,.6,0,.05,.045],[-.55,.38,0,.01,.01]],mane,{n:7}))
    paw(b,.27,.075,.62,.55,c,0x1a130e);paw(b,.27,-.075,.62,-.55,c,0x1a130e);paw(b,-.33,.08,.64,-.55,c,0x1a130e,1.12);paw(b,-.33,-.08,.64,.55,c,0x1a130e,1.12)
    if(cloth){b.skin([[-.2,.755,0,.166,.143],[.0,.745,0,.163,.145],[.14,.755,0,.172,.139]],0x888888,{own:.9,n:12});b.skin([[-.12,.9,0,.025,.06],[-.04,.905,0,.03,.075],[.06,.91,0,.035,.07]],0x4a2d1a,{n:8});for(const z of [-1,1])b.skin([[.62,1.1,z*.043,.004,.004],[.4,1.0,z*.075,.004,.004],[.14,.99,z*.04,.004,.004]],0x2b1b10,{n:4});b.skin([[.655,1.05,0,.052,.043],[.675,1.03,0,.05,.041]],0x2b1b10,{n:8})}
  }
  function seated(b,y,fn){// Build a rider in place by lifting every point drawn meanwhile.
    const s=b.skin,p=b.plate,w=b.swing;b.skin=(r,...a)=>{s(r.map(q=>[q[0]-.02,q[1]+y,q[2],q[3],q[4]]),...a);return b};b.plate=(...a)=>{p(...a.slice(0,4).map(q=>[q[0]-.02,q[1]+y,q[2]]),...a.slice(4));return b};b.swing=(a,x,v,f)=>{f();return b};fn();b.skin=s;b.plate=p;b.swing=w}
  const mount=b=>{for(const z of [-1,1])b.skin([[-.02,.95,z*.08,.06,.055],[.09,.86,z*.17,.052,.048],[.1,.72,z*.185,.042,.038],[.07,.58,z*.18,.034,.03]],0x4d4334,{n:8}).skin([[.07,.6,z*.18,.036,.032],[.05,.53,z*.18,.03,.028],[.13,.505,z*.18,.012,.02]],0x231a14,{n:7})}
  army.기=()=>{const b=make(SH*.93);horse(b,0x5a3822);mount(b);seated(b,.42,()=>warrior(b,{ride:true,hands:[[.17,.62,.13],[.2,.6,-.07]]}));b.rod([-.35,.86,.17],[.78,1.2,.14],.012,WOOD,{side:[0,1,0]});b.skin([[.78,1.2,.14,.01,.01],[.83,1.215,.14,.022,.007],[.94,1.248,.14,.001,.001]],IRON,{n:6,side:[0,1,0]});b.skin([[.72,1.18,.14,.024,.024],[.79,1.202,.14,.01,.01]],0xb5321f,{n:7,own:.5,side:[0,1,0]});return b.done()}
  // A traveller of rank on horseback, cloak behind.
  folk.기수=()=>{const b=make(H*.98);horse(b,0x7a5638,{mane:0x2b1b10});mount(b);seated(b,.42,()=>{b.skin([[.0,.835,0,.036,.045],[.0,.815,0,.056,.1],[.002,.785,0,.074,.13],[.006,.72,0,.084,.128],[.004,.6,0,.08,.115],[.01,.5,0,.115,.15]],0x888888,{own:1,n:12});b.skin([[.003,.62,0,.085,.12],[.002,.585,0,.09,.124]],0x3a2a1c,{n:10});head(b,{beard:.02});b.skin([[-.005,.96,0,.069,.063],[-.008,1.02,0,.06,.052],[-.012,1.055,0,.03,.03]],0x24211f,{n:9});arm(b,1,0x888888,{own:1,hand:[.2,.6,.06],cuff:1});arm(b,-1,0x888888,{own:1,hand:[.2,.6,-.06],cuff:1});b.skin([[-.045,.83,0,.012,.1],[-.1,.72,0,.012,.15],[-.17,.52,0,.012,.18],[-.22,.33,0,.012,.19]],0x5c2e28,{n:12,folds:.05,own:.3})});return b.done()}
  const wheel=(b,x,y,z,r,c=WOOD)=>b.swing(90,x,y,()=>{const n=16;for(let i=0;i<n;i++){const a=i/n*6.2832,e=(i+1)/n*6.2832,P=(q,k,w)=>[x+Math.cos(q)*k,y+Math.sin(q)*k,z+w],w=.022;b.plate(P(a,r,-w),P(a,r,w),P(e,r,w),P(e,r,-w),0x3a2614);for(const s of [-w,w])b.plate(P(a,r*.84,s),P(a,r,s),P(e,r,s),P(e,r*.84,s),c);b.plate(P(a,r*.84,w),P(a,r*.84,-w),P(e,r*.84,-w),P(e,r*.84,w),0x4a3119)}for(let i=0;i<8;i++){const a=i/8*6.2832;b.rod([x,y,z],[x+Math.cos(a)*r*.88,y+Math.sin(a)*r*.88,z],.012,c)}b.rod([x,y,z-.045],[x,y,z+.045],.034,0x3a2614)})
  // An ox before a two-wheeled cart of grain, its driver on the boards.
  folk.수레=()=>{const b=make(H*.92),ox=0x8a6a48
    b.skin([[.32,.68,0,.03,.03],[.35,.67,0,.15,.12],[.5,.65,0,.19,.165],[.72,.65,0,.195,.17],[.92,.69,0,.2,.15],[1.05,.7,0,.15,.105],[1.12,.71,0,.05,.04]],ox,{n:12});b.skin([[1.0,.76,0,.12,.075],[1.12,.8,0,.095,.065],[1.2,.82,0,.075,.06]],ox,{n:8});b.skin([[1.15,.86,0,.05,.05],[1.22,.84,0,.075,.066],[1.32,.74,0,.057,.052],[1.4,.66,0,.05,.05],[1.425,.645,0,.02,.02]],ox,{n:9});b.ball(1.415,.655,0,.022,.035,.045,0x3a2a20,{n:7})
    for(const z of [-1,1]){b.skin([[1.17,.905,z*.045,.018,.018],[1.18,.94,z*.12,.016,.016],[1.2,1.03,z*.15,.004,.004]],0xd9cfb8,{n:6,side:[1,0,0]});b.skin([[1.15,.86,z*.065,.02,.012],[1.13,.85,z*.14,.012,.02],[1.12,.835,z*.165,.002,.002]],ox,{n:5,side:[1,0,0]});b.ball(1.262,.825,z*.062,.01,.011,.006,0x0c0806,{n:5});paw(b,.92,z*.09,.53,z*.4,ox,0x2a2019,1.1);paw(b,.45,z*.095,.53,-z*.4,ox,0x2a2019,1.15);b.rod([.98,.72,z*.2],[-.5,.62,z*.2],.017,WOOD,{side:[0,1,0]});wheel(b,-.3,.36,z*.33,.36)}
    b.swing(.1,.33,.72,()=>b.skin([[.33,.74,0,.014,.014],[.29,.6,0,.012,.012],[.28,.4,0,.02,.02],[.28,.34,0,.004,.004]],ox,{n:6}));b.skin([[1.0,.93,-.17,.024,.024],[1.0,.95,0,.027,.027],[1.0,.93,.17,.024,.024]],WOOD,{n:6,side:[1,0,0]});b.rod([-.3,.36,-.34],[-.3,.36,.34],.024,0x3a2614)
    const box=(x0,x1,y0,y1,z0,z1,c)=>{b.plate([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],c,0,PLANK).plate([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],c,0,PLANK).plate([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],c,0,PLANK).plate([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],c,0,PLANK).plate([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],c,0,PLANK)}
    box(-.72,.2,.6,.645,-.27,.27,0x8a6238);for(const z of [-.27,.255])box(-.72,.02,.645,.8,z,z+.015,0x7a5430);box(-.72,-.705,.645,.8,-.27,.27,0x7a5430);for(const z of [-.265,.265])for(const x of [-.7,-.46,-.22,.0])b.rod([x,.6,z],[x,.86,z],.014,WOOD)
    for(const [x,y,z,s] of [[-.56,.75,-.12,1],[-.56,.75,.12,1],[-.3,.75,-.12,1],[-.3,.75,.13,1],[-.08,.74,-.13,.9],[-.43,.93,0,1],[-.2,.92,.02,.92]])b.skin([[x,y-.1*s,z,.075*s,.07*s],[x,y-.05*s,z,.12*s,.11*s],[x,y+.04*s,z,.115*s,.105*s],[x,y+.1*s,z,.06*s,.055*s],[x,y+.125*s,z,.028*s,.028*s],[x,y+.16*s,z,.045*s,.045*s]],0xcdb583,{n:9,folds:.03})
    seated(b,.16,()=>{const X=.13;const sk=b.skin,pl=b.plate;b.skin=(r,...a)=>sk(r.map(q=>[q[0]+X,q[1],q[2],q[3],q[4]]),...a);b.plate=(...a)=>pl(...a.slice(0,4).map(q=>[q[0]+X,q[1],q[2]]),...a.slice(4));torso(b,0x888888,{hem:.47,own:.95});head(b,{beard:.01,hair:'none'});b.skin([[0,.955,0,.16,.16],[0,.975,0,.155,.155],[0,1.03,0,.08,.08],[0,1.08,0,.006,.006]],STRAW,{n:13,kind:THATCH,uv:.5});arm(b,1,0x888888,{hand:[.2,.62,.07]});arm(b,-1,0x888888,{hand:[.22,.6,-.06]});for(const z of [-1,1])b.skin([[.0,.52,z*.06,.055,.05],[.15,.51,z*.07,.045,.042],[.18,.38,z*.07,.035,.033],[.17,.28,z*.07,.028,.026]],0x6d6046,{n:7}).skin([[.17,.29,z*.07,.028,.026],[.18,.25,z*.07,.026,.026],[.24,.24,z*.07,.01,.016]],0x3a2a1c,{n:6});b.skin=sk;b.plate=pl});b.rod([.32,.78,.07],[.72,1.12,.1],.006,WOOD);return b.done()}
  // ---------- how limbs move in the shader ----------
  // joint: amount, pivot x, pivot y, knee height. Ninety means a wheel.
  const vertHead='attribute vec4 joint;',vertBody=`if(joint.x!=0.){float s_=sin(t),a_=joint.x>50.?-uTime*2.6*go:joint.x*s_*go;if(joint.w>0.&&joint.w<.5&&p.y<joint.w){float k_=-max(0.,cos(t)*sign(joint.x))*.95*go;float c0=cos(k_),s0=sin(k_);vec2 q0=p.xy-vec2(joint.y,joint.w);p.xy=vec2(joint.y,joint.w)+vec2(q0.x*c0-q0.y*s0,q0.x*s0+q0.y*c0);}
      float c1=cos(a_),s1=sin(a_);vec2 q1=p.xy-joint.yz;p.xy=joint.yz+vec2(q1.x*c1-q1.y*s1,q1.x*s1+q1.y*c1);n.xy=vec2(n.x*c1-n.y*s1,n.x*s1+n.y*c1);}`
  return {folk,army,atDetail,vertHead,vertBody}
})()
