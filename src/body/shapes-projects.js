/* shapes-projects.js: a shape for each project. 0 a basin that loses dust at five places; 1 a wide stream squeezed
   through a gate; 2 a globe with orbits, two of which nearly meet; 3 sixty random walks from one start (Karhunen and
   Loeve's sum for Brownian motion, seven terms); 4 two bodies that hand the dust to each other; 5 a sheet of traces. */
(function(){
  'use strict';
  const glsl = `vec3 shape(int n){
  gold=0.; float sp=mix(.045,.008,fine);
  if(n==0){                                                     /* basin */
    float th=floor(a1*34.), rr=.42+1.75*pow((th+.5)/34.,.8), an=a2*TAU+uTime*.22/pow(rr,1.2);
    if(a3<.26){ float k=floor(a4*5.), at=k*1.2566+.5+uTime*.03, r=1.0+.24*k, f=fract(a2+uTime*.07);
      vec3 p=vec3(cos(at),sin(at),0.)*(r+g1*.035)+vec3(-sin(at),cos(at),0.)*(g2*.035+f*.18); p.z=.16*r*r-.45-2.3*pow(f,1.7); p+=swirl(p,5.,uTime*.2)*.03*f; gold=.45*min(1.,f*7.); return p; }
    rr+=.10*sin(an*3.+th*2.4)+g1*sp; return vec3(cos(an)*rr,sin(an)*rr,.16*rr*rr-.45+.05*sin(an*5.+th)+g2*sp); }
  if(n==1){                                                     /* gate */
    float th=floor(a1*40.), f=fract(a2+uTime*(.05+.03*fract(th*.618))), x=mix(-2.6,0.,pow(f,.8)); bool past=a3<.20;
    if(past){ x=fract(a2+uTime*.12)*2.7; float r=.05+.02*x; gold=.42; return vec3(x,cos(a4*TAU+x*5.)*r+g1*.012,sin(a4*TAU+x*5.)*r+g2*.012); }
    float w=pow(-x/2.6,1.25), r=(.12+1.75*w)*(.35+.65*sqrt((th+.5)/40.)), an=th*2.39996+x*1.1+.5*sin(x*2.+th)*w;
    return vec3(x,cos(an)*r+g1*(sp+.05*w),sin(an)*r+g2*(sp+.05*w)); }
  if(n==2){                                                     /* globe and orbits */
    const vec3 G=vec3(-.06,.92,-.66); if(a3<.30){ float z=a1*2.-1., an=a2*TAU+uTime*.05, r=.80+g1*.012; float band=.5+.5*sin(z*22.+3.*sin(an*2.)); r+=.02*band; float q=sqrt(1.-z*z); return G+vec3(cos(an)*q,sin(an)*q,z)*r; }
    float k=floor(a1*13.); bool hot=a3>.72; if(hot) k=a1<.5?20.:21.;
    float r=hot?1.92:1.15+.95*fract(k*.618), an=a2*TAU+uTime*(hot?.16:.10+.05*fract(k*.37)); if(a4<.16) an=(hot?.35:k*1.7)+uTime*(hot?.16:.12)+g2*.02;
    vec3 p=vec3(cos(an),sin(an),0.)*(r+g1*(hot?.014:.010)); p.z+=g3*.010; gold=hot?.40:0.;
    return G+(hot?turn(p,k<20.5?.95:-.62,k<20.5?.25:-.35):turn(p,.3+2.4*fract(k*.731),k*2.1)); }
  if(n==3){                                                     /* random walks */
    uint keep=S; float x=a2; S=pcg(uint(a1*60.)*977u+5u); vec2 b=vec2(0.); for(int j=0;j<7;j++){ float w=(float(j)+.5)*3.14159265; b+=vec2(nrm(),nrm())*sin(w*x)/w; }
    float best=nrm(); S=keep; b*=1.41421; float run=smoothstep(0.,1.,x); gold=best>1.7?.38:0.;
    return vec3(x*4.7-2.5+g1*.006, b.y*.62+g3*sp*.8, b.x*1.0+.03*sin(x*9.+uTime*.5+a1*60.)*run+g2*sp*.7); }
  if(n==4){                                                     /* two bodies */
    float th=floor(a1*44.)/44., t=a2*TAU+uTime*.20, w=.42*(.35+.65*th); float c=cos(t), s=sin(t); vec3 p=vec3(1.95*c/(1.+s*s*.35),1.15*s*c*1.6,.30*s);
    float an=th*TAU*3.+t*3., r=w*(.45+.75*abs(c)); p+=vec3(cos(an)*.35,cos(an),sin(an))*r; p+=vec3(g1,g2,g3)*sp;
    if(a3<.12){ float k=a4<.5?-1.:1.; p=vec3(k*1.72,0.,0.)+normalize(vec3(g1,g2,g3)+1e-3)*(.20+.05*a1); gold=.30; } return p; }
  float row=floor(a1*30.), x=(a2-.42)*4.5, y=(row/29.-.5)*4.2, e=exp(-x*x*.55), t=uTime*.8;    /* traces */
  float z=e*(.55*sin(x*5.3+row*1.7+t)+.40*sin(x*9.1-row*2.9-t*1.6)+.26*sin(x*15.7+row*5.1+t*2.3)); gold=row==15.?.45:0.;
  return vec3(x+g1*.006,y+g2*sp*.8,max(z,-.12)*.62-.55+g3*sp*.6);
}`;
  window.LB_SHAPES.projects = { glsl, angle: [[.3, .62], [.35, .30], [.5, .42], [-.32, .16], [.2, .70], [.42, .58]] };
})();
