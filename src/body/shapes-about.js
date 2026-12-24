/* shapes-about.js: the same dust at four scales. 0 a spiral galaxy; 1 a country, as towns and the traffic between
   them (towns stand on a sunflower spiral, so each trades with the ones 3, 5 and 8 places on); 2 a mind, the six rings
   of the opening; 3 three worlds that send dust to one light. */
(function(){
  'use strict';
  const glsl = `
vec2 town(float i){ float r=.40*sqrt(i+.5), a=i*2.39996; return vec2(cos(a),sin(a))*r; }
vec3 shape(int n){
  gold=0.; float sp=mix(.05,.009,fine);
  if(n==0){
    if(a3<.09){ float r=.34*pow(a1,.6), z=a4*2.-1., an=a2*TAU, q=sqrt(1.-z*z); return vec3(cos(an)*q,sin(an)*q,z*.62)*r; }
    float r=.32+2.15*pow(a1,.85), arm=floor(a4*2.), band=floor(fract(a4*2.)*9.)/9., off=g1*.055+(band-.5)*.95*(.35+.65*band);
    if(a3>.86) off=(a4-.5)*TAU;
    float an=log(r)*2.55+arm*3.14159+off+uTime*.05; r+=g2*sp*1.6; return vec3(cos(an)*r,sin(an)*r,g3*(.018+.05*exp(-r*1.4))+.05*sin(an*2.-r)); }
  if(n==1){
    float i=floor(a1*28.), w=.35+.65*fract(i*.618);
    if(a3<.42){ vec2 c=town(i); float h=pow(a2,2.2)*w*.62, s=(.13*w+.03)*(1.-h*.9); vec2 q=floor(vec2(g1,g2)*3.)/3.; return vec3(c+q*s,h-.45); }
    if(a3<.84){ float st=a4<.34?3.:a4<.67?5.:8.; vec2 a=town(i), b=town(i+st); float f=fract(a2+uTime*(.03+.03*w)), l=length(b-a); vec2 c=mix(a,b,f); c+=vec2(-(b-a).y,(b-a).x)/max(l,.01)*.10*sin(f*3.14159);
      return vec3(c+vec2(g1,g2)*.007,.30*l*4.*f*(1.-f)*.55-.43+g3*.006); }
    float r=2.35*sqrt(a1), an=a2*TAU; vec2 c=vec2(cos(an),sin(an))*r*(1.+.07*sin(an*3.)+.05*sin(an*7.)); return vec3(c,-.47+.03*sin(c.x*4.)*cos(c.y*5.)+g3*.006); }
  if(n==2){
    float k=floor(a1*6.), th=floor(a4*30.)/30., t=a2*TAU+uTime*.07, phi=k*TAU/6.+(th-.5)*.20*(1.+.5*sin(t+k*2.))+g1*sp*.35, eta=.7853982+(fract(th*7.3)-.5)*.07+g2*sp*.35;
    float a=cos(eta), b=sin(eta); vec4 q=vec4(a*cos(t+phi),a*sin(t+phi),b*cos(t),b*sin(t)); return q.xyz/(1.-q.w*.93)*.86; }
  float k=floor(a1*3.), at=k*TAU/3.+.5+uTime*.03; vec3 c=vec3(cos(at)*1.62,sin(at)*1.62,.22*sin(at*2.+k));
  if(a3<.34){ float z=a4*2.-1., an=a2*TAU+uTime*.06, q=sqrt(1.-z*z), r=.40+.05*k+.015*sin(z*17.+2.*sin(an*3.)); return c+vec3(cos(an)*q,sin(an)*q,z)*(r+g1*.006); }
  if(a3<.60){ float an=a2*TAU+uTime*.10, r=.66+.05*k+.16*floor(a4*4.)/4.+g1*.006; return c+turn(vec3(cos(an)*r,sin(an)*r,g2*.006),.5+k*.8,k*1.9); }
  float f=fract(a2+uTime*.045), th=floor(a4*14.), w=.26*sin(f*3.14159)+.012, an=th*.4488+f*5.; vec3 m=c*(1.-f), s=normalize(vec3(-c.y,c.x,0.));
  return m+s*(cos(an)*w+g1*sp*.4)+vec3(0.,0.,sin(an)*w+g2*sp*.4);
}`;
  window.LB_SHAPES.about = { glsl, angle: [[.25, .62], [.4, .50], [.3, .95], [.2, .46]], view: { D: 5.3, mx: .71, my: .5 }, phone: { D: 7.8, mx: .5, my: .735 } };

  /* the sea under the light, for the last window; a press sends a ring across it */
  const sea = `
vec3 shape(int n){
  gold=0.; float y=mix(-3.4,9.5,pow(a2,1.35)), x=(a1-.5)*(7.+1.5*(y+3.4)), t=uTime; if(a3<.5){ y=floor(y*9.)/9.+g2*.012; }
  float d=length(vec2(x,y)), z=.10*sin(y*1.7-t*.55+1.2*sin(x*.45))+.055*sin(x*1.7+y*2.9+t*.7)+.028*sin(x*4.1-y*5.3+t*1.2)+.012*sin(x*9.+y*11.-t*1.9);
  float r=d-uPulse*2.4; z+=.26*exp(-r*r*7.)*cos(r*7.)*exp(-uPulse*.45)*step(0.,uPulse);
  return vec3(x+g1*.01,y,z-.66+g3*.006);
}`;
  window.LB_SHAPES.sea = { glsl: sea, angle: [[0, .13]], view: { D: 5.2, mx: .5, my: .62 }, phone: { D: 6.4, mx: .5, my: .66 }, look: { deep: [2.9, 11, .27], far: .16, gold: 0, core: 1 }, calm: .12 };
})();
