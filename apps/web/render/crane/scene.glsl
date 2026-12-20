#version 300 es
// The hoist of the hangar, path traced: a Balkancar T10442 of 1982, two tonnes, two trolleys, 1.23 m
// long. Metres: x runs along the beam towards the camera, y up, z to the right; the axis of the drum is
// y = z = 0. Sizes are those of the factory table, the rest is after photos.
precision highp float; precision highp int;
uniform sampler2D was; uniform int frame; uniform vec2 size;
uniform vec3 eye, across, downwards, forwards; // the camera and its axes
uniform vec4 seen; // the part of the photo to render: left, top, width, height
uniform float focal; uniform vec3 bracket; // where the cable of the remote hangs
out vec4 sum;
const float PI=3.14159265;
uint seed; float rnd(){ seed^=seed<<13; seed^=seed>>17; seed^=seed<<5; return float(seed)/4294967296.; }
uint mixh(uint x){ x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16; return x; }
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return noise(p)*.5+noise(p*2.1)*.25+noise(p*4.3)*.125+noise(p*8.7)*.0625; }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float rod(float l,float x,float r,float a,float b,float e){ vec2 q=vec2(l-r+e,abs(x-.5*(a+b))-.5*(b-a)+e); return length(max(q,0.))+min(max(q.x,q.y),0.)-e; }
float seg(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r; }
vec2 ring(vec2 p,float n){ float s=2.*PI/n,a=atan(p.y,p.x); a=a-s*round(a/s); return length(p)*vec2(cos(a),sin(a)); }
const float flangeUnder=.3;
uniform float beamSide; // the beam is not right above the axis of the drum
const vec2 trolleys=vec2(.06,.61);
/* The lower flange of the beam: hides what is behind it, but is not drawn, it is in the photo. */
float beam(vec3 p){ p.z-=beamSide; return min(box(p-vec3(0,flangeUnder+.008,0),vec3(6,.008,.061),.002),box(p-vec3(0,flangeUnder+.15,0),vec3(6,.15,.006),.002)); }
/* 1 paint, 2 bare metal, 3 rope on the drum, 4 the cabinet, 5 black */
float hoist(vec3 p,out int m){
 float l=length(p.yz),d=1e3,t,near; m=1;
 // Far from a group of parts the distance to a box around it is enough.
 near=rod(l,p.x,.2,-.23,1.03,.01); near=min(near,box(p-vec3(.83,-.1,-.13),vec3(.08,.06,.055),0.));
 if(near>.04) d=near; else {
 vec2 w=vec2(.7071*p.z-.7071*p.y,.7071*p.z+.7071*p.y); // the opening looks to the right and down
 d=rod(l,p.x,.178,-.05,.72,.006);
 d=max(d,-max(max(.05-w.x,abs(w.y)-.128),abs(p.x-.335)-.315));
 d=max(d,.165-l);
 d=min(d,rod(l,p.x,.19,-.075,-.045,.006)); d=min(d,rod(l,p.x,.19,.70,.735,.006));
 d=min(d,rod(l,p.x,.135,-.205,-.07,.025)); d=min(d,rod(l,p.x,.06,-.225,-.2,.01));
 d=min(d,rod(length(ring(p.yz,10.)-vec2(.168,0)),p.x,.011,-.09,-.07,.002));
 d=min(d,rod(length(ring(p.yz,10.)-vec2(.178,0)),p.x,.009,.69,.75,.002));
 // the motor, finned, with a fan cover
 vec2 f=ring(p.yz,30.); d=min(d,rod(l,p.x,.142,.73,.93,.004)); d=min(d,max(box(vec3(p.x-.83,f.y,f.x-.145),vec3(.09,.0035,.022),.002),-.1));
 d=min(d,rod(l,p.x,.168,.915,1.005,.02));
 d=min(d,box(p-vec3(.83,-.1,-.13),vec3(.07,.05,.045),.01));
 // drum, its rope, the rope guide
 t=rod(l,p.x,.146+.004*abs(sin(p.x*PI/.0125)),.0,.67,.004); if(t<d){d=t;m=3;}
 t=max(rod(l,p.x,.172,.025,.075,.004),.15-l); if(t<d){d=t;m=2;}
 }
 near=box(p-vec3(.335,.31,-.05),vec3(.44,.2,.35),0.);
 if(near>.04) d=min(d,near); else {
 // hangers and trolleys
 for(int i=0;i<2;i++){ float c=trolleys[i]; vec3 q=p-vec3(c,0,beamSide); vec3 a=vec3(q.xy,abs(q.z));
  d=min(d,box(a-vec3(0,.2,.05),vec3(.045,.055,.008),.003)); d=min(d,box(a-vec3(0,.165,.06),vec3(.07,.02,.06),.004));
  d=min(d,seg(q,vec3(0,.235,-.14),vec3(0,.235,.14),.02));
  float plate=box(a-vec3(0,.33,.125),vec3(.15,.085,.007),.004); plate=max(plate,-(abs(q.x)*.75-(q.y-.18)*1.2-.06)*.6); d=min(d,plate);
  d=min(d,rod(length(vec2(abs(q.x)-.1,q.y-.41)),a.z,.028,.11,.155,.004));
 }
 t=1e3; for(int i=0;i<2;i++){ vec3 q=p-vec3(trolleys[i],.41,beamSide); float x=abs(q.x)-.1; float r=length(vec2(x,q.y)),g=.5*abs(fract(atan(q.y,x)*36./(2.*PI))-.5)*.02;
  t=min(t,rod(r,abs(q.z),.0875,.045,.1,.004)); t=min(t,rod(r,-q.z,.1+g,.098,.115,.002)); 
  t=min(t,rod(r,q.z,.1,.098,.11,.003)); }
 if(t<d){d=t;m=2;}
 for(int i=0;i<2;i++){ vec3 q=p-vec3(trolleys[i],.37,beamSide-.26); vec2 g=ring(q.xy,18.); d=min(d,rod(length(q.xy),q.z,.058,-.1,.12,.006)); t=box(vec3(q.z,g.y,g.x-.06),vec3(.075,.003,.014),.001); d=min(d,t); }
 }
 near=box(p-vec3(.4,.14,-.3),vec3(.5,.28,.48),0.);
 if(near>.04) d=min(d,near); else {
 // the cabinet with the contactors
 t=box(p-vec3(.36,.07,-.285),vec3(.27,.135,.07),.03); t=min(t,box(p-vec3(.36,.07,-.275),vec3(.278,.143,.006),.004)); if(t<d){d=t;m=4;}
 t=min(box(vec3(abs(p.x-.36)-.17,p.y-.08,p.z+.2),vec3(.02,.03,.03),.003),1e3); if(t<d){d=t;m=1;}
 // cables and the bar that carries the cable of the remote
 vec3 k=p; k.y+=.02*sin(p.x*9.);
 t=seg(k,vec3(.55,-.06,-.25),vec3(.83,-.1,-.17),.009); t=min(t,seg(k,vec3(.2,-.07,-.28),vec3(-.06,-.1,-.15),.008)); t=min(t,seg(p,vec3(.36,.2,-.3),vec3(.5,.36,-.25),.009));
 if(t<d){d=t;m=5;}
 t=seg(p,vec3(bracket.x,bracket.y,-.3),bracket,.011); if(t<d){d=t;m=1;}
 }
 return d; }
float D(vec3 p){ int m; return hoist(p,m); }
vec3 nrm(vec3 p){ vec2 e=vec2(1,-1)*.0006; return normalize(e.xyy*D(p+e.xyy)+e.yyx*D(p+e.yyx)+e.yxy*D(p+e.yxy)+e.xxx*D(p+e.xxx)); }
/* Bulbs on their strings, and what light the walls, the floor and the dark ceiling give back. */
vec4 lamp(int i){ return i==0?vec4(.35,-.35,-.85,.09):i==1?vec4(-.6,-.25,-.6,.12):i==2?vec4(-.35,-.3,.85,.14):vec4(.5,-.75,.45,.16); }
vec3 lampCol(int i){ return i<2?vec3(1.,.84,.6)*(i==0?34.:16.):vec3(.95,.97,1.)*(i==2?11.:8.); }
vec3 env(vec3 d,bool bulbs){ vec3 c=mix(vec3(.34,.3,.24),vec3(.42,.38,.31),smoothstep(-.8,0.,d.y)); c=mix(c,vec3(.11,.1,.088),smoothstep(.02,.4,d.y));
 if(bulbs) for(int i=0;i<4;i++) c+=lampCol(i)*smoothstep(cos(lamp(i).w*1.25),cos(lamp(i).w),dot(d,normalize(lamp(i).xyz)));
 return c; }
/* A direction for light scattered by a matte surface; any direction if there is no normal. */
vec3 hemi(vec3 n){ if(n==vec3(0)){ float u0=rnd()*2.-1.,a0=rnd()*2.*PI; return vec3(sqrt(1.-u0*u0)*vec2(cos(a0),sin(a0)),u0); } float u=rnd()*2.-1.,a=rnd()*2.*PI; vec3 s=vec3(sqrt(1.-u*u)*vec2(cos(a),sin(a)),u); return normalize(n+s*.999); }

void paint(vec3 p,vec3 n,int m,out vec3 al,out float ro,out float f0){
 float big=fbm(p*9.+2.),fine=fbm(p*38.); int k; float hollow=clamp(hoist(p+n*.03,k)/.03,0.,1.); f0=.04;
 float grime=smoothstep(.24,.56,big*.62+fine*.3+.22*(1.-hollow)+.1*max(0.,-n.y)); float rust=smoothstep(.6,.72,fbm(p*13.+7.));
 if(m==1||m==4){ vec3 c=m==1?vec3(.12,.165,.125):vec3(.15,.19,.165); al=mix(c*mix(.8,1.15,fine),vec3(.045,.042,.034),grime*.85); al=mix(al,vec3(.15,.07,.032),rust*.6); ro=.38+.35*grime; }
 else if(m==2){ al=mix(vec3(.16,.15,.14),vec3(.05,.042,.034),grime); ro=.35; f0=.3*(1.-grime)+.05; }
 else if(m==3){ al=vec3(.045,.043,.04)*mix(.6,1.5,fine); ro=.4; f0=.08; }
 else { al=vec3(.025); ro=.5; }
 al*=mix(.45,1.,hollow);
}
vec3 trace(vec3 o,vec3 d,out float hit){ vec3 T=vec3(1),L=vec3(0); hit=0.; bool sharp=true;
 for(int b=0;b<6;b++){ float t=b==0?max(0.,length(o-vec3(.4,.1,0))-1.3):0.; int kind=-1,m=0; float far=b==0?9.:3.;
  for(int i=0;i<190;i++){ vec3 p=o+d*t; int k; float a=hoist(p,k),c=beam(p),s=min(a,c); if(s<.00025+t*.00002){ kind=a<c?0:1; m=k; break; } t+=s*.85; if(t>far) break; }
  if(b==0&&kind!=0) return L;
  if(kind<0){ L+=T*min(env(d,sharp),vec3(b==1?14.:3.)); break; }
  hit=1.; vec3 p=o+d*t; if(kind==1){ T*=.07; vec3 n=vec3(0,-1,0); o=p+n*.002; d=hemi(n); sharp=false; continue; }
  vec3 n=nrm(p); if(dot(n,d)>0.) n=-n; vec3 al; float ro,f0; paint(p,n,m,al,ro,f0);
  float f=f0+(1.-f0)*pow(clamp(1.+dot(n,d),0.,1.),5.)*(1.-ro);
  o=p+n*.0012;
  if(rnd()<f){ vec3 r=reflect(d,n); d=normalize(r+ro*ro*1.6*(hemi(n)-n*.5)); if(dot(d,n)<=0.) d=r; sharp=true; }
  else { T*=al; sharp=false; int i=int(rnd()*3.999); vec4 q=lamp(i); vec3 l=normalize(normalize(q.xyz)+hemi(vec3(0))*q.w*sqrt(rnd())); float cs=dot(l,n);
   if(cs>0.){ float u=.002,tr=1.; for(int j=0;j<70;j++){ int k; vec3 z=o+l*u; float e=min(hoist(z,k),beam(z)); if(e<.0002){tr=0.;break;} u+=max(e,.001)*.9; if(u>1.6) break; } L+=T*lampCol(i)*tr*cs*q.w*q.w*1.2*4.; }
   d=hemi(n); }
 } return L; }
void main(){ seed=mixh(uint(gl_FragCoord.x)+mixh(uint(gl_FragCoord.y)+mixh(uint(frame)+77u)))|1u;
 vec2 u=(gl_FragCoord.xy+vec2(rnd(),rnd()))/size; vec2 at=seen.xy+vec2(u.x,1.-u.y)*seen.zw; vec2 s=(at-vec2(750,1000))/focal;
 float h; vec3 c=trace(eye,normalize(across*s.x+downwards*s.y+forwards),h);
 if(any(isnan(c))||any(isinf(c))) c=vec3(0);
 sum=texelFetch(was,ivec2(gl_FragCoord.xy),0)+vec4(c*h,h); }
