/* shapes-questions.js: a shape for each of the five questions that place an AI, and each grows with its level (uLv).
   0 who decides: one line, then a tree that splits once more per level; 1 how many: one body that parts into seven,
   then links them, then flows as one ring; 2 what it reaches: a shell more per level; 3 who builds the prompt: loops
   that leave the light and come back to feed it, one more per level; 4 whose clock: five rings that beat together, then
   each in its own time and plane. */
(function(){
  'use strict';
  const glsl = `
vec3 shape(int n){
  gold=0.; float sp=mix(.05,.009,fine);
  if(n==0){
    float x=a2*4.2-1.95, y=0., z=0., b=a1; for(int d=1;d<=5;d++){ b*=2.; float s=b<1.?-1.:1.; b=fract(b); float on=clamp(uLv-float(d),0.,1.), g=smoothstep(0.,1.,(x-.05-.40*float(d-1))/.80), w=.86/pow(1.55,float(d-1));
      float q=float(d)*1.35; y+=s*on*g*w*cos(q); z+=s*on*g*w*sin(q); }
    float th=floor(a4*5.)-2., pin=.35+.65*smoothstep(0.,.5,abs(x)); y+=th*.026*pin*(1.+sin(x*3.+th-uTime*.5))+g1*sp*.7; z+=.05*sin(x*2.+uTime*.4)+g2*sp*.7; return vec3(x,y,z); }
  if(n==1){
    float j=floor(a1*7.), part=smoothstep(1.,2.,uLv), role=clamp(uLv-2.,0.,1.), link=clamp(uLv-3.,0.,1.), flow=clamp(uLv-4.,0.,1.), at=j*TAU/7.+uTime*.05*part;
    vec3 c=vec3(cos(at),sin(at),.18*sin(at*3.))*1.62*part; float r=mix(.92,.34*(1.+role*.55*sin(j*2.4)),part), v=a4*2.-1., an=a2*TAU+uTime*.06, q=sqrt(1.-v*v);
    vec3 p=c+vec3(cos(an)*q,sin(an)*q,v)*r*(1.+.03*sin(v*18.+3.*sin(an*2.)))*(1.+g1*.012);
    if(a3<.34*link){ float k=j+(a4<.5?2.:3.), bt=k*TAU/7.+uTime*.05, f=fract(a2+uTime*.06); vec3 e=vec3(cos(bt),sin(bt),.18*sin(bt*3.))*1.62; p=mix(c,e,f)*(1.-.35*sin(f*3.14159)); p.z+=.25*sin(f*3.14159)*(a4<.5?1.:-1.); p+=vec3(g1,g2,g3)*.010; }
    float u=a2*TAU+uTime*.10, th=floor(a4*36.)/36.*TAU, m=.40+.12*sin(u*7.); vec3 o=vec3(cos(u)*(1.55+m*cos(th+u*3.)),sin(u)*(1.55+m*cos(th+u*3.)),m*sin(th+u*3.))+vec3(g1,g2,g3)*sp*.5;
    return mix(p,o,smoothstep(0.,1.,flow*1.5-.5*a3)); }
  if(n==2){
    float k=floor(a1*6.), have=clamp(uLv+1.-k,0.,1.), v=a4*2.-1.; if(k<.5||have<=0.){ float an=a2*TAU, q=sqrt(1.-v*v); return vec3(cos(an)*q,sin(an)*q,v)*(.26+g1*.02); }
    float r=mix(.26,.36+.33*k,smoothstep(0.,1.,have)), m=floor(a4*(5.+2.*k)), t=a2*TAU+uTime*.05*(k-2.5), gap=.55+.4*fract(m*.618+k*.37); t=mix(t,floor(t/(TAU/3.))*(TAU/3.)+fract(t/(TAU/3.))*(TAU/3.)*gap,1.);
    return turn(vec3(cos(t),sin(t),0.)*(r+g1*sp*.35)+vec3(0.,0.,g2*sp*.35),.35+m*TAU/(5.+2.*k)*.5+k,m*2.4+k*.9); }
  if(n==3){
    float k=floor(a1*8.); if(k<2.){ float x=a2*2.6-2.6, w=.30*pow(-x/2.6,1.3)+.015, an=floor(a4*16.)*.3927+x*2.; return vec3(x,cos(an)*w+g1*sp*.5,sin(an)*w+g2*sp*.5); }
    float l=k-1., have=smoothstep(0.,1.,clamp(uLv-l,0.,1.)), m=floor(a4*9.), an=m*TAU/9.+l*.35, u=fract(a2+uTime*.03)*3.14159, R=(.62+.30*l)*have, s=sin(u), r=R*s*s;
    vec3 p=vec3(-r*cos(u)*1.25,r*s*cos(an),r*s*sin(an)); if(have<.01) return vec3(a2*.12-.12,0.,0.)+vec3(g1,g2,g3)*.05; return p+vec3(g1,g2,g3)*sp*.45; }
  float k=floor(a1*5.), lv=clamp((uLv-1.)/4.,0.,1.), r=.62+.36*k, be=10., t=a2, id0=floor(t*be), f=fract(t*be);
  float ph=uTime*.16+lv*(k*1.3+.9*sin(uTime*(.10+.05*k)+k)), an=(id0+.5)/be*TAU+ph; vec3 p; float th=floor(a4*7.)/7.;
  if(a3<.45){ float w=.055+.030*k*.5; vec3 e=normalize(vec3(g1,g2,g3)+1e-3)*w*(.75+.25*th); p=vec3(cos(an),sin(an),0.)*r+e; }
  else { an=t*TAU+ph; p=vec3(cos(an),sin(an),0.)*(r+(th-.5)*.10+g1*.006); p.z+=g2*.008; }
  return turn(p,lv*(k-2.)*.62,lv*k*.8);
}`;
  window.LB_SHAPES.questions = { glsl, angle: [[-.25, .30], [.3, .58], [.4, .45], [.35, .34], [.2, .72]], view: { D: 5.5, mx: .285, my: .5 }, phone: { D: 8.4, mx: .5, my: 165 / 844 } };
})();
