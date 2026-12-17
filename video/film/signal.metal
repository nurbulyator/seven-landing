// Fly between two banks of racks. Coordinates repeat in the direction of travel.
float4 aisle(float2 uv,Shot s){
    float t=s.t;
    float2 v=rot(uv,-.21+.29*t);
    float3 d=normalize(float3(v.x,v.y+.051*cos(3*t),-1.01));
    float2 tWall=abs((float2(.91,1.24)-float2(.17*cos(t*3.),-.17)*sign(d.xy))/d.xy);
    float depth=min(tWall.x,tWall.y);
    float3 p=d*depth+float3(.17*cos(t*3.),-.17,-t*5.6-t*t*1.6);
    float3 c=petrol;
    float u=fract(-p.z);
    float j=floor(-p.z);
    float y=fract(p.y*8);
    if(tWall.x<tWall.y){
        c=float3(.08,.124,.15);
        float rail=abs(u-.5);
        c+=.055*strip(y-.5,.415,.01)+.094*strip(y-.94,.012,.03);
        c*=.48+.5*smoothstep(.18,.32,length(fract(float2(p.z*35,p.y*38))-.5));
        c+=.24*step(.437,rail);
        c+=turquoise*(.52*gauss((rail-.42)*23)+1.6*strip(rail-.42,.006,.006));
        float leds=strip(y-.5,.054,.05)*strip(fract(u*12)-.5,.21,.04);
        c+=leds*(hash(floor(p.y*8)+j)>.85?gold:turquoise)*1.9;
    }else{
        c+=.16+.095*cos(p.x*12.);
        float x=abs(p.x);
        c+=turquoise*(strip(x-.685,.018,.007)*1.4+gauss((x-.68)*9.));
        if(p.y>0.) c+=paper*strip(x,.28,.015)*strip(u-.5,.36,.01)*1.25;
        else c+=.29*gauss(x*4.);
        c*=.54+.46*strip(u-.5,.483,.008);
    }
    float flare=gauss(length(v+float2(0,.051*cos(3*t)))*7.);
    c+=turquoise*.42*flare+paper*(.61+smoothstep(1.,1.48,t)*4.)*flare*flare;
    return float4(c,saturate(depth*.087+.1));
}

// Helical fibre bundles. Each strand has its own surface normal, depth and light pulse.
float4 fibres(float2 uv,Shot s){
    float t=s.t;
    bool intro=s.id==0;
    float2 v=rot(uv,intro?-.55+.4*t:-.145+.095*sin(t*1.4));
    float3 c=backdrop(uv,t);
    float zBest=-3., blur=0.;
    float falloff=s.vertical?.67:1.;
    float move=s.id==10?1.-smoothstep(3.5,5.18,t):1.;
    for(int b=0;b<2;b++){
        float signB=b==0?1.:-1.;
        float x=v.x*signB;
        float phase=x*(intro?3.3:2.3)-t*(intro?2.61:.94)+b*2.25;
        float span=(intro?.31:.16)*falloff;
        float cy=signB*(intro?.17*sin(x*3.-t*2.4+b):(.463+(s.id==10?.13*(1.-move):0.)+.101*sin(phase*.81)))*falloff;
        float rad=span*(.74+.25*cos(phase*.53));
        if(abs(v.y-cy)>rad+.12) continue;
        for(int i=0;i<21;i++){
            float h=hash(float(i)+42*b);
            float angle=phase+tau*(i/21.)+.08*sin(phase*2.+i*.64);
            float y=cy+rad*cos(angle);
            float z=sin(angle)*rad+.14*cos(phase*.48)+.02*b;
            float size=(.007+.022*sq(h)+.021*step(.92,h))*falloff*(intro?1.:.57);
            float u=(v.y-y)/size;
            if(abs(u)>=1.) continue;
            float w=sqrt(1.-u*u);
            z+=size*w;
            if(z<zBest)continue;
            float3 n=normalize(float3(u*.74*sin(phase+angle*.3),u,w));
            float3 dye=i%13==2?gold:(i%4==0?steel:(i%3==1?float3(.03,.36,.43):turquoise));
            float3 ref=studio(reflect(float3(0,0,-1),n),.44*sin(phase)+i*.36);
            float3 core=mix(petrol,dye,.27+.69*w);
            float3 strand=mix(core,ref,.045+.5*pow(abs(u),2.6));
            strand+=dye*(.26*gauss((u+.38)*7.)+.16*gauss((u-.73)*11.));
            float pulse=fract(x*.56-t*(intro?1.3:.69)+h*3.)-.5;
            strand+=float3(1.,.94,.73)*gauss(pulse*38.)*w*.94+.49*gauss((u-.27)*24.);
            float defocus=smoothstep(.064,.395,abs(z-.224-.17*cos(t*2)));
            c=mix(strand,paper,.35*defocus);
            zBest=z;
            blur=defocus;
        }
    }
    if(!intro){
        float keep=smoothstep(.236,.327,abs(uv.y)/falloff);
        c=mix(backdrop(uv,t),c,keep*(.22+.78*move));
    }
    if(intro){
        float reveal=smoothstep(.0,.57,t);
        c=mix(backdrop(uv,t),c,.07+.93*reveal);
        blur=max(blur,1.-reveal);
    }
    return float4(c,blur);
}

float heightAt(float2 xy, Tex head){
    return head.sample(smp,xy*float2(.4,-.4)+.5).r;
}
float4 scan(float2 uv,Shot s,Tex head){
    float t=s.t;
    float2 v=uv-(s.vertical?float2(0,-.114):float2(.355,.0));
    float zoom=(s.vertical?4.1:2.6)*(1.-.66*exp(-3.1*t)-.15*smoothstep(3.48,4.,t));
    Camera cam=camera(v,zoom,6.,.94-.33*t,-.21+.094*t,.12-.055*t,float3(0,0,.55));
    float3 o=cam.ro,d=cam.rd;
    float3 bg=petrol*.36+float3(.01,.18,.21)*gauss(length(v)*2.);
    float q=(1.18-o.z)/d.z;
    float3 p;
    for(int i=0;i<86;i++){
        p=o+d*q;
        float gap=p.z-heightAt(p.xy,head);
        if(gap<.0003 || p.z<.025)break;
        q+=max(.004,min(gap*.48,.054));
    }
    float3 c=bg;
    if(p.z>.028 && p.z-heightAt(p.xy,head)<.009){
        float2 e=float2(.003,0);
        float3 n=normalize(float3(heightAt(p.xy-e,head)-heightAt(p.xy+e,head),
                                  heightAt(p.xy-e.yx,head)-heightAt(p.xy+e.yx,head),.006));
        float f=pow(saturate(1.+dot(n,d)),2.);
        float diffuse=saturate(dot(n,normalize(float3(-.71,.54,.39))));
        float2 grid=float2(atan2(p.x,p.z+.19)*.84,p.y)*56.;
        float2 g=fract(grid)-.5;
        float spot=1.-smoothstep(.09,.33,length(g));
        float scanY=p.y-.92*cos(2.6*t);
        float pulse=gauss(scanY*12.);
        float3 dye=mix(float3(.016,.57,.65),float3(.34,1.,1.),diffuse);
        c=dye*(.18+.45*diffuse+.44*f+.38*spot);
        c+=float3(.2,.95,1.)*(.63*gauss(scanY*110.)+.27*pulse);
        c+=float3(.5,.83,.94)*(.22*strip(g.x,.014,.052)+.18*strip(g.y,.014,.052));
        c+=paper*.32*pow(saturate(dot(reflect(d,n),normalize(float3(.31,.61,.8)))),16.);
        c=mix(bg,c,smoothstep(.03,.48,p.z));
    }
    float2 x=abs(v*zoom);
    float bracket=strip(box(v*zoom,float2(.91,1.111),.05),.003,.003)
                 *smoothstep(.62,.83,x.x)*smoothstep(.82,1.,x.y);
    c+=turquoise*bracket;
    return float4(c,.09);
}

float4 signal(float2 uv,Shot s,Tex head){
    if(s.id==4) return aisle(uv,s);
    if(s.id==6) return scan(uv,s,head);
    if(s.id==10) s.t+=3.5;
    return fibres(uv,s);
}

// Regional centres from src/lib/content.ts, projected like the outline in plates.py.
constant float2 hubs[]={
    {51.17,71.45},{43.24,76.89},{42.32,69.59},{53.28,69.39},{50.28,57.21},
    {43.87,77.07},{47.11,51.92},{49.95,82.61},{42.9,71.37},{51.23,51.37},
    {49.8,73.1},{53.21,63.62},{44.85,65.51},{43.65,51.2},{52.29,76.97},
    {54.87,69.15},{43.3,68.25},{50.41,80.23},{45.02,78.37},{47.8,67.71}
};
float2 project(float2 p){return (p.yx-float2(67,48))*float2(45,65)/1024.;}
float3 routes(float3 c,float2 uv,Shot s){
    Camera cam=position(uv,s);
    float2 p=(cam.ro+cam.rd*((.063-cam.ro.z)/cam.rd.z)).xy;
    float2 centre=project(hubs[0]);
    float t=s.t;
    for(int i=19;i>=0;i--){
        float2 target=project(hubs[i]);
        float2 a=target-centre;
        float l=length(a);
        float age=t-.28-l*1.08;
        if(age<0.)continue;
        if(i>0 && (i%2==0 || i==1 || i==7)){
            float u=dot(p-centre,a)/(l*l);
            if(u>0. && u<min(age*1.4,1.)){
                float2 normal=float2(-a.y,a.x)/l*sign(a.x);
                float d=abs(dot(p-centre,normal)-.2*l*4.*u*(1.-u));
                float pulse=gauss((fract(age*1.4)-u)*24.);
                c=mix(c,paper,(.61+.36*pulse)*strip(d,.001,.003));
                c+=pulse*gauss(d*93.)*float3(1.,.86,.34);
            }
        }
        float d=length(p-target)*(i==0?.61:1.);
        float pulse=fract(.71*age);
        float level=smoothstep(0.,.18,age);
        c+=level*(1.-pulse)*strip(d-.087*pulse,.001,.004)*.53;
        c=mix(c,petrol,level*strip(d,.014,.005));
        c=mix(c,i==0?gold*1.3:paper,level*strip(d,.008,.003));
    }
    return c;
}
