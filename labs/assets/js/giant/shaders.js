// The graphics programs of a world without a surface. FLOW writes the wind on a globe, CARRY moves the cloud along it,
// SPACE lights the globe with its air, its heat and its star, DOWN and UP spread the light, FILM develops the picture.
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp samplerCube;
out vec4 O;
`;
const FACE = `uniform float N;uniform int Face;
vec3 place(){vec2 q=gl_FragCoord.xy/N*2.-1.;float u=q.x,v=q.y;
return normalize(Face==0?vec3(1.,-v,-u):Face==1?vec3(-1.,-v,u):Face==2?vec3(u,1.,v):Face==3?vec3(u,-1.,-v):Face==4?vec3(u,-v,1.):vec3(-u,-v,-1.));}
`;
const NOISE = `uvec3 h3(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
float ht(vec3 i){return float(h3(uvec3(ivec3(i)+4096)).x>>8u)/16777216.*2.-1.;}
float ns(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(mix(ht(i),ht(i+vec3(1,0,0)),f.x),mix(ht(i+vec3(0,1,0)),ht(i+vec3(1,1,0)),f.x),f.y),mix(mix(ht(i+vec3(0,0,1)),ht(i+vec3(1,0,1)),f.x),mix(ht(i+vec3(0,1,1)),ht(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const ROW = `uniform sampler2D Band;
vec4 row(float s,float r){return textureLod(Band,vec2(s*.5+.5,r),0.);}
`;

/** The wind, as a tangent vector in radians a step. A stream function, so it never piles up and never runs dry. */
export const FLOW = HEAD + FACE + NOISE + ROW + `uniform float T,Fine,Seed;uniform vec4 Storm[12],Shape[12];uniform int Count;uniform vec4 Wave[3];
float psi(vec3 p){
  float st=row(p.y,.75).y,a=0.;vec3 q=vec3(p.x,p.y*2.3,p.z)*Fine+Seed,d=vec3(.31,.17,-.23)*T;
  a+=ns(q+d)*.62;a+=ns(q*2.03-d*1.3+7.1)*.30;a+=ns(q*4.1+d*1.9+3.3)*.13;
  a*=st/Fine*1.9;float calm=1.;
  for(int i=0;i<3;i++)if(Wave[i].y>0.){float z=(p.y-Wave[i].x)/Wave[i].z;a+=Wave[i].w*exp(-z*z)*cos(Wave[i].y*atan(p.z,p.x)+T*.5);}
  for(int i=0;i<Count;i++){vec3 c=Storm[i].xyz;vec3 e=normalize(vec3(-c.z,0.,c.x)),n=cross(c,e);if(n.y<0.)n=-n;
    float x=dot(p,e)/Shape[i].x,y=dot(p,n)/Shape[i].y;if(dot(p,c)>.3)calm*=1.-.9*exp(-.22*(x*x+y*y));}
  a*=calm;
  for(int i=0;i<Count;i++){vec3 c=Storm[i].xyz;vec3 e=normalize(vec3(-c.z,0.,c.x)),n=cross(c,e);
    float x=dot(p,e)/Shape[i].x,y=dot(p,n)/Shape[i].y;if(dot(p,c)>.3)a+=Storm[i].w*exp(-.5*(x*x+y*y));}
  return a;}
void main(){vec3 p=place(),a=abs(p.y)<.9?vec3(0,1,0):vec3(1,0,0),e=normalize(cross(a,p)),n=cross(p,e);float h=.004;
  vec3 g=e*(psi(normalize(p+e*h))-psi(normalize(p-e*h)))+n*(psi(normalize(p+n*h))-psi(normalize(p-n*h)));
  vec3 v=cross(p,g/(2.*h));float c=length(p.xz);
  if(c>1e-4)v+=vec3(-p.z,0.,p.x)/c*-row(p.y,.75).x;
  O=vec4(v,0.);}`;

const BACK = `uniform samplerCube Flow,Dye;
vec3 back(vec3 p,float k){vec3 m=normalize(p-textureLod(Flow,p,0.).xyz*k*.5);return normalize(p-textureLod(Flow,m,0.).xyz*k);}
`;
/** The cloud a step later. x: the latitude it came from, as a sine. y: fine texture. z: the storm it belongs to. */
export const CARRY = HEAD + FACE + NOISE + ROW + BACK + `uniform float T,Relax,Seed,Fresh;uniform vec4 Storm[12],Shape[12];uniform int Count;
void main(){vec3 p=place();vec4 d=textureLod(Dye,back(p,1.),0.);
  vec3 q=vec3(p.x,p.y*3.4,p.z);
  float wob=ns(q*5.+Seed+T*.04)*.5+ns(q*11.-Seed-T*.05)*.3;
  float grain=ns(q*21.+Seed+T*.09)*.6+ns(q*47.-T*.11)*.55;
  float st=0.;
  for(int i=0;i<Count;i++){vec3 c=Storm[i].xyz;vec3 e=normalize(vec3(-c.z,0.,c.x)),n=cross(c,e);
    float x=dot(p,e)/Shape[i].x,y=dot(p,n)/Shape[i].y;if(dot(p,c)>.3){float r=x*x+y*y;float z=Shape[i].z;st+=z*smoothstep(1.7,.5,r)-(z>.8?.5*smoothstep(1.5,2.2,r)*smoothstep(4.2,2.6,r):0.);}}
    float mott=1.+.55*ns(q*17.+T*.05);
  vec4 want=vec4(p.y+wob*.016,grain,clamp(st*(st>0.?mott*.8:1.),-1.,1.),1.);
  float k=mix(Relax,1.,Fresh);
  O=vec4(mix(d.x,want.x,k),mix(d.y,want.y,min(1.,k*1.6)),mix(d.z,want.z,min(1.,k*(abs(want.z)>.02?2.2:1.3))),1.);}`;

/** The whole view in light: sky, star, globe, air. Lengths are in planet radii; a white sheet facing the star returns 1. */
export const SPACE = HEAD + NOISE + ROW + BACK + `uniform vec2 R,Off;uniform vec3 Eye,L,Light,Star,StormC,Air,Glow;uniform mat3 M,Turn;
uniform float F,Flat,K,H,Tau,Sun,Hot,Cold,Shift,Seen,Haze,Raw,Relief,N,Dim,Swing;
const vec3 C2=vec3(14388.)/vec3(.610,.550,.465);
float hash(vec3 i){return float(h3(uvec3(ivec3(i)+9000)).y>>8u)/16777216.;}
vec3 sky(vec3 d){vec3 c=vec3(0.);
  for(int k=0;k<2;k++){float n=k==0?90.:190.;vec3 a=abs(d);vec3 q=a.x>a.y&&a.x>a.z?vec3(d.yz/a.x,sign(d.x)*3.):a.y>a.z?vec3(d.xz/a.y,sign(d.y)*5.):vec3(d.xy/a.z,sign(d.z)*7.);
    vec2 g=q.xy*n,i=floor(g);vec3 id=vec3(i,q.z+float(k)*11.);float h=hash(id);
    if(h>.965){vec2 o=vec2(hash(id+31.),hash(id+57.))*.7+.15;float r=length(g-i-o)/n*R.y*F*.5,b=pow(max(hash(id+83.),0.),7.);
      c+=mix(vec3(1.,.78,.6),vec3(.7,.82,1.),hash(id+7.))*(.03+1.3*b)*exp(-r*r*(1.5-b));}}
  return c;}
float lod=0.;
vec3 cloud(vec3 p,out float top,out float belt){                  // colour of the cloud top, its height, its share of a belt
  vec3 b=back(p,K);vec4 d=textureLod(Dye,b,lod);float s=clamp(d.x,-1.,1.);vec4 c=row(s,.25);
  belt=c.a;top=(1.-belt)*.55+d.y*.32+abs(d.z)*.7;
  vec3 a=c.rgb*(1.+.17*d.y*(.45+.55*belt));
  a=mix(a,mix(StormC*vec3(1.4,1.49,1.5),StormC*vec3(.95,.72,.62),smoothstep(.45,.95,d.z+.12*d.y))*(1.+.3*d.y),smoothstep(.10,.55,d.z)*.94*(1.-.95*Haze));
  return mix(a,vec3(.93,.91,.86)*max(max(c.r,c.g),c.b)*1.04,smoothstep(.12,.8,-d.z)*.8*(1.-.95*Haze));}
void main(){
  vec2 u=(gl_FragCoord.xy-.5*R)/(.5*min(R.x,R.y))-Off;
  vec3 d=normalize(M*vec3(u,F)),q=vec3(1.,1./(1.-Flat),1.);
  // the globe's own frame, where it is a ball
  mat3 G=transpose(Turn);vec3 e=(G*Eye)*q,w=(G*d)*q;float wl=length(w);w/=wl;
  float b=dot(e,w),r2=dot(e,e)-b*b,rad=sqrt(max(r2,0.)),px=2.*length(Eye)/(F*min(R.x,R.y));
  float cover=b<0.?clamp(.5+(1.-rad)/px,0.,1.):0.;
  vec3 l=G*L,ls=normalize(l);
  float cs=dot(d,L),ang=acos(clamp(cs,-1.,1.));
  vec3 col=sky(d)*Dim;
  if(Raw<.5){                                                       // the star: a disc darker at its edge, and the light it spills in the lens
    float x=ang/Sun,edge=px*.7/length(Eye)/Sun;float disc=1.-smoothstep(1.-edge,1.+edge,x);
    float mu=sqrt(max(1.-x*x,0.));
    col=mix(col,Star*Dim*(2.4+42.*exp(-Sun*60.))*(.22+.78*pow(mu,.8))*(1.+.10*ns(d*70.)+.07*ns(d*170.)),disc);
    float far=max(ang-Sun*.8,0.);col+=Star*Seen*Dim*(.016/(far*far*18.+.012)+.10*exp(-far*3.4));
  }
  vec3 ball=vec3(0.);
  if(cover>0.){
    vec3 p=normalize(e+w*(-b-sqrt(max(1.-r2,0.)))),n=normalize(p*q);
    lod=max(0.,log2(px*N*.5/sqrt(max(dot(n,-normalize(G*d)),.04))));
    float top,belt;vec3 a=cloud(p,top,belt);
    if(Relief>0.){                                                 // the cloud tops are uneven: tilt the face by their slope
      vec3 t=normalize(cross(vec3(0.,1.,.001),p)),s=cross(p,t);float o=.011,h1,h2,z;lod+=1.2;cloud(p,top,z);cloud(normalize(p+t*o),h1,z);cloud(normalize(p+s*o),h2,z);
      n=normalize(n-(t*(h1-top)+s*(h2-top))*Relief*(.12+.88*smoothstep(.02,.45,dot(n,l))));n=normalize(n);}
    float m0=dot(n,l),m=max(dot(n,-normalize(G*d)),.02),flatm=dot(normalize(p*q),l),s=max(sin(Sun),.035);
    float lit=m0>s?m0:m0<-s?0.:(m0+s)*(m0+s)/(4.*s);
    lit*=smoothstep(-s-.02,s+.05,flatm);
    float g=lit>0.?pow(max(lit,1e-4),.92)*pow(m,-.08):0.;           // Minnaert, k = 0.92
    vec3 through=exp(-Tau*vec3(.35,.62,1.15)/(max(flatm,0.)+.09));
    ball=a*Light*g*through*mix(1.,.9,Haze);
    if(Hot>700.){                                                  // its own heat
      vec3 h=vec3(l.x*cos(Shift)-l.z*sin(Shift),l.y,l.x*sin(Shift)+l.z*cos(Shift));float y=max(dot(p,h),0.);
      float t4=pow(Cold/Hot,4.);float t=Hot*pow(max(t4+(1.-t4)*y,1e-6),.25)*(1.+Swing*((belt-.5)+.6*(.4-top)));
      ball+=Glow*min(exp(C2/Hot-C2/max(t,250.)),vec3(3.));}
  }
  // the air above the cloud: one column of light, whether the line of sight ends on the cloud or passes over it
  vec3 near=e-w*b;float alt=max(rad-1.,0.);vec3 pt=rad<1.?normalize(e+w*(-b-sqrt(max(1.-r2,0.)))):near/max(rad,1e-3);
  vec3 up=normalize(pt*q);float mv=rad<1.?abs(dot(pt,w)):0.;
  float column=b<0.?Tau*exp(-alt/H)*(rad<1.?1./(mv+.55*sqrt(H)):2./(.55*sqrt(H))):0.;
  float s0=dot(up,l),wide=sqrt(2.*H)+sin(Sun)*.8;
  float day=smoothstep(-wide*1.2,wide*1.6,s0);
  vec3 dusk=exp(-Tau*vec3(.25,.55,1.2)/(max(s0,0.)+.12));
  float ph=.0597*(1.+cs*cs)*1.6+.10*(1.-.6*.6)/pow(max(1.+.6*.6-1.2*cs,.05),1.5);
  vec3 air=Air*Light*dusk*day*ph*mix(3.2,4.3,Haze)*(1.-exp(-column*1.4));
  float veil=(1.-exp(-column*.7))*(rad<1.?mix(1.,.5,smoothstep(0.,.6,mv)):1.);
  O=vec4(max(mix(col,ball*(1.-veil),cover)*(1.-(1.-cover)*veil*.8)+air*(Raw>.5?0.:1.),vec3(0.)),1.);
  if(any(isnan(O))||any(isinf(O)))O=vec4(0.,0.,0.,1.);
}`;

export const DOWN = HEAD + `uniform sampler2D A;uniform vec2 R;uniform float First,Expo;
void main(){vec2 u=gl_FragCoord.xy/R,h=.5/R;vec3 c=vec3(0.);
for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 s=texture(A,u+vec2(x,y)*h*1.4).rgb;float w=(x==0?2.:1.)*(y==0?2.:1.)/16.;
  if(First>.5){s=min(s*Expo,vec3(24.));float l=max(s.r,max(s.g,s.b));s*=max(l-1.,0.)/max(l,1e-3);}c+=s*w;}
O=vec4(c,1.);}`;
export const UP = HEAD + `uniform sampler2D A,B;uniform vec2 R;
void main(){vec2 u=gl_FragCoord.xy/R,h=1./R;vec3 c=vec3(0.);
for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)c+=texture(A,u+vec2(x,y)*h*1.2).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.;
O=vec4(texture(B,u).rgb+c*.86,1.);}`;

/** Exposure, bloom, a film curve that lets bright colour run to white, and a grain that hides the steps of 8 bits. */
export const FILM = HEAD + `uniform sampler2D A,B;uniform vec2 R;uniform float Expo,Open,Raw,T;
float g(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 u=gl_FragCoord.xy/R;vec3 c=texture(A,u).rgb;
if(Raw>.5){O=vec4(c,1.);return;}
c=c*Expo+texture(B,u).rgb*.045;
float l=max(dot(c,vec3(.2126,.7152,.0722)),1e-5);
c=max(mix(vec3(l),c,1.16),0.);c=mix(c,vec3(l),smoothstep(1.6,16.,l)*.7);
vec3 t=(c*(2.35*c+.03))/(c*(2.27*c+.62)+.14);
c=clamp(t,0.,1.)*Open;
c=mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c));
O=vec4(c+(g(gl_FragCoord.xy+T)-.5)/255.,1.);}`;
