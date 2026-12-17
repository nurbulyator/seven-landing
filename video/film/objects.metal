// Signed distance and material index for each shot, in local model space.
float2 nearer(float2 a,float2 b){return a.x<b.x?a:b;}
float2 shape(float3 p,Shot s,Tex art){
    float t=s.t;
    if(s.id==1){
        float d=art.sample(smp,p.xy*float2(.5,-.5)+.5).g;
        float pitch=.079+(.135+.04*cos(3*t))*(1-smoothstep(0.,1.48,t))+.035*smoothstep(3.1,4.,t);
        float layer=clamp(round(p.z/pitch),-3.,3.);
        return float2(extrude(d,p.z-layer*pitch,.036,.009),layer);
    }
    if(s.id==2 || s.id==3){
        float2 best=1e3;
        float3 base=p;
        for(int k=-1;k<=1;k++){
        float i=float(k);
        p=base;
        p.x-=i*.71;
        p.z+=abs(i)*.34;
        float h=.98-abs(i)*.17+i*.09;
        p.y+=.98-h;
        float row=clamp(round(p.y/.157),-4.-step(.9,h),4.+step(.9,h));
        float lift=s.id==3?1-smoothstep(0.,1.65,t+.2-i*.18):0.;
        float3 q=float3(p.x,p.y-row*.157,p.z-.385-lift*(.18+.14*sin(row*7+i)));
        float2 frame=float2(cuboid(p,float3(.344,h,.39),.023),10.);
        float face=cuboid(q,float3(.304,.074,.046),.008);
        float2 drive=float2(cuboid(float3(q.x-.082*clamp(round(q.x/.082),-3.,3.),q.y,q.z-.047),float3(.039,.055,.01),.005),12.);
        best=nearer(best,nearer(frame,nearer(float2(face,11.),drive)));
        }
        return best;
    }
    if(s.id==5){
        // Three separately machined sectors of a radial chart.
        float r=length(p.xy),a=atan2(p.y,p.x);
        float2 best=1e3;
        float start=-pi;
        for(int i=0;i<3;i++){
            float arc=i==0?2.96:(i==1?2.07:tau-5.03);
            float2 u=rot(p.xy,-start-arc*.5);
            float cut=abs(u.y)*cos(arc*.5)-u.x*sin(arc*.5);
            float h=(i==0?.195:(i==1?.115:.065))*(.16+.84*smoothstep(.12,.98,t-.12*i))+.025*sin(t*2.5+i);
            float d=max(abs(r-.605)-.246,cut+.013);
            best=nearer(best,float2(extrude(d,p.z-h,h+.036,.023),20.+i));
            start+=arc;
        }
        float stepA=tau/96;
        float j=round(a/stepA);
        float2 u=rot(p.xy,-j*stepA);
        float height=.035+.16*sq(.5+.5*sin(j*.29+t*2.4))+.07*hash(j);
        best=nearer(best,float2(cuboid(float3(u-float2(1.,0.),p.z-height),float3(.046,.016,height),.008),23));
        best=nearer(best,float2(extrude(r-.302,p.z-.055,.125,.022),24.));
        return nearer(best,float2(extrude(r-1.102,p.z+.116,.081,.027),25.));
    }
    if(s.id==7){
        float r=length(p.xy);
        float2 best=float2(extrude(r-.678,p.z,.189,.066),30);
        best=nearer(best,float2(extrude(abs(r-.795)-.093,p.z-.008,.17,.023),31));
        float a=atan2(p.y,p.x);
        float j=round(a*64./tau);
        float2 u=rot(p.xy,-j*tau/64.);
        best=nearer(best,float2(cuboid(float3(u-float2(.983,0),p.z+.01),float3(.073,.034,.115),.009),32));
        best=nearer(best,float2(extrude(abs(r-1.106)-.034,p.z,.126,.014),33));
        // Retracting locking bolts.
        float spin=1.04*(1-smoothstep(.05,1.55,t))-.14*t;
        u=rot(p.xy,spin-round((a+spin)*8./tau)*tau/8.);
        best=nearer(best,float2(cuboid(float3(u-float2(.813+.21*(1-smoothstep(.85,1.54,t)),0),p.z-.169),float3(.163,.062,.062),.02),34));
        float3 q=p;
        q.z-=.23;
        best=nearer(best,float2(cuboid(q+float3(0,.128,0),float3(.298,.224,.082),.048),35));
        q.y-=.157+.13*(1-smoothstep(.45,1.03,t));
        float shackle=length(float2(length(float2(q.x,max(q.y,0.)))-.179,q.z))-.046;
        return nearer(best,float2(max(shackle,-q.y-.24),36));
    }
    float d=art.sample(smp,p.xy*float2(.5,-.5)+.5).r;
    return float2(extrude(d,p.z,.062,.007),40);
}

Camera position(float2 p,Shot s){
    float t=s.t;
    float rush=exp(-2.8*t);
    float end=pow(saturate((t-s.duration+.62)/.62),3.0);
    float2 v=p-(s.vertical?float2(0,-.106):float2(s.id==5||s.id==7?-.41:.395,0));
    float z=s.vertical?1.855:1.;
    v*=1.-.28*end;
    if(s.id==3) v.x-=s.vertical?0.:.037;
    if(s.id==1)
        return camera(v,2.23*z*(1-.61*rush-.12*end),5.,-.65+.21*t-1.2*rush,.32-.07*t,-.31+.09*t+.74*rush,float3(-.1,.04,0));
    if(s.id==2)
        return camera(p,.41+.26*t,1.19,-.97+.47*t,.24,-.28+.23*t,float3(-.19+.25*t,.21-.24*t,.44));
    if(s.id==3)
        return camera(v,3.23*z*(1-.31*rush-.26*end)-.12*t,6.,-.83+.135*t,.45-.078*t,-.11*rush,float3(-.06,-.067,0));
    if(s.id==5)
        return camera(v,3.1*z*(1-.43*rush-.16*end)-.11*t,5.,-.77+.21*t,.8-.058*t,1.68*rush-.69*t,float3(0,0,.14));
    if(s.id==7)
        return camera(v,3.21*z*(1-.62*rush-.26*end)-.06*t,5.,1.2*rush+.57-.16*t,.25-.12*t,-.77*rush+.12-.04*t,float3(0,0,.08));
    return camera(v,2.12*z*(1-.61*rush-.16*end)-.03*t,5.,.21-.06*t,.83-.11*t,-.26+.069*t);
}

float3 server(float3 p,float3 n,float3 rd,float mat,Shot s,Tex art){
    float i=clamp(round(p.x/.71),-1.,1.);
    float3 q=p-float3(i*.71,-abs(i)*.17+i*.09,-abs(i)*.34);
    float row=round(q.y/.157);
    float3 c=0;
    float2 uv=float2(q.x,q.y-row*.157);
    float3 dark=float3(.075,.115,.14);
    if(mat==10.){
        c=steel;
        if(abs(n.x)>.85){
            float2 b=q.zy;
            c*=.89+.13*strip(abs(b.x)-.338,.003,.002);
            c*=1-.78*strip(abs(b.x)-.323,.002,.003);
            float logo=art.sample(smp,(b-float2(.0,.32))*float2(1.25,-1.25)+.5).g;
            c=mix(c,turquoise,1-smoothstep(0.,.007,logo));
            if(abs(b.x)<.26 && abs(b.y+.43)<.183)
                c*=1-.9*strip(fold(b,.027).x,.007,.003);
        }
        if(n.z>.8){
            c=mix(dark,c,step(.307,abs(q.x)));
            if(abs(abs(q.x)-.326)<.005) c=turquoise*1.65;
            float h=.98-abs(i)*.17+i*.09;
            if(abs(q.y)>.86-.157*step(h,.9) && abs(q.x)<.3 && abs(q.y)<h-.04)
                c=dark+steel*.34*smoothstep(.006,.009,length(fold(q.xy,.022)));
        }
    }else if(mat==11.){
        c=dark*1.35;
        c+=steel*.27*strip(abs(uv.y)-.065,.001,.003);
    }else{
        float col=round(uv.x/.082);
        uv.x-=col*.082;
        c=mix(dark,steel*.65,step(-.031,uv.y));
        float vent=box(uv-float2(0,.013),float2(.029,.033),.006);
        if(vent<0.) c=dark*(.28+1.5*smoothstep(.004,.006,length(fold(uv,.013))));
        if(n.z>.88){
            float lit=step(hash(row*11+col+i*71),.72+.19*sin(col*4+row+s.t*7));
            float led=length((uv+float2(.021,.042))*float2(.58,1));
            float3 tint=hash(row*11+col)>.87?gold:turquoise;
            c+=lit*tint*(3.*strip(led,.004,.002)+.64*gauss(led*62));
            c+=.22*strip(uv.x-.016,.012,.002)*strip(uv.y+.042,.002,.001);
        }
    }
    return lacquer(c,n,rd,.56+s.t*.18,.36)*(.79+.21*smoothstep(-.8,.64,q.y));
}

float4 objects(float2 uv,Shot s,Tex art){
    Camera cam=position(uv,s);
    float3 bg=backdrop(uv,s.t);
    float2 v=uv-(s.vertical?float2(0,-.106):float2(s.id==5||s.id==7?-.41:.395,0));
    float k=s.vertical?1.855:1.;
    float2 st=v*k;
    float3 o=cam.ro,d=cam.rd;
    float hit=max(0.,cam.focus-2.);
    float2 f=0;
    bool found=false;
    for(int j=0;j<105;j++){
        f=shape(o+d*hit,s,art);
        if(f.x<.00054){found=true;break;}
        hit+=f.x*.94;
        if(hit>cam.focus+2.) break;
    }
    float3 p=o+hit*d;
    if(!found){
        float y=s.id==1?.398:(s.id==3?.39:.408);
        float shade=.26*gauss((st.y+y)*23)*gauss(st.x*4.8)+.19*gauss((st.y+y)*9)*gauss(st.x*3);
        if(s.id==8){
            float3 q=o+d*((-.09-o.z)/d.z);
            float dist=art.sample(smp,q.xy*float2(.5,-.5)+.5).r+length(max(abs(q.xy)-1.,0.));
            float contour=strip(fract(dist*15.)-.5,.023,.05);
            bg-=.115*contour*exp(-max(dist,0.)*6.);
            shade=.37*exp(-max(dist,0.)*15.);
        }
        if(s.id==3 && d.y<-.001){
            float3 q=o+d*((-.987-o.y)/d.y);
            float dist=min(box(q.xz,float2(.342,.383),.014),
                           box(float2(abs(q.x)-.71,q.z+.34),float2(.342,.383),.014));
            shade=.62*exp(-max(dist,0.)*23.)+.21*exp(-max(dist,0.)*4.);
        }
        return float4(mix(bg,float3(.032,.37,.43),shade),.07);
    }
    float3 n=0;
    for(int j=0;j<4;j++){
        float3 e=(float3((j&1)*2,(j&2),((j^(j>>1))&1)*2)-1.);
        n+=e*shape(p+(s.id==1?.004:.0016)*e,s,art).x;
    }
    n=normalize(n);
    float ao=.49+.26*saturate(shape(p+.034*n,s,art).x/.034)+.25*saturate(shape(p+.15*n,s,art).x/.15);
    float t=s.t, m=f.y, r=length(p.xy), a=atan2(p.y,p.x);
    float3 c;
    float sh=t*.48;
    if(s.id==1){
        float edge=-art.sample(smp,p.xy*float2(.5,-.5)+.5).g;
        float3 dye=(m==-2 || m==2)?steel:turquoise;
        c=acrylic(n,d,p,edge,sh,dye);
        if(m==-1 || m==1) c=lacquer(m==1?steel:petrol,n,d,sh,.84);
        if(m==3) c+=.23*turquoise+.24*gauss((p.y-.43*p.x+1.8-.91*t)*31.);
    }else if(s.id<5){
        c=server(p,n,d,m,s,art);
    }else if(s.id==5){
        if(m<23){
            float3 dye=m==20?turquoise:(m==21?float3(.055,.39,.476):gold);
            c=acrylic(n,d,p,.246-abs(r-.605),sh,dye)+.19*dye;
            
            if(n.z<.3) c+=.14*strip(fract(p.z*49)-.5,.045,.08);
        }else{
            float3 base=m==23?(sin(a*4+t)>.05?turquoise:petrol):paper;
            if(m==24 && n.z>.9){
                float logo=art.sample(smp,rot(p.xy,.69*t-1.68*exp(-2.8*t))*float2(2.31,-2.31)+.5).g;
                base=mix(turquoise,base,smoothstep(0.,.01,logo));
            }
            if(m==25 && abs(p.z+.11)<.009) base=petrol;
            c=lacquer(base,n,d,sh,.29);
        }
    }else if(s.id==7){
        float3 base=steel;
        if(m==30){
            base=petrol+.085+.065*strip(r-.554,.001,.005);
            base+=turquoise*1.6*strip(r-.588,.008,.003);
            base+=.04*sin(310.*r);
        }
        if(m==31){
            base=turquoise;
            base+=strip(fract((a+t*.54)*42./pi)-.5,.04,.07)*.62*strip(r-.79,.033,.008);
        }
        if(m==32)base=mix(petrol,turquoise*1.4,smoothstep(-.15,.15,sin(a*3.+t*3)));
        if(m==33)base=paper;
        if(m==34)base=steel*.76;
        if(m==35){
            base=turquoise*1.15;
            float key=min(length(p.xy+float2(0,.09))-.058,box(p.xy+float2(0,.17),float2(.025,.065),.009));
            base=mix(petrol,base,smoothstep(0.,.006,key));
        }
        c=lacquer(base,n,d,sh,m==36?.85:.41);
    }else{
        float edge=-art.sample(smp,p.xy*float2(.5,-.5)+.5).r;
        c=acrylic(n,d,p,edge,sh*.4,turquoise)+.09*turquoise;
        if(n.z>.8){
            float b=length(p.xy-float2(.196,.201));
            c=mix(c,turquoise,.22)+.084*strip(length(fold(p.xy,.019)),.003,.002);
            c+=.13*gauss((fract(b*2.3-t*.92)-.44)*36.);
            c+=.4*strip(edge-.018,.002,.004);
        }
    }
    float focus=s.id==2?5.1:(s.id==1?1.19:.73);
    return float4(max(c*ao,0.),smoothstep(.23,1.01,abs(hit-cam.focus)*focus));
}
