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
export const CARRY = HEAD + FACE + NOISE + ROW + BACK + `uniform float T,Relax,Seed,Fresh,Grain;uniform vec4 Storm[12],Shape[12];uniform int Count;
void main(){vec3 p=place();vec4 d=textureLod(Dye,back(p,1.),0.);
  vec3 q=vec3(p.x,p.y*3.4,p.z);
  float wob=ns(q*5.+Seed+T*.04)*.5+ns(q*11.-Seed-T*.05)*.3;
  float grain=ns(q*21.*Grain+Seed+T*.09)*.6+ns(q*47.*Grain-T*.11)*.55;
  float st=0.;
  for(int i=0;i<Count;i++){vec3 c=Storm[i].xyz;vec3 e=normalize(vec3(-c.z,0.,c.x)),n=cross(c,e);
    float x=dot(p,e)/Shape[i].x,y=dot(p,n)/Shape[i].y;if(dot(p,c)>.3){float r=x*x+y*y;float z=Shape[i].z;st+=z*smoothstep(1.7,.5,r)-(z>.8?.5*smoothstep(1.5,2.2,r)*smoothstep(4.2,2.6,r):0.);}}
    float mott=1.+.55*ns(q*17.+T*.05);
  vec4 want=vec4(p.y+wob*.016,grain,clamp(st*(st>0.?mott*.8:1.),-1.,1.),1.);
  float k=mix(Relax,1.,Fresh);
  O=vec4(mix(d.x,want.x,k),mix(d.y,want.y,min(1.,k*1.6)),mix(d.z,want.z,min(1.,k*(abs(want.z)>.02?2.2:1.3))),1.);}`;

// The view, shared by every world: sky, star, globe, air. Lengths are in planet radii; a white sheet facing the star returns 1.
const VIEW = NOISE + ROW + BACK + `uniform vec2 R,Off;uniform vec3 Eye,L,Light,Star,StormC,Air,Glow;uniform mat3 M,Turn;
uniform float F,Flat,K,H,Tau,Sun,Hot,Cold,Shift,Seen,Haze,Raw,Relief,N,Dim,Swing,Sil,Mns,Veil;
const vec3 C2=vec3(14388.)/vec3(.610,.550,.465);
float hash(vec3 i){return float(h3(uvec3(ivec3(i)+9000)).y>>8u)/16777216.;}
vec3 sky(vec3 d){vec3 c=vec3(0.);
  for(int k=0;k<2;k++){float n=k==0?90.:190.;vec3 a=abs(d);vec3 q=a.x>a.y&&a.x>a.z?vec3(d.yz/a.x,sign(d.x)*3.):a.y>a.z?vec3(d.xz/a.y,sign(d.y)*5.):vec3(d.xy/a.z,sign(d.z)*7.);
    vec2 g=q.xy*n,i=floor(g);vec3 id=vec3(i,q.z+float(k)*11.);float h=hash(id);
    if(h>.965){vec2 o=vec2(hash(id+31.),hash(id+57.))*.7+.15;vec2 m=(i+o)/n;vec3 sd=a.x>a.y&&a.x>a.z?vec3(sign(d.x),m):a.y>a.z?vec3(m.x,sign(d.y),m.y):vec3(m,sign(d.z));float r=distance(d,normalize(sd))*R.y*F*.5,b=pow(max(hash(id+83.),0.),7.);
      c+=mix(vec3(1.,.78,.6),vec3(.7,.82,1.),hash(id+7.))*(.03+1.3*b)*exp(-r*r*(1.5-b));}}
  return c;}
`;
const EYE = `void main(){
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
    ball=face(p,n,l,-normalize(G*d),px);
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

/** A world without a surface. */
export const SPACE = HEAD + VIEW + `float lod=0.;
vec3 cloud(vec3 p,out float top,out float belt){                  // colour of the cloud top, its height, its share of a belt
  vec3 b=back(p,K);vec4 d=textureLod(Dye,b,lod);float s=clamp(d.x,-1.,1.);vec4 c=row(s,.25);
  belt=c.a;top=(1.-belt)*.55+d.y*.32+abs(d.z)*.7;
  vec3 a=c.rgb*(1.+.17*d.y*(.45+.55*belt));
  a=mix(a,mix(StormC*vec3(1.4,1.49,1.5),StormC*vec3(.95,.72,.62),smoothstep(.45,.95,d.z+.12*d.y))*(1.+.3*d.y),smoothstep(.10,.55,d.z)*.94*(1.-.95*Haze));
  return mix(a,vec3(.93,.91,.86)*max(max(c.r,c.g),c.b)*1.04,smoothstep(.12,.8,-d.z)*.8*(1.-.95*Haze));}
vec3 face(vec3 p,vec3 n,vec3 l,vec3 v,float px){vec3 n0=n;
    lod=max(0.,log2(px*N*.5/sqrt(max(dot(n,v),.04))));
    float top,belt;vec3 a=cloud(p,top,belt);
    if(Relief>0.){                                                 // the cloud tops are uneven: tilt the face by their slope
      vec3 t=normalize(cross(vec3(0.,1.,.001),p)),s=cross(p,t);float o=.011,h1,h2,z;lod+=1.2;cloud(p,top,z);cloud(normalize(p+t*o),h1,z);cloud(normalize(p+s*o),h2,z);
      n=normalize(n-(t*(h1-top)+s*(h2-top))*Relief*(.12+.88*smoothstep(.02,.45,dot(n,l))));n=normalize(n);}
    float m0=dot(n,l),m=max(dot(n,v),.02),flatm=dot(n0,l),s=max(sin(Sun),.035);
    float lit=m0>s?m0:m0<-s?0.:(m0+s)*(m0+s)/(4.*s);
    lit*=smoothstep(-s-.02,s+.05,flatm);
    float g=lit>0.?pow(max(lit,1e-4),.92)*pow(m,-.08):0.;           // Minnaert, k = 0.92
    vec3 through=exp(-Tau*vec3(.35,.62,1.15)/(max(flatm,0.)+.09));
    vec3 heat=vec3(0.);
    if(Hot>700.){                                                  // its own heat
      vec3 h=vec3(l.x*cos(Shift)-l.z*sin(Shift),l.y,l.x*sin(Shift)+l.z*cos(Shift));float y=max(dot(p,h),0.);
      float t4=pow(Cold/Hot,4.);float t0=Hot*pow(max(t4+(1.-t4)*y,1e-6),.25),t=t0*(1.+Swing*((belt-.5)+.6*(.4-top)));
      float at=t0*(1.+.10*(.45-top)),sil=Sil*(1.-smoothstep(1480.,1610.,at)),mns=Mns*(1.-smoothstep(1180.,1290.,at));   // cloud where the air is under the dew point: silicate at 1,550 K, manganese sulphide at 1,237 K, both at 0.03 bar
      a=mix(mix(a,vec3(.15,.14,.13),.6*mns),vec3(.52,.50,.47)*(.72+.56*top),.7*sil);
      heat=Glow*min(exp(C2/Hot-C2/max(t,250.)),vec3(3.))*(1.-.4*sil);}
    return a*Light*g*through*mix(1.,.9,Haze)+heat;}
` + EYE;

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
vec3 b=texture(B,u).rgb;c=c*Expo+b*.045+max(b-.5,0.)*vec3(.05,.013,.004);   // red light scattered back through the film
float l=max(dot(c,vec3(.2126,.7152,.0722)),1e-5);
c=max(mix(vec3(l),c,1.16),0.);c=mix(c,vec3(l),smoothstep(1.6,16.,l)*.7);
vec3 t=(c*(2.35*c+.03))/(c*(2.27*c+.62)+.14);
c=clamp(t,0.,1.);float m=dot(c,vec3(.25,.65,.10));c+=vec3(-.0010,.0004,.0022)*(1.-smoothstep(0.,.2,m))*smoothstep(0.,.02,m);c*=mix(vec3(1.),vec3(1.02,1.,.965),smoothstep(.3,.9,m));c*=Open;
c=mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c));
O=vec4(c+(g(gl_FragCoord.xy+T)-.5)/255.,1.);}`;

// ---- rivers -----------------------------------------------------------------------------------------------------------
const AT = `vec3 at(vec2 c){vec2 q=c/N*2.-1.;float u=q.x,v=q.y;return normalize(Face==0?vec3(1.,-v,-u):Face==1?vec3(-1.,-v,u):Face==2?vec3(u,1.,v):Face==3?vec3(u,-1.,-v):Face==4?vec3(u,-v,1.):vec3(-u,-v,-1.));}
`;
/** Plates that drift, before any river. x: height above the sea. y: the land that drains through here, in steradians. z: how fast the ground rises. */
export const PLATES = HEAD + FACE + NOISE + `const mat3 TW=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fbm(vec3 p,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*ns(p);p=TW*p*2.03+3.7;a*=.5;}return s;}
uniform vec3 From;uniform vec4 Plate[14],Pole[14];uniform float Level;
void main(){vec3 p=place(),q=p+From,w=vec3(fbm(q*1.7,5),fbm(q*1.7+5.2,5),fbm(q*1.7+9.1,5)),s=normalize(p+w*.42);
  float d1=9.,d2=9.;vec4 a=vec4(0.),b=a,pa=a,pb=a;float crust=0.,sum=0.;
  for(int i=0;i<14;i++){float d=distance(s,Plate[i].xyz),k=exp(-d*9.);crust+=k*Plate[i].w;sum+=k;
    if(d<d1){d2=d1;b=a;pb=pa;d1=d;a=Plate[i];pa=Pole[i];}else if(d<d2){d2=d;b=Plate[i];pb=Pole[i];}}
  float push=dot(cross(pa.xyz,p)-cross(pb.xyz,p),normalize(b.xyz-a.xyz)),near=exp(-(d2-d1)*7.),line=exp(-(d2-d1)*20.);   // two plates that close raise a range along their border
  float h=crust/sum*.55+fbm(q*1.5+w*.5,7)*.75+max(push,0.)*near*.35-max(-push,0.)*line*.25;
  O=vec4(h-Level,0.,max(.012,.05+.34*fbm(q*2.6+4.,4)+2.1*max(push,0.)*near),0.);}`;
/** Where the water of each place runs: the steepest of its eight neighbours. w: 0 in a pit. */
export const RUNS = HEAD + FACE + AT + `uniform samplerCube Land;
void main(){vec2 c=gl_FragCoord.xy;vec3 p=at(c);float h=texture(Land,p).x,best=0.;vec4 r=vec4(0.);
  for(int k=0;k<9;k++){if(k==4)continue;vec3 n=at(c+vec2(k%3-1,k/3-1));float s=(h-texture(Land,n).x)/distance(p,n);if(s>best){best=s;r=vec4(n,1.);}}O=r;}`;
/** One step of rivers cutting rising land: the stream power law, dh/dt = U - K A^0.5 S, solved for the new height (Braun and Willett 2013); the drained area is passed down a cell a step. */
export const CARVE = HEAD + FACE + AT + `uniform samplerCube Land,Runs;uniform float Dt;
void main(){vec2 c=gl_FragCoord.xy;vec3 p=at(c);vec4 m=texture(Land,p),r=texture(Runs,p);
  float cell=distance(at(c+vec2(.5,0.)),at(c-vec2(.5,0.)))*distance(at(c+vec2(0.,.5)),at(c-vec2(0.,.5))),A=cell,low=1e9,mean=0.;
  for(int k=0;k<9;k++){if(k==4)continue;vec3 n=at(c+vec2(k%3-1,k/3-1));vec4 x=texture(Land,n),t=texture(Runs,n);float d=distance(p,n);
    if(t.w>.5&&distance(t.xyz,p)<.55*d)A+=x.y;low=min(low,x.x);mean+=x.x*.125;}
  float h=m.x;
  if(h>0.){if(r.w>.5){float hr=max(texture(Land,r.xyz).x,-.02),f=Dt*sqrt(A)/distance(p,r.xyz);h=(h+Dt*m.z+f*hr)/(1.+f);}else h=max(h+Dt*m.z,low+1e-5);
    h=max(mix(h,mean,.02),1e-4);}
  O=vec4(h,A,m.z,0.);}`;
/** The same land on a finer or a softer globe. */
export const COPY = HEAD + FACE + `uniform samplerCube Land;void main(){O=textureLod(Land,place(),0.);}`;
/** Cells of one size, added to a globe of fine detail. x: round billows. y: a number per cell. z: distance to the next cell. */
export const CELLS = HEAD + FACE + NOISE + `uniform float S;uniform vec3 W;
void main(){vec3 q=place()*S,b=floor(q);float f1=9.,f2=9.,id=0.;
  for(int k=0;k<27;k++){vec3 c=b+vec3(k%3-1,(k/3)%3-1,k/9-1);vec3 a=vec3(h3(uvec3(ivec3(c)+6000))>>8u)/16777216.;float d=distance(q,c+a);if(d<f1){f2=f1;f1=d;id=a.x;}else if(d<f2)f2=d;}
  O=vec4(clamp(1.-f1*1.05,0.,1.)*W.x,id*W.y,(f2-f1)*W.z,0.);}`;
/** One long crack across ice, a double ridge with a dark floor, as on Europa. */
export const LINEA = HEAD + FACE + NOISE + `uniform vec4 Way,Span;uniform float I;
void main(){vec3 p=place();float x=dot(p,Way.xyz)-Span.w+.030*ns(p*3.1+I)+.007*ns(p*13.+I),along=dot(p,Span.xyz),r=Way.w;
  float end=smoothstep(-.1,.35,along),d=abs(x)/r;if(d>5.||end<=0.)discard;
  float ridge=exp(-(d-1.)*(d-1.)*5.),floor_=exp(-d*d*4.);
  O=vec4((ridge*.22-floor_*.16)*r*end,0.,0.,(floor_*.9+.35*exp(-d*d*.35)*(.6+.8*ns(p*31.+I)))*end);}`;

// ---- ground -----------------------------------------------------------------------------------------------------------
const LAND = `const mat3 TW=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fbm(vec3 p,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*ns(p);p=TW*p*2.03+3.7;a*=.5;}return s;}
float ridge(vec3 p,int n){float a=.5,s=0.,w=1.;for(int i=0;i<n;i++){float r=1.-abs(ns(p)*1.7);r=max(r,0.);r*=r;s+=a*r*w;w=clamp(r*1.6,0.,1.);p=TW*p*2.07+1.9;a*=.5;}return s;}
`;
const BOWL = `float bowl(float d,float D,float flat_,float peak){                 // Pike's shapes: deep and simple when small, shallow and flat when large
  float deep=.155*min(D,.004*pow(max(D/.004,1e-4),.30)),rim=deep*.30,h=0.;
  if(d<1.)h=-deep*(1.-smoothstep(flat_,1.,d))+rim*smoothstep(flat_,1.,d)+deep*.42*peak*exp(-d*d*70.);
  else h=rim*pow(d,-3.4)*smoothstep(2.1,1.15,d);
  return h;}
`;
/** One young crater and its rays, added to the ground. */
export const RAYS = HEAD + FACE + NOISE + BOWL + `uniform vec4 Young;uniform float I,Bright;
void main(){vec3 p=place(),c=Young.xyz;float R=Young.w,d=distance(p,c)/R;if(d>26.)discard;
  vec3 e=normalize(cross(c,vec3(.31,.9,.2))),n=cross(c,e);vec2 a=vec2(dot(p,e),dot(p,n));a/=max(length(a),1e-5);
  float sw=ns(p*4.+I)*.10+ns(p*11.)*.035;a=vec2(a.x-a.y*sw,a.y+a.x*sw);
  float ray=pow(clamp(ns(vec3(a*7.,I*5.))*.7+ns(vec3(a*19.,I*3.))*.5+.12,0.,1.),1.3)*clamp(.62+.9*ns(p*13.+I*2.)+.7*ns(p*37.),0.,1.3);
  O=vec4(bowl(d*(1.+.05*ns(p/R*1.3)),2.*R,.6,1.),0.,(exp(-d*d*.30)*.7+ray*1.5*exp(-d*.17)*smoothstep(.9,2.2,d))*Bright*smoothstep(26.,18.,d),0.);}`;
/** One size of crater, added to the ground: height, and how fresh. Drawn many times, a size at a time, so the program stays small. */
export const PITS = HEAD + FACE + NOISE + LAND + BOWL + `uniform vec3 From;uniform float Pits,S,Plains;uniform int O_;
void main(){vec3 p=place(),q0=p+From;float s=S,h=0.,fresh=0.,much=Pits;
  if(Plains>.5){vec3 w=vec3(fbm(q0*1.3,3),fbm(q0*1.3+5.2,3),fbm(q0*1.3+9.1,3));much*=1.-.78*smoothstep(.02,-.20,fbm(q0*1.15+w*.8,5));}
  vec3 q=p*s+From*1.7,b=floor(q);float wob=ns(p*s*3.1+From)*.10+ns(p*s*9.+From)*.05;
  for(int k=0;k<27;k++){vec3 id=b+vec3(k%3-1,(k/3)%3-1,k/9-1);uvec3 u=h3(uvec3(ivec3(id)+7000+O_*131));vec3 a=vec3(u>>8u)/16777216.;
    // a crater never reaches past the 27 cells searched
    vec3 c=(id+a-From*1.7)/s;float r0=length(c);if(abs(r0-1.)>.35/s)continue;
    uvec3 u2=h3(u);vec3 e=vec3(u2>>8u)/16777216.;if(e.x>much)continue;
    c/=r0;float R=(.09+.20*e.y*e.y)/s,d=distance(p,c)/R*(1.+wob);if(d>2.1)continue;
    float age=mix(.20,1.,e.z*e.z),big=smoothstep(.02,.06,R);
    h+=bowl(d,2.*R,mix(.25,.66,big),big*step(.4,a.x))*age;fresh+=smoothstep(.93,1.,e.z)*exp(-d*d*.9)*.6;}
  O=vec4(h,0.,fresh,0.);}`;
/** The ground of a globe, once. x: height in planet radii. y: tone. z: rays, or how wet. w: cracks. Built for one kind of ground at a time. */
export const ground = look => HEAD + `#define LOOK ${look}\n` + FACE + NOISE + LAND + `uniform vec3 From;uniform samplerCube Land;uniform float LN;
vec4 land(vec3 p){vec3 a=abs(p.y)<.9?vec3(0,1,0):vec3(1,0,0),e=normalize(cross(a,p))*.7/LN,n=cross(p,e);return .25*(texture(Land,p+e)+texture(Land,p-e)+texture(Land,p+n)+texture(Land,p-n));}
void main(){vec3 p=place(),q=p+From;vec3 w=vec3(fbm(q*1.3,3),fbm(q*1.3+5.2,3),fbm(q*1.3+9.1,3));float h=0.,tone=0.,z=0.,crack=0.;
#if LOOK==4
  float sea=smoothstep(.02,-.20,fbm(q*1.15+w*.8,5));
  h=.0024*fbm(q*2.2+w*.5,7);tone=fbm(q*2.1+w*1.4,6)*.8+fbm(q*13.,3)*.35-sea*.55;h-=sea*.0009;
  h+=.0005*fbm(q*46.,3);
#elif LOOK==5
  vec4 e=land(p+.0012*vec3(ns(q*60.),ns(q*60.+5.),ns(q*60.+9.)));h=.0052*(e.x>0.?e.x:e.x*.35)+.00035*fbm(q*31.,5);
  float cut=smoothstep(-8.6,-5.2,log(max(e.y,1e-9)))*step(0.,e.x);z=0.;
  tone=fbm(q*1.6+w*2.2,6)*1.3+.25*ns(vec3(q.x,q.y*5.,q.z)*9.+w*6.)*.5+clamp(e.x*.35,-.3,.5);crack=cut;
#elif LOOK==2
  float mess=smoothstep(.04,.24,fbm(q*2.1+w*1.3+3.,6));                                   // chaos: blocks broken loose and frozen in again
  h=.0010*fbm(q*2.+w,7)+.0003*fbm(q*38.,4)+mess*.0011*(ridge(q*15.+w*2.,5)-.4);tone=fbm(q*1.5+w*1.5,6)*1.0-mess*.25+.2*fbm(q*27.,4);crack=mess*.45;
#elif LOOK==3
  vec3 x=q*4.2+w*1.7+vec3(ns(q*7.),ns(q*7.+5.),ns(q*7.+9.))*.34+vec3(ns(q*19.),ns(q*19.+5.),ns(q*19.+9.))*.10;float line=0.;
  for(int o=0;o<3;o++){vec3 b=floor(x);float f1=9.,f2=9.,id=0.;
    for(int k=0;k<27;k++){vec3 c=b+vec3(k%3-1,(k/3)%3-1,k/9-1);vec3 a=vec3(h3(uvec3(ivec3(c)+5000+o*77))>>8u)/16777216.;float d=distance(x,c+a);if(d<f1){f2=f1;f1=d;id=a.x;}else if(d<f2)f2=d;}
    float e=exp(-(f2-f1)*(o==0?13.:9.));line=max(line,e*(o==0?1.:o==1?.62:.36));h+=(id-.5)*.0011/float(o+1)-.0006*e;tone+=(id-.5)*(o==0?.38:.3);x=TW*x*2.7+w*2.;}
  h+=.0018*fbm(q*2.4+w,6);tone+=fbm(q*6.+w*2.,5)*.6;crack=line;
#else
  vec4 e=land(p+.0012*vec3(ns(q*60.),ns(q*60.+5.),ns(q*60.+9.)));
  h=e.x>0.?mix(.0016,.0034,smoothstep(0.,.9,e.x))*e.x+.00022*fbm(q*37.,4)*smoothstep(0.,.1,e.x):.0060*e.x;h=e.x>0.?max(h,.00001):min(h,-.00001);
  crack=smoothstep(-9.2,-5.4,log(max(e.y,1e-9)))*step(0.,e.x);tone=fbm(q*2.3+w*1.8,6)*1.1;z=.5+.9*fbm(q*1.9+17.+w,5)+.55*crack;
#endif
  O=vec4(h,tone,z,crack);}`;

/** The slope of that ground: xyz the way it faces, w its height. */
export const SLOPE = HEAD + FACE + `uniform samplerCube Mat;uniform float Sea,Steep;
float at(vec3 p){return max(textureLod(Mat,p,0.).x,Sea);}
void main(){vec3 p=place(),a=abs(p.y)<.9?vec3(0,1,0):vec3(1,0,0),e=normalize(cross(a,p)),n=cross(p,e);float s=2.2/N;
  vec3 g=(e*(at(p+e*s)-at(p-e*s))+n*(at(p+n*s)-at(p-n*s)))/(2.*s);
  O=vec4(normalize(p-g*Steep),at(p));}`;

/** A world with a surface, for one kind of ground. */
export const rock = look => HEAD + `#define LOOK ${look}\n` + VIEW + `uniform samplerCube Mat,Nrm;uniform vec3 A,B,C;uniform float Sea,Steep,Ice,Cover,Life,Locked,Low,Clock;uniform samplerCube Fine;
float remap(float x,float a){return clamp((x-a)/max(1.-a,.001),0.,1.);}
float billow(vec3 p,float lod){                                     // fine cloud, carried along the wind in two copies that take turns, so it shears and never tears
  vec3 v=textureLod(Flow,p,0.).xyz;float a=fract(Clock/9.),b=fract(Clock/9.+.5);
  return mix(textureLod(Fine,normalize(p-v*a*9.),lod).x,textureLod(Fine,normalize(p-v*b*9.+.31),lod).x,abs(1.-2.*a));}
float cloudAt(vec3 p,float lod,vec3 l){                             // how dense the cloud is over a place, 0 to 1
  vec4 d=textureLod(Dye,p,lod);float c=row(p.y,.25).a*.95;
  if(Locked>.5){float y=dot(p,l);c=.50+.36*smoothstep(.40,.98,y)-.10*smoothstep(.0,.35,y)*smoothstep(.75,.4,y);}   // a deck under the star, as climate models of locked worlds with a sea grow one (Yang, Cowan and Abbot 2013)
  float x=remap(.5+d.y*1.30+d.z*.34,1.-c*Cover*1.62),k=.66*(1.-x)*(1.-billow(p,lod));
  return remap(x,min(k,.97));}
vec3 face(vec3 p,vec3 n0,vec3 l,vec3 v,float px){
  float mu=max(dot(n0,v),.03),lod=max(0.,log2(px*N*.5/sqrt(max(mu,.06)))-.25);
  vec4 nh=textureLod(Nrm,p,lod),m=textureLod(Mat,p,lod);vec3 n=normalize(nh.xyz+n0-p);float h=nh.w;
  float up=dot(n0,l),s=max(sin(Sun),.006),m0=dot(n,l);
  float lit=m0>s?m0:m0<-s?0.:(m0+s)*(m0+s)/(4.*s);lit*=smoothstep(-s-.004,s+.012,up);
  if(up<.42&&up>-s-.01&&lit>0.){                                    // walk towards the star: does higher ground stand in the way?
    float t=.0022,hid=-1.;for(int i=0;i<18;i++){vec3 q=p*(1.+h*Steep)+l*t;float r=length(q);float g=textureLod(Nrm,q/r,max(0.,log2(t*N*.06))).w;hid=max(hid,(1.+g*Steep-r)/t);t*=1.32;}
    lit*=1.-smoothstep(-s*.8,s*.8+.004,hid);}
  float tone=m.y,rays=min(m.z,1.4),crack=m.w,wet=0.,fog=0.;vec3 a,glow=vec3(0.);
#if LOOK==4
  a=mix(B,A,clamp(.52+tone*.95,0.,1.25));a=mix(a,C*1.15,clamp(rays*.62,0.,.85));a*=vec3(1.+.05*tone,1.,1.-.07*tone);
#elif LOOK==5
  a=mix(B,A,clamp(.60+tone*.75+(h-.001)*60.,0.,1.15));a=mix(a,A*1.18,rays*.5);a=mix(a,B*.8,crack*.45);
  a=mix(a,C,smoothstep(-.012,.012,abs(p.y)+tone*.035-Ice));
#elif LOOK==2
  a=mix(B,A,clamp(.66+tone*.75,0.,1.1));a=mix(a,vec3(.36,.52,.62),smoothstep(.05,-.55,tone)*.65);a=mix(a,vec3(.30,.17,.11),clamp(crack,0.,1.)*.62);a=mix(a,A*1.1,rays*.6);
#elif LOOK==3
  a=mix(A,B,clamp(.5+tone*.6,0.,1.));a*=.085/max(dot((A+B)*.5,vec3(.21,.72,.07)),.02);   // melt and its glass are dark (Essack, Seager and Pajusalu 2020)
  if(Veil>.01){vec3 b=back(p,K);float y=textureLod(Dye,b,max(0.,lod-.6)).y,z=billow(b,lod);       // rock vapour, frozen out as bright cloud away from the star
    fog=Veil*smoothstep(.26,.61,acos(clamp(dot(p,l),-1.,1.))+.20*y+.10*(z-.5))*clamp(.90+.42*y+.38*(z-.5),.25,1.);
    float soft=up>s?up:up<-s?0.:(up+s)*(up+s)/(4.*s);lit=mix(lit,soft,fog);m0=mix(m0,up,fog);a=mix(a,vec3(.82,.80,.77)*(.80+.26*z+.16*y),fog);}
#else
  float deep=clamp((Low-m.x)*620.,0.,1.),land=smoothstep(-.00004,.00006,m.x-Low),high=clamp((h-Low)*230.,0.,1.);
  // where ice holds: by latitude, or on a locked world by the distance from the point under the star
  float cold=(Locked>.5?sqrt(max(.5-.5*dot(p,l),0.)):abs(p.y))+tone*.035+high*.20-Ice,floe=0.,lead=0.;{vec3 fp=normalize(p+.006*vec3(ns(p*41.),ns(p*41.+5.),ns(p*41.+9.)));vec4 t=textureLod(Fine,fp,max(0.,lod-.5));floe=t.y;lead=t.z;}cold+=(floe-.5)*.07+.05*ns(p*7.);float frozen=smoothstep(-.003,.005,cold)*mix(smoothstep(.02,.07,lead),1.,smoothstep(.03,.14,cold));
  float damp=clamp(m.z+.35-1.5*smoothstep(.12,.0,abs(abs(p.y)-.42))*.5,0.,1.);
  vec3 dry=mix(A*1.15,B*1.2,clamp(.35-tone*.7+high*.7,0.,1.));
  dry=mix(dry,mix(vec3(.060,.078,.026),vec3(.026,.052,.016),damp),Life*smoothstep(.38,.66,damp-high*.35));
  dry=mix(dry,vec3(dot(dry,vec3(.21,.72,.07))),.22)*(1.+.35*tone);
  vec3 water=mix(vec3(.032,.135,.150),vec3(.0045,.020,.060),smoothstep(0.,.65,deep));
  dry*=1.-.30*crack;a=mix(water,dry,land);{float seam=smoothstep(.055,.0,abs(ns(p*9.+tone*2.)))*.6+smoothstep(.05,.0,abs(ns(p*21.+tone*3.)))*.35;a=mix(a,C*mix(.80,.98,land)*(1.+.22*tone)*(1.-vec3(.42,.27,.16)*seam*(1.-land)),frozen);}wet=(1.-land)*(1.-frozen);
  if(wet>.5){n=n0;m0=up;lit=m0>s?m0:m0<-s?0.:(m0+s)*(m0+s)/(4.*s);}
#endif
  vec3 through=exp(-Tau*vec3(.35,.62,1.15)/(max(up,0.)+.09));
  float dust=LOOK==4||LOOK==3?.62:LOOK==5?.35:0.,shade=mix(lit,2.*lit/(max(m0,0.)+mu+.02)*.72,dust*step(1e-5,lit));
  vec3 sheet=Light*through,sky_=Air*Light*min(Tau*1.6,.22)*smoothstep(-.12,.45,up),o=a*(shade*sheet+sky_);
#if LOOK==0
  if(wet>0.&&up>-s){vec3 hv=normalize(l+v);float ch=max(dot(n0,hv),.05),c2=ch*ch,U=clamp(4.2+7.*ns(p*3.1+2.)+5.*ns(vec3(p.x,p.y*3.,p.z)*7.)+4.*ns(vec3(p.x,p.y*2.,p.z)*23.),.6,11.),w2=.003+.00512*U+s*s*.25,t2=(1.-c2)/c2,D=exp(-t2/w2)/(w2*c2*c2);     // the star's glitter: wave slopes for a wind of U m/s, in calm and rough patches (Cox and Munk 1954)
    o+=wet*(sky_*1.5+Air*Light*.02*smoothstep(-.1,.5,up))*(.06+.94*pow(1.-mu,5.))*2.2;float F=.02+.98*pow(1.-clamp(dot(v,hv),0.,1.),5.);o+=wet*sheet*min(F*D/(4.*max(mu,.12)),14.)*smoothstep(-s,s+.1,up);}
#endif
#if LOOK==3
  {float y=max(dot(p,l),0.),t4=pow(Cold/Hot,4.),T0=Hot*pow(max(t4+(1.-t4)*y,1e-6),.25);
   float open=smoothstep(.30,.85,crack)*smoothstep(650.,1200.,T0),melt=smoothstep(1613.,1733.,T0+60.*tone+80.*(crack-.5));   // plates of dark crust, liquid between them, and an open sea wherever rock flows: 1,673 K (Kite and others 2016)
   float t=mix(mix(T0*(.66+.05*tone),max(T0*1.02,min(1500.,Hot)),open),T0*(1.+.045*tone),melt);
   glow=Glow*min(exp(C2/Hot-C2/clamp(t,300.,Hot*1.06)),vec3(3.));glow*=1.-.85*fog;o=mix(o,o*.55,melt*(1.-fog))+glow;}
#endif
#if LOOK==0||LOOK==2
  if(Cover>.05){vec3 b=back(p,K);float x=cloudAt(b,max(0.,lod-.6),l),sh=cloudAt(back(normalize(p+l*.012),K),lod+.6,l);
    o*=1.-(1.-exp(-2.6*sh))*.72*smoothstep(-.02,.15,up);
    float deck=cloudAt(back(normalize(p+l*.0045),K),lod,l)+cloudAt(back(normalize(p+l*.011),K),lod+.5,l);      // how much cloud the light crosses before it gets here
    float cl=up>s?up:up<-s?0.:(up+s)*(up+s)/(4.*s),in_=exp(-1.15*max(deck-x*.8,0.)*(1.25-up*.6));
    vec3 white=vec3(.80,.82,.85)*(.46+.54*in_)*(.78+.22*x);o=mix(o,white*cl*sheet+Air*Light*.030*smoothstep(-.12,.3,up),1.-exp(-3.0*x));}
#endif
  return o;}
` + EYE;

/** Thick air over a rock: a deck of acid cloud, whole, broken or gone, with deep pale air under it. */
export const DECK = HEAD + VIEW + `uniform vec3 A,B,C;uniform float Cover,Clock;uniform samplerCube Fine;
float billow(vec3 p,float lod){vec3 v=textureLod(Flow,p,0.).xyz;float a=fract(Clock/9.),b=fract(Clock/9.+.5);
  return mix(textureLod(Fine,normalize(p-v*a*9.),lod).x,textureLod(Fine,normalize(p-v*b*9.+.31),lod).x,abs(1.-2.*a));}
float broad(vec3 p){                                                // masses a third of the globe wide, sheared by the wind that carries the small ones
  float a=textureLod(Dye,p,5.).y;vec3 q=vec3(p.x,p.y*2.1,p.z);return clamp(a*1.1+ns(q*1.7+Clock*.004)*.75+ns(q*3.9-Clock*.006+4.)*.42,-1.,1.);}
float arms(vec3 p,float m){                                         // the sideways Y: a planet-wide wave whose arms trail towards the poles
  float lon=atan(p.z,p.x),y=abs(p.y);return cos(lon-Clock*.03+5.2*y*y+1.1*y+m*1.1)*smoothstep(.93,.62,y)*.62+cos(2.*lon-Clock*.05+8.*y*y+m*1.7+1.)*smoothstep(.9,.5,y)*.38;}
float lift(vec3 p,float lod,vec3 l){                                // height of the cloud top: long streaks everywhere, boiling cells under the star
  vec4 d=textureLod(Dye,p,lod);float boil=smoothstep(.35,.95,dot(p,l))*smoothstep(.75,.35,abs(p.y));
  return d.y*.24+textureLod(Dye,p,lod+2.5).y*.50+d.z*.35+(billow(p,lod)-.45)*(.14+.66*boil);}
float gap(float h,float m){return h*.55+m*.95+Cover*1.35-.42;}          // above 0 the deck holds
float dense(float h,float m){return Cover>=.999?1.:smoothstep(.0,.20,gap(h,m))*step(.001,Cover);}
float glory(float t,float x){float u=x*t,a=0.,b=0.;                 // light sent straight back by drops of one size: J0^2 + J2^2, x the drop's edge over the wavelength (van de Hulst)
  for(int i=0;i<12;i++){float k=(float(i)+.5)*.261799,s=u*sin(k);a+=cos(s);b+=cos(2.*k-s);}a/=12.;b/=12.;return (a*a*.55+b*b*1.9)*exp(-u*u*.008);}
vec3 face(vec3 p,vec3 n0,vec3 l,vec3 v,float px){
  float mu=max(dot(n0,v),.03),up=dot(n0,l),s=max(sin(Sun),.02),lod=max(0.,log2(px*N*.5/sqrt(max(mu,.06)))-.25);
  vec3 b=back(p,K),t=normalize(cross(vec3(0.,1.,.001),b)),w=cross(b,t);float o=.010,lo=lod+.8,m=broad(b),h=lift(b,lod,l),h0=lift(b,lo,l),h1=lift(normalize(b+t*o),lo,l),h2=lift(normalize(b+w*o),lo,l),x=dense(h,m);
  vec4 d=textureLod(Dye,b,lod);
  float thick=mix(1.,smoothstep(.0,.60,gap(h,m)),step(Cover,.998));
  vec3 n=normalize(n0-(t*(h1-h0)+w*(h2-h0))*.62);
  float m0=dot(n,l),lit=m0>s?m0:m0<-s?0.:(m0+s)*(m0+s)/(4.*s);lit*=smoothstep(-s-.03,s+.05,up);
  // higher cloud between here and the star
  float hid=max(lift(normalize(b+l*.012),lod,l)-h,0.)+max(lift(normalize(b+l*.03),lod+.6,l)-h,0.)*.7;lit*=exp(-hid*1.5*(1.1-max(up,0.)));
  vec3 through=exp(-Tau*vec3(.30,.60,1.25)/(max(up,0.)+.10)),sheet=Light*through;
  float stain=clamp(row(clamp(d.x,-1.,1.),.25).a*.75+arms(b,m)*.52+d.y*.20+m*.24-d.z*.25,0.,1.);
  vec3 deck=mix(A,B,smoothstep(.10,.92,stain))*(1.+.10*h)*pow(max(lit,1e-4),.88)*pow(mu,-.06);
  // deep air: light goes far in before it turns back, so its edge of night is soft, and red goes deepest and is lost
  float soft=smoothstep(-.10,.9,up),wisp=textureLod(Dye,normalize(b+.02*w),lod+1.).y;
  float veil_=smoothstep(.15,1.,.5+.35*wisp+.45*m+.25*arms(b,m));                 // high thin haze over the deep air
  vec3 deep=mix(C,vec3(.50,.58,.66),veil_*.55)*(1.+.12*wisp)*(.16*soft+.84*max(up,0.))*mix(vec3(1.18,1.08,1.),vec3(1.),smoothstep(.05,.7,mu));
  float shade=x<1.?1.-.55*dense(lift(normalize(b+l*.022),lod+.8,l),m)*smoothstep(-.02,.2,up):1.;
  vec3 c=mix(deep*shade,deck,x*(.55+.45*thick))*sheet;
  float th=acos(clamp(dot(l,v),-1.,1.));                            // the glory: drops 1.2 um in radius, seen with the star behind the eye
  if(th<.55&&x>0.){vec3 g=vec3(glory(th,12.36),glory(th,13.71),glory(th,16.21));c*=1.+x*thick*(g*.95-.10)*smoothstep(.55,.40,th);}
  return c;}
` + EYE;
