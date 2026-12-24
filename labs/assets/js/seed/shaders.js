// The pictures. SCENE marches a ray through the folded space and lights what it meets; HOLD keeps the last pictures and
// moves them with the camera, which is what makes the edges smooth; DOWN and UP spread the bright parts; SHOW develops it.
import { FOLDS } from './field.js';

const RULE = `
uniform mat3 Q;uniform vec3 C,J;uniform float S,W;
vec3 tri(vec3 x,vec3 c){return abs(mod(x+c,4.*c)-2.*c)-c;}
float map(vec3 p){float k=1.,h;for(int i=0;i<${FOLDS};i++){p=(tri(p,C)+J)*Q;h=S/max(dot(p,p),.02);p*=h;k*=h;}
 vec3 q=p*p;return .3*mix(abs(p.y),sqrt(q.y+min(q.x,q.z))-.12,W)/k;}
float trap(vec3 p,out vec4 o,out float broad){float k=1.,h;broad=9.;o=vec4(9.);for(int i=0;i<${FOLDS};i++){p=(tri(p,C)+J)*Q;float r=dot(p,p);
 o.x=min(o.x,r);if(i<2)broad=min(broad,.5*r+.5*abs(p.y));if(i<4)o.y=min(o.y,abs(p.x));if(i<3)o.z=min(o.z,r);o.w=min(o.w,abs(p.z)*(.4+.15*float(i)));h=S/max(r,.02);p*=h;k*=h;}return k;}`;

export const SCENE = `#version 300 es
precision highp float;precision highp int;out vec4 o;
uniform vec2 R,Jit;uniform vec3 P,L;uniform mat3 M;uniform float F,T,Film,Warm,Near,Heart,Hue,Beat;uniform vec4 Wave[4];uniform sampler2D Skin;uniform float Life;uniform int Steps,Shade;${RULE}
const float FAR=9.;
// the living skin: one small pattern laid on the twice folded room, so that every wall carries it and no wall shows a seam
vec2 skin(vec3 p,out float k){p=(tri(p,C)+J)*Q;float h=S/max(dot(p,p),.02);p=tri(p*h,C)/C;k=h/min(C.x,C.z)*.5;return p.xz*.5+.5;}
// light thrown back by a thin film: two surfaces, one path difference, three wavelengths
vec3 film(float nm,float c){float g=sqrt(1.-(1.-c*c)/2.1);vec3 ph=6.28318*2.*1.45*nm*g/vec3(640.,540.,455.);return .5-.5*cos(ph);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 wheel(float h){return .5+.5*cos(6.28318*(h+vec3(0.,.36,.68)));}
void main(){
 vec2 u=(gl_FragCoord.xy+Jit-.5*R)/min(R.x,R.y)*2.;vec3 rd=normalize(M*vec3(u,F));
 float px=1.6/(F*min(R.x,R.y)),t=.002+.004*hash(gl_FragCoord.xy+T*61.),d=0.,near=9.;int n=0;bool hit=false;
 for(;n<Steps;n++){d=map(P+rd*t);if(d<px*t*.5+1e-5){hit=true;break;}t+=d*1.55;if(t>FAR)break;}
 if(!hit&&t<FAR&&d<px*t*4.)hit=true;
 vec3 cold=mix(wheel(Hue),vec3(.25,.5,1.),.35),air=cold*cold*mix(.004,.017,.5+.5*rd.y),col=vec3(0.),lampc=mix(vec3(1.,.62,.30),vec3(1.,.80,.58),Film);
 if(hit){vec3 p=P+rd*t;float e=max(px*t*1.3,2e-5);vec2 h=vec2(1.,-1.)*e;
  vec3 N=normalize(h.xyy*map(p+h.xyy)+h.yyx*map(p+h.yyx)+h.yxy*map(p+h.yxy)+h.xxx*map(p+h.xxx));
  if(dot(N,rd)>0.)N=-N;
  vec4 q;float wide;trap(p,q,wide);
  float ao=1.,s=.5*Near;for(int i=1;i<5;i++){float a=s*float(i*i)*.12;ao-=max(0.,a-map(p+N*a)*2.6)/a*.24;}ao=clamp(ao,0.,1.);ao*=.35+.65*smoothstep(0.,.22,q.x);
  vec3 l=L-p;float ld=length(l);l/=ld;float sh=1.,a=e*6.;for(int i=0;i<Shade&&a<ld;i++){float m=map(p+l*a);sh=min(sh,9.*m*3./a);if(sh<.02)break;a+=clamp(m*2.,.004,.4);}sh=clamp(sh,0.,1.);
  float nl=max(dot(N,l),0.),nv=max(-dot(N,rd),0.),fr=pow(1.-nv,5.);vec3 H=normalize(l-rd);float sp=pow(max(dot(N,H),0.),70.);
  vec3 stone=mix(mix(vec3(.10,.13,.19),vec3(.34,.38,.45),smoothstep(0.,.5,q.y)),mix(vec3(.20,.075,.045),vec3(.62,.42,.27),smoothstep(0.,.5,q.y)),Warm);
  vec3 fm=film(mix(170.,430.,Film)+330.*sqrt(wide)+28.*q.w,mix(nv,.8,.55));fm=mix(vec3(dot(fm,vec3(.33))),fm,.86);
  float coat=.35+.65*smoothstep(.03,.4,q.w);
  float fall=Heart/(.06+ld*ld);
  vec3 sky=cold*(.13+.10*N.y)+vec3(.02);
  col=stone*(lampc*nl*sh*fall+sky*ao*.55);
  col+=fm*coat*((.22+fr)*sky*3.*ao+lampc*(sp*2.4+.42*nl)*sh*fall);
  // the back of things, lit from behind the traveller's shoulder by the world's own cold colour
  col+=cold*stone*max(dot(N,normalize(P-p+M[1]*.3*Near)),0.)*.5*exp(-t*1.1)*ao;
  // what runs in the veins: a slow wave along the folds themselves, bright where a fold is deepest
  float vein=pow(.5+.5*cos(34.*q.w-T*1.5+9.*q.y),14.)*smoothstep(.34,.05,q.x);col+=(fm*.7+lampc*.5)*vein*(.35+1.5*Beat)*exp(-t*.5);
  float sk;vec2 su=skin(p,sk);float foot=px*t*sk*256.,near2=smoothstep(7.,1.5,foot)*Life;
  if(near2>.01){float h2=max(1.,foot)/256.;vec2 v=texture(Skin,su).rg;float gx=texture(Skin,su+vec2(h2,0.)).g-v.g,gy=texture(Skin,su+vec2(0.,h2)).g-v.g,body=smoothstep(.10,.32,v.g),rim=clamp(length(vec2(gx,gy))*9.,0.,1.);
   vec3 live=film(mix(300.,560.,fract(Film+.37))+260.*v.g,.9);live=mix(live,cold*1.3,.35);
   col*=1.-.72*body*near2;                                            // the living part is dark flesh with light at its edge
   col+=near2*(live*(rim*.34+body*.10)+lampc*fm*pow(max(dot(normalize(N+.55*(M[0]*gx+M[1]*gy)*6.),H),0.),38.)*body*sh*fall*1.8)*(.35+.65*ao)*exp(-t*.55);}
  float veil=exp(-t*9./(Near+.05)*.12);col+=stone*vec3(.5,.62,.8)*nv*.10*veil*ao;
  for(int i=0;i<4;i++){vec4 w=Wave[i];if(w.w<=0.)continue;float g=length(p-w.xyz),r=T-0.;float x=(g-abs(w.w))/(.035+.05*abs(w.w));float b=exp(-x*x)*exp(-g*.75);col+=(lampc*1.6+fm*.8)*b*(.25+.75*ao)*.75*(stone+.12);}
 }else t=FAR;
 float fog=1.-exp(-t*t*.16-t*.10);col=mix(col,air,fog);
 // the lamp's own light in the dust between here and there: the exact integral along the ray, without shadows
 vec3 c=P-L;float b=dot(rd,c),dd=sqrt(max(dot(c,c)-b*b,1e-4)),z=(atan((t+b)/dd)-atan(b/dd))/dd;col+=lampc*z*.0042*Heart+cold*.004*t*exp(-t*.3);
 o=vec4(max(col,0.),t);}`;

export const HOLD = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D A,B;uniform vec2 R;uniform vec3 P,P0;uniform mat3 M,M0;uniform float F,Keep,Silk,Bent;
uniform mat3 Q,Q0;uniform vec3 C,J,C0,J0;uniform float S,S0;
// where this piece of wall was one picture ago: down the eight folds of this world, and back up through the last one (carried, in field.js)
vec3 carried(vec3 p){vec3 n[${FOLDS}],z[${FOLDS}];float far[${FOLDS}];
 for(int i=0;i<${FOLDS};i++){n[i]=floor((p+C)/(4.*C));vec3 u=p-C-4.*C*n[i];z[i]=2.*step(0.,u)-1.;p=(abs(u)-C+J)*Q;float r=dot(p,p);far[i]=step(.02,r);p*=S/max(r,.02);}
 for(int i=${FOLDS - 1};i>=0;i--){p*=far[i]>.5?S0/max(dot(p,p),1e-9):.02/S0;p=z[i]*(Q0*p-J0+C0)+C0+4.*C0*n[i];}return p;}
void main(){vec2 uv=gl_FragCoord.xy/R;vec4 a=texture(A,uv);ivec2 i=ivec2(gl_FragCoord.xy),m=ivec2(R)-1;
 vec3 lo=a.rgb,hi=a.rgb,s=vec3(0.),s2=s;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 c=texelFetch(A,clamp(i+ivec2(x,y),ivec2(0),m),0).rgb;c/=1.+max(c.r,max(c.g,c.b));s+=c;s2+=c*c;}
 s/=9.;vec3 dv=sqrt(max(s2/9.-s*s,0.));
 vec2 u=(gl_FragCoord.xy-.5*R)/min(R.x,R.y)*2.;vec3 w=P+normalize(M*vec3(u,F))*a.a;if(Bent>.5&&a.a<8.9)w=carried(w);vec3 q=(w-P0)*M0;
 vec2 v=q.xy/q.z*F*min(R.x,R.y)*.5/R+.5;vec3 now=a.rgb/(1.+max(a.r,max(a.g,a.b)));float k=Keep;
 if(q.z<=0.||v.x<0.||v.y<0.||v.x>1.||v.y>1.)k=0.;vec4 b=texture(B,v);
 // while the walls are being bent more of the old picture is let through, so that fast stone does not flicker; each wall is looked up where it stood, so this does not ghost
 float g=1.35+2.4*Silk;vec3 old=clamp(b.rgb,s-g*dv-.06*Silk,s+g*dv+.06*Silk);
 o=vec4(mix(now,old,k),a.a);}`;

export const DOWN = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D A;uniform vec2 R;uniform float First;
void main(){vec2 uv=gl_FragCoord.xy/R,h=.5/R;vec3 c=texture(A,uv).rgb*4.;c+=texture(A,uv+h).rgb+texture(A,uv-h).rgb+texture(A,uv+vec2(h.x,-h.y)).rgb+texture(A,uv+vec2(-h.x,h.y)).rgb;c/=8.;
 if(First>.5){c/=max(1.-max(c.r,max(c.g,c.b)),.04);c=min(c,vec3(14.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(.55,1.9,l);}o=vec4(c,1.);}`;
export const UP = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D A,B;uniform vec2 R;
void main(){vec2 uv=gl_FragCoord.xy/R,h=1./R;vec3 c=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture(A,uv+h*vec2(x,y)).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(texture(B,uv).rgb+c/16.*.82,1.);}`;
export const MELT = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D A,B;uniform float K;
void main(){ivec2 i=ivec2(gl_FragCoord.xy);o=vec4(mix(texelFetch(B,i,0).rgb,texelFetch(A,i,0).rgb,K),1.);}`;

export const SHOW = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D A,B;uniform vec2 R;uniform float T,Open,Expo;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 uv=gl_FragCoord.xy/R,c=uv-.5;vec3 a=texture(A,uv).rgb;a/=max(1.-max(a.r,max(a.g,a.b)),.04);a+=texture(B,uv).rgb*.10;
 a*=Expo*Open*(1.-.75*dot(c,c));a=pow(aces(a*1.35),vec3(1./2.2));a+=(hash(gl_FragCoord.xy+fract(T)*97.)-.5)*.018;o=vec4(a,1.);}`;

/** Six finished views in six living cells: each point belongs to the nearest nucleus, and where two cells meet there is a skin. */
export const CELLS = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D V0,V1,V2,V3,V4,V5;uniform vec4 Cell[6];uniform vec2 Home[6],R,Size;uniform float T;
vec3 see(int i,vec2 v){v=.002+.996*(1.-abs(mod(v,2.)-1.));return i==0?texture(V0,v).rgb:i==1?texture(V1,v).rgb:i==2?texture(V2,v).rgb:i==3?texture(V3,v).rgb:i==4?texture(V4,v).rgb:texture(V5,v).rgb;}
void main(){vec2 p=gl_FragCoord.xy;float m=min(R.x,R.y);vec2 q=p+m*.006*vec2(sin(p.y/m*19.+T*.9),cos(p.x/m*17.-T*.7));float a=1e9,b=1e9;int w=0,z=0;
 for(int i=0;i<6;i++){float d=length(q-Cell[i].xy)/m-Cell[i].z;if(d<a){a=d;w=i;}}
 // twice the distance to the nearest border, measured straight across it: a wall is as thin between two young cells as between two grown ones
 for(int i=0;i<6;i++)if(i!=w){float d=length(q-Cell[i].xy)/m-Cell[i].z,s=(d-a)*(d+a+Cell[i].z+Cell[w].z)/max(length(Cell[i].xy-Cell[w].xy)/m,1e-4);if(s<b){b=s;z=i;}}
 float e=b;vec2 dir=normalize(Cell[z].xy-Cell[w].xy+1e-3);float lens=exp(-e*e*900.);
 vec2 v=(p-Home[w]-dir*lens*m*.045)/Size+.5;vec3 c=see(w,v);
 float skin=exp(-pow((e-.012)/.0055,2.)),gap=smoothstep(.0,.012,e);
 c*=gap*(1.-.35*lens);c+=skin*mix(vec3(.10,.14,.22),vec3(.50,.32,.12),Cell[w].w)*(.7+.3*sin(atan(p.y-Cell[w].y,p.x-Cell[w].x)*3.+T));o=vec4(c,1.);}`;

/** The skin lives: two substances on a small sheet, one feeding on the other (Gray and Scott). A touch drops the second one in. */
export const LIFE = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D A;uniform vec2 FK;uniform vec4 Drop[4];uniform float Born;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 u=gl_FragCoord.xy/256.,h=vec2(1.,0.)/256.;
 if(Born>.5){vec2 c=floor(u*9.);float r=length(fract(u*9.)-.5-.3*vec2(hash(c+3.)-.5,hash(c+7.)-.5));o=vec4(1.,step(.45,hash(c+Born))*smoothstep(.34,.2,r)*.6,0.,1.);return;}
 vec2 a=texture(A,u).rg,l=-a;
 l+=.2*(texture(A,u+h.xy).rg+texture(A,u-h.xy).rg+texture(A,u+h.yx).rg+texture(A,u-h.yx).rg);
 l+=.05*(texture(A,u+h.xx).rg+texture(A,u-h.xx).rg+texture(A,u+vec2(h.x,-h.x)).rg+texture(A,u-vec2(h.x,-h.x)).rg);
 float r=a.x*a.y*a.y;a+=vec2(l.x-r+FK.x*(1.-a.x),.5*l.y+r-(FK.x+FK.y)*a.y);
 for(int i=0;i<4;i++)if(Drop[i].z>0.)a.y=max(a.y,.75*Drop[i].w*smoothstep(Drop[i].z,Drop[i].z*.3,length(u-Drop[i].xy)));
 o=vec4(clamp(a,0.,1.),0.,1.);}`;
