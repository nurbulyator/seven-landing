#include <metal_stdlib>
using namespace metal;

constant float pi = M_PI_F;
constant float tau = 2*pi;
constant float3 paper(0.956,0.985,0.99), ice(0.73,0.86,0.9);
constant float3 turquoise(0.003,0.735,0.77), petrol(0.012,0.155,0.18);
constant float3 gold(1.0,0.685,0.235), steel(0.71,0.81,0.85);
constexpr sampler smp(coord::normalized, address::clamp_to_edge, filter::linear);
typedef texture2d<float> Tex;

float sq(float a){return a*a;}
float gauss(float a){return exp(-a*a);}
float hash(float n){return fract(sin(n*77.17)*10473.47);}
float2 rot(float2 p,float a){
    float c=cos(a),s=sin(a);
    return float2(c*p.x-s*p.y,s*p.x+c*p.y);
}
float2 fold(float2 p, float stepSize){return p-stepSize*round(p/stepSize);}
float box(float2 p,float2 b,float r=0){
    float2 q=abs(p)-b+r;
    return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r;
}
float cuboid(float3 p,float3 b,float r){
    float3 q=abs(p)-b+r;
    return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0)-r;
}
float extrude(float d,float z,float h,float r){
    return box(float2(max(-3.0,d)+4,z),float2(4,h),r);
}
float strip(float x, float w, float feather){
    return 1-smoothstep(w,w+feather,abs(x));
}
float3 studio(float3 r,float shift){
    r.xz=rot(r.xz,shift);
    float3 c=mix(float3(.07,.125,.16),paper,smoothstep(-.65,.83,r.y));
    c*=.38+.62*smoothstep(-.06,.08,r.y+.3*r.x);
    c+=float3(.5,.67,.7)*gauss((r.y+.55)*5);
    c+=1.12*strip(r.x+.29*r.y-.34,.09,.08);
    c+=.85*strip(r.x+.29*r.y-.53,.012,.02);
    c+=1.35*strip(r.z-.6*r.y+.4,.035,.075);
    c+=.78*strip(r.y+.31*r.z-.79,.036,.03);
    return c;
}
float3 lacquer(float3 base,float3 n,float3 rd,float shift,float metal){
    float3 r=reflect(rd,n);
    float light=saturate(dot(n,float3(-.47,.71,.52)));
    float f=pow(saturate(1+dot(rd,n)),3.0);
    float3 refl=studio(r,shift);
    float3 c=base*(.58+.55*light+.14*n.y);
    c=mix(c,base*(.18+.76*refl),metal);
    return mix(c+.075*refl,refl,.44*f)+.55*pow(saturate(dot(r,normalize(float3(-.7,.75,.5)))),44.0);
}
// Coloured edges and internal highlights of a polished, bevelled acrylic section.
float3 acrylic(float3 n,float3 rd,float3 p,float edge,float shift,float3 dye){
    float3 r=reflect(rd,n);
    float3 env=studio(r,shift);
    float fres=pow(saturate(1+dot(rd,n)),2.5);
    float wave=p.y-.4*p.x+.58*p.z+shift*.85;
    float focus=gauss((edge-.008)*335)+.5*gauss((edge-.021)*380);
    float3 inner=mix(petrol,dye,.33+.52*sq(cos(4*wave))+.17*n.y);
    inner*=.75+.27*studio(-r,shift*.77);
    inner+=dye*(focus*.51+.36*gauss((wave-.36)*14));
    inner+=float3(.55,.85,.93)*(.25*gauss((wave+.4)*12)+.24*gauss((wave-.74)*14));
    return mix(inner,env,.085+.52*fres)+max(env-1.13,0.0)*.47;
}
struct Shot {
    int id;
    float t,duration;
    bool vertical;
    float px;
};
struct Camera {
    float3 ro,rd;
    float focus;
};
Camera camera(float2 uv,float zoom,float dist,float yaw,float pitch,float roll,float3 target=0){
    float3 d=normalize(float3(rot(uv,roll)*zoom,-dist)),o=float3(0,0,dist);
    o.yz=rot(o.yz,-pitch); d.yz=rot(d.yz,-pitch);
    o.xz=rot(o.xz,-yaw); d.xz=rot(d.xz,-yaw);
    return {o+target,d,dist};
}
float3 backdrop(float2 uv,float t){
    float3 c=mix(ice,paper,smoothstep(-.72,.38,uv.y-.35*uv.x));
    c+=.055*gauss((uv.x+.3*uv.y+.48+.15*sin(t))*3);
    c+=float3(.035,.03,.02)*gauss((uv.y+.23*uv.x-.31)*13);
    return c;
}
