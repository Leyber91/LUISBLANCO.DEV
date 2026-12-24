/* dust.glsl.js: the light and the look of a cloud of dust, for any scene. A scene supplies grain(), the place of
   one grain as a function of its number and the time, so no state is kept on the card. Used by body.js and river.js. */
window.LB_DUST_GLSL = function(GRAIN){
  const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
#define TAU 6.2831853
`;
  const COMMON = `
uint pcg(uint v){ uint s=v*747796405u+2891336453u; uint w=((s>>((s>>28u)+4u))^s)*277803737u; return (w>>22u)^w; }
uint S; float rnd(){ S=pcg(S); return float(S>>8u)/16777216.; }
float nrm(){ return (rnd()+rnd()+rnd()+rnd()-2.)*1.732; }
vec3 swirl(vec3 p,float f,float s){ vec3 q=p*f+s; return vec3(sin(q.y)+cos(q.z*1.3), sin(q.z)+cos(q.x*1.2), sin(q.x)+cos(q.y*1.4)); }
`;
  const LIGHT = `
const vec2 SH=vec2(8.,4.); const float NS=32., RM=4.2;
vec2 dir(vec3 P,float r){ return vec2(atan(P.y,P.x)/TAU+.5, acos(clamp(P.z/r,-1.,1.))/3.14159265); }
`;
  return {
    /* dust seen from the light: direction across, distance from tile to tile */
    shadeV: HEAD+COMMON+GRAIN+LIGHT+`
flat out float vW;
void main(){ int k; float h,g,j; vec3 P=grain(uint(gl_VertexID)*4u+uint(gl_VertexID)%4u,k,h,g,j); float r=length(P);
  vec2 uv=dir(P,r); float s=floor(min(r/RM*NS,NS-1.)); vec2 T=vec2(mod(s,SH.x),floor(s/SH.x));
  vec2 p=(T+clamp(uv,vec2(.5/128.,.5/64.),1.-vec2(.5/128.,.5/64.)))/SH;
  vW=h/max(sin(uv.y*3.14159265),.08); gl_PointSize=1.; gl_Position=vec4(p*2.-1.,0.,r<.1?-2.:1.); }`,
    shadeF: HEAD+`flat in float vW; out vec4 o; void main(){ o=vec4(vW,0.,0.,1.); }`,
    quadV: HEAD+`out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`,
    /* what lies between the light and each distance */
    sumF: HEAD+`uniform sampler2D uT; uniform float uNorm; out vec4 o;
void main(){ ivec2 px=ivec2(gl_FragCoord.xy), T=px/ivec2(128,64), c=px%ivec2(128,64); int s=T.y*8+T.x; float a=0.;
  for(int j=0;j<=s;j++){ ivec2 b=ivec2(j%8,j/8)*ivec2(128,64); float w=j==s?.5:1., m=0.;
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) m+=texelFetch(uT,b+ivec2((c.x+x+128)%128,clamp(c.y+y,0,63)),0).r*(x==0?2.:1.)*(y==0?2.:1.);
    a+=w*m/16.; }
  o=vec4(a*uNorm,0.,0.,1.); }`,
    /* the dust seen by the eye, sorted into twelve depths that lie side by side in one picture */
    dustV: HEAD+COMMON+GRAIN+LIGHT+`
uniform sampler2D uSum; uniform mat3 uCam; uniform vec4 uView; uniform vec2 uTile; uniform float uPick, uSize, uFar, uLight, uGold; uniform vec3 uDeep;
out vec4 vC; flat out vec4 vBox; flat out vec2 vPS;
float sum(vec2 uv,float s){ vec2 T=vec2(mod(s,SH.x),floor(s/SH.x)); return textureLod(uSum,(T+clamp(uv,vec2(.5/128.,.5/64.),1.-vec2(.5/128.,.5/64.)))/SH,0.).r; }
void main(){ int k; float h,g,j; vec3 P=grain(uint(gl_VertexID),k,h,g,j); float r=max(length(P),1e-3);
  vec3 c=P*uCam; float dep=uView.x+c.z;                                  /* right, up, away */
  vec2 s=vec2(c.x,c.y)/dep*uView.y; s=vec2(s.x*uTile.y/uTile.x,s.y)+uView.zw;   /* 0..1 in the window */
  float L=clamp(floor((c.z+uDeep.x)/uDeep.y*12.+j-.5),0.,11.); vec2 T=vec2(mod(L,4.),floor(L/4.));
  vec2 q=dir(P,r); float sh=clamp(r/RM*NS-1.2,0.,NS-1.01), f=floor(sh);
  float vis=exp(-.9*mix(sum(q,f),sum(q,f+1.),sh-f)), li=vis/(.16+r*r*.62)*uLight;
  float fw=-c.z/r, ph=.55+.9*pow(max(fw,0.),3.)+.25*fw*fw, wm=pow(clamp(li*.16,0.,1.),1.5);
  vec3 col=mix(vec3(1.,.47,.13),vec3(1.,.86,.66),wm)*li*ph*1.15+vec3(.22,.42,.95)*((.5+.5*c.y/max(r,.1))*.13+.03)*1.5;
  col*=exp(-max(c.z-.6,0.)*uFar); col=col*(1.-uGold*min(g,1.))+vec3(1.,.55,.18)*min(g*1.9,2.2);
  if(uPick==float(k)) col*=1.55;
  float ps=uSize*(1.+pow(abs(L/12.-uDeep.z),1.5)*3.2); 
  vC=vec4(col,mix(.05,1.,h)*(2.4/(ps*ps))); vec2 lo=T*uTile; vBox=vec4(lo,lo+uTile); vPS=vec2(ps,0.);
  bool off=s.x<0.||s.x>1.||s.y<0.||s.y>1.||dep<.3||r<.12; gl_PointSize=ps;
  gl_Position=off?vec4(2.,2.,2.,1.):vec4((T+s)/vec2(4.,3.)*2.-1.,0.,1.); }`,
    dustF: HEAD+`in vec4 vC; flat in vec4 vBox; flat in vec2 vPS; out vec4 o;
void main(){ if(any(lessThan(gl_FragCoord.xy,vBox.xy))||any(greaterThan(gl_FragCoord.xy,vBox.zw))) discard;
  vec2 p=gl_PointCoord*2.-1.; float w=max(0.,1.-dot(p,p)*.9)*vC.a; o=vec4(vC.rgb*w,w); }`,
    /* near to far: each depth hides what is behind it */
    overF: HEAD+`uniform sampler2D uT; uniform float uK, uAsp, uCore; uniform vec2 uMid; in vec2 uv; out vec4 o;
void main(){ vec3 C=vec3(0.); float T=1.; vec2 e=.5/vec2(textureSize(uT,0));
  for(int i=0;i<12;i++){ vec2 b=vec2(float(i%4),float(i/4)); vec2 q=clamp((b+uv)/vec2(4.,3.),b/vec2(4.,3.)+e,(b+1.)/vec2(4.,3.)-e);
    vec4 s=textureLod(uT,q,0.); float a=1.-exp(-s.a*uK); C+=T*s.rgb/max(s.a,1e-4)*a; T*=1.-a; }
  vec2 d=(uv-uMid)*vec2(uAsp,1.); float r=dot(d,d);
  C+=(vec3(1.,.86,.62)*.0011/(r+.00022)+vec3(1.,.55,.2)*.0012/(r+.02))*(.25+.75*T)*uCore+T*vec3(.0012,.002,.005); o=vec4(C,T); }`,
    blurF: HEAD+`uniform sampler2D uT; uniform vec2 uD; in vec2 uv; out vec4 o;
void main(){ vec3 c=vec3(0.); float n=0.; for(int i=-7;i<=7;i++){ float w=exp(-float(i*i)/18.); c+=min(textureLod(uT,uv+uD*float(i),0.).rgb,vec3(4.))*w; n+=w; } o=vec4(c/n,1.); }`,
    lastF: HEAD+`uniform sampler2D uT,uA,uB; uniform float uEx,uTime; in vec2 uv; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+uTime)*43758.5453); }
void main(){ vec3 I=textureLod(uT,uv,0.).rgb*.86+textureLod(uA,uv,0.).rgb*.13+textureLod(uB,uv,0.).rgb*.035; I*=uEx;
  I=(I*(2.51*I+.03))/(I*(2.43*I+.59)+.14); I=pow(clamp(I,0.,1.),vec3(1./2.2)); o=vec4(I+(h(gl_FragCoord.xy)-.5)*.014,1.); }`
  };
};
