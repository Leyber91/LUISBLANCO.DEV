// The picture. Everything is lit by one low sun behind the mist; the mud and the pool give the light back.
const H = `#version 300 es
precision highp float;precision highp sampler2DShadow;
`;
export const LIGHT = [-0.530, 0.255, -0.808];
const AIR = `
uniform vec3 uL;uniform float uT;
vec3 sky(vec3 d){
  float h=max(d.y,0.);float s=max(dot(d,uL),0.);
  vec3 c=mix(vec3(.265,.190,.165),vec3(.105,.118,.150),smoothstep(0.,.17,h));c=mix(c,vec3(.020,.030,.048),smoothstep(.08,.50,h));
  c+=vec3(1.05,.50,.27)*pow(s,9.)*.50+vec3(1.3,.72,.42)*pow(s,60.)*.8+vec3(1.5,1.05,.74)*smoothstep(.9965,.9990,s)*1.3;
  return c;}
vec3 air(vec3 c,vec3 d,float z){float f=1.-exp(-pow(z*.0475,3.8));return mix(c,sky(normalize(vec3(d.x,max(d.y,.0)*.6+.02,d.z))),clamp(f,0.,1.));}
`;
const SHADE = `
uniform sampler2DShadow uSh;uniform mat4 uLM;
float sun(vec3 p,float spread,float dit){
  vec3 q=(uLM*vec4(p,1.)).xyz*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;
  float s=0.;for(int i=0;i<8;i++){float a=float(i)*2.4+dit*6.28,r=sqrt((float(i)+.5)/8.)*spread;s+=texture(uSh,vec3(q.xy+vec2(cos(a),sin(a))*r,q.z-.0035));}
  return s*.125;}
float dith(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;

// ---- baked once: the skin, bumps on an uneven lattice with cracks between them, and soft noise -------------------------
export const SKIN = H + `out vec4 o;uniform vec2 uR;
vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
vec3 vor(vec2 p,float n){p*=n;vec2 i=floor(p),f=p-i;float a=9.,b=9.;float id=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=vec2(x,y),c=mod(i+g,n),r=g+.5+.44*(h2(c)*2.-1.)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=h2(c+7.).x;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
float vn(vec2 p,float n){p*=n;vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);float a=h2(mod(i,n)).x,b=h2(mod(i+vec2(1,0),n)).x,c=h2(mod(i+vec2(0,1),n)).x,d=h2(mod(i+1.,n)).x;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
void main(){vec2 u=gl_FragCoord.xy/uR;vec2 w=u+(vec2(vn(u,9.),vn(u+.37,9.))-.5)*.05;
  float n1=vn(u,6.),n2=vn(u+.21,13.),n3=vn(u+.63,30.);w+=(vec2(n2,n3)-.5)*.03;
  vec3 a=vor(w,26.),b=vor(w+.009*(vec2(vn(u,60.),vn(u+.5,60.))-.5),71.);
  float deep=smoothstep(.30,.72,n1*.6+n2*.4);                                 // some cracks run deep, most are only a line
  float ca=smoothstep(.0,mix(.09,.26,deep),a.y-a.x),cb=smoothstep(.0,.34,b.y-b.x);
  float h=mix(.62,1.,ca)*mix(1.,mix(.45,1.,ca),deep)*(.74+.26*(1.-a.x*a.x)*(.6+.4*a.z));
  float r=1.-abs(vn(vec2(u.x+n2*.05,u.y+n1*.04),9.)*2.-1.),r2=1.-abs(vn(u+vec2(n3,n1)*.03+.4,19.)*2.-1.);float wr=max(smoothstep(.82,1.,r),.6*smoothstep(.84,1.,r2));
  h*=1.-.50*wr;h*=mix(.80,1.,cb*(1.-.3*b.x));h*=.90+.20*vn(u,150.);
  o=vec4(h,mix(1.,ca,.35+.65*deep)*mix(.82,1.,cb)*(1.-.65*wr),b.z,1.);}`;
export const NORM = H + `out vec4 o;uniform vec2 uR;uniform sampler2D uA;
float h(vec2 d){return texture(uA,(gl_FragCoord.xy+d)/uR).r;}
void main(){vec2 g=vec2(h(vec2(1,0))-h(vec2(-1,0)),h(vec2(0,1))-h(vec2(0,-1)));vec4 a=texture(uA,gl_FragCoord.xy/uR);o=vec4(clamp(g*2.2*.5+.5,0.,1.),a.r,a.g);}`;
export const NOISE = H + `out vec4 o;uniform vec2 uR;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p,float n,float s){p*=n;vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);float a=h1(mod(i,n)+s),b=h1(mod(i+vec2(1,0),n)+s),c=h1(mod(i+vec2(0,1),n)+s),d=h1(mod(i+1.,n)+s);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fb(vec2 p,float n,float s){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p,n,s+float(i)*17.);n*=2.;a*=.5;}return v/.97;}
void main(){vec2 u=gl_FragCoord.xy/uR;o=vec4(fb(u,4.,1.),fb(u,7.,53.),fb(u,16.,91.),fb(u,40.,133.));}`;

// ---- the animal and the stone -------------------------------------------------------------------------------------------
export const VS = H + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in vec4 aK;
uniform mat4 uM;uniform float uFlip;out vec3 P,Nn;out vec2 U;out vec4 K;
void main(){P=aP;Nn=aN;U=aU;K=aK;gl_Position=uM*vec4(aP.x,aP.y*uFlip,aP.z,1.);}`;
export const DEPTH = H + `void main(){}`;
export const BODY = H + AIR + SHADE + `in vec3 P,Nn;in vec2 U;in vec4 K;out vec4 o;
uniform vec3 uC;uniform sampler2D uSkin,uNo;uniform float uFlip,uLow;uniform vec4 uGlow;
vec3 bump(vec3 n,vec3 p,vec2 u,vec2 g){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(u),d=dFdy(u);vec3 r1=cross(b,n),r2=cross(n,a);float det=dot(a,r1);vec3 T=r1*c.x+r2*d.x,B=r1*c.y+r2*d.y;float m=max(dot(T,T),dot(B,B));if(m<1e-12)return n;return normalize(n-(T*g.x+B*g.y)*sign(det)*inversesqrt(m));}
void main(){
  vec3 c=vec3(uC.x,uC.y*uFlip,uC.z),d=P-c;float z=length(d);d/=z;vec3 n=normalize(Nn);
  float kind=K.z;if(dot(n,d)>.05&&kind>1.5)n=-n;
  if(uFlip<0.&&P.y<-.02)discard;
  vec2 u=kind<.5?U*1.75:kind<1.5?U*vec2(2.6,1.5):U*2.;
  vec4 s=texture(uSkin,u),s2=texture(uSkin,u*2.7+.37),s3=texture(uSkin,u*.27+.11);vec4 nz=texture(uNo,U*.22+kind*.3),nw=texture(uNo,P.xz*.06+P.y*.11);
  float dry=1.-K.y,rough=1.;
  vec2 g=(s.xy-.5)*mix(1.25,1.0,K.y)+(s2.xy-.5)*.40+(s3.xy-.5)*.75;
  float hgt=s.z,crk=s.w;
  vec3 alb;
  if(kind<1.5){
    vec3 rust=vec3(.235,.088,.036),umb=vec3(.070,.040,.028),dust=vec3(.27,.195,.140);
    alb=mix(umb,rust,smoothstep(.32,.68,nz.x));alb=mix(alb,dust,smoothstep(.45,.80,nz.y*.6+hgt*.35+max(n.y,0.)*.25)*dry*.30);
    alb*=mix(.48,1.,crk*mix(.90,1.,s3.w))*mix(.66,1.16,hgt);alb*=mix(1.,.56,K.y);
    n=bump(n,P,u,g*(kind<.5?1.35:mix(1.5,.55,smoothstep(1.62,1.90,K.w))));
  }else{alb=mix(vec3(.055,.060,.068),vec3(.13,.125,.12),nz.z);n=bump(n,P,u,(s3.xy-.5)*.7);crk=1.;}
  float pad=kind>.5&&kind<1.5?smoothstep(1.68,1.95,K.w):0.;if(pad>0.)alb=mix(alb,mix(vec3(.225,.120,.078),vec3(.34,.215,.155),smoothstep(.45,-.35,n.y))*mix(.80,1.,crk),pad*.85);      // the end that feels: bare, pale, softer below
  float ao=K.x*mix(.45,1.,crk);float fresh=smoothstep(.0,.55,P.y);ao*=mix(.45,1.,max(fresh,pad*.8));
  float dit=dith(gl_FragCoord.xy+fract(uT)*61.);float sh=uLow>.5?1.:sun(P+n*.03,.010,dit);
  float nl=dot(n,uL);float dif=max(nl*.86+.14,0.)*sh;
  vec3 v=-d,h=normalize(v+uL);float nv=clamp(dot(n,v),0.,1.),fr=pow(1.-nv,5.);
  vec3 up=vec3(.120,.138,.175),side=vec3(.110,.086,.076),low=vec3(.034,.027,.024);
  vec3 amb=mix(mix(low,side,smoothstep(-.8,.15,n.y)),up,smoothstep(0.,1.,n.y));amb+=vec3(.340,.350,.385)*pow(max(dot(n,normalize(vec3(.50,.62,.60)))*.92+.08,0.),1.6);amb+=vec3(.13,.075,.045)*max(-n.y*.5+.35,0.)*smoothstep(1.6,.2,P.y);
  vec3 col=alb*(vec3(6.6,3.35,1.75)*dif+amb*1.75*ao);
  // wet skin gives the sky back in points and long edges
  float wet=clamp(K.y*.9+smoothstep(.62,.35,nw.y)*.30,0.,1.),gl=mix(18.,150.,wet);
  float sp=pow(max(dot(n,h),0.),gl)*(gl+8.)*.04;col+=vec3(3.4,2.1,1.3)*sp*sh*mix(.05,.30,wet)*crk;
  vec3 r=reflect(d,n);col+=sky(vec3(r.x,abs(r.y)*.9+.03,r.z))*(mix(.03,.10,wet)+mix(.30,.95,wet)*fr)*ao*mix(.7,1.,crk);
  // the frill's own light falls on what is near it
  vec3 q=uGlow.xyz-P;float gd=dot(q,q);col+=alb*vec3(.10,.62,.50)*uGlow.w*max(dot(n,q)/sqrt(gd)*.6+.4,0.)/(1.+gd*1.6)*3.*ao;
  o=vec4(air(col,normalize(P-uC),length(P-uC)),length(P-uC));}`;

// ---- the frill: thin, veined, lit through ----------------------------------------------------------------------------------
export const FRILL = H + AIR + SHADE + `in vec3 P,Nn;in vec2 U;in vec4 K;out vec4 o;uniform vec3 uC;uniform sampler2D uNo;uniform float uFlip,uLow;
void main(){
  vec3 c=vec3(uC.x,uC.y*uFlip,uC.z),d=P-c;float z=length(d);d/=z;vec3 n=normalize(Nn);if(dot(n,d)>0.)n=-n;
  // between two corners a card may hand over a hair less than 0 or more than 1, and a power of a negative number is no number: one such pixel lit a whole halo
  float th=U.x,e=clamp(U.y,0.,1.),glow=K.x,turn=min(abs(dot(n,d)),1.);vec4 a=texture(uNo,vec2(th*.55,e*.35)),b=texture(uNo,vec2(th*1.9,e*.8+.3));
  // veins fork twice on the way out; U.x is metres along the root
  float k1=smoothstep(.20,.42,e),k2=smoothstep(.50,.76,e),wob=(a.x-.5)*1.6*e+(b.x-.5)*.35;float br=th*5.2+wob;float vd=abs(fract(br)-.5);vd=mix(vd,abs(vd-.25),k1);float ve=mix(vd,abs(vd-.12),k2);
  float aa=fwidth(br)*.8+.004;float vein=(1.-smoothstep(mix(.030,.006,e),mix(.085,.034,e)+aa,ve))*smoothstep(1.,.80,e);
  float cell=smoothstep(.35,.7,b.z);float thick=mix(3.6,.30,pow(e,.62))+vein*1.1*(1.-.5*e)+cell*.30;thick*=.75+.55/max(turn,.22);      // a ruffle seen along its side is more hide to look through; thick and dark at the root, thin at the edge
  vec3 T=exp(-thick*vec3(1.10,.88,1.00));float dit=dith(gl_FragCoord.xy+fract(uT)*61.);
  float sh=uLow>.5?1.:mix(.35,1.,sun(P,.02,dit));float back=pow(max(dot(d,uL),0.),2.5)*1.3+.45*abs(dot(n,uL)),rim=smoothstep(.80,1.,e);
  vec3 col=T*vec3(.62,.60,.46)*back*sh*(.10+.45*smoothstep(.35,.9,e)+.75*rim);      // the sun comes through, most of all at the edge
  col+=vec3(.024,.074,.058)*exp(-thick*.55)*back*sh;      // the grey sea green that light picks up inside
  float pulse=.88+.12*sin(e*4.-uT*1.1+th*1.5);col+=vec3(.012,.300,.190)*glow*pulse*(rim*rim+.22*vein*smoothstep(.45,.9,e));      // bright green in the thin edge, only while it attends
  vec3 skin=mix(vec3(.050,.034,.026),vec3(.040,.050,.045),smoothstep(.04,.30,e));col+=skin*(.20+.45*max(n.y,0.)+.50*max(dot(n,normalize(vec3(.50,.62,.60))),0.)+.8*max(dot(n,uL),0.)*sh)*(1.-.55*vein);
  float fr=pow(1.-turn,3.5);vec3 r=reflect(d,n);col+=sky(vec3(r.x,abs(r.y)+.02,r.z))*(.012+.12*fr);
  float al=clamp(mix(.94,.40,smoothstep(.0,.60,e))+.34*vein+.30*fr+.22*rim,0.,.93)*smoothstep(0.,.25,K.w);
  float D=length(P-uC);o=vec4(air(col,normalize(P-uC),D),al);}`;

/** The mist reads how far away a pixel is from the picture's fourth channel; the frill is blended, so its distance is written on its own. */
export const VEIL = H + `in vec3 P;out vec4 o;uniform vec3 uC;void main(){o=vec4(0.,0.,0.,length(P-uC));}`;

// ---- the flat: ripple marks, standing water, prints, the pool -----------------------------------------------------------------
export const GROUND = H + AIR + SHADE + `out vec4 o;uniform vec2 uR;uniform vec3 uC;uniform vec4 uV;uniform sampler2D uRe,uNo;uniform vec4 uPool,uRip[8],uPrint[16],uFoot[6],uBody,uGlow,uRing;uniform vec4 uStone;
float poolD(vec2 p){vec2 q=(p-uPool.xy)/uPool.zw;float a=atan(q.y,q.x);return length(q)-1.-.05*sin(a*3.+1.)-.035*sin(a*7.+2.)-(texture(uNo,p*.09).x-.5)*.34;}
float mud(vec2 p){                                                            // height of the mud, metres
  vec4 a=texture(uNo,p*.045),b=texture(uNo,p*.17+.3);vec2 q=p+vec2(a.x-.5,a.y-.5)*2.6;
  float s=sin(q.y*10.5+q.x*1.7+(b.x-.5)*4.);float h=.017*(1.-pow(abs(s*.5-.5),.65)*1.)*smoothstep(.30,.62,b.y+.12);h+=(a.y-.5)*.10+(b.z-.5)*.016;
  for(int i=0;i<16;i++){vec4 f=uPrint[i];if(f.w<=0.)continue;vec2 r=p-f.xy;float d2=dot(r,r);if(d2<.5){float d=sqrt(d2);h+=f.w*(-.055*exp(-d2*28.)+.022*exp(-(d-.29)*(d-.29)*180.));}}
  return h;}
vec2 wave(vec2 p){vec2 g=vec2(0);for(int i=0;i<8;i++){vec4 r=uRip[i];if(r.w<=0.||r.z>5.)continue;vec2 q=p-r.xy;float d=length(q)+1e-3,x=d-r.z*.78;float e=exp(-x*x*(10./(1.+r.z*1.6)))*exp(-r.z*.95)*r.w/(1.+d*.35);g+=q/d*cos(x*19.)*e;}
  return g;}
vec3 pig(float k){return k<.5?vec3(.270,.042,.020):k<1.5?vec3(.030,.050,.155):vec3(.330,.310,.270);}
void main(){
  vec2 uv=gl_FragCoord.xy/uR,s=uv*2.-1.;vec3 d=normalize(vec3(s.x*uV.x*uV.y,(s.y-uV.z)*uV.y,-1.));
  if(d.y>-.0035){o=vec4(sky(normalize(vec3(d.x,max(d.y,0.),d.z))),60.);return;}
  float z=uC.y/-d.y;vec3 P=uC+d*z;vec2 p=P.xz;float px=z*uV.y*2./uR.y,det=exp(-z*.045);
  float pd=poolD(p),deep=smoothstep(.03,-.30,pd);
  float e=max(.012,px*1.6),h=mud(p),hx=mud(p+vec2(e,0)),hy=mud(p+vec2(0,e*2.2));vec2 mg=vec2(hx-h,(hy-h)/2.2)/e*det;
  float lvl=mix(.010+(texture(uNo,p*.021+.6).x-.5)*.09,.20,smoothstep(.16,-.10,pd));float dep=lvl-h,wat=smoothstep(-.002,.010+px*.4,dep);
  vec2 w=wave(p);float still=texture(uNo,p*.35+vec2(uT*.012,uT*.007)).x-texture(uNo,p*.35+vec2(.02+uT*.012,uT*.007)).x;
  vec2 wg=w*.16+vec2(still,still*.6)*.10*det;
  vec2 g=mix(mg*1.15,wg,wat);vec3 n=normalize(vec3(-g.x,1.,-g.y));
  float nv=clamp(dot(n,-d),.02,1.),F=.022+.978*pow(1.-nv,5.);F=mix(F*.42+.03,min(F*1.12+.03,1.),wat);
  // what stands above, turned over
  vec2 of=vec2(n.x,-n.z*.55)*vec2(.42,.62)/(1.+z*.10);vec2 ru=uv+of;float dit=dith(gl_FragCoord.xy+fract(uT)*61.);
  float bl=mix(.020,.0016,wat);vec3 re=vec3(0);for(int i=0;i<4;i++){float k=(float(i)+dit)/4.-.35;re+=texture(uRe,clamp(ru+vec2(0.,k*bl*3.),.002,.998)).rgb;}re*=.25;
  // the mud itself
  vec4 a=texture(uNo,p*.11),b=texture(uNo,p*.9);float sh=sun(vec3(p.x,.02,p.y),.014,dit);
  vec3 mudc=mix(vec3(.105,.074,.054),vec3(.060,.050,.044),a.x)*(.72+.56*b.y);mudc*=mix(1.,.55,smoothstep(-.03,.012,dep));
  float nl=max(dot(n,uL),0.);float occ=1.;
  vec2 bq=p-uBody.xy;float cb=cos(uBody.z),sb=sin(uBody.z);bq=vec2(bq.x*cb-bq.y*sb,bq.x*sb+bq.y*cb+.2)/vec2(1.6,3.4);occ*=1.-uBody.w*exp(-dot(bq,bq)*1.4);
  for(int i=0;i<6;i++){vec2 q=p-uFoot[i].xy;occ*=1.-.72*uFoot[i].w*exp(-dot(q,q)/(uFoot[i].z*uFoot[i].z*2.2));}{vec2 q=p-uStone.xy;occ*=1.-.75*exp(-dot(q,q)/(uStone.z*uStone.z*1.5));}
  vec3 lit=mudc*(vec3(6.6,3.35,1.75)*nl*mix(.12,1.,sh)+vec3(.30,.29,.31)*occ*1.5);
  vec3 q3=uGlow.xyz-P;lit+=mudc*vec3(.10,.62,.50)*uGlow.w*2.4/(1.+dot(q3,q3)*1.2);
  vec3 bed=lit*exp(-max(dep,0.)*vec3(7.,9.,11.))*mix(1.,.55,deep);
  // pigment on the water: three colours that gather into one ring
  float ink=0.;vec3 pc=vec3(0);
  if(uRing.w>0.){vec2 q=p-uRing.xy;q+=(vec2(texture(uNo,p*.22+uT*.004).x,texture(uNo,p*.22+.5-uT*.004).y)-.5)*mix(1.5,.09,uRing.w);float r=length(q),an=atan(q.y,q.x);float R=uRing.z;
    float t=fract(an/6.28318+.5+.06*sin(an+1.));float seg=t<.42?t/.42:t<.71?1.+(t-.42)/.29:2.+(t-.71)/.29;float k=floor(min(seg,2.999)),f=fract(min(seg,2.999));
    float fil=texture(uNo,vec2(an*.42,r*1.5)).z,fr2=texture(uNo,q*.42+.2).y;
    float wd=R*(.115+.050*sin(an*2.+k*2.)+.02*sin(an*7.))*pow(sin(3.14159*mix(.04,.96,f)),.55);
    float spread=mix(3.4,1.,uRing.w);float x=abs(r-R+(fr2-.5)*R*.16)/(wd*spread+1e-3);
    ink=(1.-smoothstep(.45,1.10+px*5.,x+(texture(uNo,q*1.1).x-.5)*.9))*mix(.0,.90,smoothstep(.02,.75,uRing.w));ink*=mix(smoothstep(.42,.60,fil),mix(.72,1.,smoothstep(.3,.6,fil)),smoothstep(.45,1.,uRing.w));
    pc=pig(k)*(.55+.9*fil);ink*=wat;}
  vec3 pl=pc*(vec3(3.7,2.05,1.18)*max(uL.y,0.)*mix(.4,1.,sh)+vec3(.42,.42,.46));
  vec3 col=mix(bed,pl,ink)*(1.-F)+re*F*mix(1.,.55,ink)*mix(.8,1.,wat);
  float gl=pow(max(dot(reflect(d,n),uL),0.),mix(30.,260.,wat));col+=vec3(3.4,2.0,1.2)*gl*sh*mix(.12,.8,wat);
  col+=vec3(.55,.42,.34)*smoothstep(.010,.0,abs(dep-.004))*.05*det;               // the wet line round every pool
  o=vec4(air(col,d,z),z);}`;

// ---- mist, bloom, tone ------------------------------------------------------------------------------------------------------------
export const DOWN = H + `out vec4 o;uniform vec2 uR;uniform sampler2D uA;uniform float uFirst;
void main(){vec2 u=gl_FragCoord.xy/uR,e=.75/uR;vec3 c=texture(uA,u).rgb*2.;for(int i=0;i<4;i++){vec2 k=vec2(i%2,i/2)*2.-1.;c+=texture(uA,u+k*e).rgb;}c/=6.;if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.55,1.5,l);c=min(c,vec3(6.));}o=vec4(c,1.);}`;
export const UP = H + `out vec4 o;uniform vec2 uR;uniform sampler2D uA,uB;
void main(){vec2 u=gl_FragCoord.xy/uR,e=1.2/uR;vec3 c=texture(uB,u).rgb*4.;for(int i=0;i<4;i++){vec2 k=vec2(i%2,i/2)*2.-1.;c+=texture(uB,u+k*e).rgb*2.;c+=texture(uB,u+vec2(i<2?float(i)*2.-1.:0.,i<2?0.:float(i)*2.-5.)*e*1.5).rgb;}o=vec4(texture(uA,u).rgb+c/16.,1.);}`;
export const POST = H + AIR + `out vec4 o;uniform vec2 uR;uniform vec3 uC;uniform vec4 uV;uniform sampler2D uA,uB,uNo;uniform float uIn,uMist;
void main(){vec2 uv=gl_FragCoord.xy/uR,s=uv*2.-1.;vec3 d=normalize(vec3(s.x*uV.x*uV.y,(s.y-uV.z)*uV.y,-1.));vec4 a=texture(uA,uv);vec3 c=a.rgb;float z=a.a;
  // sheets of mist standing at different depths, thick near the ground
  for(int i=5;i>=0;i--){float D=4.6+float(i)*2.3+float(i*i)*.35;float t=D/max(-d.z,.1);vec3 p=uC+d*t;if(p.y<-.6)continue;float k=float(i);
    vec2 q=vec2(p.x*.045+k*.37+uT*(.0045+.0012*k)*(mod(k,2.)*2.-1.),p.y*.13+k*.21-uT*.0015);float m=texture(uNo,q).x*.65+texture(uNo,q*2.7+.4).y*.35;
    float y=max(p.y,0.);float al=smoothstep(.36,.72,m+.16*exp(-y*.9))*exp(-y*.42)*smoothstep(-.6,.25,p.y);al*=smoothstep(0.,1.6,z-t)*mix(.012,.46,smoothstep(.6,4.8,k))*uMist;
    vec3 mc=sky(normalize(vec3(d.x,max(d.y,.0)*.7+.03,d.z)))*(1.0+.22*m);c=mix(c,mc,clamp(al,0.,.9));}
  c+=texture(uB,uv).rgb*.085;
  c*=1.-.34*pow(length(s*vec2(.72,.80)),2.6);c*=uIn*1.05;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
  float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));o=vec4(c+(g-.5)/170.,1.);}`;
/** What the water sees above it, before the animal is drawn there upside down. */
export const SKY = H + AIR + `out vec4 o;uniform vec4 uV;uniform vec2 uR;
void main(){vec2 s=gl_FragCoord.xy/uR*2.-1.;vec3 d=normalize(vec3(s.x*uV.x*uV.y,(s.y-uV.z)*uV.y,-1.));o=vec4(sky(normalize(vec3(d.x,abs(d.y)+.004,d.z))),60.);}`;
