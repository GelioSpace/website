// The R-50 tensile machine.
uniform vec4 seen; // the picture in metres: left, top, width, height
uniform float part; // what to draw: 0 what stands still, 1 the frame that goes up
vec2 looked(vec2 u){ return vec2(seen.x+u.x*seen.z,seen.y-(1.-u.y)*seen.w); }
/* 1 paint, 2 worn steel, 3 black, 4 the dial, 5 dark glass, 6 red, 7 a nameplate, 8 grips, 9 polished steel */

/* A grip: a block with a window for the wedges, narrow towards the specimen. s is 1 if it faces down. */
void grip(inout float d,inout int m,vec3 p,float middle,float s){
 vec3 q=p-vec3(0,middle,0); q.y*=s; // the specimen is at q.y = -.175
 if(box(q,vec3(.31,.19,.2),0.)>.05){ add(d,m,box(q,vec3(.29,.18,.19),0.),8); return; }
 float b=box(q,vec3(.225,.172,.17),.007);
 float w=.036+(q.y+.15)*.2; // half width of the window
 b=max(b,-max(max((abs(q.x)-w)*.97,abs(q.y+.08)-.072),.07-q.z));
 b=max(b,-max(max(abs(q.x)-.045,abs(q.z)-.05),q.y+.1)); // the slot the specimen goes into
 add(d,m,b,8);
 float plate=box(q-vec3(0,-.16,0),vec3(.232,.015,.178),.003); plate=max(plate,-max(abs(q.x)-.06,abs(q.z)-.03));
 add(d,m,plate,9);
 add(d,m,box(vec3(abs(q.x)-.028,q.yz)-vec3(.2*(q.y+.08),-.07,.075),vec3(.019,.066,.05),.004)*.9,3); // the wedges
 vec3 r=vec3(abs(q.x),q.y,q.z);
 for(int i=0;i<2;i++){ vec3 c=r-vec3(0,i==0?.13:-.115,.0); add(d,m,rod(length(c.yz),c.x,.015,.215,.24,.003),2); add(d,m,rod(length(c.yz-vec2(0,.09)),c.x,.028,.215,.247,.004),9); }
 // the valve of the wedges
 add(d,m,rod(length(q.xy-vec2(.165,-.06)),q.z,.018,.16,.19,.004),3); add(d,m,seg(q,vec3(.135,-.055,.195),vec3(.2,-.066,.195),.008),3);
}
float still(vec3 p,out int m){
 float d=1e3; m=1; vec3 a=vec3(abs(p.x),p.yz); float l=length(p.xz);
 // base
 float near=box(p-vec3(0,.4,0),vec3(.5,.45,.36),0.);
 if(near>.06) d=near; else {
  add(d,m,box(p-vec3(0,.36,0),vec3(.47,.42,.3),.012),1);
  add(d,m,rod(length(p.xy-vec2(-.12,.53)),p.z,.052,.28,.308,.004),3);
 }
 // columns, the screw with its nut
 add(d,m,rod(length(a.xz-vec2(.3,0)),p.y,.055,.77,2.72,.002),2);
 add(d,m,rod(length(a.xz-vec2(.3,0)),p.y,.068,.77,.79,.003),2);
 if(l<.25&&p.y<1.4){ float turn=atan(p.z,p.x)/(2.*PI);
  add(d,m,rod(l,p.y,.052+.005*(abs(fract(p.y/.018-turn)-.5)*4.-1.),.7,1.2,.002)*.6,3);
  add(d,m,rod(l,p.y,.135,.77,.85,.008),3); add(d,m,rod(l,p.y,.085,.84,.865,.004),2); } else add(d,m,rod(l,p.y,.14,.7,1.2,.0),3);
 grip(d,m,p,1.305,-1.);
 // crosshead and cylinder
 near=box(p-vec3(0,2.89,0),vec3(.39,.38,.23),0.);
 if(near>.05) add(d,m,near,1); else {
  add(d,m,box(p-vec3(0,2.86,0),vec3(.375,.16,.2),.008),1);
  add(d,m,rod(l,p.y,.118,2.545,3.25,.006),1); add(d,m,rod(l,p.y,.1,2.53,2.55,.003),9);
  add(d,m,box(p-vec3(-.06,2.87,.2),vec3(.036,.026,.003),.001),7);
 }
 // pipes
 if(p.x>-.05&&p.z<.12){ vec3 b=vec3(.45,2.36,-.2),e=vec3(.47,1.1,-.2);
  add(d,m,seg(p,vec3(.12,2.62,-.05),vec3(.4,2.6,-.2),.01),2); add(d,m,seg(p,vec3(.4,2.6,-.2),vec3(.45,2.54,-.2),.01),2); add(d,m,seg(p,vec3(.45,2.54,-.2),e,.01),2);
  add(d,m,seg(p,vec3(.12,2.57,-.05),vec3(.36,2.55,-.24),.01),2); add(d,m,seg(p,vec3(.36,2.55,-.24),vec3(.405,2.49,-.24),.01),2); add(d,m,seg(p,vec3(.405,2.49,-.24),vec3(.41,1.1,-.24),.01),2);
  vec3 q=p-vec3(.46,1.78,-.1); add(d,m,max(length(vec2(length(q.xy*vec2(1.5,1.))-.17,q.z))-.01,q.x-.02)*.8,3); }
 // the console
 near=box(p-vec3(.83,.97,.02),vec3(.34,.99,.38),0.);
 if(near>.05) add(d,m,near,1); else {
  vec3 q=p-vec3(.81,0,.3);
  float c=box(p-vec3(.81,1.15,.02),vec3(.275,.75,.28),.01);
  c=max(c,-box(q-vec3(0,1.07,0),vec3(.215,.085,.07),.01));
  float groove=min(abs(q.y-1.255),min(abs(q.y-.9),abs(q.y-.745)))-.0022; // between the panels, 4 mm deep
  c=max(c,-max(groove,.004+box(p-vec3(.81,1.15,.02),vec3(.275,.75,.28),.01)*-1.-.008));
  add(d,m,c,1);
  add(d,m,box(p-vec3(.81,.19,.03),vec3(.285,.2,.29),.01),1);
  add(d,m,box(q-vec3(0,.57,.002),vec3(.245,.155,.005),.003),1);
  // the dial, its two hands
  float r=length(q.xy-vec2(0,1.58));
  add(d,m,rod(r,q.z,.206,-.01,.006,.002),4);
  add(d,m,max(rod(r,q.z,.215,-.01,.014,.004),.205-r),2);
  for(int i=0;i<2;i++){ float t=i==0?0.:-.82; vec2 h=q.xy-vec2(0,1.58); h=vec2(h.x*cos(t)-h.y*sin(t),h.x*sin(t)+h.y*cos(t)); float z=q.z-.012-.006*float(i);
   add(d,m,box(vec3(h.x,h.y-.07,z),vec3(mix(.005,.0016,clamp(h.y/.165,0.,1.)),.095,.0012),0.)*.9,3); add(d,m,box(vec3(h.x,h.y+.06,z),vec3(.0095,.048,.0012),0.),3); }
  add(d,m,rod(r,q.z,.028,0.,.026,.004),3);
  // the drum that draws the diagram, behind its frame
  add(d,m,rod(length(q.yz-vec2(1.07,-.04)),q.x,.055,-.2,.2,.004),5);
  add(d,m,max(box(q-vec3(0,1.07,.003),vec3(.232,.103,.006),.003),-box(q-vec3(0,1.07,0),vec3(.21,.08,.1),.006)),1);
  // controls: buttons, the handwheel, plates
  add(d,m,box(q-vec3(-.03,.82,.002),vec3(.085,.055,.005),.003),2);
  for(int i=0;i<5;i++){ vec2 o=vec2(-.085+.04*float(i%3),i<3?.842:.797); add(d,m,rod(length(q.xy-o),q.z,.013,0.,.02,.004),i==4?6:3); }
  add(d,m,box(q-vec3(-.19,.825,.001),vec3(.04,.032,.003),.001),7); add(d,m,box(q-vec3(.17,1.3,.001),vec3(.042,.024,.003),.001),7);
  vec3 w=q-vec3(.165,.82,.07); float wr=length(w.xy); add(d,m,length(vec2(wr-.075,w.z))-.011,3); add(d,m,rod(wr,w.z,.02,-.07,.012,.004),3);
  float s3=2.*PI/3.,an=atan(w.y,w.x)+.4; an-=s3*round(an/s3); add(d,m,seg(vec3(wr*cos(an),wr*sin(an),w.z),vec3(0),vec3(.075,0,0),.007),3);
  add(d,m,seg(q,vec3(.2,1.385,.012),vec3(.245,1.38,.022),.009),3);
  vec3 e=p-vec3(.7,1.94,0); add(d,m,length(vec2(length(e.xy)-.03,e.z))-.009,2); // the eye to lift it by
 }
 return d; }
/* The frame that goes up: a beam, two rods, the upper grip. The plunger under the beam is never in sight. */
float moving(vec3 p,out int m){
 float d=1e3; m=1; vec3 a=vec3(abs(p.x),p.yz); float l=length(p.xz);
 add(d,m,box(p-vec3(0,3.42,0),vec3(.245,.11,.16),.01),1);
 add(d,m,rod(length(a.xz-vec2(.175,0)),p.y,.03,2.15,3.35,.002),2);
 add(d,m,rod(length(a.xz-vec2(.175,0)),p.y,.042,3.525,3.56,.004),2);
 grip(d,m,p,2.035,1.);
 return d; }
/* Each part is lit alone: a shadow of the moving frame would stay behind when it goes. */
float whole(vec3 p,out int m){ return part<.5?still(p,m):moving(p,m); }

void paint(vec3 p,inout vec3 n,int m,out vec3 al,out float ro,out float f0){
 int k; float big=fbm(p*5.+2.),fine=fbm(p*31.),streak=fbm(vec3(p.x*34.,p.y*2.2,p.z*34.)); float hollow=clamp(whole(p+n*.04,k)/.04,0.,1.); f0=.04;
 float grime=smoothstep(.3,.72,big*.5+streak*.32+fine*.12+.3*(1.-hollow)); float chip=smoothstep(.7,.72,fbm(p*19.+7.)+.1*(1.-hollow));
 if(m==1||m==8){ vec3 c=vec3(.22,.3,.205)*mix(.9,1.1,fine); if(m==8){ c*=.8; grime=min(1.,grime*1.2+.18); chip=smoothstep(.62,.66,fbm(p*16.+3.)); }
  al=mix(c,vec3(.085,.075,.05),grime*.72); al=mix(al,vec3(.09,.06,.04),chip*.85); ro=.36+.35*grime; }
 else if(m==2){ al=mix(vec3(.2,.165,.135),vec3(.1,.07,.05),smoothstep(.3,.65,streak*.7+big*.4)); ro=.34+.2*fine; f0=.2; }
 else if(m==9){ al=mix(vec3(.3,.29,.27),vec3(.12,.1,.08),grime*.7); ro=.26; f0=.4; }
 else if(m==3){ al=vec3(.022,.021,.02)*mix(.7,1.6,fine); ro=.36; }
 else if(m==4){ vec2 q=p.xy-vec2(.81,1.58); float r=length(q),t=fract(atan(q.x,q.y)/(2.*PI)); ro=.5;
  float px=.0011,arc=2.*PI*r; float one=abs(fract(t*50.+.5)-.5)/50.*arc,five=abs(fract(t*10.+.5)-.5)/10.*arc;
  float ink=smoothstep(px,0.,one-.0007)*step(.178,r)*step(r,.194); ink=max(ink,smoothstep(px,0.,five-.0014)*step(.165,r)*step(r,.194)); ink=max(ink,smoothstep(px,0.,abs(r-.1945)-.0006));
  al=mix(vec3(.62,.6,.52)*mix(.86,1.05,fbm(p*12.)),vec3(.03),ink); }
 else if(m==5){ al=vec3(.5,.47,.39)*(.3+.2*fine); ro=.2; }
 else if(m==6){ al=vec3(.5,.03,.02); ro=.3; }
 else { al=vec3(.42,.4,.34)*mix(.35,1.,step(.42,noise(vec3(p.x*160.,p.y*170.,1.)))); ro=.4; f0=.2; }
 al*=mix(.5,1.,hollow);
}
