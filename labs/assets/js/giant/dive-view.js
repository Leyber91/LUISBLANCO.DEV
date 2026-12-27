// The fall into Jupiter, drawn. Three decks of cloud with clear gas between them, marched from the ship's window. The
// height of each deck and the thickness of the gas come from dive.js; the shapes of the clouds are invented.
import { pass, target, volume } from '../kit/stage.js';
import { HYDROGEN } from './law.js';
import { airAt, fall, way, flash, easing, FINE, DECKS, SECONDS } from './dive.js';

const up = p => -airAt(p).depth / 1000, TILE = 1536, COVER = 1024;      // km above 1 bar; km before the pattern of the decks repeats; texels across it
// thick: how much light a km of it stops. keep: the share of red, green and blue each bounce keeps. size: km across a billow. low: how high the common cloud stands beside the tallest. sag: how far the thickest cloud hangs below the thinnest, as a share of the deck.
const LOOK = [{ thick: 1.5, keep: [0.9995, 0.9965, 0.988], size: 26, seed: 0.13, low: 0.36, sag: 0.22 }, { thick: 1.8, keep: [0.9985, 0.985, 0.945], size: 32, seed: 0.41, low: 0.4, sag: 0.22 }, { thick: 2.2, keep: [0.9985, 0.9982, 0.9975], size: 44, seed: 0.77, low: 0.3, sag: 0.26 }];
const flat = (f, n) => ({ v: new Float32Array(LOOK.flatMap(f)), n });
const SKY = { Deck: flat((d, i) => [up(DECKS[i].p), up(DECKS[i].p) + DECKS[i].top, d.thick, d.size], 4), Keep: flat(d => d.keep, 3), Low: flat(d => [d.low, d.seed, d.sag], 3) };
export const SUN = [24, 62].map(a => a * Math.PI / 180);                // height above the horizon, and how far to the right of the way in
const sun = [Math.sin(SUN[1]) * Math.cos(SUN[0]), Math.sin(SUN[0]), Math.cos(SUN[1]) * Math.cos(SUN[0])];

const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler3D;
out vec4 O;
`;
const HASH = `uvec3 h3(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h(ivec3 i,int f,int s){return vec3(h3(uvec3(((i%f)+f)%f+s*64)>>0u)>>8u)/16777216.;}
`;
/** One slice of the tiled noise. r: billows. g: the fine cells that wear their edges. */
export const GRAIN = HEAD + HASH + `uniform float N,Z;
float cells(vec3 p,int f,int s){p*=float(f);ivec3 i=ivec3(floor(p));float d=9.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){ivec3 q=i+ivec3(a,b,c);vec3 v=vec3(q)+h(q,f,s)-p;d=min(d,dot(v,v));}return 1.-min(1.,sqrt(d));}
float value(vec3 p,int f,int s){p*=float(f);ivec3 i=ivec3(floor(p));vec3 u=fract(p);u=u*u*(3.-2.*u);
#define K(a,b,c) h(i+ivec3(a,b,c),f,s).x
return mix(mix(mix(K(0,0,0),K(1,0,0),u.x),mix(K(0,1,0),K(1,1,0),u.x),u.y),mix(mix(K(0,0,1),K(1,0,1),u.x),mix(K(0,1,1),K(1,1,1),u.x),u.y),u.z);}
void main(){vec3 p=vec3(gl_FragCoord.xy/N,(Z+.5)/N);
float v=value(p,4,11)*.55+value(p,8,12)*.3+value(p,16,13)*.15,w=cells(p,4,21)*.6+cells(p,8,31)*.28+cells(p,16,41)*.12;
O=vec4(clamp((v-(1.-w)*.62+.12)*1.9,0.,1.),cells(p,6,51)*.55+cells(p,12,61)*.3+cells(p,24,71)*.15,0.,1.);}`;
/** How much of each deck is cloud, seen from above: one deck a channel. Every wave fits the tile a whole number of times, so it has no seam. */
export const SHEET = HEAD + `uniform sampler3D V;uniform float N;
float one(vec2 u,vec4 a,vec2 b,float s,float cover){float w=textureLod(V,vec3(u.x*a.x+s,s,u.y*a.y),0.).r-.4;
return clamp(textureLod(V,vec3(u.x*a.z+s*3.,s*5.+.2*w,u.y*a.w+.35*w),0.).r*.62+textureLod(V,vec3(u.x*b.x+s*7.,s*2.,u.y*b.y),0.).r*.38+cover-.38,0.,1.);}
void main(){vec2 u=gl_FragCoord.xy/N;O=vec4(one(u,vec4(5,9,3,8),vec2(11,20),.13,.45),one(u,vec4(4,8,3,7),vec2(9,16),.41,.52),one(u,vec4(3,6,2,5),vec2(6,12),.77,.42),1.);}`;
/** What the window sees. rgb: light. a: how far away most of it came from, in km. */
export const LOOKING = HEAD + `uniform sampler3D V;uniform sampler2D Sheet;uniform vec2 R;uniform vec3 At,Sun;uniform mat3 M;uniform float Fov,T,Tile,Texels;uniform int Steps;
uniform vec4 Deck[3],Flash;uniform vec3 Keep[3];uniform vec3 Low[3];
const vec3 GAS=vec3(${HYDROGEN.join(',')});const float RP=71492.,PI=3.14159265;      // hydrogen's own scattering per km at 1 bar
vec3 cover(vec2 x,float st){return textureLod(Sheet,x/Tile,log2(max(st*Texels/Tile,1.))).rgb;}
float dens(int i,vec3 p,float c,float st,bool fine){vec4 d=Deck[i];float b=d.x+(d.y-d.x)*Low[i].z*(1.-smoothstep(.30,.80,c)),h=(p.y-b)/(d.y-b);if(h<=0.||h>=1.)return 0.;      // flat undersides read as a lid, so thick cloud hangs lower
  float tall=mix(Low[i].x,1.,smoothstep(.42,.85,c));if(h>tall)return 0.;
  float r=h/tall,foot=1.-smoothstep(0.,.14,r),crown=smoothstep(.35,1.,r),s=d.w,l=log2(max(st*26./s,1e-3));      // finer than the step along the view: the frames laid over each other take out the grain
  float n=textureLod(V,p/s*vec3(1.,1.15,1.)+vec3(Low[i].y,0.,0.),l).r*.64+textureLod(V,p/(s*.37)+vec3(.2,0.,Low[i].y),l+1.43).r*.36;
  float e=clamp((n*.75+c*.75-foot*.62-crown*crown*1.05-.36)*1.9,0.,1.);if(!fine)return clamp((e-.36)*3.4,0.,1.);if(e<=0.)return 0.;
  float w=(1.-textureLod(V,p/(s*.24),l+2.06).g)*.60+(1.-textureLod(V,p/(s*.062)+vec3(.3,0.,0.),l+4.01).g)*.27+(1.-textureLod(V,p/(s*.017)+vec3(.6,0.,0.),l+5.88).g)*.13;
  return clamp((e-w*.62)*3.4,0.,1.);}
float temp(float y){return max(60.,166.-y*1.898);}
float bar(float y){return pow(temp(y)/166.,3.367);}
vec3 lit(vec3 p){float t=0.;for(int i=0;i<3;i++){float mid=mix(Deck[i].x,Deck[i].y,.25);if(p.y<mid){float s=(mid-p.y)/Sun.y;t+=smoothstep(.34,.62,cover(p.xz+Sun.xz*s,s*.06)[i])*3.2*clamp((mid-p.y)/5.,0.,1.);}}
  return exp(-t-GAS*bar(p.y)*26./(Sun.y+.06));}
float hg(float c,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*c,1.5));}
void main(){vec2 q=(gl_FragCoord.xy*2.-R)/R.y;vec3 d=normalize(M*vec3(q,Fov));float mu=dot(d,Sun);
  float phase=mix(hg(mu,.72),hg(mu,-.18),.45),wide=mix(hg(mu,.36),hg(mu,-.09),.45),ray=3./(16.*PI)*(1.+mu*mu);
  vec3 c=vec3(0.),k=vec3(1.);float t=.05,far=0.,got=0.,jit=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*T,vec2(.06711056,.00583715))));bool in_=false;int clear=0;
  for(int n=0;n<Steps;n++){if(t>2600.)break;float st=.2+t*.06,dt=in_?st*.34:st,s=t+dt*jit;
    vec3 p=At+d*s;p.y+=s*s*(1.-d.y*d.y)/(2.*RP);if(p.y>60.&&d.y>0.)break;
    vec3 cv=cover(p.xz,dt);float e[3];float any=0.;for(int i=0;i<3;i++){e[i]=dens(i,p,cv[i],dt,true);any+=e[i];}
    if(any>0.&&!in_&&n>0){in_=true;clear=0;t=max(.05,t-st*.4);continue;}
    if(in_&&any<=0.&&++clear>3)in_=false;if(any>0.)clear=0;
    float T_=temp(p.y),g=bar(p.y)*166./T_,low=exp(min(0.,p.y+60.)/13.);
    vec3 S=lit(p)*vec3(low,pow(low,1.12),pow(low,1.3));
    float open=1.,above=0.;for(int i=0;i<3;i++){above+=clamp((mix(Deck[i].x,Deck[i].y,.3)-p.y)/8.,0.,1.)*.55;if(p.y<Deck[i].x+2.)open*=mix(1.,.3+.9*(1.-smoothstep(.36,.60,cv[i])),clamp((Deck[i].x+2.-p.y)/6.,0.,1.));}
    vec3 amb=exp(-above)*.5*open*low*exp(-GAS*bar(p.y)*21.);      // skylight reddens on the way down, as sunlight does
    float murk=.0012*g*mix(.35,1.,low);vec3 gas=GAS*g,ext=gas+murk*vec3(1.,1.,1.15),src=gas*(S*ray*9.+amb*vec3(.40,.42,.46))+murk*vec3(1.,1.,1.15)*(S*wide*9.+amb*.5);
    {float b=Deck[2].x-p.y;if(b>0.&&b<16.){float f=b/16.,a=textureLod(V,vec3(p.x/31.+b*.016,.3+p.y/300.,p.z/31.),2.).r*.6+textureLod(V,vec3(p.x/13.+b*.038,.6+p.y/300.,p.z/17.),2.).g*.4;
      float r=.20*smoothstep(.52,.72,cover(p.xz+vec2(b*.5,0.),dt).z)*(1.-f)*smoothstep(.22,.55,a)*smoothstep(0.,.08,f);ext+=r;src+=r*(S*wide*9.+amb*vec3(.45,.46,.48));}}
    for(int i=0;i<3;i++)if(e[i]>0.){float od=0.,ls=.8,a=.4;for(int m=0;m<4;m++){vec3 o=p+Sun*a;od+=dens(i,o,cover(o.xz,ls)[i],dt+ls*.6,false)*ls;ls*=2.2;a+=ls;}od*=Deck[i].z;
      float x=Deck[i].z*e[i],hh=clamp((p.y-Deck[i].x)/(Deck[i].y-Deck[i].x),0.,1.),l=exp(-od)*phase+.55*exp(-od*.42)*wide+.42*exp(-od*.13)/(4.*PI),roof=dens(i,p+vec3(0.,2.5,0.),cover(p.xz,2.)[i],dt+1.,false)*2.5+dens(i,p+vec3(0.,7.,0.),cover(p.xz,4.)[i],dt+3.,false)*6.,u=(.30+.55*hh+.45*exp(-roof*.55))*mix(1.,.55,e[i]),dp=min(6.,od*.8+e[i]*2.);
      ext+=x;src+=x*pow(Keep[i],vec3(dp*9.))*(S*l*9.+u*amb*vec3(1.,.97,.98));}
    if(Flash.w>0.){vec3 o=p-Flash.xyz;float r=dot(o,o);src+=(ext-gas)*Flash.w*exp(-sqrt(r)*.16)/(r+4.)*vec3(.80,.88,1.);}
    vec3 a=exp(-ext*dt),add=k*src*(1.-a)/ext;c+=add;float w=dot(k*(1.-a),vec3(.333));far+=w*s;got+=w;k*=a;if(k.g<.004)break;t+=dt;}
  if(d.y>0.&&mu>.99995)c+=k*vec3(60.,57.,51.);
  O=vec4(c,got>0.?far/got:2000.);}`;
/** This frame laid over the ones before it, each point of cloud looked up where it was. */
export const SETTLE = HEAD + `uniform sampler2D A,H;uniform vec2 R;uniform mat3 M,M0;uniform vec3 Move;uniform float Fov,New;
void main(){ivec2 i=ivec2(gl_FragCoord.xy),e=ivec2(R)-1;vec4 a=texelFetch(A,i,0);vec3 lo=vec3(0.),sq=vec3(0.);
for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec3 c=log(1.+texelFetch(A,clamp(i+ivec2(x,y),ivec2(0),e),0).rgb*8.);lo+=c;sq+=c*c;}lo/=9.;sq=sqrt(max(sq/9.-lo*lo,0.));
vec2 q=(gl_FragCoord.xy*2.-R)/R.y;vec3 d=normalize(M*vec3(q,Fov)),p=transpose(M0)*(d*a.a+Move);vec2 u=(p.xy/max(p.z,1e-4)*Fov*R.y/R+1.)*.5;
bool lost=p.z<=0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)));vec3 h=log(1.+texture(H,u).rgb*8.);h=clamp(h,lo-sq*1.6-.004,lo+sq*1.6+.004);
O=vec4((exp(mix(h,log(1.+a.rgb*8.),lost?1.:New))-1.)/8.,a.a);}`;
/** The eye: one number, how bright the whole view is, that follows slowly. DEVELOP lets it catch up only in part, so the deep stays darker than the top. */
export const IRIS = HEAD + `uniform sampler2D A,H;uniform float New;void main(){float s=0.;for(int x=0;x<16;x++)for(int y=0;y<12;y++)s+=log(dot(textureLod(A,(vec2(x,y)+.5)/vec2(16.,12.),0.).rgb,vec3(.21,.72,.07))+1e-5);O=vec4(mix(texelFetch(H,ivec2(0),0).r,s/192.,New));}`;
export const DEVELOP = HEAD + `uniform sampler2D A,E;uniform vec2 R;uniform float Key;void main(){float m=exp(texelFetch(E,ivec2(0),0).r);O=vec4(texture(A,gl_FragCoord.xy/R).rgb*Key/m*pow(min(1.,m/.25),.22),1.);}`;

/** The ship. draw() writes light for the page's own film into `to`; go(t) puts it t seconds into the fall, the eye already used to the light there: on a slow machine it took ten seconds of black. */
export function dive(st, { share = 0.5, steps = 96, calm = false } = {}) {
  const gl = st.gl, f = fall(), P = { grain: GRAIN, sheet: SHEET, looking: LOOKING, settle: SETTLE, iris: IRIS, develop: DEVELOP }, G = {}; for (const k in P) G[k] = pass(gl, P[k]);
  const V = volume(gl, 64), sheet = target(gl, COVER, COVER, { repeat: true }), iris = [target(gl, 1, 1, { linear: false }), target(gl, 1, 1, { linear: false })];
  let slice = 0, made = false, A = null, H = [], n = 0, was = null, fresh = true, sent = true, rest = 0, rung = 0, last = 0; const ease = easing();
  const s = { t: 0, yaw: 0, pitch: -0.16, y: 0, p: -0.16, on: true, ship: f.at(0), faster: f.faster, at: [0, 0, 0] };
  const ready = () => Object.values(G).every(g => g.ready());
  function size() {                                      // a coarser picture of the same view keeps the frames before it; a window of another shape does not
    const k = share * FINE[rung], w = Math.max(2, Math.round(st.px * k)), h = Math.max(2, Math.round(st.py * k)); if (A && A.w === w && A.h === h) return;
    if (!A || Math.abs(A.w * h / (A.h * w) - 1) > 0.02) fresh = true; if (A) A.free(); A = target(gl, w, h, { linear: false }); if (!H.length) H = [target(gl, w, h), target(gl, w, h)];
  }
  function make() {                                      // the noise, eight slices a frame, then the decks
    if (made) return true; if (!ready()) return false;
    for (let i = 0; i < 8 && slice < 64; i++, slice++) G.grain({ N: 64, Z: slice }, V.slice[slice]);
    if (slice === 64) { V.mips(); G.sheet({ V, N: COVER }, sheet); gl.bindTexture(gl.TEXTURE_2D, sheet.tex); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); made = true; }
    return made;
  }
  function draw(dt, to) {
    if (!make()) return false; const now = performance.now(); if (last) rung = ease(now - last); last = now; size(); if (H[1].w !== A.w || H[1].h !== A.h) { H[1].free(); H[1] = target(gl, A.w, A.h); }
    if (s.on) { if (s.t < SECONDS) s.t = Math.min(SECONDS, s.t + dt); else rest += dt; } s.ship = f.at(s.t); const [x0, z0] = way(s.t); s.at = [x0, -s.ship.depth / 1000, z0 + Math.min(rest, 60) * 0.25];      // at the end it hangs there and drifts
    const k = 1 - Math.exp(-dt * 6); s.y += (s.yaw - s.y) * k; s.p += (s.pitch - s.p) * k;
    const c = Math.cos(s.p), z = [Math.sin(s.y) * c, Math.sin(s.p), Math.cos(s.y) * c], x = [Math.cos(s.y), 0, -Math.sin(s.y)], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], M = new Float32Array([...x, ...y, ...z]), Fov = st.w > st.h ? 1.54 : 1.15, R = [A.w, A.h], At = s.at.slice();
    G.looking({ ...SKY, V, Sheet: sheet, R, At, Sun: sun, M, Fov, T: n % 32, Tile: TILE, Texels: COVER, Steps: steps, Flash: calm ? [0, 0, 0, 0] : flash(s.t) }, A);
    G.settle({ A, H: H[0], R, M, M0: was ? was.M : M, Move: was ? At.map((v, i) => v - was.At[i]) : [0, 0, 0], Fov, New: fresh ? 1 : 0.1 }, H[1]); H.reverse();
    G.iris({ A: H[0], H: iris[0], New: sent ? 1 : 1 - Math.exp(-dt * 1.6) }, iris[1]); iris.reverse(); sent = false;
    G.develop({ A: H[0], E: iris[0], R: [to.w, to.h], Key: 0.155 }, to); was = { M, At }; fresh = false; n++; return true;
  }
  return Object.assign(s, { draw, make, done: () => made, frames: () => n, go(t) { s.t = Math.max(0, Math.min(SECONDS, t)); rest = 0; sent = true; }, cut() { fresh = sent = true; was = null; }, seconds: SECONDS, size: () => A ? [A.w, A.h, rung] : null,
    free() { for (const k in G) G[k].free(); V.free(); sheet.free(); for (const t of [A, ...H, ...iris]) if (t) t.free(); } });
}
