#version 300 es
// The light of the hangar and the tracer, shared by the machine and the specimen in it. Axes and the
// main sizes are those of components/tensile/machine.ts. A scene defines the three functions below.
precision highp float; precision highp int;
uniform sampler2D was; uniform int frame; uniform vec2 size;
uniform vec3 right, up, towards; // the axes of the camera
out vec4 sum;
float whole(vec3 p,out int m); // how far the scene is, and what it is made of there
void paint(vec3 p,inout vec3 n,int m,out vec3 al,out float ro,out float f0);
vec2 looked(vec2 u); // the point of the picture plane, in metres, for a point of the picture from 0 to 1
bool direct; // true for what the camera sees itself, false for shadows and reflections
const float PI=3.14159265;
uint seed; float rnd(){ seed^=seed<<13; seed^=seed>>17; seed^=seed<<5; return float(seed)/4294967296.; }
uint mixh(uint x){ x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16; return x; }
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return noise(p)*.5+noise(p*2.1)*.25+noise(p*4.3)*.125+noise(p*8.7)*.0625; }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
/* A round bar of radius r from a to b along the axis h, l away from it. */
float rod(float l,float h,float r,float a,float b,float e){ vec2 q=vec2(l-r+e,abs(h-.5*(a+b))-.5*(b-a)+e); return length(max(q,0.))+min(max(q.x,q.y),0.)-e; }
float seg(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r; }
void add(inout float d,inout int m,float t,int k){ if(t<d){ d=t; m=k; } }

float D(vec3 p){ int m; return whole(p,m); }
vec3 nrm(vec3 p){ vec2 e=vec2(1,-1)*.0005; return normalize(e.xyy*D(p+e.xyy)+e.yyx*D(p+e.yyx)+e.yxy*D(p+e.yxy)+e.xxx*D(p+e.xxx)); }
/* Bulbs on the left and above, daylight on the right, a dark ceiling. */
vec4 lamp(int i){ return i==0?vec4(-.75,.5,.75,.14):i==1?vec4(.35,.85,.6,.2):vec4(1.,.15,.35,.3); }
vec3 lampCol(int i){ return i==0?vec3(1.,.86,.64)*22.:i==1?vec3(1.,.9,.74)*8.:vec3(.75,.86,1.)*2.2; }
vec3 env(vec3 d,bool bulbs){ vec3 c=mix(vec3(.2,.17,.13),vec3(.34,.33,.3),smoothstep(-.7,.1,d.y)); c=mix(c,vec3(.14,.13,.115),smoothstep(.1,.7,d.y));
 if(bulbs) for(int i=0;i<3;i++) c+=lampCol(i)*smoothstep(cos(lamp(i).w*1.25),cos(lamp(i).w),dot(d,normalize(lamp(i).xyz)));
 return c; }
vec3 hemi(vec3 n){ float u=rnd()*2.-1.,a=rnd()*2.*PI; vec3 s=vec3(sqrt(1.-u*u)*vec2(cos(a),sin(a)),u); return n==vec3(0)?s:normalize(n+s*.999); }

vec3 trace(vec3 o,vec3 d,out float hit){ vec3 T=vec3(1),L=vec3(0); hit=0.; bool sharp=true;
 for(int b=0;b<5;b++){ direct=b==0; float t=0.; int m=0; bool got=false; float far=b==0?5.:2.5;
  for(int i=0;i<220;i++){ vec3 p=o+d*t; float s=whole(p,m); if(s<.0004){ got=true; break; } t+=s*.88; if(t>far) break; }
  if(!got){ if(b>0) L+=T*min(env(d,sharp),vec3(b==1?6.:1.5)); break; }
  if(b==0&&m==0) break; // hides what is behind it but is not drawn itself
  hit=1.; vec3 p=o+d*t,n=nrm(p); if(dot(n,d)>0.) n=-n; vec3 al; float ro,f0; paint(p,n,m,al,ro,f0);
  float f=f0+(1.-f0)*pow(clamp(1.+dot(n,d),0.,1.),5.)*(1.-ro);
  o=p+n*.0016;
  if(rnd()<f){ vec3 r=reflect(d,n); d=normalize(r+ro*ro*1.6*(hemi(n)-n*.5)); if(dot(d,n)<=0.) d=r; T*=m==2||m==9?vec3(1.,.95,.88):vec3(1); sharp=true; }
  else { T*=al; sharp=false; int i=int(rnd()*2.999); vec4 q=lamp(i); vec3 l=normalize(normalize(q.xyz)+hemi(vec3(0))*q.w*sqrt(rnd())); float cs=dot(l,n);
   if(cs>0.){ direct=false; float u=.003,tr=1.; for(int j=0;j<80;j++){ float e=D(o+l*u); if(e<.0003){tr=0.;break;} u+=max(e,.0015)*.9; if(u>2.5) break; } L+=T*lampCol(i)*tr*cs*q.w*q.w*1.2*3.; }
   d=hemi(n); }
 } return L; }
void main(){ seed=mixh(uint(gl_FragCoord.x)+mixh(uint(gl_FragCoord.y)+mixh(uint(frame)+77u)))|1u;
 vec2 u=(gl_FragCoord.xy+vec2(rnd(),rnd()))/size; vec2 at=looked(u);
 float h; vec3 c=trace(right*at.x+up*at.y+towards*2.,-towards,h);
 if(any(isnan(c))||any(isinf(c))) c=vec3(0);
 sum=texelFetch(was,ivec2(gl_FragCoord.xy),0)+vec4(c*h,h); }
