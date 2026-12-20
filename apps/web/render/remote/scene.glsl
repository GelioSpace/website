#version 300 es
// The remote of the hoist, path traced: a COB-62, after the one in the photo. Ten pixels of the page
// are one unit here, x goes to the right, y up, z towards the viewer. Surfaces are distance functions.
precision highp float; precision highp int;
uniform sampler2D was; uniform int frame; uniform vec2 size; uniform float sunk;
out vec4 sum;
const float PI=3.14159265;
uint seed; float rnd(){ seed^=seed<<13; seed^=seed>>17; seed^=seed<<5; return float(seed)/4294967296.; }
uint mixh(uint x){ x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16; return x; }
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return noise(p)*.5+noise(p*2.1)*.25+noise(p*4.3)*.125+noise(p*8.7)*.0625; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float rbox(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cyl(vec3 p,float r,float z0,float z1,float e){ vec2 q=vec2(length(p.xy)-r+e,abs(p.z-.5*(z0+z1))-.5*(z1-z0)+e); return length(max(q,0.))+min(max(q.x,q.y),0.)-e; }
float stad(vec2 p,float h,float r){ p.y-=clamp(p.y,-h,h); return length(p)-r; }
const vec4 BY=vec4(6.7,1.5,-5.3,-10.5);
vec3 near(vec3 p){ float b=BY.x; if(abs(p.y-BY.y)<abs(p.y-b)) b=BY.y; if(abs(p.y-BY.z)<abs(p.y-b)) b=BY.z; if(abs(p.y-BY.w)<abs(p.y-b)) b=BY.w; return vec3(p.x,p.y-b,p.z); }
float top(){ return 4.05-sunk; }
/* The orange case. */
float shell(vec3 p){
 float w=1.-.018*smoothstep(-15.,13.,p.y);
 float d=rbox(vec3(p.x/w,p.y+1.3,p.z),vec3(5.15,14.4,2.7),.95);
 d=smin(d,rbox(p-vec3(0,13.7,-.3),vec3(3.2,2.1,2.),.7),.7);
 // the two halves of the case meet here
 d=smax(d,-max(abs(p.z+.5)-.06,-(d+.14)),.08);
 for(int i=0;i<2;i++){ float c=i==0?4.1:-7.9; float s=stad(p.xy-vec2(0,c),2.6,3.05);
  d=smin(d,length(vec2(s,p.z-2.72))-.46,.55);
  d=smax(d,-max(s+.28,2.2-p.z),.45); }
 vec3 q=near(p); d=smin(d,cyl(q,2.36,1.5,2.5,.18),.3);
 return d;
}
/* Collars of the buttons and the sleeve of the cable. */
float rubber(vec3 p){ vec3 q=near(p); float d=smax(cyl(q,2.02,1.,3.02,.16),-cyl(q,1.8,2.4,9.,.02),.08); 
 float y=clamp((p.y-14.)/7.,0.,1.); vec2 r=vec2(length(p.xz-vec2(0,-.3))-mix(1.3,1.12,y)+.2,abs(p.y-17.7)-3.2+.2);
 return min(d,length(max(r,0.))+min(max(r.x,r.y),0.)-.2); }
/* Grey discs with arrows, under caps of clear plastic. */
float disc(vec3 p){ return cyl(near(p),1.5,1.6,top()-.3,.06); }
float clear(vec3 p){ return cyl(near(p),1.8,1.6,top(),.24); }
float solid(vec3 p,out int m){ float a=shell(p),b=rubber(p),c=disc(p); m=1; float d=a; if(b<d){d=b;m=2;} if(c<d){d=c;m=3;} return d; }
float D(vec3 p,int w){ int m; return w==0?solid(p,m):clear(p); }
vec3 nrm(vec3 p,int w){ vec2 e=vec2(1,-1)*.004; return normalize(e.xyy*D(p+e.xyy,w)+e.yyx*D(p+e.yyx,w)+e.yxy*D(p+e.yxy,w)+e.xxx*D(p+e.xxx,w)); }
mat3 M; // object to camera
float blob(vec3 d,vec3 c,float a){ return smoothstep(cos(a*1.25),cos(a),dot(d,normalize(c))); }
/* Light bulbs of the hangar: direction as the viewer sees it, and angular size. */
vec4 lamp(int i){ return i==0?vec4(-.62,.62,.5,.085):i==1?vec4(-.85,.42,.35,.06):i==2?vec4(-.2,.9,.45,.07):i==3?vec4(.75,.55,.42,.075):i==4?vec4(.95,.2,.12,.06):vec4(.25,.75,.7,.05); }
vec3 lampCol(int i){ return i==1?vec3(1.,.8,.56)*95.:i<3?vec3(1.,.86,.66)*30.:vec3(.95,.98,1.)*26.; }
vec3 env(vec3 o,bool bulbs){ vec3 d=M*o; vec3 c=mix(vec3(.2,.16,.12),vec3(.46,.42,.35),smoothstep(-.6,.15,d.y)); c=mix(c,vec3(.2,.19,.17),smoothstep(.3,.8,d.y));
 c+=vec3(1.,.95,.86)*1.7*smoothstep(.6,.98,dot(d,normalize(vec3(-.35,.5,.8))));
 if(bulbs) for(int i=0;i<6;i++) c+=lampCol(i)*blob(d,lamp(i).xyz,lamp(i).w);
 return c; }
/* A direction for light scattered by a matte surface; any direction if there is no normal. */
vec3 hemi(vec3 n){ if(n==vec3(0)){ float u0=rnd()*2.-1.,a0=rnd()*2.*PI; return vec3(sqrt(1.-u0*u0)*vec2(cos(a0),sin(a0)),u0); } float u=rnd()*2.-1.,a=rnd()*2.*PI; vec3 s=vec3(sqrt(1.-u*u)*vec2(cos(a),sin(a)),u); return normalize(n+s*.999); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
float arrow(vec2 p){ // points up
 float shaft=max(abs(p.x)-.3,abs(p.y+.35)-.5); float head=max(abs(p.x)*.72+(p.y-.95)*.69,-(p.y-.05)); return min(shaft,head); }
/* Colour and roughness, with some dirt in the corners and scratches. */
void paint(vec3 p,vec3 n,int m,out vec3 al,out float ro){
 if(m==1){ int k; float dirt=fbm(p*.9+3.); float hollow=clamp(solid(p+n*.7,k)/.7,0.,1.);
  al=vec3(.9,.36,.022)*mix(.86,1.04,fbm(p*.45)); al=mix(vec3(.33,.12,.02),al,mix(.62,1.,smoothstep(.25,.95,hollow+.25*(dirt-.45)))); ro=.13+.2*fbm(p*1.7+9.);
  float sc=smoothstep(.985,1.,noise(vec3(p.x*9.+p.y*2.,p.y*.7,p.z*3.))); ro+=.25*sc;
  vec2 q=p.xy-vec2(0,11.3); if(n.z>.8&&abs(q.x)<2.35&&abs(q.y)<1.05){ al=vec3(.8,.78,.73); ro=.25; if(q.y<-.5&&q.y>-.85&&abs(q.x)<2.15) al=vec3(.62,.07,.04);
   float row=floor((q.y+.35)/.38),v=fract((q.y+.35)/.38); if(q.y>-.35&&row<3.&&abs(q.x)<(row==1.?1.5:2.)&&v>.25&&v<.75&&noise(vec3(q.x*9.,row*7.,1.))>.42) al=vec3(.16,.15,.15); }
 } else if(m==2){ al=vec3(.022,.02,.019)*mix(.8,1.7,fbm(p*1.5)); ro=.42; }
 else { vec3 q=near(p); int b=p.y>4.?0:p.y>-2.?1:p.y>-8.?2:3; vec2 a=b==0?q.xy:b==1?-q.xy:b==2?vec2(q.y,-q.x):vec2(-q.y,q.x); al=vec3(.36,.375,.39)*mix(.8,1.1,fbm(p*2.)); if(n.z>.8&&arrow(a*1.02)<0.) al=vec3(.86); ro=.35; }
}
float fres(float c,float f){ return f+(1.-f)*pow(clamp(1.-c,0.,1.),5.); }
/* Follows one ray of light back from the eye. */
vec3 trace(vec3 o,vec3 d,out float hit){ vec3 T=vec3(1),L=vec3(0); hit=0.; bool in_=false,sharp=true; 
 for(int b=0;b<10;b++){ float t=0.; int kind=-1,m=0; float far=b==0?110.:60.;
  if(b==0) t=45.;
  for(int i=0;i<170;i++){ vec3 p=o+d*t; int k; float a=solid(p,k),c=clear(p); float g=in_?-c:c; float s=min(a,g); if(s<.0012){ kind=a<g?0:1; m=k; break; } t+=s*(in_?.9:.82); if(t>far) break; }
  if(kind<0){ if(b>0) L+=T*min(env(d,sharp),b>1?vec3(10.):vec3(22.)); break; }
  if(b==0) hit=1.;
  vec3 p=o+d*t;
  if(kind==0){ vec3 n=nrm(p,0); if(dot(n,d)>0.) n=-n; vec3 al; float ro; paint(p,n,m,al,ro); float f=in_?0.:fres(max(0.,-dot(n,d)),.045);
   if(rnd()<f){ vec3 r=reflect(d,n); d=normalize(r+ro*ro*1.6*(hemi(n)-n*.5)); if(dot(d,n)<=0.) d=r; sharp=true; o=p+n*.006; }
   else { T*=al; o=p+n*.006; sharp=false;
    int i=int(rnd()*5.999); vec4 q=lamp(i); vec3 l=normalize(transpose(M)*normalize(q.xyz)+hemi(vec3(0))*q.w*sqrt(rnd())); float cs=dot(l,n);
    if(cs>0.){ float u=.02,tr=1.; for(int j=0;j<70;j++){ vec3 z=o+l*u; int k; float e=solid(z,k),g=in_?9.:clear(z); if(e<.001){tr=0.;break;} if(g<.001){tr*=.8; u+=.5; if(tr<.3) break;} u+=max(min(e,g),.01)*.85; if(u>26.) break; } L+=T*lampCol(i)*tr*cs*q.w*q.w*1.2*6.; }
    d=hemi(n); } }
  else { vec3 n=nrm(p,1); if(dot(n,d)>0.) n=-n; float e=in_?1.49:1./1.49; float c=-dot(n,d); vec3 r=refract(d,n,e); float f=r==vec3(0)?1.:fres(in_?sqrt(max(0.,1.-e*e*(1.-c*c))):c,.04);
   if(rnd()<f){ d=reflect(d,n); o=p+n*.006; } else { d=r; o=p-n*.006; in_=!in_; T*=vec3(.97,.965,.95); } }
  if(b>3){ float q=max(T.x,max(T.y,T.z)); if(rnd()>q) break; T/=q; }
 } return L; }
void main(){ seed=mixh(uint(gl_FragCoord.x)+mixh(uint(gl_FragCoord.y)+mixh(uint(frame)+77u)))|1u;
 float a=radians(24.),b=radians(18.); mat3 X=mat3(1,0,0, 0,cos(a),-sin(a), 0,sin(a),cos(a)); mat3 Y=mat3(cos(b),0,-sin(b), 0,1,0, sin(b),0,cos(b)); M=X*Y;
 vec2 px=(gl_FragCoord.xy+vec2(rnd(),rnd()))/size; vec2 s=vec2(mix(-9.,9.,px.x),mix(-18.,22.,px.y));
 vec3 ro=vec3(0,0,70),rd=normalize(vec3(s,0)-ro); mat3 I=transpose(M); float h; vec3 c=trace(I*ro,I*rd,h);
 if(any(isnan(c))||any(isinf(c))) c=vec3(0);
 sum=texelFetch(was,ivec2(gl_FragCoord.xy),0)+vec4(c*h,h); }
