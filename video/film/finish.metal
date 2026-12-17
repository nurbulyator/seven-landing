kernel void draw(texture2d<float, access::write> dst [[texture(0)]], Tex art [[texture(1)]], Tex head [[texture(2)]],
                 constant float4 &clock [[buffer(0)]],uint2 id [[thread_position_in_grid]]){
    float2 res=float2(dst.get_width(),dst.get_height());
    int count=int(clock.w);
    float4 c=0;
    for(int j=0;j<count;j++){
        float2 jitter=count==1?float2(0):float2((float(j)+.5)/count-.5,fract((float(j)+.5)*.618)-.5);
        float2 uv=(float2(id)+.5+jitter-res*.5)*float2(1,-1)/res.y;
        Shot s={int(clock.x),clock.y+jitter.x/61.,clock.z,res.x<res.y,1./res.y};
        float4 result=(s.id==0 || s.id==4 || s.id==6 || s.id>=9)?signal(uv,s,head):objects(uv,s,art);
        if(s.id==8)result.rgb=routes(result.rgb,uv,s);
        c+=result;
    }
    dst.write(c/float(count),id);
}

kernel void finish(texture2d<float, access::write> dst [[texture(0)]], Tex raw [[texture(1)]], Tex soft [[texture(2)]],
                   Tex haze [[texture(3)]], Tex title [[texture(4)]],constant float4 &clock [[buffer(0)]],
                   uint2 id [[thread_position_in_grid]]){
    float2 res=float2(dst.get_width(),dst.get_height());
    float2 uv=(float2(id)+.5)/res;
    float4 src=raw.read(id);
    float3 blur=soft.read(id).rgb, glow=haze.read(id).rgb;
    float3 c=mix(src.rgb,blur,src.a);
    c+=.22*max(blur-.86,0.)+.18*max(glow-.71,0.);
    c=mix(c,glow,.038);
    c=clamp((c-.5)*1.065+.492,0.,1.);
    int scene=int(clock.x);
    float t=clock.y,left=clock.z-t;
    bool portrait=res.x<res.y;
    float lag=(scene==10?.19:.14)+(scene==10?0.:uv.y*.29+uv.x*.048);
    float up=smoothstep(lag,lag+.57,t);
    float down=1.-smoothstep(0.,.42,left);
    float2 pos=uv+float2(0,(down-sq(1.-up))*.049);
    float4 layer=title.sample(smp,pos)*up*(1.-down);
    if(scene==6) layer.rgb=mix(paper,turquoise,smoothstep(.25,.44,layer.g/max(layer.a,.001)))*layer.a;
    // The corridor opens onto the light studio. Short push-ins cover the cuts.
    float light=scene==4?smoothstep(0.,.22,.22-left):(scene==5?1.-smoothstep(0.,.15,t):0.);
    c=mix(c,paper,light);
    float speed=(scene==1||scene==3||scene==5||scene==7||scene==8)?1.-smoothstep(0.,.26,left):0.;
    c=mix(c,glow,.6*speed);
    c=c*(1-layer.a)+layer.rgb;
    dst.write(float4(c,1),id);
}
